// SPDX-License-Identifier: GPL-3.0-or-later
// Xuất Excel danh sách đơn hằng ngày, cất cạnh bản sao lưu (tùy chọn trong Cài đặt › Dữ liệu, mặc định bật).
// File Excel đọc được bằng Excel/Google Sheets mà không cần phần mềm: phòng khi máy hỏng hoặc cần đối chiếu nhanh.
//
// Theo khuôn chung các app HOLO (tên file DonHang_YYYY-MM-DD.xlsx, giữ 5 bản, chỉ xuất ngày đã kết thúc, bù tối đa
// 5 ngày, nhớ ngày đã xuất trong app_meta.orders_excel_last_day). HOLO Cafe chưa có thư mục sao lưu ngoài nên chỉ lưu
// trong <thư mục sao lưu>/excel. Phần riêng của quán cafe: trang Hóa đơn + trang Món (theo ngày làm việc orders.day).
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { dayOf, ORDER_STATUS_LABELS, PAY_STATUS_LABELS, SERVICE_MODE_LABELS, type OrderStatus, type PayStatus, type ServiceMode } from '@cafe/shared';
import type { AppContext } from '../core/context.ts';
import { backupOptions } from '../core/backup.ts';
import { badRequest, notFound } from '../core/errors.ts';
import type { Row } from '../db/database.ts';
import { effectiveQty, lineTotal } from './common.ts';
import { dayStartMs } from './reports.ts';
import { getShop } from './shop.ts';

/** Số file Excel giữ lại. */
export const ORDERS_EXCEL_KEEP = 5;
/** Khi máy tắt nhiều ngày, lúc bật lại xuất bù tối đa từng này ngày gần nhất. */
const CATCH_UP_DAYS = ORDERS_EXCEL_KEEP;
const NAME_RE = /^DonHang_\d{4}-\d{2}-\d{2}\.xlsx$/;
const SETTING = 'backupOrdersExcel';

export function ordersExcelEnabled(ctx: AppContext): boolean {
  return ctx.getSetting<boolean>(SETTING, true);
}

export function setOrdersExcelEnabled(ctx: AppContext, on: boolean): void {
  ctx.setSetting(SETTING, on);
}

export function ordersExcelDir(ctx: AppContext): string {
  const d = path.join(backupOptions(ctx.opts.dataDir).dir, 'excel');
  fs.mkdirSync(d, { recursive: true });
  return d;
}

const fileName = (day: string) => `DonHang_${day}.xlsx`;
const tzOf = (ctx: AppContext) => getShop(ctx).timezone || undefined;

/** Ngày làm việc (yyyy-mm-dd) cách hôm nay `back` ngày, theo múi giờ của quán (lấy giữa trưa: an toàn với giờ mùa hè). */
function dayBefore(ctx: AppContext, back: number): string {
  const tz = tzOf(ctx);
  return dayOf(dayStartMs(dayOf(ctx.now(), tz), tz) - back * 86_400_000 + 12 * 3_600_000, tz);
}

/** Ngày liền sau (yyyy-mm-dd). */
function nextDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + 1)).toISOString().slice(0, 10);
}

/** hh:mm dd/mm/yyyy theo giờ của quán. */
function fmtTime(ms: number | null | undefined, tz?: string): string {
  if (!ms) return '';
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(ms)
      .map((x) => [x.type, x.value]),
  );
  return `${p.hour}:${p.minute} ${p.day}/${p.month}/${p.year}`;
}

interface Col {
  header: string;
  money?: boolean;
  width?: number;
}
interface Sheet {
  title: string;
  columns: Col[];
  rows: (string | number)[][];
}

const INVOICE_STATUS: Record<string, string> = { open: 'Chưa thu xong', paid: 'Đã thu', void: 'Đã hủy' };

/** Các trang tính của một ngày: Hóa đơn lập trong ngày + Món của các đơn trong ngày làm việc (kể cả đơn đã hủy). */
export function dailyOrderSheets(ctx: AppContext, day: string): Sheet[] {
  const tz = tzOf(ctx);
  const from = dayStartMs(day, tz);
  const to = dayStartMs(nextDay(day), tz);
  const paid = (m: string) => `(SELECT COALESCE(SUM(p.amount), 0) FROM invoice_payments p WHERE p.invoice_id = i.id AND p.status = 'confirmed' AND p.method = '${m}')`;
  const invoices = ctx.db.all<Row>(
    `SELECT i.*, u.full_name AS staff,
       (SELECT group_concat(o.code, ', ') FROM invoice_orders io JOIN orders o ON o.id = io.order_id WHERE io.invoice_id = i.id) AS order_codes,
       ${paid('cash')} AS cash, ${paid('transfer')} AS transfer, ${paid('qr')} AS qr, ${paid('card')} AS card,
       (SELECT COALESCE(SUM(r.amount), 0) FROM refunds r WHERE r.invoice_id = i.id) AS refunded
     FROM invoices i LEFT JOIN users u ON u.id = i.created_by
     WHERE i.created_at >= ? AND i.created_at < ? ORDER BY i.created_at, i.code`,
    from,
    to,
  );
  const items = ctx.db.all<Row>(
    `SELECT it.*, o.code, o.pickup_no, o.service_mode, o.status AS order_status, o.pay_status, o.cancel_reason, u.full_name AS staff
     FROM order_items it JOIN orders o ON o.id = it.order_id LEFT JOIN users u ON u.id = it.created_by
     WHERE o.day = ? AND o.status <> 'draft' ORDER BY o.created_at, o.code, it.created_at, it.id`,
    day,
  );
  const options = (json: string) => {
    try {
      return (JSON.parse(json) as { name: string }[]).map((o) => o.name).join(', ');
    } catch {
      return '';
    }
  };
  return [
    {
      title: 'Hóa đơn',
      columns: [
        { header: 'Số hóa đơn' },
        { header: 'Lập lúc', width: 18 },
        { header: 'Đơn hàng', width: 22 },
        { header: 'Trạng thái' },
        { header: 'Tạm tính', money: true },
        { header: 'Giảm giá', money: true },
        { header: 'Lý do giảm', width: 20 },
        { header: 'Tổng tiền', money: true },
        { header: 'Tiền mặt', money: true },
        { header: 'Chuyển khoản', money: true },
        { header: 'Quét QR', money: true },
        { header: 'Thẻ', money: true },
        { header: 'Hoàn tiền', money: true },
        { header: 'Thu xong lúc', width: 18 },
        { header: 'Người lập' },
        { header: 'Ghi chú', width: 28 },
      ],
      rows: invoices.map((i) => [
        i.code,
        fmtTime(i.created_at, tz),
        i.order_codes ?? '',
        INVOICE_STATUS[i.status] ?? i.status,
        i.subtotal,
        i.discount,
        i.discount_reason ?? '',
        i.total,
        i.cash,
        i.transfer,
        i.qr,
        i.card,
        i.refunded,
        fmtTime(i.paid_at, tz),
        i.staff ?? '',
        i.status === 'void' ? i.void_reason || i.note : i.note,
      ]),
    },
    {
      title: 'Món',
      columns: [
        { header: 'Mã đơn' },
        { header: 'Số nhận đồ' },
        { header: 'Gọi lúc', width: 18 },
        { header: 'Hình thức' },
        { header: 'Món', width: 22 },
        { header: 'Size' },
        { header: 'Tùy chọn', width: 24 },
        { header: 'Số lượng' },
        { header: 'Đã hủy' },
        { header: 'Đơn giá', money: true },
        { header: 'Thành tiền', money: true },
        { header: 'Trạng thái đơn' },
        { header: 'Thanh toán' },
        { header: 'Người gọi' },
        { header: 'Ghi chú', width: 28 },
      ],
      rows: items.map((it) => [
        it.code,
        it.pickup_no,
        fmtTime(it.created_at, tz),
        SERVICE_MODE_LABELS[it.service_mode as ServiceMode] ?? it.service_mode,
        it.name,
        it.variant_name,
        options(it.options_json),
        it.qty,
        it.void_qty,
        it.unit_price + it.options_price,
        it.order_status === 'cancelled' ? 0 : lineTotal(it),
        ORDER_STATUS_LABELS[it.order_status as OrderStatus] ?? it.order_status,
        PAY_STATUS_LABELS[it.pay_status as PayStatus] ?? it.pay_status,
        it.staff ?? '',
        [it.order_status === 'cancelled' ? it.cancel_reason : '', it.note, effectiveQty(it) < it.qty && it.order_status !== 'cancelled' ? `hủy ${it.void_qty} ly` : '']
          .filter(Boolean)
          .join(' · '),
      ]),
    },
  ];
}

async function toXlsx(sheets: Sheet[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'HOLO Cafe';
  for (const s of sheets) {
    const ws = wb.addWorksheet(s.title.slice(0, 31));
    ws.addRow(s.columns.map((c) => c.header)).font = { bold: true };
    for (const r of s.rows) ws.addRow(r);
    s.columns.forEach((c, i) => {
      const col = ws.getColumn(i + 1);
      col.width = c.width ?? (c.money ? 14 : Math.max(12, c.header.length + 2));
      if (c.money) col.numFmt = '#,##0';
    });
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function prune(dir: string): void {
  const files = fs
    .readdirSync(dir)
    .filter((f) => NAME_RE.test(f))
    .sort()
    .reverse();
  for (const f of files.slice(ORDERS_EXCEL_KEEP)) fs.rmSync(path.join(dir, f), { force: true });
}

/** Ghi file Excel của một ngày (yyyy-mm-dd, ghi đè nếu đã có). Ngày không có đơn thì không tạo file. Trả tên file hoặc null. */
export async function exportOrdersExcel(ctx: AppContext, day: string): Promise<string | null> {
  const sheets = dailyOrderSheets(ctx, day);
  if (sheets.every((s) => s.rows.length === 0)) return null;
  const name = fileName(day);
  const dir = ordersExcelDir(ctx);
  fs.writeFileSync(path.join(dir, name), await toXlsx(sheets));
  prune(dir);
  return name;
}

/** Xuất các ngày đã kết thúc chưa xuất, tối đa CATCH_UP_DAYS ngày gần nhất. Ngày hôm nay chưa xuất vì quán còn bán. */
export async function runDailyOrdersExcel(ctx: AppContext): Promise<string[]> {
  if (!ordersExcelEnabled(ctx)) return [];
  const yesterday = dayBefore(ctx, 1);
  const last = ctx.getMeta('orders_excel_last_day') ?? '';
  if (last >= yesterday) return [];
  const done: string[] = [];
  for (let back = CATCH_UP_DAYS; back >= 1; back--) {
    const day = dayBefore(ctx, back);
    if (day <= last) continue;
    const name = await exportOrdersExcel(ctx, day);
    if (name) done.push(name);
  }
  ctx.setMeta('orders_excel_last_day', yesterday);
  return done;
}

/** Kiểm tra mỗi giờ (cùng nhịp sao lưu hằng ngày). */
export function scheduleDailyOrdersExcel(ctx: AppContext, log: (msg: string, err?: unknown) => void): NodeJS.Timeout {
  const tick = () => {
    runDailyOrdersExcel(ctx).then(
      (files) => files.length && log(`orders excel: ${files.join(', ')}`),
      (e) => log('orders excel failed', e),
    );
  };
  setTimeout(tick, 90_000).unref();
  const t = setInterval(tick, 3600_000);
  t.unref();
  return t;
}

export function listOrdersExcel(ctx: AppContext): { name: string; size: number; createdAt: number }[] {
  const dir = ordersExcelDir(ctx);
  return fs
    .readdirSync(dir)
    .filter((f) => NAME_RE.test(f))
    .sort()
    .reverse()
    .map((f) => {
      const st = fs.statSync(path.join(dir, f));
      return { name: f, size: st.size, createdAt: st.mtimeMs };
    });
}

export function readOrdersExcel(ctx: AppContext, name: string): Buffer {
  if (!NAME_RE.test(name)) throw badRequest('Tên file không hợp lệ');
  const f = path.join(ordersExcelDir(ctx), name);
  if (!fs.existsSync(f)) throw notFound('File');
  return fs.readFileSync(f);
}

// SPDX-License-Identifier: GPL-3.0-or-later
// Thanh toán: xem trước hóa đơn của phiên, thu tiền (tạo hóa đơn, đóng phiên, chuyển bàn sang chờ dọn).
import type { z } from 'zod';
import type { BillDto, BillLineDto, InvoiceDto, PayInput } from '@cafe/shared';
import type { Actor, AppContext } from '../core/context.ts';
import type { Row } from '../db/database.ts';
import { badRequest, conflict, notFound } from '../core/errors.ts';
import { uuidv7 } from '../core/ids.ts';
import { effectiveQty, genCode, nextDailySeq, parseOptions } from './common.ts';
import { requirePerm } from './perm.ts';
import { shopDay } from './shop.ts';

function tableNames(ctx: AppContext, sessionId: string): string[] {
  return ctx.db.all<Row>('SELECT t.name FROM session_tables st JOIN dining_tables t ON t.id = st.table_id WHERE st.session_id = ? ORDER BY t.sort, t.name', sessionId).map((r) => r.name as string);
}

/** Gộp các món giống nhau (tên + tùy chọn + đơn giá) thành dòng hóa đơn. */
function billLines(ctx: AppContext, sessionId: string): { lines: BillLineDto[]; subtotal: number; pendingCount: number } {
  const items = ctx.db.all<Row>('SELECT * FROM order_items WHERE session_id = ? ORDER BY created_at', sessionId);
  const map = new Map<string, BillLineDto>();
  let subtotal = 0;
  let pendingCount = 0;
  for (const it of items) {
    const eff = effectiveQty(it);
    pendingCount += Math.max(0, eff - it.served_qty);
    if (eff <= 0) continue;
    const options = parseOptions(it.options_json);
    const unitPrice = it.unit_price + it.options_price;
    const key = `${it.name}|${it.options_json}|${unitPrice}`;
    let line = map.get(key);
    if (!line) {
      line = { name: it.name, options, qty: 0, unitPrice, amount: 0 };
      map.set(key, line);
    }
    line.qty += eff;
    line.amount += unitPrice * eff;
    subtotal += unitPrice * eff;
  }
  return { lines: [...map.values()], subtotal, pendingCount };
}

/** Xem trước hóa đơn (chưa thu tiền). */
export function billPreview(ctx: AppContext, actor: Actor, sessionId: string): BillDto {
  requirePerm(actor, 'payment.process');
  const s = ctx.db.get<Row>('SELECT * FROM dining_sessions WHERE id = ?', sessionId);
  if (!s) throw notFound('Phiên phục vụ');
  const { lines, subtotal, pendingCount } = billLines(ctx, sessionId);
  return { sessionId: s.id, code: s.code, tableNames: tableNames(ctx, sessionId), guests: s.guests, lines, subtotal, servedAll: pendingCount === 0, pendingCount };
}

function invoiceDto(ctx: AppContext, inv: Row): InvoiceDto {
  const { lines, subtotal } = billLines(ctx, inv.session_id);
  const payments = ctx.db.all<Row>('SELECT method, amount FROM invoice_payments WHERE invoice_id = ? ORDER BY created_at', inv.id).map((p) => ({ method: p.method as 'cash' | 'transfer' | 'card', amount: p.amount }));
  const paid = payments.reduce((n, p) => n + p.amount, 0);
  return {
    id: inv.id,
    code: inv.code,
    sessionId: inv.session_id,
    status: inv.status,
    tableNames: tableNames(ctx, inv.session_id),
    lines,
    subtotal,
    discount: inv.discount,
    total: inv.total,
    paid,
    change: Math.max(0, paid - inv.total),
    payments,
    note: inv.note,
    createdAt: inv.created_at,
    paidAt: inv.paid_at,
  };
}

export function getInvoice(ctx: AppContext, id: string): InvoiceDto {
  const inv = ctx.db.get<Row>('SELECT * FROM invoices WHERE id = ?', id);
  if (!inv) throw notFound('Hóa đơn');
  return invoiceDto(ctx, inv);
}

/**
 * Thu tiền: tạo hóa đơn, lưu các khoản thanh toán, đóng phiên và chuyển mọi bàn của phiên
 * sang trạng thái chờ dọn (BR-11). Chặn thanh toán trùng (BR-13).
 */
export function pay(ctx: AppContext, actor: Actor, i: z.infer<typeof PayInput>): InvoiceDto {
  requirePerm(actor, 'payment.process');
  if (i.discount > 0) requirePerm(actor, 'order.price');
  let invoiceId = '';
  ctx.db.tx(() => {
    const s = ctx.db.get<Row>('SELECT * FROM dining_sessions WHERE id = ?', i.sessionId);
    if (!s) throw notFound('Phiên phục vụ');
    if (s.status === 'closed') {
      // Đã thanh toán rồi (gửi lại do mất mạng): trả lại hóa đơn đã có.
      const existing = ctx.db.get<Row>("SELECT * FROM invoices WHERE session_id = ? AND status = 'paid' ORDER BY created_at DESC LIMIT 1", i.sessionId);
      if (existing) {
        invoiceId = existing.id;
        return;
      }
      throw conflict('SESSION_CLOSED', 'Phiên đã đóng');
    }
    const { subtotal } = billLines(ctx, i.sessionId);
    if (subtotal <= 0) throw badRequest('Đơn chưa có món để thanh toán');
    if (i.discount > subtotal) throw badRequest('Giảm giá vượt quá tiền món');
    const total = subtotal - i.discount;
    const paid = i.payments.reduce((n, p) => n + p.amount, 0);
    if (paid < total) throw badRequest(`Khách trả thiếu ${total - paid}đ`);
    const day = shopDay(ctx);
    const now = ctx.now();
    invoiceId = uuidv7();
    const code = genCode('HD', day, nextDailySeq(ctx, 'invoice', day));
    ctx.db.run(
      'INSERT INTO invoices(id, session_id, code, status, subtotal, discount, total, note, created_by, created_at, paid_by, paid_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      invoiceId,
      i.sessionId,
      code,
      'paid',
      subtotal,
      i.discount,
      total,
      i.note,
      actor.userId,
      now,
      actor.userId,
      now,
    );
    for (const p of i.payments) ctx.db.run('INSERT INTO invoice_payments(id, invoice_id, method, amount, created_at) VALUES (?,?,?,?,?)', uuidv7(), invoiceId, p.method, p.amount, now);
    ctx.db.run("UPDATE dining_sessions SET status = 'closed', closed_by = ?, closed_at = ?, updated_at = ? WHERE id = ?", actor.userId, now, now, i.sessionId);
    // Bàn chuyển sang chờ dọn (chưa trống cho tới khi xác nhận dọn)
    ctx.db.run('UPDATE dining_tables SET needs_cleaning = 1, updated_at = ? WHERE id IN (SELECT table_id FROM session_tables WHERE session_id = ?)', now, i.sessionId);
    ctx.audit(actor, 'invoice.pay', 'invoice', invoiceId, { total, discount: i.discount, methods: i.payments.map((p) => p.method) });
  });
  ctx.notify('tables', 'orders', 'prep');
  return getInvoice(ctx, invoiceId);
}

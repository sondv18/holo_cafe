// SPDX-License-Identifier: GPL-3.0-or-later
// Excel đơn hàng hằng ngày: tùy chọn trong Cài đặt › Dữ liệu, mặc định bật, giữ 5 bản gần nhất.
// HOLO Cafe: trang Hóa đơn (lập trong ngày) + trang Món (các ly của đơn trong ngày làm việc, kể cả đơn hủy).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import type { FastifyInstance } from 'fastify';
import { Db } from '../apps/server/src/db/database.ts';
import { AppContext } from '../apps/server/src/core/context.ts';
import { buildApp } from '../apps/server/src/http/app.ts';
import { exportOrdersExcel, ordersExcelDir, runDailyOrdersExcel } from '../apps/server/src/app/ordersExcel.ts';
import { Client, setupOwner } from './helpers.ts';

// exceljs là phụ thuộc của apps/server, nạp từ đó để đọc lại file đã xuất.
const ExcelJS = createRequire(new URL('../apps/server/package.json', import.meta.url))('exceljs') as typeof import('exceljs');
const DAY = 86_400_000;
let dir: string;
let clock: { now: number };
let ctx: AppContext;
let app: FastifyInstance;
let c: Client;
let seq = 0;
const key = () => `xl${++seq}-${Math.random().toString(36).slice(2)}`;

beforeEach(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cfxl-'));
  // 10:00 sáng 14/12/2026 theo giờ máy chạy test (quán để trống múi giờ = giờ máy)
  clock = { now: new Date(2026, 11, 14, 10, 0, 0).getTime() };
  const db = new Db(':memory:');
  db.migrate();
  ctx = new AppContext(db, { dataDir: dir, version: 'test', masterKey: randomBytes(32), now: () => clock.now });
  app = await buildApp(ctx);
  c = await setupOwner(app);
});
afterEach(async () => {
  await app.close();
  ctx.db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

/** Một đơn mang về 2 ly đã thu tiền mặt, và một đơn bị hủy, cùng ngày. */
async function sellDay() {
  const cat = await c.ok<{ id: string }>('POST', '/menu/categories', { name: 'Đồ uống' });
  const coffee = await c.ok<{ id: string }>('POST', '/menu/items', { categoryId: cat.id, name: 'Cafe sữa', price: 25000, station: 'quay_cafe' });
  const o = await c.ok<any>('POST', '/orders', { clientKey: key(), serviceMode: 'mang_ve', items: [{ itemId: coffee.id, qty: 2, note: 'ít ngọt' }] });
  const inv = await c.ok<any>('POST', '/invoices', { clientKey: key(), orderIds: [o.id], payments: [{ method: 'cash', amount: 50000, tendered: 50000 }] });
  clock.now += 3_600_000;
  const o2 = await c.ok<any>('POST', '/orders', { clientKey: key(), serviceMode: 'tai_quay', items: [{ itemId: coffee.id, qty: 1 }] });
  await c.ok('POST', `/orders/${o2.id}/cancel`, { reason: 'Khách đổi ý' });
  return { o, o2, inv };
}

describe('Excel đơn hàng hằng ngày', () => {
  it('mặc định bật; hôm nay chưa xuất, qua ngày thì xuất đúng 1 file có hóa đơn và món; chạy lại không xuất trùng', async () => {
    expect((await c.ok<any>('GET', '/orders-excel')).enabled).toBe(true);
    const { o, o2, inv } = await sellDay();
    expect(await runDailyOrdersExcel(ctx)).toEqual([]); // ngày đang bán chưa xuất
    clock.now += DAY;
    expect(await runDailyOrdersExcel(ctx)).toEqual(['DonHang_2026-12-14.xlsx']);
    expect(await runDailyOrdersExcel(ctx)).toEqual([]);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(path.join(ordersExcelDir(ctx), 'DonHang_2026-12-14.xlsx'));
    const invoices = wb.getWorksheet('Hóa đơn')!;
    expect(invoices.rowCount).toBe(2);
    expect(invoices.getRow(2).getCell(1).value).toBe(inv.code);
    expect(invoices.getRow(2).getCell(2).value).toBe('10:00 14/12/2026');
    expect(invoices.getRow(2).getCell(3).value).toBe(o.code);
    expect(invoices.getRow(2).getCell(4).value).toBe('Đã thu');
    expect(invoices.getRow(2).getCell(8).value).toBe(50000);
    expect(invoices.getRow(2).getCell(8).numFmt).toBe('#,##0');
    expect(invoices.getRow(2).getCell(9).value).toBe(50000); // tiền mặt
    const items = wb.getWorksheet('Món')!;
    expect(items.rowCount).toBe(3);
    expect(items.getRow(2).getCell(1).value).toBe(o.code);
    expect(items.getRow(2).getCell(5).value).toBe('Cafe sữa');
    expect(items.getRow(2).getCell(8).value).toBe(2);
    expect(items.getRow(2).getCell(11).value).toBe(50000);
    expect(items.getRow(2).getCell(15).value).toBe('ít ngọt');
    expect(items.getRow(3).getCell(1).value).toBe(o2.code);
    expect(items.getRow(3).getCell(12).value).toBe('Đã hủy');
    expect(items.getRow(3).getCell(11).value).toBe(0);
    expect(items.getRow(3).getCell(15).value).toBe('Khách đổi ý');
  });

  it('API liệt kê và tải về; nhân viên không có quyền; tên file lạ bị chặn', async () => {
    await sellDay();
    clock.now += DAY;
    await runDailyOrdersExcel(ctx);
    const list = await c.ok<any>('GET', '/orders-excel');
    expect(list.keep).toBe(5);
    expect(list.items.map((f: any) => f.name)).toEqual(['DonHang_2026-12-14.xlsx']);
    const dl = await c.req('GET', '/orders-excel/DonHang_2026-12-14.xlsx/download');
    expect(dl.statusCode).toBe(200);
    expect(dl.headers['content-type']).toContain('spreadsheetml');
    expect((await c.req('GET', '/orders-excel/..%2Fcf.db/download')).statusCode).toBe(422);
    await c.ok('POST', '/users', { username: 'thungan', fullName: 'Thu ngân', role: 'cashier', password: 'thungan12345' });
    const cashier = new Client(app);
    await cashier.login('thungan', 'thungan12345');
    expect((await cashier.req('GET', '/orders-excel')).statusCode).toBe(403);
    expect((await cashier.req('PUT', '/orders-excel', { enabled: false })).statusCode).toBe(403);
    expect((await cashier.req('GET', '/orders-excel/DonHang_2026-12-14.xlsx/download')).statusCode).toBe(403);
  });

  it('giữ 5 bản gần nhất, không xóa file khác', async () => {
    await sellDay();
    const d = ordersExcelDir(ctx);
    for (let i = 1; i <= 6; i++) fs.writeFileSync(path.join(d, `DonHang_2026-12-0${i}.xlsx`), 'x');
    fs.writeFileSync(path.join(d, 'ghi-chu.txt'), 'không phải file Excel đơn, không được xóa');
    expect(await exportOrdersExcel(ctx, '2026-12-14')).toBe('DonHang_2026-12-14.xlsx');
    const kept = fs.readdirSync(d).filter((f) => f.startsWith('DonHang_')).sort();
    expect(kept).toEqual(['DonHang_2026-12-03.xlsx', 'DonHang_2026-12-04.xlsx', 'DonHang_2026-12-05.xlsx', 'DonHang_2026-12-06.xlsx', 'DonHang_2026-12-14.xlsx']);
    expect(fs.existsSync(path.join(d, 'ghi-chu.txt'))).toBe(true);
  });

  it('ngày không có đơn không tạo file; tắt tùy chọn thì không xuất; máy tắt nhiều ngày chỉ bù 5 ngày', async () => {
    expect(await exportOrdersExcel(ctx, '2026-12-14')).toBeNull();
    await c.ok('PUT', '/orders-excel', { enabled: false });
    expect((await c.ok<any>('GET', '/orders-excel')).enabled).toBe(false);
    await sellDay();
    clock.now += DAY;
    expect(await runDailyOrdersExcel(ctx)).toEqual([]);
    expect(fs.readdirSync(ordersExcelDir(ctx))).toEqual([]);
    // bật lại sau 10 ngày: ngày 14 đã quá 5 ngày bù nên không xuất
    await c.ok('PUT', '/orders-excel', { enabled: true });
    clock.now += 9 * DAY;
    expect(await runDailyOrdersExcel(ctx)).toEqual([]);
    expect(ctx.getMeta('orders_excel_last_day')).toBe('2026-12-23');
  });
});

// SPDX-License-Identifier: GPL-3.0-or-later
// Luồng 3 lõi: mở bàn → gọi món → bếp làm từng phần → ra đồ → thanh toán → dọn bàn.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { KdsDto, OrderDto, TableMapDto } from '../packages/shared/src/index.ts';
import { makeApp, setupOwner, type Client } from './helpers.ts';

let app: FastifyInstance;
let c: Client;
let tableId: string;
let comId: string; // cơm rang (cần chế biến)
let beerId: string; // bia (không chế biến)

beforeEach(async () => {
  ({ app } = await makeApp());
  c = await setupOwner(app);
  const area = await c.ok<{ id: string }>('POST', '/areas', { name: 'Tầng 1' });
  const table = await c.ok<{ id: string }>('POST', '/tables', { areaId: area.id, name: 'Bàn 01', capacity: 4 });
  tableId = table.id;
  const cat = await c.ok<{ id: string }>('POST', '/menu/categories', { name: 'Món chính' });
  const com = await c.ok<{ id: string }>('POST', '/menu/items', { categoryId: cat.id, name: 'Cơm rang', price: 65000, station: 'bep' });
  const beer = await c.ok<{ id: string }>('POST', '/menu/items', { categoryId: cat.id, name: 'Bia lon', price: 20000, noCook: true });
  comId = com.id;
  beerId = beer.id;
});
afterEach(() => app.close());

async function openOrder(): Promise<OrderDto> {
  return c.ok<OrderDto>('POST', '/sessions', { tableId, guests: 3 });
}

describe('lõi nghiệp vụ quán ăn', () => {
  it('mở bàn rồi gọi món: món cần chế biến vào bếp, bia (không chế biến) sẵn sàng ra ngay', async () => {
    const o = await openOrder();
    await c.ok('POST', '/orders/items', {
      sessionId: o.sessionId,
      clientKey: 'k1',
      items: [
        { itemId: comId, qty: 2, note: 'ít dầu', options: [] },
        { itemId: beerId, qty: 4, options: [] },
      ],
    });
    const kds = await c.ok<KdsDto>('GET', '/kitchen');
    // chỉ cơm rang cần làm, bia không vào bếp
    expect(kds.totalPending).toBe(2);
    expect(kds.dishes).toHaveLength(1);
    expect(kds.dishes[0]!.name).toBe('Cơm rang');
    // bia đã sẵn sàng mang ra
    const serving = await c.ok<{ name: string; readyQty: number }[]>('GET', '/serving');
    expect(serving.find((s) => s.name === 'Bia lon')?.readyQty).toBe(4);
  });

  it('gửi lại cùng clientKey không tạo đợt trùng (chống mất mạng, BR-03/BR-10)', async () => {
    const o = await openOrder();
    const body = { sessionId: o.sessionId, clientKey: 'dup', items: [{ itemId: comId, qty: 1, options: [] }] };
    await c.ok('POST', '/orders/items', body);
    const again = await c.ok<OrderDto>('POST', '/orders/items', body);
    expect(again.rounds).toBe(1);
    expect(again.items).toHaveLength(1);
  });

  it('bếp làm từng phần: không vượt số đã gọi (KDS-05), ra đồ theo số đã xong', async () => {
    const o = await openOrder();
    const ord = await c.ok<OrderDto>('POST', '/orders/items', { sessionId: o.sessionId, clientKey: 'k', items: [{ itemId: comId, qty: 3, options: [] }] });
    const itemId = ord.items[0]!.id;
    await c.ok('POST', '/kitchen/done', { orderItemId: itemId, qty: 2 });
    const over = await c.req('POST', '/kitchen/done', { orderItemId: itemId, qty: 2 });
    expect(over.statusCode).toBe(422); // chỉ còn 1 suất phải làm
    await c.ok('POST', '/serving/serve', { orderItemId: itemId, qty: 2 });
    const o2 = await c.ok<OrderDto>('GET', `/sessions/${o.sessionId}`);
    expect(o2.items[0]!.doneQty).toBe(2);
    expect(o2.items[0]!.servedQty).toBe(2);
    expect(o2.items[0]!.status).toBe('cooking'); // còn 1 suất chưa làm
  });

  it('KDS theo món gộp số lượng nhiều bàn nhưng vẫn giữ thông tin từng bàn', async () => {
    const o1 = await openOrder();
    const area = await c.ok<{ id: string }>('POST', '/areas', { name: 'Tầng 2' });
    const t2 = await c.ok<{ id: string }>('POST', '/tables', { areaId: area.id, name: 'Bàn 02' });
    const o2 = await c.ok<OrderDto>('POST', '/sessions', { tableId: t2.id, guests: 2 });
    await c.ok('POST', '/orders/items', { sessionId: o1.sessionId, clientKey: 'a', items: [{ itemId: comId, qty: 2, options: [] }] });
    await c.ok('POST', '/orders/items', { sessionId: o2.sessionId, clientKey: 'b', items: [{ itemId: comId, qty: 3, options: [] }] });
    const kds = await c.ok<KdsDto>('GET', '/kitchen');
    const dish = kds.dishes.find((d) => d.name === 'Cơm rang')!;
    expect(dish.totalPending).toBe(5);
    expect(dish.tables).toHaveLength(2);
    expect(dish.tables.reduce((n, x) => n + x.pending, 0)).toBe(5);
  });

  it('thanh toán: đóng phiên, bàn chuyển chờ dọn rồi về trống sau khi dọn (BR-11)', async () => {
    const o = await openOrder();
    await c.ok('POST', '/orders/items', { sessionId: o.sessionId, clientKey: 'k', items: [{ itemId: beerId, qty: 2, options: [] }] });
    const bill = await c.ok<{ subtotal: number }>('GET', `/sessions/${o.sessionId}/bill`);
    expect(bill.subtotal).toBe(40000);
    const inv = await c.ok<{ total: number; change: number }>('POST', '/pay', { sessionId: o.sessionId, clientKey: 'p1', discount: 0, payments: [{ method: 'cash', amount: 50000 }] });
    expect(inv.total).toBe(40000);
    expect(inv.change).toBe(10000);
    // bàn đang chờ dọn
    let map = await c.ok<TableMapDto>('GET', '/map');
    expect(map.areas[0]!.tables.find((t2) => t2.id === tableId)!.status).toBe('cleaning');
    // không mở bàn mới khi chưa dọn
    const openAgain = await c.req('POST', '/sessions', { tableId, guests: 1 });
    expect(openAgain.statusCode).toBe(409);
    // dọn xong → trống
    await c.ok('POST', `/tables/${tableId}/clean`);
    map = await c.ok<TableMapDto>('GET', '/map');
    expect(map.areas[0]!.tables.find((t2) => t2.id === tableId)!.status).toBe('free');
  });

  it('trả thiếu tiền thì không thanh toán được', async () => {
    const o = await openOrder();
    await c.ok('POST', '/orders/items', { sessionId: o.sessionId, clientKey: 'k', items: [{ itemId: beerId, qty: 2, options: [] }] });
    const r = await c.req('POST', '/pay', { sessionId: o.sessionId, clientKey: 'p', discount: 0, payments: [{ method: 'cash', amount: 10000 }] });
    expect(r.statusCode).toBe(422);
  });

  it('một bàn chỉ một phiên đang mở (BR-01)', async () => {
    await openOrder();
    const r = await c.req('POST', '/sessions', { tableId, guests: 2 });
    expect(r.statusCode).toBe(409);
  });
});

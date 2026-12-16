// SPDX-License-Identifier: GPL-3.0-or-later
// Lõi 1 — quản lý bàn: khu vực, bàn, sơ đồ bàn và vòng đời phiên phục vụ
// (mở bàn, chuyển bàn, ghép bàn, khóa bàn, dọn bàn).
import type { z } from 'zod';
import type { AreaDto, AreaInput, MapAreaDto, OrderDto, TableDto, TableInput, TableLockInput, TableMapDto, TableStatus } from '@cafe/shared';
import type { Actor, AppContext } from '../core/context.ts';
import type { Row } from '../db/database.ts';
import { badRequest, conflict, notFound } from '../core/errors.ts';
import { uuidv7 } from '../core/ids.ts';
import { requirePerm } from './perm.ts';
import { shopDay } from './shop.ts';
import { genCode, nextDailySeq, openSessionIdForTable, pendingQty, sessionSubtotal } from './common.ts';
import { getOrder } from './orders.ts';

const areaDto = (r: Row): AreaDto => ({ id: r.id, name: r.name, sort: r.sort, active: !!r.active });
const tableDto = (r: Row): TableDto => ({
  id: r.id,
  areaId: r.area_id,
  name: r.name,
  capacity: r.capacity,
  sort: r.sort,
  active: !!r.active,
  locked: !!r.locked,
  needsCleaning: !!r.needs_cleaning,
});

// ---------- khu vực
export function listAreas(ctx: AppContext): AreaDto[] {
  return ctx.db.all<Row>('SELECT * FROM areas ORDER BY active DESC, sort, name COLLATE NOCASE').map(areaDto);
}

export function saveArea(ctx: AppContext, actor: Actor, id: string | null, i: z.infer<typeof AreaInput>): AreaDto {
  requirePerm(actor, 'venue.manage');
  const now = ctx.now();
  const aid = id ?? uuidv7();
  ctx.db.tx(() => {
    if (id) {
      const r = ctx.db.run('UPDATE areas SET name=?, sort=?, active=?, updated_at=? WHERE id=?', i.name, i.sort, i.active, now, id);
      if (!r.changes) throw notFound('Khu vực');
    } else {
      ctx.db.run('INSERT INTO areas(id, name, sort, active, created_at, updated_at) VALUES (?,?,?,?,?,?)', aid, i.name, i.sort, i.active, now, now);
    }
    ctx.audit(actor, id ? 'area.update' : 'area.create', 'area', aid, i);
  });
  ctx.notify('tables');
  return areaDto(ctx.db.get<Row>('SELECT * FROM areas WHERE id = ?', aid)!);
}

// ---------- bàn
export function listTables(ctx: AppContext): TableDto[] {
  return ctx.db.all<Row>('SELECT * FROM dining_tables ORDER BY active DESC, sort, name COLLATE NOCASE').map(tableDto);
}

export function saveTable(ctx: AppContext, actor: Actor, id: string | null, i: z.infer<typeof TableInput>): TableDto {
  requirePerm(actor, 'venue.manage');
  if (!ctx.db.get('SELECT 1 FROM areas WHERE id = ?', i.areaId)) throw badRequest('Khu vực không tồn tại');
  const now = ctx.now();
  const tid = id ?? uuidv7();
  ctx.db.tx(() => {
    if (id) {
      const r = ctx.db.run('UPDATE dining_tables SET area_id=?, name=?, capacity=?, sort=?, active=?, updated_at=? WHERE id=?', i.areaId, i.name, i.capacity, i.sort, i.active, now, id);
      if (!r.changes) throw notFound('Bàn');
    } else {
      ctx.db.run(
        'INSERT INTO dining_tables(id, area_id, name, capacity, sort, active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)',
        tid,
        i.areaId,
        i.name,
        i.capacity,
        i.sort,
        i.active,
        now,
        now,
      );
    }
    ctx.audit(actor, id ? 'table.update' : 'table.create', 'table', tid, i);
  });
  ctx.notify('tables');
  return tableDto(ctx.db.get<Row>('SELECT * FROM dining_tables WHERE id = ?', tid)!);
}

/** Tạm khóa / mở khóa bàn (sửa chữa, ngừng phục vụ). Không khóa bàn đang có khách. */
export function setLock(ctx: AppContext, actor: Actor, id: string, i: z.infer<typeof TableLockInput>): TableDto {
  requirePerm(actor, 'venue.manage');
  const t = ctx.db.get<Row>('SELECT * FROM dining_tables WHERE id = ?', id);
  if (!t) throw notFound('Bàn');
  if (i.locked && openSessionIdForTable(ctx, id)) throw conflict('TABLE_BUSY', 'Bàn đang có khách, không khóa được');
  ctx.db.tx(() => {
    ctx.db.run('UPDATE dining_tables SET locked=?, updated_at=? WHERE id=?', i.locked, ctx.now(), id);
    ctx.audit(actor, 'table.lock', 'table', id, i);
  });
  ctx.notify('tables');
  return tableDto(ctx.db.get<Row>('SELECT * FROM dining_tables WHERE id = ?', id)!);
}

function statusOf(ctx: AppContext, t: Row, sessionByTable: Map<string, Row>): TableStatus {
  const s = sessionByTable.get(t.id);
  if (s) return s.status === 'paying' ? 'bill' : 'serving';
  if (t.needs_cleaning) return 'cleaning';
  if (t.locked) return 'locked';
  return 'free';
}

/** Sơ đồ bàn theo khu vực, kèm trạng thái và tạm tính của phiên đang mở. */
export function tableMap(ctx: AppContext): TableMapDto {
  const areas = ctx.db.all<Row>('SELECT * FROM areas WHERE active = 1 ORDER BY sort, name COLLATE NOCASE');
  const tables = ctx.db.all<Row>('SELECT * FROM dining_tables WHERE active = 1 ORDER BY sort, name COLLATE NOCASE');
  const links = ctx.db.all<Row>(
    `SELECT st.table_id, s.id AS session_id, s.status, s.guests, s.opened_at
     FROM session_tables st JOIN dining_sessions s ON s.id = st.session_id WHERE s.status IN ('open','paying')`,
  );
  const sessionByTable = new Map<string, Row>();
  for (const l of links) sessionByTable.set(l.table_id, l);
  const subtotalCache = new Map<string, number>();
  const pendingCache = new Map<string, number>();
  const result: MapAreaDto[] = areas.map((a) => ({
    id: a.id,
    name: a.name,
    tables: tables
      .filter((t) => t.area_id === a.id)
      .map((t) => {
        const s = sessionByTable.get(t.id);
        let total = 0;
        let pending = 0;
        if (s) {
          if (!subtotalCache.has(s.session_id)) {
            subtotalCache.set(s.session_id, sessionSubtotal(ctx, s.session_id));
            const items = ctx.db.all<Row>('SELECT qty, void_qty, done_qty FROM order_items WHERE session_id = ?', s.session_id);
            pendingCache.set(s.session_id, items.reduce((n, it) => n + pendingQty(it), 0));
          }
          total = subtotalCache.get(s.session_id)!;
          pending = pendingCache.get(s.session_id)!;
        }
        return {
          id: t.id,
          name: t.name,
          capacity: t.capacity,
          status: statusOf(ctx, t, sessionByTable),
          sessionId: s?.session_id ?? null,
          guests: s?.guests ?? 0,
          openedAt: s?.opened_at ?? null,
          total,
          pending,
        };
      }),
  }));
  return { areas: result };
}

function assertTableFree(ctx: AppContext, tableId: string): Row {
  const t = ctx.db.get<Row>('SELECT * FROM dining_tables WHERE id = ?', tableId);
  if (!t || !t.active) throw notFound('Bàn');
  if (t.locked) throw conflict('TABLE_LOCKED', 'Bàn đang tạm khóa');
  if (t.needs_cleaning) throw conflict('TABLE_DIRTY', 'Bàn chưa dọn, cần xác nhận dọn trước');
  if (openSessionIdForTable(ctx, tableId)) throw conflict('TABLE_BUSY', 'Bàn đang có khách');
  return t;
}

/** Mở bàn: tạo phiên phục vụ trên một bàn trống (BR-01: một bàn chỉ một phiên). */
export function openSession(ctx: AppContext, actor: Actor, tableId: string, guests: number): OrderDto {
  requirePerm(actor, 'table.manage');
  const day = shopDay(ctx);
  const now = ctx.now();
  let sid = '';
  ctx.db.tx(() => {
    assertTableFree(ctx, tableId);
    sid = uuidv7();
    const code = genCode('DS', day, nextDailySeq(ctx, 'session', day));
    ctx.db.run(
      'INSERT INTO dining_sessions(id, code, status, guests, opened_by, opened_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)',
      sid,
      code,
      'open',
      guests,
      actor.userId,
      now,
      now,
      now,
    );
    ctx.db.run('INSERT INTO session_tables(session_id, table_id) VALUES (?,?)', sid, tableId);
    ctx.audit(actor, 'session.open', 'session', sid, { tableId, guests });
  });
  ctx.notify('tables', 'orders');
  return getOrder(ctx, sid);
}

/** Chuyển phiên sang một bàn trống khác, giữ nguyên món và lịch sử (BR-05). */
export function moveSession(ctx: AppContext, actor: Actor, sessionId: string, tableId: string): OrderDto {
  requirePerm(actor, 'table.manage');
  ctx.db.tx(() => {
    const s = ctx.db.get<Row>("SELECT * FROM dining_sessions WHERE id = ? AND status IN ('open','paying')", sessionId);
    if (!s) throw notFound('Phiên phục vụ');
    assertTableFree(ctx, tableId);
    ctx.db.run('DELETE FROM session_tables WHERE session_id = ?', sessionId);
    ctx.db.run('INSERT INTO session_tables(session_id, table_id) VALUES (?,?)', sessionId, tableId);
    ctx.db.run('UPDATE dining_sessions SET updated_at = ? WHERE id = ?', ctx.now(), sessionId);
    ctx.audit(actor, 'session.move', 'session', sessionId, { tableId });
  });
  ctx.notify('tables', 'orders');
  return getOrder(ctx, sessionId);
}

/** Ghép thêm một bàn trống vào phiên (nhóm khách ngồi nhiều bàn, dùng chung đơn) (BR-06). */
export function mergeTable(ctx: AppContext, actor: Actor, sessionId: string, tableId: string): OrderDto {
  requirePerm(actor, 'table.manage');
  ctx.db.tx(() => {
    const s = ctx.db.get<Row>("SELECT * FROM dining_sessions WHERE id = ? AND status IN ('open','paying')", sessionId);
    if (!s) throw notFound('Phiên phục vụ');
    assertTableFree(ctx, tableId);
    ctx.db.run('INSERT OR IGNORE INTO session_tables(session_id, table_id) VALUES (?,?)', sessionId, tableId);
    ctx.db.run('UPDATE dining_sessions SET updated_at = ? WHERE id = ?', ctx.now(), sessionId);
    ctx.audit(actor, 'session.merge', 'session', sessionId, { tableId });
  });
  ctx.notify('tables', 'orders');
  return getOrder(ctx, sessionId);
}

/** Xác nhận dọn bàn xong: bàn trở về trạng thái trống (BR-11/BR-12). */
export function cleanTable(ctx: AppContext, actor: Actor, tableId: string): TableDto {
  requirePerm(actor, 'clean.confirm');
  const t = ctx.db.get<Row>('SELECT * FROM dining_tables WHERE id = ?', tableId);
  if (!t) throw notFound('Bàn');
  if (openSessionIdForTable(ctx, tableId)) throw conflict('TABLE_BUSY', 'Bàn đang có khách, chưa dọn được');
  ctx.db.tx(() => {
    ctx.db.run('UPDATE dining_tables SET needs_cleaning = 0, updated_at = ? WHERE id = ?', ctx.now(), tableId);
    ctx.audit(actor, 'table.clean', 'table', tableId, null);
  });
  ctx.notify('tables');
  return tableDto(ctx.db.get<Row>('SELECT * FROM dining_tables WHERE id = ?', tableId)!);
}

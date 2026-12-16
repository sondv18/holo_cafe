// SPDX-License-Identifier: GPL-3.0-or-later
// Dữ liệu mẫu để dùng thử: khu vực, bàn, nhóm món, món có size, nhóm tùy chọn đường / đá / topping.
// Chỉ tạo khi thực đơn còn trống. Không tạo tài khoản đăng nhập (không có mật khẩu mặc định).
import type { Actor, AppContext } from '../core/context.ts';
import type { Row } from '../db/database.ts';
import { conflict } from '../core/errors.ts';
import { uuidv7 } from '../core/ids.ts';
import { requirePerm } from './perm.ts';

export function seedDemo(ctx: AppContext, actor: Actor): { ok: true; items: number } {
  requirePerm(actor, 'settings.manage');
  let count = 0;
  ctx.db.tx(() => {
    if ((ctx.db.get<Row>('SELECT COUNT(*) AS n FROM menu_items')!.n as number) > 0) throw conflict('MENU_NOT_EMPTY', 'Thực đơn đã có dữ liệu, không tạo dữ liệu mẫu');
    const now = ctx.now();
    // Khu vực & bàn (bỏ qua nếu đã có)
    if (!ctx.db.get('SELECT 1 FROM areas')) {
      const areas: [string, string[]][] = [
        ['Tầng 1', ['Bàn 01', 'Bàn 02', 'Bàn 03', 'Bàn 04', 'Bàn 05', 'Bàn 06']],
        ['Sân vườn', ['Bàn 07', 'Bàn 08', 'Bàn 09', 'Bàn 10']],
      ];
      areas.forEach(([name, tables], ai) => {
        const aid = uuidv7();
        ctx.db.run('INSERT INTO areas(id, name, sort, active, created_at, updated_at) VALUES (?,?,?,1,?,?)', aid, name, ai, now, now);
        tables.forEach((t, ti) => ctx.db.run('INSERT INTO dining_tables(id, area_id, name, capacity, sort, active, created_at, updated_at) VALUES (?,?,?,?,?,1,?,?)', uuidv7(), aid, t, 4, ai * 100 + ti, now, now));
      });
    }
    // Nhóm tùy chọn dùng chung
    const group = (name: string, type: 'single' | 'multi', required: boolean, max: number, opts: [string, number][], sort: number) => {
      const gid = uuidv7();
      ctx.db.run('INSERT INTO option_groups(id, name, select_type, required, min_select, max_select, sort, active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,1,?,?)', gid, name, type, required ? 1 : 0, required ? 1 : 0, max, sort, now, now);
      opts.forEach(([n, d], i) => ctx.db.run('INSERT INTO options(id, group_id, name, price_delta, sort, available) VALUES (?,?,?,?,?,1)', uuidv7(), gid, n, d, i));
      return gid;
    };
    const sugar = group('Đường', 'single', true, 1, [['0%', 0], ['30%', 0], ['50%', 0], ['70%', 0], ['100%', 0]], 0);
    const ice = group('Đá', 'single', true, 1, [['Không đá', 0], ['Ít đá', 0], ['Bình thường', 0], ['Nhiều đá', 0]], 1);
    const topping = group('Topping', 'multi', false, 3, [['Trân châu đen', 5000], ['Trân châu trắng', 7000], ['Thạch phô mai', 8000], ['Kem cheese', 10000]], 2);
    const milk = group('Sữa', 'single', false, 1, [['Sữa đặc', 0], ['Sữa tươi', 0], ['Sữa yến mạch', 10000]], 3);
    // Nhóm món & món
    const cats: Record<string, string> = {};
    ['Cafe', 'Trà sữa', 'Trà trái cây', 'Nước ép & sinh tố', 'Bánh & đồ ăn nhẹ'].forEach((c, i) => {
      cats[c] = uuidv7();
      ctx.db.run('INSERT INTO menu_categories(id, name, sort, active, created_at, updated_at) VALUES (?,?,?,1,?,?)', cats[c], c, i, now, now);
    });
    const item = (cat: string, name: string, station: string, price: number, sizes: [string, number][], groups: string[], noPrep = false, unit = 'ly') => {
      const id = uuidv7();
      ctx.db.run(
        'INSERT INTO menu_items(id, category_id, name, unit, price, station, no_cook, available, prep_minutes, sort, active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,1,?,?,1,?,?)',
        id,
        cats[cat]!,
        name,
        unit,
        price,
        station,
        noPrep ? 1 : 0,
        noPrep ? 0 : 3,
        count,
        now,
        now,
      );
      sizes.forEach(([n, p], i) => ctx.db.run('INSERT INTO product_variants(id, item_id, name, price, sort) VALUES (?,?,?,?,?)', uuidv7(), id, n, p, i));
      groups.forEach((g, i) => ctx.db.run('INSERT INTO product_option_groups(item_id, group_id, sort) VALUES (?,?,?)', id, g, i));
      count++;
    };
    item('Cafe', 'Cafe đen', 'quay_cafe', 20000, [['Nóng', 20000], ['Đá', 22000]], [sugar]);
    item('Cafe', 'Cafe sữa', 'quay_cafe', 25000, [['Nóng', 25000], ['Đá', 27000]], [sugar, milk]);
    item('Cafe', 'Bạc xỉu', 'quay_cafe', 32000, [['M', 32000], ['L', 38000]], [sugar, ice]);
    item('Cafe', 'Cold brew', 'quay_cafe', 39000, [], [ice]);
    item('Trà sữa', 'Trà sữa trân châu', 'quay_tra', 35000, [['M', 35000], ['L', 42000]], [sugar, ice, topping]);
    item('Trà sữa', 'Trà sữa matcha', 'quay_tra', 39000, [['M', 39000], ['L', 46000]], [sugar, ice, topping]);
    item('Trà sữa', 'Hồng trà kem cheese', 'quay_tra', 42000, [['M', 42000], ['L', 49000]], [sugar, ice, topping]);
    item('Trà trái cây', 'Trà đào cam sả', 'quay_tra', 39000, [['M', 39000], ['L', 45000]], [sugar, ice]);
    item('Trà trái cây', 'Trà vải', 'quay_tra', 35000, [['M', 35000], ['L', 41000]], [sugar, ice]);
    item('Nước ép & sinh tố', 'Nước cam', 'quay_nuocep', 35000, [], [sugar, ice]);
    item('Nước ép & sinh tố', 'Sinh tố bơ', 'quay_nuocep', 45000, [], [sugar]);
    item('Bánh & đồ ăn nhẹ', 'Bánh croissant', 'quay_giao', 25000, [], [], true, 'cái');
    item('Bánh & đồ ăn nhẹ', 'Bánh mì que', 'bep', 15000, [], []);
    item('Bánh & đồ ăn nhẹ', 'Nước suối', 'quay_giao', 10000, [], [], true, 'chai');
    ctx.audit(actor, 'demo.seed', null, null, { items: count });
  });
  ctx.notify('menu', 'tables');
  return { ok: true, items: count };
}

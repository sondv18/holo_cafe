// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { countWords, normalizeSearch, permissionsOf, roleCan, translate } from './index.ts';

describe('shared', () => {
  it('chuẩn hóa tìm kiếm và đếm chữ tiếng Việt', () => {
    expect(normalizeSearch('  Đường  Phố Hà Nội ')).toBe('duong pho ha noi');
    expect(countWords('Cắt tóc nam, gội đầu')).toBe(5);
  });

  it('quyền theo vai trò (đặc tả mục Phân quyền)', () => {
    expect(roleCan('owner', 'settings.manage')).toBe(true);
    expect(roleCan('manager', 'order.void')).toBe(true);
    expect(roleCan('manager', 'settings.manage')).toBe(false);
    expect(roleCan('cashier', 'payment.process')).toBe(true);
    expect(roleCan('cashier', 'order.void')).toBe(false);
    expect(roleCan('waiter', 'prep.update')).toBe(false);
    expect(roleCan('barista', 'prep.update')).toBe(true);
    expect(permissionsOf('busser')).toEqual(['table.view', 'clean.confirm']);
  });

  it('dịch câu có tham số', () => {
    expect(translate('vi', 'Xin chào {name}', { name: 'An' })).toBe('Xin chào An');
  });
});

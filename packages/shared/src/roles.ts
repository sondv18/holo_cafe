// SPDX-License-Identifier: GPL-3.0-or-later
// Vai trò và quyền trong quán cafe (docs/02-dac-ta.md mục Phân quyền).

export type SystemRole = 'owner' | 'manager' | 'cashier' | 'waiter' | 'barista' | 'busser';
export const SYSTEM_ROLES: SystemRole[] = ['owner', 'manager', 'cashier', 'waiter', 'barista', 'busser'];

export const ROLE_LABELS: Record<SystemRole, string> = {
  owner: 'Chủ quán',
  manager: 'Quản lý',
  cashier: 'Thu ngân',
  waiter: 'Phục vụ',
  barista: 'Barista',
  busser: 'Dọn bàn',
};

/** Quyền trong quán cafe. Giao diện ẩn/hiện theo quyền; máy chủ luôn kiểm lại. */
export type Permission =
  | 'table.view' // xem sơ đồ bàn
  | 'table.manage' // mở bàn, chuyển/ghép bàn, khóa bàn
  | 'order.create' // gọi món, gửi quầy pha chế
  | 'order.edit' // sửa số lượng, gọi thêm, hủy ly chưa pha chế
  | 'order.void' // hủy ly đã/đang pha chế (cần quyền)
  | 'order.price' // giảm giá, sửa giá trên hóa đơn
  | 'prep.view' // màn quầy pha chế (BDS)
  | 'prep.update' // đánh dấu pha chế / hoàn thành
  | 'serve.confirm' // xác nhận đã giao đồ cho khách / ra bàn
  | 'label.print' // in / in lại tem cốc
  | 'payment.process' // thanh toán, in hóa đơn
  | 'payment.refund' // hoàn tiền đơn đã thanh toán
  | 'clean.confirm' // xác nhận dọn bàn xong
  | 'report.view' // báo cáo
  | 'menu.manage' // thực đơn, nhóm món, size, tùy chọn, giá, còn/hết
  | 'venue.manage' // khu vực, bàn
  | 'settings.manage' // cài đặt quán
  | 'users.manage' // tài khoản đăng nhập
  | 'shift.manage' // mở / đóng ca, đối soát tiền
  | 'audit.view'; // lịch sử sửa / hủy / giảm giá / hoàn tiền

const MATRIX: Record<SystemRole, Permission[]> = {
  owner: [
    'table.view',
    'table.manage',
    'order.create',
    'order.edit',
    'order.void',
    'order.price',
    'prep.view',
    'prep.update',
    'serve.confirm',
    'label.print',
    'payment.process',
    'payment.refund',
    'clean.confirm',
    'report.view',
    'menu.manage',
    'venue.manage',
    'settings.manage',
    'users.manage',
    'shift.manage',
    'audit.view',
  ],
  manager: [
    'table.view',
    'table.manage',
    'order.create',
    'order.edit',
    'order.void',
    'order.price',
    'prep.view',
    'prep.update',
    'serve.confirm',
    'label.print',
    'payment.process',
    'payment.refund',
    'clean.confirm',
    'report.view',
    'menu.manage',
    'venue.manage',
    'shift.manage',
    'audit.view',
  ],
  cashier: [
    'table.view',
    'table.manage',
    'order.create',
    'order.edit',
    'order.price',
    'serve.confirm',
    'label.print',
    'payment.process',
    'clean.confirm',
    'shift.manage',
  ],
  waiter: ['table.view', 'table.manage', 'order.create', 'order.edit', 'serve.confirm', 'label.print', 'clean.confirm'],
  barista: ['prep.view', 'prep.update', 'serve.confirm', 'label.print'],
  busser: ['table.view', 'clean.confirm'],
};

export function roleCan(role: SystemRole, p: Permission): boolean {
  return MATRIX[role]?.includes(p) ?? false;
}

export function permissionsOf(role: SystemRole): Permission[] {
  return [...(MATRIX[role] ?? [])];
}

export const isOwner = (r: SystemRole) => r === 'owner';

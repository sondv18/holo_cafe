// SPDX-License-Identifier: GPL-3.0-or-later
// Schema dữ liệu vào (Zod) và DTO trả về cho nghiệp vụ quán cafe: khu vực, bàn, thực đơn,
// phiên phục vụ, gọi món, quầy pha chế (BDS), ra đồ, thanh toán. Tiền là số nguyên đồng.
import { z } from 'zod';

const str = (max: number) => z.string().trim().max(max);
const money = z.coerce.number().int().min(0).max(1_000_000_000);
const qty = z.coerce.number().int().min(1).max(999);

// ---------- trạm pha chế (phân luồng theo sản phẩm) — mã tự do, mặc định 'quay_cafe'
export const STATIONS = ['quay_cafe', 'quay_tra', 'quay_nuocep', 'bep', 'quay_giao'] as const;
export const STATION_LABELS: Record<string, string> = {
  quay_cafe: 'Quầy cafe',
  quay_tra: 'Quầy trà',
  quay_nuocep: 'Quầy nước ép',
  bep: 'Bếp',
  quay_giao: 'Quầy giao',
};

// ---------- khu vực
export const AreaInput = z.object({ name: str(80).min(1, 'Nhập tên khu vực'), sort: z.coerce.number().int().default(0), active: z.boolean().default(true) });
export interface AreaDto {
  id: string;
  name: string;
  sort: number;
  active: boolean;
}

// ---------- bàn
export const TableInput = z.object({
  areaId: str(64).min(1, 'Chọn khu vực'),
  name: str(40).min(1, 'Nhập tên bàn'),
  capacity: z.coerce.number().int().min(1).max(100).default(4),
  sort: z.coerce.number().int().default(0),
  active: z.boolean().default(true),
});
export const TableLockInput = z.object({ locked: z.boolean() });
export interface TableDto {
  id: string;
  areaId: string;
  name: string;
  capacity: number;
  sort: number;
  active: boolean;
  locked: boolean;
  needsCleaning: boolean;
}

// ---------- thực đơn
export const CategoryInput = z.object({ name: str(80).min(1, 'Nhập tên nhóm'), sort: z.coerce.number().int().default(0), active: z.boolean().default(true) });
export interface CategoryDto {
  id: string;
  name: string;
  sort: number;
  active: boolean;
}

export const MenuOptionInput = z.object({ groupName: str(40).default(''), name: str(60).min(1), priceDelta: z.coerce.number().int().min(-1_000_000).max(1_000_000).default(0), sort: z.coerce.number().int().default(0) });
export const MenuItemInput = z.object({
  categoryId: str(64).min(1, 'Chọn nhóm món'),
  name: str(120).min(1, 'Nhập tên món'),
  unit: str(20).default(''),
  price: money,
  station: str(20).default('bep'),
  noCook: z.boolean().default(false),
  available: z.boolean().default(true),
  prepMinutes: z.coerce.number().int().min(0).max(600).default(0),
  imageUrl: str(500).default(''),
  note: str(300).default(''),
  sort: z.coerce.number().int().default(0),
  active: z.boolean().default(true),
  options: z.array(MenuOptionInput).max(50).default([]),
});
export const AvailabilityInput = z.object({ available: z.boolean() });
export interface MenuOptionDto {
  id: string;
  groupName: string;
  name: string;
  priceDelta: number;
  sort: number;
}
export interface MenuItemDto {
  id: string;
  categoryId: string;
  name: string;
  unit: string;
  price: number;
  station: string;
  noCook: boolean;
  available: boolean;
  prepMinutes: number;
  imageUrl: string;
  note: string;
  sort: number;
  active: boolean;
  options: MenuOptionDto[];
}

// ---------- sơ đồ bàn (table map)
export type TableStatus = 'free' | 'serving' | 'bill' | 'cleaning' | 'locked';
export interface MapTableDto {
  id: string;
  name: string;
  capacity: number;
  status: TableStatus;
  sessionId: string | null;
  guests: number;
  openedAt: number | null;
  total: number; // tạm tính của phiên (đồng)
  pending: number; // số món chưa ra (đang chờ bếp/đang làm)
}
export interface MapAreaDto {
  id: string;
  name: string;
  tables: MapTableDto[];
}
export interface TableMapDto {
  areas: MapAreaDto[];
}

// ---------- phiên phục vụ + gọi món
export const OpenSessionInput = z.object({ tableId: str(64).min(1), guests: z.coerce.number().int().min(0).max(1000).default(0) });
export const SelectedOptionInput = z.object({ name: str(60).min(1), priceDelta: z.coerce.number().int().min(-1_000_000).max(1_000_000).default(0) });
export const AddItemsInput = z.object({
  sessionId: str(64).min(1),
  clientKey: str(64).min(1),
  items: z
    .array(
      z.object({
        itemId: str(64).min(1),
        qty,
        note: str(200).default(''),
        options: z.array(SelectedOptionInput).max(20).default([]),
      }),
    )
    .min(1, 'Chưa chọn món'),
});
export const EditItemInput = z.object({ qty: z.coerce.number().int().min(0).max(999).optional(), note: str(200).optional() });
export const VoidItemInput = z.object({ qty, reason: str(200).default('') });
export const MoveSessionInput = z.object({ tableId: str(64).min(1) }); // chuyển phiên sang bàn trống khác
export const MergeTableInput = z.object({ tableId: str(64).min(1) }); // ghép thêm bàn vào phiên

export type OrderItemStatus = 'void' | 'served' | 'ready' | 'cooking' | 'queued';
export interface SelectedOptionDto {
  name: string;
  priceDelta: number;
}
export interface OrderItemDto {
  id: string;
  roundNo: number;
  itemId: string;
  name: string;
  unitPrice: number;
  options: SelectedOptionDto[];
  optionsPrice: number;
  qty: number;
  note: string;
  station: string;
  noCook: boolean;
  doneQty: number;
  servedQty: number;
  voidQty: number;
  status: OrderItemStatus;
  lineTotal: number; // (unitPrice+optionsPrice) * (qty - voidQty)
  createdAt: number;
}
export interface OrderDto {
  sessionId: string;
  code: string;
  status: 'open' | 'paying' | 'closed';
  guests: number;
  note: string;
  tables: { id: string; name: string }[];
  openedAt: number;
  rounds: number;
  items: OrderItemDto[];
  subtotal: number;
}

// ---------- bếp (KDS)
export type KdsView = 'dish' | 'table';
export interface KdsTableRef {
  sessionId: string;
  orderItemId: string;
  tableName: string;
  pending: number;
  note: string;
}
export interface KdsDishDto {
  key: string; // name + station + options
  name: string;
  station: string;
  options: SelectedOptionDto[];
  totalPending: number;
  tables: KdsTableRef[];
}
export interface KdsItemDto {
  orderItemId: string;
  name: string;
  station: string;
  options: SelectedOptionDto[];
  note: string;
  qty: number;
  doneQty: number;
  pending: number;
  waitingMs: number;
}
export interface KdsTableGroupDto {
  sessionId: string;
  tableName: string;
  openedAt: number;
  items: KdsItemDto[];
}
export interface KdsDto {
  totalPending: number;
  dishes: KdsDishDto[];
  tables: KdsTableGroupDto[];
}
export const MarkDoneInput = z.object({ orderItemId: str(64).min(1), qty });
export const ServeInput = z.object({ orderItemId: str(64).min(1), qty });

// ---------- ra đồ: danh sách món đã làm xong chờ mang ra bàn
export interface ReadyItemDto {
  orderItemId: string;
  sessionId: string;
  tableName: string;
  name: string;
  station: string;
  options: SelectedOptionDto[];
  note: string;
  readyQty: number; // doneQty - servedQty
}

// ---------- thanh toán
export const PayInput = z.object({
  sessionId: str(64).min(1),
  clientKey: str(64).min(1),
  discount: money.default(0),
  note: str(200).default(''),
  payments: z
    .array(z.object({ method: z.enum(['cash', 'transfer', 'card']), amount: money }))
    .min(1, 'Chưa nhập tiền thu'),
});
export interface BillLineDto {
  name: string;
  options: SelectedOptionDto[];
  qty: number;
  unitPrice: number;
  amount: number;
}
export interface BillDto {
  sessionId: string;
  code: string;
  tableNames: string[];
  guests: number;
  lines: BillLineDto[];
  subtotal: number;
  servedAll: boolean; // mọi món đã ra chưa (cảnh báo nếu còn món chờ)
  pendingCount: number;
}
export interface InvoiceDto {
  id: string;
  code: string;
  sessionId: string;
  status: 'open' | 'paid' | 'void';
  tableNames: string[];
  lines: BillLineDto[];
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  change: number;
  payments: { method: 'cash' | 'transfer' | 'card'; amount: number }[];
  note: string;
  createdAt: number;
  paidAt: number | null;
}

// ---------- báo cáo tổng quan
export interface DashboardDto {
  revenueToday: number;
  tableTurns: number;
  openSessions: number;
  pendingKitchen: number;
  byHour: { hour: number; revenue: number }[];
  topItems: { name: string; qty: number; amount: number }[];
}

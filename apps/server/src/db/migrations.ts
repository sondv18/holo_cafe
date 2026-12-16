// SPDX-License-Identifier: GPL-3.0-or-later
// Migration chỉ THÊM MỚI, không sửa migration đã phát hành. Thời gian lưu mili-giây UTC.
// Mô hình 3 lõi: quản lý bàn (areas, dining_tables, dining_sessions) — đơn/món (order_rounds, order_items)
// — bếp (kitchen_item_events). Thanh toán: invoices, invoice_payments. Xem docs/02-dac-ta.md.

export interface Migration {
  name: string;
  sql: string;
}

export const MIGRATIONS: Migration[] = [
  {
    name: '0001_init',
    sql: `
CREATE TABLE app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at INTEGER NOT NULL);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner','manager','cashier','waiter','barista','busser')),
  active INTEGER NOT NULL DEFAULT 1,
  last_login_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL,
  ip TEXT,
  user_agent TEXT,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE audit_log (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  meta_json TEXT,
  ip TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_audit_time ON audit_log(created_at);
`,
  },
  {
    // Lõi 1: khu vực + bàn. Trạng thái bàn suy ra từ phiên phục vụ; cờ locked (tạm khóa) và
    // needs_cleaning (chờ dọn) không gắn với phiên nên lưu ngay trên bàn.
    name: '0002_venue',
    sql: `
CREATE TABLE areas (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE dining_tables (
  id TEXT PRIMARY KEY,
  area_id TEXT NOT NULL REFERENCES areas(id),
  name TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 4,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  locked INTEGER NOT NULL DEFAULT 0,
  needs_cleaning INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_tables_area ON dining_tables(area_id, sort);
`,
  },
  {
    // Thực đơn: nhóm món, món, tùy chọn (topping/size/mức cay). Giá là số nguyên đồng.
    name: '0003_menu',
    sql: `
CREATE TABLE menu_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE menu_items (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES menu_categories(id),
  name TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL DEFAULT 0,
  station TEXT NOT NULL DEFAULT 'quay_cafe',
  no_cook INTEGER NOT NULL DEFAULT 0,        -- món không cần chế biến (bia lon, nước chai)
  available INTEGER NOT NULL DEFAULT 1,      -- còn/hết món
  prep_minutes INTEGER NOT NULL DEFAULT 0,
  image_url TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_menu_items_cat ON menu_items(category_id, sort);

CREATE TABLE menu_item_options (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  group_name TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  price_delta INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_menu_opts_item ON menu_item_options(item_id, sort);
`,
  },
  {
    // Lõi 1+2+3: phiên phục vụ, đợt gọi món, món trong đơn, nhật ký bếp, thanh toán.
    name: '0004_sessions_orders',
    sql: `
CREATE TABLE dining_sessions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','paying','closed')),
  guests INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  opened_by TEXT,
  opened_at INTEGER NOT NULL,
  closed_by TEXT,
  closed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_sessions_status ON dining_sessions(status, opened_at);

-- Một phiên chiếm 1..n bàn (ghép bàn). Mỗi bàn chỉ thuộc tối đa 1 phiên đang mở: ràng buộc ở tầng nghiệp vụ.
CREATE TABLE session_tables (
  session_id TEXT NOT NULL REFERENCES dining_sessions(id) ON DELETE CASCADE,
  table_id TEXT NOT NULL REFERENCES dining_tables(id),
  PRIMARY KEY (session_id, table_id)
);
CREATE INDEX idx_session_tables_table ON session_tables(table_id);

-- Mỗi lần "gửi bếp" = một đợt (round). client_key chống gửi trùng khi mất mạng rồi gửi lại (BR-03/BR-10).
CREATE TABLE order_rounds (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES dining_sessions(id) ON DELETE CASCADE,
  round_no INTEGER NOT NULL,
  client_key TEXT NOT NULL UNIQUE,
  created_by TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_rounds_session ON order_rounds(session_id, round_no);

-- Theo dõi SỐ LƯỢNG theo trạng thái, không chỉ 1 trạng thái cho cả dòng (KDS-04):
-- qty đặt, done_qty đã làm xong, served_qty đã mang ra, void_qty đã hủy.
CREATE TABLE order_items (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES dining_sessions(id) ON DELETE CASCADE,
  round_id TEXT NOT NULL REFERENCES order_rounds(id),
  item_id TEXT NOT NULL,
  name TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  options_json TEXT NOT NULL DEFAULT '[]',
  options_price INTEGER NOT NULL DEFAULT 0,
  qty INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  station TEXT NOT NULL DEFAULT 'quay_cafe',
  no_cook INTEGER NOT NULL DEFAULT 0,
  done_qty INTEGER NOT NULL DEFAULT 0,
  served_qty INTEGER NOT NULL DEFAULT 0,
  void_qty INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_order_items_session ON order_items(session_id);
CREATE INDEX idx_order_items_round ON order_items(round_id);

-- Nhật ký chế biến/ra đồ/hủy: lưu người thực hiện, thời gian, số lượng, lý do (mục 7 đặc tả).
CREATE TABLE kitchen_item_events (
  id TEXT PRIMARY KEY,
  order_item_id TEXT NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('done','serve','void','undo_done')),
  qty INTEGER NOT NULL,
  station TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  user_id TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_kitchen_events_item ON kitchen_item_events(order_item_id, created_at);

CREATE TABLE invoices (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES dining_sessions(id),
  code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','paid','void')),
  subtotal INTEGER NOT NULL DEFAULT 0,
  discount INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  created_by TEXT,
  created_at INTEGER NOT NULL,
  paid_by TEXT,
  paid_at INTEGER
);
CREATE INDEX idx_invoices_session ON invoices(session_id);

CREATE TABLE invoice_payments (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('cash','transfer','card')),
  amount INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_invoice_payments ON invoice_payments(invoice_id);
`,
  },
];

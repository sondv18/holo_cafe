# 02 · Đặc tả nghiệp vụ và kỹ thuật — HOLO Cafe

Tiền lưu **số nguyên đồng**. Thời gian lưu **mili-giây UTC**. "Ngày làm việc" theo múi giờ của quán
(dùng để cấp **số nhận đồ** và mã đơn / hóa đơn trong ngày).

Nguyên tắc chung giữ từ HOLO Eat: giá & tùy chọn khi lưu vào đơn được **chốt (snapshot)**; máy chủ
luôn tự tính lại tiền (không tin giá do giao diện gửi lên); mỗi lần gửi pha chế là một **đợt** có
`client_key` chống gửi trùng; theo dõi **số lượng theo trạng thái** cho từng dòng món.

---

## 1. Hình thức phục vụ (đặc trưng của quán cafe)
Mỗi đơn mang một `service_mode`; chủ quán bật / tắt từng loại trong cài đặt:

| `service_mode` | Nghĩa | Gắn bàn? | Thanh toán mặc định |
|---|---|---|---|
| `tai_ban` | Phục vụ tại bàn | Bắt buộc | Sau (có thể trả trước) |
| `tai_quay` | Order & trả tại quầy, mang ra bàn | Tùy chọn | Trước |
| `tu_nhan` | Tự nhận đồ theo số | Không | Trước |
| `mang_ve` | Mua mang về | Không | Trước |
| `giao_hang` | Giao hàng (GĐ3) | Không | Trước / khi giao |

Hình thức phục vụ quyết định luồng mặc định (xem mục 8) nhưng **không khóa cứng**: nhân viên vẫn có
thể thu trước cho đơn tại bàn, hay cho khách mang về chuyển sang ngồi bàn (BR‑15).

## 2. Khu vực & bàn
- Khu vực: `name`, `sort`, `active`. Bàn: `area_id`, `name`, `capacity`, `sort`, `active`,
  `locked` (tạm khóa), `needs_cleaning` (chờ dọn).
- Trạng thái bàn **suy ra** từ phiên ngồi bàn (mục 7) và cờ: có phiên mở còn đơn chưa trả →
  *Đang phục vụ*; có phiên mở, đã yêu cầu tính tiền → *Chờ thanh toán*; có phiên mở mà **mọi đơn đã trả
  nhưng khách còn ngồi** → *Có khách (đã thanh toán)*; không còn phiên, `needs_cleaning` → *Chờ dọn*;
  `locked` → *Tạm khóa*; còn lại *Trống* (BR‑04).

## 3. Thực đơn: nhóm, món, size, tùy chọn
### 3.1 Nhóm & món
- Nhóm (`menu_categories`) và món (`menu_items`): `unit`, `station` (trạm pha chế mặc định),
  `no_prep` (món không cần pha chế: bánh đóng gói, nước chai), `available` (còn / hết), `prep_minutes`,
  `image_url`, `note`. Món có thể là **đồ uống, đồ ăn, bánh, combo, topping bán rời**.
### 3.2 Size (`product_variants`)
- Một món có **1..n size**, mỗi size có `name` (S/M/L hoặc "Nóng"/"Đá"), `price` riêng và (GĐ2) công
  thức riêng. Món có đúng một size → chọn ngầm; có nhiều size → **bắt buộc chọn** khi gọi.
- Giá bán của một ly = `variant.price` + tổng `price_delta` các tùy chọn tính phí.
### 3.3 Tùy chọn dùng chung (`option_groups` / `options`)
- Nhóm tùy chọn **tái sử dụng** cho nhiều món (Đường, Đá, Nhiệt độ, Topping, Sữa, Cafe…), gắn vào món
  qua `product_option_groups`. Mỗi nhóm có `select_type` (`single` / `multi`), `required`,
  `min_select`, `max_select`. Mỗi lựa chọn (`options`) có `price_delta` (0 = miễn phí).
  - Ví dụ: *Đường* `single required` (0/30/50/70/100%, delta 0); *Topping* `multi 0..n`
    (Trân châu +5.000, Kem cheese +10.000).
- Giá & cấu hình tùy chọn được **chốt** vào `order_items.options_json` khi gọi; đổi bảng giá sau không
  ảnh hưởng ly đã gọi. Món hết (`available=0`) không gọi thêm; topping hết → khóa riêng topping đó,
  các món khác vẫn bán bình thường (BR‑07/BR‑08).

## 4. Đơn & đồ uống (`orders`, `order_rounds`, `order_items`)
> **Khác HOLO Eat:** HOLO Cafe thêm lớp **`orders`** làm đơn vị trung tâm (có / không gắn bàn), vì cafe
> có nhiều hình thức phục vụ, trả trước, và **nhiều đơn trả riêng trên cùng một bàn** (BR‑19). Hóa đơn
> gắn theo **đơn**, không theo phiên bàn.

- `orders`: `code` (`DHyyMMddNNNN`), `pickup_no` (số nhận đồ trong ngày), `service_mode`,
  `dining_session_id` (nullable — mang về / tại quầy không gắn bàn), `area_id`/bàn qua phiên,
  `customer_id` (nullable), `pay_status` (`unpaid`/`partial`/`paid`/`refunded`), `status`
  (`draft`/`placed`/`done`/`handed`/`cancelled`), `note`, người tạo, mốc thời gian.
- Mỗi lần gửi pha chế = một **đợt** (`order_rounds`, `client_key` duy nhất) — chống gửi trùng khi mất
  mạng rồi gửi lại (BR‑14).
- `order_items` theo dõi số lượng theo trạng thái: `qty` (đặt), `made_qty` (pha xong), `served_qty`
  (đã giao / khách đã nhận), `void_qty` (đã hủy). Chốt: `variant_name`, `unit_price`, `options_json`,
  `options_price`, `station`, `no_prep`. Món `no_prep`: `made_qty = qty` ngay khi tạo.
- Trạng thái dòng ly (suy ra): `queued` chờ pha · `making` đang pha · `ready` chờ giao · `served`
  đã giao · `void` đã hủy.
- Chức năng: tạo nhiều đơn cùng lúc, lưu nháp, gọi thêm vào đơn đang mở, nhân bản ly cùng tùy chọn,
  sửa size / topping / đường / đá (khi cho phép), chuyển đơn sang bàn khác, gộp / tách đơn, giảm giá
  theo ly hoặc toàn đơn, in hóa đơn / phiếu pha chế / tem cốc, gửi đơn xuống quầy pha chế.

## 5. Quầy pha chế — Barista Display (BDS)
Cùng một nguồn dữ liệu, **ba chế độ xem**:
- **Theo đơn:** pha đủ đồ uống của từng đơn (phục vụ trả trước / mang về).
- **Theo bàn:** đồ uống cần phục vụ từng bàn.
- **Theo món:** gộp số lượng theo (tên + size + tùy chọn) để pha theo mẻ, vẫn giữ breakdown từng đơn.

Mỗi thay đổi số lượng ghi `prep_item_events` (`made`/`serve`/`void`/`undo_made`) kèm người, giờ, số
lượng, lý do. Quán nhỏ có thể **bỏ bước "đang pha"**: barista chỉ bấm "Xong" khi pha xong từng ly.
**Phân luồng theo trạm** (`station`): `quay_cafe` (cafe máy / phin), `quay_tra` (trà, trà sữa),
`quay_nuocep` (nước ép, sinh tố), `bep` (đồ ăn), `quay_giao` (tổng hợp & giao). Trạm cấu hình được.

## 6. Ra đồ & gọi số nhận đồ
Barista pha xong (`made_qty`) **≠** khách đã nhận. Ra đồ (`served_qty`) tùy hình thức:
- `tai_ban` / `tai_quay`: nhân viên nhận đồ, mang đúng bàn, xác nhận đã phục vụ.
- `tu_nhan`: **màn gọi số** (TV + âm báo) hiển thị `pickup_no` theo hai cột *Đang pha chế* / *Mời nhận đồ*;
  khách nhận tại quầy → xác nhận đã giao.
- `mang_ve` / `giao_hang`: đóng gói, xác nhận giao khách / bàn giao tài xế.

Đơn `done` khi mọi ly `made`; `handed` khi mọi ly `served`. Khách mua nhiều ly nhận từng phần → theo
dõi `served_qty` tăng dần (BR‑10).

## 7. Phiên ngồi bàn (`dining_sessions`, `session_tables`)
- Phiên ngồi bàn chiếm 1..n bàn (ghép bàn), **gom nhiều đơn** của cùng một lượt ngồi. Mã `PByyMMddNNNN`.
- Mỗi bàn tối đa một phiên đang mở (chặn 409 — BR‑13). Chuyển bàn: đổi `session_tables`, giữ nguyên
  đơn & lịch sử. Ghép bàn: nhiều bàn chung một phiên. Tách đơn: tạo đơn mới trong cùng phiên.
- **Giải phóng bàn độc lập thanh toán:** khi mọi đơn của phiên đã `paid`, phiên **không tự đóng**; nhân
  viên bấm *Khách rời bàn* → phiên `closed`, các bàn `needs_cleaning=1` → *Chờ dọn* (BR‑04/BR‑19).

## 8. Thanh toán (`invoices`, `invoice_payments`, `refunds`)
- Hóa đơn gắn **một đơn** (hoặc gộp nhiều đơn cùng phiên nếu khách gộp): gộp các ly `qty − void_qty > 0`
  thành dòng. `total = subtotal − discount`. Mã `HDyyMMddNNNN`.
- Hình thức: `cash` / `transfer` / `qr` / `card`; **thanh toán từng phần** và **kết hợp nhiều hình thức**
  (nhiều dòng `invoice_payments`). Tính tiền thừa, hoàn tiền (`refunds`, cần quyền — BR‑11).
- **Thanh toán độc lập pha chế:** `order.pay_status` tách khỏi tiến độ `order_items`. Trả trước
  (counter / mang về): tạo & trả hóa đơn trước khi gửi pha chế. Trả sau (tại bàn): sau khi phục vụ.
- Thanh toán QR: chỉ đánh dấu `paid` khi xác nhận tiền về (BR‑16) — không auto từ việc hiện mã QR.
- (GĐ2) voucher, điểm thưởng, tách / gộp hóa đơn.

## 9. Phân quyền (vai trò → quyền)
| Vai trò | Quyền chính |
|---|---|
| Chủ quán (owner) | toàn quyền |
| Quản lý (manager) | như chủ, trừ cài đặt quán & tài khoản |
| Thu ngân (cashier) | tạo đơn, giảm giá, thu tiền, ra đồ, mở / đóng ca, dọn bàn |
| Phục vụ (waiter) | mở bàn, gọi món, chuyển / ghép, ra đồ, dọn bàn |
| Barista (barista) | màn pha chế, đánh dấu pha xong, xác nhận ra đồ |
| Dọn bàn (busser) | xem sơ đồ, xác nhận dọn |
| (GĐ2) Nhân viên kho, Kế toán | nhập xuất / kiểm kê; thu chi, báo cáo tài chính |

Quyền (khởi điểm, mở rộng từ HOLO Eat): `table.view`, `table.manage`, `order.create`, `order.edit`,
`order.void` (hủy ly đã / đang pha), `order.price` (giảm giá / sửa giá), `prep.view`, `prep.update`,
`serve.confirm`, `payment.process`, `payment.refund`, `label.print`, `clean.confirm`, `report.view`,
`menu.manage`, `venue.manage`, `settings.manage`, `users.manage`. Một nhân viên có thể giữ nhiều vai
trò; quán nhỏ không bắt buộc đủ vị trí. **Máy chủ luôn kiểm quyền**; giao diện chỉ ẩn / hiện cho gọn.

## 10. In tem cốc
Mỗi ly (`order_item` với `qty` ly) in **một tem / ly**, đánh số `1/n`, gồm: mã đơn, bàn / hình thức,
tên + size, đường / đá / nhiệt độ, topping, ghi chú, giờ, nhân viên. In tự động khi gửi pha chế, hoặc
in lại từng ly. **In lại tem không tạo thêm yêu cầu pha chế** (BR‑12). Khổ tem nhỏ (dùng lại phần in
K80/K58 của HOLO POS ở GĐ2).

## 11. Kho, công thức, giá vốn (Giai đoạn 2)
- Nguyên liệu (`ingredients`) có **đơn vị nhập** và **đơn vị dùng** + hệ số quy đổi (`units`,
  `unit_conversions`): hạt cafe Kg↔Gram, sữa đặc Hộp↔Gram, cốc Thùng↔Cái…
- Công thức (`recipes`, `recipe_items`) theo **từng size / nóng–lạnh**; topping có định mức riêng; đơn
  mang về phát sinh cốc / nắp / túi / ống hút.
- **Trừ kho khi pha xong** theo định mức (`stock_movements`). Ly đổ / hỏng / pha lại **vẫn ghi hao hụt**;
  hủy trước khi pha thì không (BR‑06). Hỗ trợ kiểm kê & điều chỉnh chênh lệch (`stocktakes`).
- **Sơ chế theo mẻ** (`prep_batches`): xuất 200g trà + 5L nước → 4,5L trà cốt; khi bán trừ trà cốt thay
  vì trà khô — kiểm soát hao hụt, hạn dùng, tránh tính trùng giá vốn.

## 12. Khách hàng, khuyến mãi, ca làm, thu chi (Giai đoạn 2)
- Khách hàng (`customers`, `loyalty_transactions`): lịch sử mua, tổng chi tiêu, điểm, hạng thành viên.
- Khuyến mãi (`promotions`, `vouchers`): giảm %, giảm số tiền, mua tặng, combo, khung giờ vàng, tích
  điểm, thẻ lượt, voucher dùng một lần, ưu đãi theo hạng; cấu hình thời gian, điều kiện, số lượt, giới
  hạn giảm, khả năng cộng dồn.
- Ca làm (`shifts`, `cash_sessions`): mở ca → tiền đầu ca → bán → thu chi trong ca → kiểm đếm → đóng ca;
  đối soát tiền mặt / chuyển khoản, chênh lệch & lý do; cảnh báo đơn chưa giao khi đóng ca (BR‑17).
- Thu chi (`cash_transactions`, `expense_categories`): doanh thu, nhập nguyên liệu, lương, mặt bằng,
  điện nước, marketing, phí giao hàng; phân biệt doanh thu – thực thu – giá vốn – lãi gộp – lợi nhuận.

## 13. Báo cáo
Tổng quan hôm nay (MVP): doanh thu, số đơn, số ly bán, giá trị đơn trung bình, bàn đang dùng, ly chờ
pha. Doanh thu theo khung giờ; đồ uống bán chạy. (GĐ2) báo cáo theo nhân viên, ca, khu vực, hình thức
phục vụ, phương thức thanh toán, size, topping, giá vốn từng món, tồn kho, hao hụt, hiệu quả khuyến mãi.

## 14. Tình huống thực tế (mã BR)
| Mã | Tình huống | Xử lý | Giai đoạn |
|---|---|---|---|
| BR-01 | Hai ly giống nhau khác mức đường | Tách thành hai dòng pha chế (`options_json` khác nhau) | MVP |
| BR-02 | Đổi size sau khi order | Tính lại giá, cập nhật yêu cầu pha nếu được phép | MVP |
| BR-03 | Gọi thêm sau khi đã thanh toán | Tạo đơn bổ sung, giữ liên kết bàn/phiên | MVP |
| BR-04 | Thanh toán nhưng vẫn ngồi | Bàn vẫn *Có khách*; giải phóng do nhân viên xác nhận | MVP |
| BR-05 | Đổi đồ uống | Ghi nhận đổi món, chênh lệch tiền & (GĐ2) nguyên liệu | MVP |
| BR-06 | Barista pha nhầm / pha lại | Ghi nhận pha lại & hao hụt | GĐ2 (kho) |
| BR-07 | Hết topping | Khóa riêng topping, món khác vẫn bán | MVP |
| BR-08 | Hết nguyên liệu chính | Cảnh báo / tạm ngừng bán món liên quan | MVP(cờ)/GĐ2(auto) |
| BR-09 | Khách mang ly đang dùng về | Ghi bao bì phát sinh nếu cần | GĐ2 |
| BR-10 | Mua nhiều ly, nhận từng phần | Theo dõi `served_qty` đã giao / còn lại | MVP |
| BR-11 | Hủy đơn đã thanh toán | Hoàn tiền có phân quyền (`payment.refund`) | MVP |
| BR-12 | In lại tem cốc | Không phát sinh yêu cầu pha mới | MVP |
| BR-13 | Hai nhân viên cùng mở / thu một bàn | Một bàn một phiên mở; chặn thu trùng (409) | MVP |
| BR-14 | Mất mạng khi gửi pha chế | `client_key` của đợt chống gửi trùng | MVP |
| BR-15 | Mang về → chuyển sang tại bàn | Gắn đơn vào bàn, xử lý chênh lệch nếu có | MVP |
| BR-16 | Quét QR nhưng tiền chưa về | Chưa xác nhận `paid` tới khi tiền về | MVP |
| BR-17 | Đóng ca còn đơn chưa giao | Cảnh báo & bàn giao sang ca sau | GĐ2 (ca) |
| BR-18 | Thay đổi giá bán | Không ảnh hưởng đơn đã chốt giá (snapshot) | MVP |
| BR-19 | Hai khách trả riêng cùng một bàn | Nhiều `orders` riêng trong một phiên, hóa đơn riêng | MVP |
| BR-20 | Trả trước nhưng bỏ về | Xử lý đơn, hoàn tiền & hao hụt theo trạng thái thực | MVP |

## 15. Nguyên tắc kỹ thuật
Realtime qua **SSE** (`/api/v1/events`, kinds: `tables` / `menu` / `orders` / `prep` / `pickup`). Ghi dữ
liệu trong transaction (`BEGIN IMMEDIATE`). Idempotency bằng `client_key`. Audit log mọi thao tác
hủy / sửa / giảm giá / thanh toán / hoàn tiền. Không nhúng khóa / mật khẩu mặc định vào mã — mỗi bản tự
sinh secret. Máy chủ Fastify 5 + `node:sqlite`; web React 19 + Vite + Tailwind 4; `packages/shared`
(`@cafe/shared`). Migration chỉ **thêm mới**, không sửa migration đã phát hành.

## 16. Bảng dữ liệu (SQLite)
**MVP**
`users`, `sessions`, `audit_log`, `settings`, `app_meta` ·
`areas`, `dining_tables` ·
`menu_categories`, `menu_items`, `product_variants`, `option_groups`, `options`, `product_option_groups` ·
`dining_sessions`, `session_tables` ·
`orders`, `order_rounds`, `order_items`, `prep_item_events` ·
`invoices`, `invoice_items`, `invoice_payments`, `refunds`.

**Giai đoạn 2+**
`ingredients`, `units`, `unit_conversions`, `recipes`, `recipe_items`, `stock_movements`, `stocktakes`,
`prep_batches` · `customers`, `loyalty_transactions`, `promotions`, `vouchers` ·
`shifts`, `cash_sessions`, `cash_transactions`, `expense_categories`.

Chi tiết cột sẽ ở `apps/server/src/db/migrations.ts` khi dựng khung (so khớp với HOLO Eat để tái dùng
tối đa; bổ sung `orders`, `product_variants`, nhóm tùy chọn dùng chung, `pickup_no`, `service_mode`).

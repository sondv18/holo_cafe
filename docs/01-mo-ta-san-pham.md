# 01 · Mô tả sản phẩm — HOLO Cafe

**HOLO Cafe** — phần mềm quản lý quán cafe: từ khách gọi đồ uống, chọn size / đường / đá / topping,
chuyển yêu cầu xuống quầy pha chế, pha chế, ra đồ (mang ra bàn / gọi số nhận đồ / đóng gói mang về),
thanh toán (trước hoặc sau) đến dọn bàn và báo cáo doanh thu, giá vốn.

Hướng đến **quán cafe, trà sữa, nước ép, đồ uống mang đi** và quán cafe kết hợp phục vụ đồ ăn.

Thuộc bộ sản phẩm HOLO (dựng từ khuôn HOLO Eat): chạy **offline trên một máy Windows** hoặc **trên VPS**
(nhiều máy / điện thoại / TV qua mạng), giao diện Việt / Anh, sáng / tối, mã nguồn mở GPL-3.0-or-later.

## Khác biệt cốt lõi so với quán ăn (HOLO Eat)
| Nghiệp vụ | Quán ăn | Quán cafe |
|---|---|---|
| Hình thức phục vụ | Chủ yếu tại bàn | **Tại bàn / tại quầy / tự nhận đồ / mang về / giao hàng** |
| Thời điểm thanh toán | Chủ yếu sau khi ăn | **Trả trước rất phổ biến**, độc lập với pha chế |
| Size đồ uống | Ít | **Quan trọng** (S/M/L, giá & định mức khác nhau) |
| Đường / đá / topping | Ít | **Quan trọng** — tùy chọn dùng chung nhiều món |
| Màn chế biến | Bếp | **Quầy pha chế** (barista), có thể nhiều quầy |
| Tem từng ly | Ít | **Quan trọng** (tránh pha nhầm, giao nhầm) |
| Gọi số nhận đồ | Có thể có | **Phổ biến** (màn TV + âm báo) |

## Bốn lõi nghiệp vụ độc lập nhưng liên thông
1. **Đơn & đồ uống** — đơn (`orders`) là đơn vị trung tâm, có **hình thức phục vụ** riêng, **số nhận đồ**
   riêng, trạng thái thanh toán riêng. Mỗi ly chốt size + đường + đá + topping + ghi chú.
2. **Bàn & khu vực** — khu vực, bàn, sơ đồ bàn, phiên ngồi bàn (`dining_sessions`) gom nhiều đơn của
   cùng một lượt ngồi; chuyển / ghép / tách / dọn bàn.
3. **Quầy pha chế (BDS)** — xem việc cần pha theo **đơn / bàn / món**, đánh dấu pha xong từng ly, phân
   luồng theo trạm (cafe / trà / nước ép / bếp).
4. **Giao đồ & thanh toán** — ra đồ theo hình thức phục vụ (mang ra bàn / gọi số / đóng gói), thanh toán
   trước–sau–từng phần nhiều hình thức; hai lõi này **độc lập** nhau.

Mỗi **ly / món** trong đơn theo dõi SỐ LƯỢNG theo trạng thái (đặt / pha xong / đã giao / đã hủy), không
dùng một trạng thái chung cho cả dòng — vì một đơn có ly đã giao, ly đang pha và ly vừa gọi thêm.
Hai ly cùng loại nhưng **khác size / đường / đá / topping là hai dòng riêng** để tránh pha nhầm (BR‑01).

## Quy trình tổng thể (thay đổi theo hình thức phục vụ)
| Hình thức | Quy trình |
|---|---|
| Phục vụ tại bàn | Vào bàn → gọi món → pha chế → ra đồ → *gọi thêm* → thanh toán → dọn bàn |
| Thanh toán tại quầy | Gọi món → **thanh toán** → pha chế → nhân viên mang ra bàn |
| Khách tự nhận đồ | Gọi món → **thanh toán** → pha chế → **gọi số** nhận đồ |
| Mua mang về | Gọi món → **thanh toán** → pha chế → đóng gói → giao khách |
| Giao hàng (GĐ3) | Nhận đơn → pha chế → đóng gói → bàn giao vận chuyển |

Chủ quán **bật / tắt từng hình thức** trong cài đặt. Thanh toán có thể trước hay sau tùy hình thức, và
**trạng thái thanh toán luôn độc lập với tiến độ pha chế** (đã trả nhưng chưa pha xong, hoặc đã giao đủ
nhưng chưa trả đều hợp lệ).

## Trạng thái bàn
Trống · Đang phục vụ · Chờ thanh toán · **Có khách (đã thanh toán, còn ngồi)** · Chờ dọn · Tạm khóa.

> Lưu ý nghiệp vụ: khách đã thanh toán nhưng vẫn ngồi uống thì bàn **vẫn hiển thị có khách**, không tự
> chuyển thành trống — việc giải phóng bàn do nhân viên xác nhận (BR‑04).

## Phạm vi theo giai đoạn
- **MVP:** sơ đồ bàn & khu vực, POS bán tại quầy, order tại bàn, thực đơn + size + topping + tùy chọn
  (đường / đá / nhiệt độ), quầy pha chế theo đơn / bàn / món, ra đồ, màn gọi số nhận đồ, in tem cốc,
  thanh toán & in hóa đơn, chuyển / ghép / dọn bàn, nhân viên & phân quyền, báo cáo tổng quan.
- **Giai đoạn 2:** mở / đóng ca & đối soát tiền, kho nguyên liệu + quy đổi đơn vị, công thức pha chế &
  giá vốn, sơ chế theo mẻ, thu chi, khách hàng & tích điểm, khuyến mãi & voucher, tách / gộp hóa đơn.
- **Giai đoạn 3:** khách tự order bằng QR tại bàn, đơn giao hàng, tích hợp GrabFood / ShopeeFood, nhiều
  chi nhánh (bản VPS).

Chi tiết đặc tả ở [02-dac-ta.md](02-dac-ta.md); kế hoạch & màn hình ở [03-ke-hoach.md](03-ke-hoach.md).

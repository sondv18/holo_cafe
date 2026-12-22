// SPDX-License-Identifier: GPL-3.0-or-later
// Bản dịch tiếng Anh của module Hướng dẫn. Khóa = câu tiếng Việt gốc (như packages/shared/src/i18n/en).
// Để riêng trong module để chép sang app HOLO khác chỉ cần chép cả thư mục onboarding/.
const en: Record<string, string> = {
  // Giao diện chung
  'Hướng dẫn': 'Guide',
  'Hướng dẫn màn này': 'Guide for this screen',
  'Tiếp': 'Next',
  'Trước': 'Back',
  'Xong': 'Done',
  'Đóng': 'Close',
  'Bước {current}/{total}': 'Step {current}/{total}',
  'Xem': 'Start',
  'Xem lại': 'Replay',
  'Đã xem': 'Viewed',
  'Có cập nhật': 'Updated',
  'Mới': 'New',
  'Tất cả hướng dẫn': 'All guides',
  'Hướng dẫn từng bước': 'Step-by-step guides',
  'Bấm "Xem" để được chỉ từng bước ngay trên màn hình. Chỉ liệt kê các màn tài khoản của bạn được dùng.':
    'Click "Start" for an on-screen walkthrough. Only screens your account can use are listed.',
  'Hiện lại hướng dẫn cho người mới': 'Show beginner guides again',
  'Đã bật lại hướng dẫn cho người mới.': 'Beginner guides are back on.',
  'Bật hướng dẫn và mẹo trên màn hình': 'Show on-screen guides and tips',
  'Tắt thì không tự hiện hướng dẫn, ẩn nút ❓ và danh sách việc cần làm. Lưu riêng trên máy này cho tài khoản của bạn.':
    'When off, guides no longer start on their own and the ❓ button and to-do list are hidden. Saved on this device for your account.',
  'Hướng dẫn đang tắt. Bật lại để dùng nút ❓ và danh sách việc cần làm.': 'Guides are turned off. Turn them on to use the ❓ button and the to-do list.',
  'Hướng dẫn đã bị tắt khi đóng gói phần mềm.': 'Guides were disabled when this build was made.',
  'Hướng dẫn nhanh (văn bản)': 'Quick guide (text)',
  'Bản hướng dẫn dạng chữ hiện có bằng tiếng Việt.': 'The text guide is currently available in Vietnamese only.',
  'Không mở được hướng dẫn trên màn này.': 'Could not open the guide on this screen.',
  'Màn này chưa có hướng dẫn từng bước. Xem tất cả hướng dẫn?': 'This screen has no walkthrough yet. See all guides?',
  // Checklist
  'Việc cần làm để bắt đầu': 'Getting started',
  'Bấm một việc để được hướng dẫn từng bước.': 'Click a task for a step-by-step walkthrough.',
  '{done}/{total} việc': '{done}/{total} tasks',
  'Thu gọn': 'Collapse',
  'Mở rộng': 'Expand',
  'Ẩn': 'Hide',
  'Hiện danh sách việc cần làm': 'Show the to-do list',
  'Đã ẩn danh sách việc cần làm. Mở lại ở trang Hướng dẫn.': 'To-do list hidden. Reopen it from the Guide page.',
  'Tuyệt vời! Bạn đã hoàn thành các bước bắt đầu.': 'Great! You have finished getting started.',
  'Có gì mới': "What's new",
  'Điền thông tin quán': 'Fill in shop details',
  'Tạo thực đơn': 'Build your menu',
  'Khai báo khu vực và bàn': 'Set up areas and tables',
  'Mở ca đầu tiên': 'Open your first shift',
  'Bán và thu tiền đơn đầu tiên': 'Sell and take payment for your first order',
  'Xem báo cáo': 'View reports',
  // Tour: Chào mừng
  'Chào mừng đến HOLO Cafe': 'Welcome to HOLO Cafe',
  'Bắt đầu': 'Getting started',
  'Làm quen menu, nút trợ giúp và cách xem lại hướng dẫn.': 'Get to know the menu, the help button and how to replay guides.',
  'Hướng dẫn sẽ đi lần lượt qua các màn bạn được dùng, theo thứ tự công việc trong quán. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.':
    'The guide walks through the screens you can use, in the order work happens in the shop. Click "Next" to continue or "Skip" to stop; reopen and continue at any time from the Guide page.',
  'Menu chính': 'Main menu',
  'Các màn của quán: bán hàng, sơ đồ bàn, quầy pha chế, ra đồ, ca, báo cáo, thực đơn... Bạn chỉ thấy các màn mà tài khoản được phép dùng.':
    'The shop screens: sales, table map, bar, serving, shifts, reports, menu... You only see the screens your account is allowed to use.',
  'Cần trợ giúp?': 'Need help?',
  'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.':
    'The ❓ button in the corner opens the guide from the current screen to the end, or for that screen only. The Guide page in the menu replays everything or continues where you left off.',
  // Tour: Tổng quan
  'Tổng quan': 'Overview',
  'Việc cần làm để bắt đầu, doanh thu và món bán chạy hôm nay.': 'Getting-started tasks, today’s revenue and best sellers.',
  'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu của quán). Bấm một việc để được hướng dẫn từng bước.':
    'Six tasks that tick themselves off when done (based on your shop data). Click a task for a step-by-step walkthrough.',
  'Số liệu hôm nay': 'Today’s figures',
  'Doanh thu đã thu, số đơn và số ly, trung bình mỗi đơn, số bàn đang có khách và số ly đang chờ pha.':
    'Revenue collected, orders and cups, average per order, occupied tables and cups waiting to be made.',
  'Theo giờ và món bán chạy': 'By hour and best sellers',
  'Biết giờ nào đông khách và món nào bán chạy để chuẩn bị nguyên liệu, xếp người đứng quầy.':
    'See the busy hours and best-selling drinks to prepare ingredients and plan staff.',
  // Tour: Thông tin quán
  'Thông tin quán': 'Shop details',
  'Cài đặt quán': 'Shop settings',
  'Tên, địa chỉ, tài khoản nhận chuyển khoản, hình thức phục vụ, tem cốc.': 'Name, address, bank account for transfers, service modes, cup labels.',
  'Điền tên quán, địa chỉ, số điện thoại. Các thông tin này in trên hóa đơn và hiện trên màn gọi số.':
    'Enter the shop name, address and phone. They are printed on receipts and shown on the pickup screen.',
  'Tài khoản nhận chuyển khoản': 'Bank account for transfers',
  'Nhập mã ngân hàng, số tài khoản và tên chủ tài khoản để màn thanh toán tự hiện mã VietQR đúng số tiền.':
    'Enter the bank code, account number and account name so the payment screen shows a VietQR code with the exact amount.',
  'Hình thức phục vụ': 'Service modes',
  'Bật các hình thức quán dùng: tại bàn, tại quầy, tự nhận đồ, mang về. Tại quầy mặc định thu tiền trước rồi mới gửi pha chế.':
    'Turn on the modes your shop uses: dine-in, counter, self pickup, takeaway. Counter orders are paid before they go to the bar by default.',
  'Tem cốc': 'Cup labels',
  'Chọn khổ tem dán cốc và bật tự in tem khi thu tiền xong.': 'Choose the label size and turn on automatic label printing after payment.',
  'Lưu thay đổi': 'Save changes',
  'Bấm "Lưu thay đổi" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi quán đã có số điện thoại hoặc địa chỉ.':
    'Click "Save changes" after editing. This task ticks itself off once the shop has a phone number or address.',
  // Tour: Thực đơn
  'Thực đơn': 'Menu',
  'Nhóm món, món có size, nhóm tùy chọn đường / đá / topping.': 'Categories, drinks with sizes, shared sugar / ice / topping option groups.',
  'Món, nhóm tùy chọn, nhóm món': 'Items, option groups, categories',
  'Tạo nhóm món trước (Cafe, Trà sữa...), rồi nhóm tùy chọn dùng chung (Đường, Đá, Topping), sau cùng là món.':
    'Create categories first (Coffee, Milk tea...), then shared option groups (Sugar, Ice, Topping), and finally the items.',
  'Thêm món': 'Add item',
  'Mỗi món có giá, size (M / L, nóng / đá) và các nhóm tùy chọn áp dụng. Món hết nguyên liệu thì tắt "Còn hàng" để màn bán hàng không cho chọn.':
    'Each item has a price, sizes (M / L, hot / iced) and its option groups. When an item runs out, turn off "In stock" so it cannot be sold.',
  // Tour: Khu vực và bàn
  'Khu vực và bàn': 'Areas and tables',
  'Khu vực & bàn': 'Areas & tables',
  'Khai báo khu vực (tầng, sân vườn) và bàn để phục vụ tại bàn.': 'Set up areas (floors, garden) and tables for table service.',
  'Thêm khu vực trước (Tầng 1, Sân vườn...), rồi thêm bàn vào từng khu vực. Quán chỉ bán mang đi thì có thể bỏ qua.':
    'Add areas first (Floor 1, Garden...), then add tables to each area. Takeaway-only shops can skip this.',
  'Thêm khu vực': 'Add area',
  'Bấm để thêm khu vực mới. Bàn tạm không dùng thì khóa lại thay vì xóa.': 'Click to add a new area. Lock tables you are not using instead of deleting them.',
  // Tour: Ca và đối soát
  'Ca và đối soát': 'Shifts and reconciliation',
  'Ca & đối soát': 'Shifts & reconciliation',
  'Mở ca với tiền đầu ca, xác nhận QR / chuyển khoản, đóng ca và đối soát tiền mặt.':
    'Open a shift with opening cash, confirm QR / bank transfers, close the shift and reconcile cash.',
  'Mở ca': 'Open shift',
  'Đầu ca nhập tiền mặt đang có trong két rồi bấm "Mở ca". Mọi khoản thu trong ca được cộng vào ca này.':
    'At the start of a shift, enter the cash in the drawer and click "Open shift". All payments during the shift are added to it.',
  'Trong ca và đóng ca': 'During and closing the shift',
  'Xem tiền mặt đầu ca, đã thu, đã hoàn. Cuối ca đếm tiền trong két, nhập số đếm được rồi đóng ca: phần mềm tính chênh lệch.':
    'See opening cash, cash taken and refunded. At the end, count the drawer, enter the amount and close the shift: the difference is calculated for you.',
  'Các ca trước': 'Previous shifts',
  'Lịch sử các ca đã đóng, ai mở, ai đóng, chênh lệch bao nhiêu.': 'History of closed shifts: who opened, who closed and the difference.',
  // Tour: Bán hàng
  'Bán hàng tại quầy': 'Counter sales',
  'Bán hàng': 'Sales',
  'Chọn món, size, đường, đá, topping; thu tiền trước hoặc gửi pha chế thu sau.': 'Pick drinks, size, sugar, ice, toppings; take payment first or send to the bar and pay later.',
  'Chọn món': 'Pick drinks',
  'Bấm một món để chọn size, đường, đá, topping và số lượng. Giá tự cộng theo size và topping. Lọc theo nhóm món hoặc gõ tên để tìm.':
    'Click an item to choose size, sugar, ice, toppings and quantity. The price adds up automatically. Filter by category or type a name to search.',
  'Tại quầy, tự nhận đồ hoặc mang về. Nhập tên khách hay số thẻ rung để gọi khi ly xong.':
    'Counter, self pickup or takeaway. Enter the customer name or pager number to call them when the drink is ready.',
  'Đơn đang chọn': 'Current order',
  'Hai ly khác size hoặc khác đường, đá là hai dòng riêng. Bấm một dòng để sửa, dùng +/- để đổi số lượng.':
    'Two cups with a different size, sugar or ice are separate lines. Click a line to edit it, use +/- to change the quantity.',
  'Thu tiền hoặc gửi pha chế': 'Take payment or send to the bar',
  '"Thu tiền rồi gửi pha chế" mở màn thanh toán (tiền mặt, chuyển khoản, VietQR, thẻ). Khách trả sau thì "Gửi pha chế, thu sau". Chưa chắc thì "Lưu nháp".':
    '"Take payment, then send to bar" opens the payment screen (cash, transfer, VietQR, card). If the customer pays later, use "Send to bar, pay later". Not sure yet? "Save draft".',
  'Đơn đang dở': 'Open orders',
  'Đơn đã gửi nhưng chưa trả tiền hoặc chưa giao hiện ở đây. Bấm vào đơn để thu tiếp, sửa hoặc in lại tem.':
    'Orders sent but not yet paid or handed over appear here. Click an order to take payment, edit it or reprint labels.',
  'Khách ngồi bàn': 'Dine-in customers',
  'Khách ngồi bàn thì mở bàn ở Sơ đồ bàn để gọi món theo bàn và thanh toán khi khách về.':
    'For dine-in, open the table on the Table map to order by table and take payment when the customer leaves.',
  // Tour: Sơ đồ bàn
  'Sơ đồ bàn': 'Table map',
  'Mở bàn, gọi món theo bàn, xem bàn đang có khách, chờ dọn.': 'Open tables, order by table, see occupied tables and tables to clean.',
  'Trạng thái bàn': 'Table status',
  'Màu cho biết bàn trống, có khách, đã trả tiền hay chờ dọn.': 'Colours show whether a table is free, occupied, paid or waiting to be cleaned.',
  'Bấm vào bàn': 'Click a table',
  'Bàn trống: mở bàn, nhập số khách rồi gọi món. Bàn có khách: gọi thêm, chuyển hoặc gộp bàn, tách đơn trả riêng, thanh toán.':
    'Free table: open it, enter the number of guests and order. Occupied table: add items, move or merge tables, split bills, take payment.',
  // Tour: Quầy pha chế
  'Quầy pha chế': 'Bar',
  'Xem ly cần pha theo đơn, theo bàn, theo món; bấm xong từng ly.': 'See cups to make by order, by table or by drink; mark each cup done.',
  'Ba cách xem': 'Three views',
  'Theo đơn (pha theo thứ tự khách gọi), theo bàn, hoặc theo món (gộp số ly cùng món để pha một lượt).':
    'By order (in the order customers ordered), by table, or by drink (cups of the same drink grouped to make in one batch).',
  'Lọc theo quầy': 'Filter by station',
  'Chọn quầy cafe, quầy trà hay quầy nước ép để mỗi người chỉ thấy ly của mình. Đơn chờ lâu có viền đỏ.':
    'Choose the coffee, tea or juice station so each person sees only their cups. Orders waiting too long have a red border.',
  // Tour: Ra đồ và gọi số
  'Ra đồ và gọi số': 'Serving and pickup calls',
  'Ra đồ & gọi số': 'Serving & pickup',
  'Giao ly đã pha xong, mở màn gọi số trên TV, in lại tem cốc.': 'Hand over finished drinks, open the pickup screen on a TV, reprint cup labels.',
  'Màn gọi số trên TV': 'Pickup screen on a TV',
  'Mở trên TV hoặc màn hình phụ: hiện số đang pha và số mời nhận đồ, có chuông báo. Khách tự đến quầy khi thấy số của mình.':
    'Open it on a TV or second screen: it shows numbers being made and numbers ready to collect, with a chime. Customers come to the counter when they see their number.',
  'Giao ly cho khách': 'Hand drinks to customers',
  'Ly pha xong hiện ở màn này theo từng đơn. Bấm "Đã giao" khi đưa ly cho khách hoặc mang ra bàn; số của khách tự rời màn gọi số.':
    'Finished cups appear here by order. Click "Served" when you hand them over or bring them to the table; the number then leaves the pickup screen.',
  // Tour: Lịch sử đơn
  'Lịch sử đơn': 'Order history',
  'Tìm lại đơn theo ngày, hình thức, trạng thái; mở đơn để thu tiếp, hoàn tiền, in lại tem; xuất Excel.':
    'Find orders by date, service mode and status; open one to collect the rest, refund or reprint labels; export to Excel.',
  'Lọc đơn': 'Filter orders',
  'Mặc định là đơn hôm nay. Chọn khoảng ngày, hình thức phục vụ, trạng thái đơn, trạng thái thanh toán, hoặc gõ mã đơn, ghi chú để tìm.':
    "Shows today's orders by default. Pick a date range, service mode, order status, payment status, or type an order code or note to search.",
  'Danh sách đơn': 'Order list',
  'Mỗi dòng là một đơn: mã, số gọi, giờ, bàn, số ly, tổng tiền, trạng thái và người tạo. Dòng trên cùng của màn cho biết số đơn và tổng tiền (không tính đơn đã hủy).':
    'Each row is one order: code, pickup number, time, table, cups, total, status and who created it. The line at the top shows the number of orders and their total (cancelled orders excluded).',
  'Mở một đơn': 'Open an order',
  'Bấm vào dòng để xem chi tiết: thu tiếp phần còn thiếu, đổi đồ uống, tách ly trả riêng, hủy ly hoặc hủy đơn kèm lý do và số tiền cần hoàn, in lại tem, xem hóa đơn.':
    'Click a row for details: collect the remaining amount, swap a drink, split cups to pay separately, cancel a cup or the order with a reason and the amount to refund, reprint labels, view the invoice.',
  'Tải danh sách đơn đúng theo bộ lọc đang chọn về máy để đối chiếu hoặc gửi kế toán.':
    'Download the orders matching the current filters to reconcile or send to your accountant.',
  // Tour: Báo cáo
  'Báo cáo': 'Reports',
  'Doanh thu thực thu, theo phương thức thanh toán, theo giờ, món bán chạy; xuất Excel.': 'Revenue collected, by payment method, by hour, best sellers; export to Excel.',
  'Khoảng ngày': 'Date range',
  'Chọn từ ngày, đến ngày để xem doanh thu của ngày, tuần hoặc tháng.': 'Pick a start and end date to see revenue for a day, week or month.',
  'Số liệu tổng': 'Totals',
  'Doanh thu thực thu, số đơn và số ly, giảm giá và hoàn tiền. Bên dưới chia theo phương thức thanh toán, hình thức phục vụ, ngày, giờ và món.':
    'Revenue collected, orders and cups, discounts and refunds. Below, broken down by payment method, service mode, day, hour and drink.',
  'Xuất Excel': 'Export to Excel',
  'Tải báo cáo về máy để gửi kế toán hoặc lưu trữ.': 'Download the report to send to your accountant or keep on file.',
  // Hành trình
  'Đi lần lượt qua các màn của quán, từ chuẩn bị thực đơn, bàn, mở ca tới bán hàng, pha chế, ra đồ và xem báo cáo.':
    'Goes through the shop screens in order, from setting up the menu and tables and opening a shift to selling, making drinks, serving and reading reports.',
  'Hướng dẫn đầy đủ': 'Complete walkthrough',
  'Tiếp: {screen} →': 'Next: {screen} →',
  'Màn {screen}/{screens} · Bước {current}/{total}': 'Screen {screen}/{screens} · Step {current}/{total}',
  'Bỏ qua': 'Skip',
  'Dừng hướng dẫn': 'Stop the guide',
  'Xem toàn bộ từ đầu': 'Start from the beginning',
  'Tiếp tục từ chỗ dừng': 'Continue where you left off',
  'Đang dừng ở: {screen}': 'Stopped at: {screen}',
  'Từ màn này đến hết': 'From this screen to the end',
  'Chỉ màn này': 'This screen only',
  'Hướng dẫn theo từng màn': 'Guides by screen',
  'Xem lại một màn riêng lẻ.': 'Replay a single screen.',
  'Chạy liền mạch qua {n} màn; màn tài khoản của bạn không dùng sẽ tự bỏ qua.': 'Runs through {n} screens in one go; screens your account cannot use are skipped.',
};

export default en;

// SPDX-License-Identifier: GPL-3.0-or-later
// Nội dung các tour của HOLO Cafe. Chỉ là dữ liệu: câu tiếng Việt gốc (dịch ở ../i18n.ts) + tên data-tour.
// Thêm tour mới: viết một TourDef, thêm vào TOURS, gắn data-tour="..." vào JSX của màn tương ứng,
// thêm bản dịch tiếng Anh vào ../i18n.en.ts. onboarding.test.ts tự kiểm tra selector có trong mã nguồn.
import type { ChecklistItemDef, JourneyDef, TourDef } from '../types.ts';

const welcome: TourDef = {
  id: 'welcome',
  title: 'Chào mừng đến HOLO Cafe',
  screen: 'Bắt đầu',
  summary: 'Làm quen menu, nút trợ giúp và cách xem lại hướng dẫn.',
  // Trang Hướng dẫn: vai trò nào cũng vào được (tổng quan chỉ dành cho người có quyền xem báo cáo)
  routes: ['/guide'],
  steps: [
    {
      title: 'Chào mừng đến HOLO Cafe',
      body: 'Hướng dẫn sẽ đi lần lượt qua các màn bạn được dùng, theo thứ tự công việc trong quán. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.',
    },
    {
      target: ['nav-main', 'nav-mobile-menu'],
      title: 'Menu chính',
      body: 'Các màn của quán: bán hàng, sơ đồ bàn, quầy pha chế, ra đồ, ca, báo cáo, thực đơn... Bạn chỉ thấy các màn mà tài khoản được phép dùng.',
      side: 'right',
    },
    {
      target: 'onb-help',
      title: 'Cần trợ giúp?',
      body: 'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.',
      side: 'left',
    },
  ],
};

const dashboard: TourDef = {
  id: 'dashboard',
  title: 'Tổng quan',
  screen: 'Tổng quan',
  summary: 'Việc cần làm để bắt đầu, doanh thu và món bán chạy hôm nay.',
  routes: ['/dashboard'],
  perms: ['report.view'],
  steps: [
    {
      target: 'onb-checklist',
      route: '/dashboard',
      optional: true,
      title: 'Việc cần làm để bắt đầu',
      body: 'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu của quán). Bấm một việc để được hướng dẫn từng bước.',
      side: 'bottom',
    },
    {
      target: 'dash-stats',
      route: '/dashboard',
      title: 'Số liệu hôm nay',
      body: 'Doanh thu đã thu, số đơn và số ly, trung bình mỗi đơn, số bàn đang có khách và số ly đang chờ pha.',
      side: 'bottom',
    },
    {
      target: 'dash-charts',
      optional: true,
      title: 'Theo giờ và món bán chạy',
      body: 'Biết giờ nào đông khách và món nào bán chạy để chuẩn bị nguyên liệu, xếp người đứng quầy.',
      side: 'top',
    },
  ],
};

const shop: TourDef = {
  id: 'shop',
  title: 'Thông tin quán',
  screen: 'Cài đặt quán',
  summary: 'Tên, địa chỉ, tài khoản nhận chuyển khoản, hình thức phục vụ, tem cốc.',
  routes: ['/settings'],
  perms: ['settings.manage'],
  steps: [
    {
      target: 'settings-shop',
      route: '/settings',
      title: 'Thông tin quán',
      body: 'Điền tên quán, địa chỉ, số điện thoại. Các thông tin này in trên hóa đơn và hiện trên màn gọi số.',
      side: 'bottom',
    },
    {
      target: 'settings-bank',
      title: 'Tài khoản nhận chuyển khoản',
      body: 'Nhập mã ngân hàng, số tài khoản và tên chủ tài khoản để màn thanh toán tự hiện mã VietQR đúng số tiền.',
      side: 'bottom',
    },
    {
      target: 'settings-modes',
      title: 'Hình thức phục vụ',
      body: 'Bật các hình thức quán dùng: tại bàn, tại quầy, tự nhận đồ, mang về. Tại quầy mặc định thu tiền trước rồi mới gửi pha chế.',
      side: 'top',
    },
    {
      target: 'settings-labels',
      optional: true,
      title: 'Tem cốc',
      body: 'Chọn khổ tem dán cốc và bật tự in tem khi thu tiền xong.',
      side: 'top',
    },
    {
      target: 'settings-save',
      title: 'Lưu thay đổi',
      body: 'Bấm "Lưu thay đổi" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi quán đã có số điện thoại hoặc địa chỉ.',
      side: 'bottom',
    },
  ],
};

const menu: TourDef = {
  id: 'menu',
  title: 'Thực đơn',
  screen: 'Thực đơn',
  summary: 'Nhóm món, món có size, nhóm tùy chọn đường / đá / topping.',
  routes: ['/menu'],
  perms: ['menu.manage'],
  steps: [
    {
      target: 'menu-tabs',
      route: '/menu',
      title: 'Món, nhóm tùy chọn, nhóm món',
      body: 'Tạo nhóm món trước (Cafe, Trà sữa...), rồi nhóm tùy chọn dùng chung (Đường, Đá, Topping), sau cùng là món.',
      side: 'bottom',
    },
    {
      target: 'menu-add',
      route: '/menu',
      title: 'Thêm món',
      body: 'Mỗi món có giá, size (M / L, nóng / đá) và các nhóm tùy chọn áp dụng. Món hết nguyên liệu thì tắt "Còn hàng" để màn bán hàng không cho chọn.',
      side: 'left',
    },
  ],
};

const venue: TourDef = {
  id: 'venue',
  title: 'Khu vực và bàn',
  screen: 'Khu vực & bàn',
  summary: 'Khai báo khu vực (tầng, sân vườn) và bàn để phục vụ tại bàn.',
  routes: ['/venue'],
  perms: ['venue.manage'],
  steps: [
    {
      target: 'venue-tabs',
      route: '/venue',
      title: 'Khu vực và bàn',
      body: 'Thêm khu vực trước (Tầng 1, Sân vườn...), rồi thêm bàn vào từng khu vực. Quán chỉ bán mang đi thì có thể bỏ qua.',
      side: 'bottom',
    },
    {
      target: 'venue-add-area',
      optional: true,
      title: 'Thêm khu vực',
      body: 'Bấm để thêm khu vực mới. Bàn tạm không dùng thì khóa lại thay vì xóa.',
      side: 'left',
    },
  ],
};

const shift: TourDef = {
  id: 'shift',
  title: 'Ca và đối soát',
  screen: 'Ca & đối soát',
  summary: 'Mở ca với tiền đầu ca, xác nhận QR / chuyển khoản, đóng ca và đối soát tiền mặt.',
  routes: ['/shift'],
  perms: ['shift.manage'],
  steps: [
    {
      target: 'shift-open',
      route: '/shift',
      optional: true,
      title: 'Mở ca',
      body: 'Đầu ca nhập tiền mặt đang có trong két rồi bấm "Mở ca". Mọi khoản thu trong ca được cộng vào ca này.',
      side: 'bottom',
    },
    {
      target: 'shift-current',
      route: '/shift',
      optional: true,
      title: 'Trong ca và đóng ca',
      body: 'Xem tiền mặt đầu ca, đã thu, đã hoàn. Cuối ca đếm tiền trong két, nhập số đếm được rồi đóng ca: phần mềm tính chênh lệch.',
      side: 'bottom',
    },
    {
      target: 'shift-history',
      route: '/shift',
      title: 'Các ca trước',
      body: 'Lịch sử các ca đã đóng, ai mở, ai đóng, chênh lệch bao nhiêu.',
      side: 'top',
    },
  ],
};

const pos: TourDef = {
  id: 'pos',
  title: 'Bán hàng tại quầy',
  screen: 'Bán hàng',
  summary: 'Chọn món, size, đường, đá, topping; thu tiền trước hoặc gửi pha chế thu sau.',
  routes: ['/pos'],
  perms: ['order.create'],
  steps: [
    {
      target: 'pos-menu',
      route: '/pos',
      title: 'Chọn món',
      body: 'Bấm một món để chọn size, đường, đá, topping và số lượng. Giá tự cộng theo size và topping. Lọc theo nhóm món hoặc gõ tên để tìm.',
      side: 'right',
    },
    {
      target: 'pos-modes',
      title: 'Hình thức phục vụ',
      body: 'Tại quầy, tự nhận đồ hoặc mang về. Nhập tên khách hay số thẻ rung để gọi khi ly xong.',
      side: 'bottom',
    },
    {
      target: 'pos-cart',
      title: 'Đơn đang chọn',
      body: 'Hai ly khác size hoặc khác đường, đá là hai dòng riêng. Bấm một dòng để sửa, dùng +/- để đổi số lượng.',
      side: 'left',
    },
    {
      target: 'pos-submit',
      title: 'Thu tiền hoặc gửi pha chế',
      body: '"Thu tiền rồi gửi pha chế" mở màn thanh toán (tiền mặt, chuyển khoản, VietQR, thẻ). Khách trả sau thì "Gửi pha chế, thu sau". Chưa chắc thì "Lưu nháp".',
      side: 'top',
    },
    {
      target: 'pos-open-orders',
      optional: true, // chỉ hiện khi có đơn đang dở
      title: 'Đơn đang dở',
      body: 'Đơn đã gửi nhưng chưa trả tiền hoặc chưa giao hiện ở đây. Bấm vào đơn để thu tiếp, sửa hoặc in lại tem.',
      side: 'top',
    },
    {
      target: 'pos-to-map',
      optional: true,
      title: 'Khách ngồi bàn',
      body: 'Khách ngồi bàn thì mở bàn ở Sơ đồ bàn để gọi món theo bàn và thanh toán khi khách về.',
      side: 'bottom',
    },
  ],
};

const tableMap: TourDef = {
  id: 'table-map',
  title: 'Sơ đồ bàn',
  screen: 'Sơ đồ bàn',
  summary: 'Mở bàn, gọi món theo bàn, xem bàn đang có khách, chờ dọn.',
  routes: ['/map'],
  perms: ['table.view'],
  steps: [
    {
      target: 'map-legend',
      route: '/map',
      title: 'Trạng thái bàn',
      body: 'Màu cho biết bàn trống, có khách, đã trả tiền hay chờ dọn.',
      side: 'bottom',
    },
    {
      target: 'map-tables',
      optional: true,
      title: 'Bấm vào bàn',
      body: 'Bàn trống: mở bàn, nhập số khách rồi gọi món. Bàn có khách: gọi thêm, chuyển hoặc gộp bàn, tách đơn trả riêng, thanh toán.',
      side: 'top',
    },
  ],
};

const kitchen: TourDef = {
  id: 'kitchen',
  title: 'Quầy pha chế',
  screen: 'Quầy pha chế',
  summary: 'Xem ly cần pha theo đơn, theo bàn, theo món; bấm xong từng ly.',
  routes: ['/kitchen'],
  perms: ['prep.view'],
  steps: [
    {
      target: 'kitchen-views',
      route: '/kitchen',
      title: 'Ba cách xem',
      body: 'Theo đơn (pha theo thứ tự khách gọi), theo bàn, hoặc theo món (gộp số ly cùng món để pha một lượt).',
      side: 'bottom',
    },
    {
      target: 'kitchen-station',
      title: 'Lọc theo quầy',
      body: 'Chọn quầy cafe, quầy trà hay quầy nước ép để mỗi người chỉ thấy ly của mình. Đơn chờ lâu có viền đỏ.',
      side: 'left',
    },
  ],
};

const serving: TourDef = {
  id: 'serving',
  title: 'Ra đồ và gọi số',
  screen: 'Ra đồ & gọi số',
  summary: 'Giao ly đã pha xong, mở màn gọi số trên TV, in lại tem cốc.',
  routes: ['/serving'],
  perms: ['serve.confirm'],
  steps: [
    {
      target: 'serving-tv',
      route: '/serving',
      title: 'Màn gọi số trên TV',
      body: 'Mở trên TV hoặc màn hình phụ: hiện số đang pha và số mời nhận đồ, có chuông báo. Khách tự đến quầy khi thấy số của mình.',
      side: 'left',
    },
    {
      title: 'Giao ly cho khách',
      body: 'Ly pha xong hiện ở màn này theo từng đơn. Bấm "Đã giao" khi đưa ly cho khách hoặc mang ra bàn; số của khách tự rời màn gọi số.',
    },
  ],
};

const orders: TourDef = {
  id: 'orders',
  title: 'Lịch sử đơn',
  screen: 'Lịch sử đơn',
  summary: 'Tìm lại đơn theo ngày, hình thức, trạng thái; mở đơn để thu tiếp, hoàn tiền, in lại tem; xuất Excel.',
  routes: ['/orders'],
  perms: ['order.create'],
  steps: [
    {
      target: 'orders-filters',
      route: '/orders',
      title: 'Lọc đơn',
      body: 'Mặc định là đơn hôm nay. Chọn khoảng ngày, hình thức phục vụ, trạng thái đơn, trạng thái thanh toán, hoặc gõ mã đơn, ghi chú để tìm.',
      side: 'bottom',
    },
    {
      target: 'orders-list',
      optional: true, // chỉ có khi khoảng ngày đang lọc có đơn
      title: 'Danh sách đơn',
      body: 'Mỗi dòng là một đơn: mã, số gọi, giờ, bàn, số ly, tổng tiền, trạng thái và người tạo. Dòng trên cùng của màn cho biết số đơn và tổng tiền (không tính đơn đã hủy).',
      side: 'top',
    },
    {
      target: 'orders-list',
      optional: true,
      title: 'Mở một đơn',
      body: 'Bấm vào dòng để xem chi tiết: thu tiếp phần còn thiếu, đổi đồ uống, tách ly trả riêng, hủy ly hoặc hủy đơn kèm lý do và số tiền cần hoàn, in lại tem, xem hóa đơn.',
      side: 'top',
    },
    {
      target: 'orders-export',
      title: 'Xuất Excel',
      body: 'Tải danh sách đơn đúng theo bộ lọc đang chọn về máy để đối chiếu hoặc gửi kế toán.',
      side: 'left',
    },
  ],
};

const reports: TourDef = {
  id: 'reports',
  title: 'Báo cáo',
  screen: 'Báo cáo',
  summary: 'Doanh thu thực thu, theo phương thức thanh toán, theo giờ, món bán chạy; xuất Excel.',
  routes: ['/reports'],
  perms: ['report.view'],
  steps: [
    {
      target: 'reports-range',
      route: '/reports',
      title: 'Khoảng ngày',
      body: 'Chọn từ ngày, đến ngày để xem doanh thu của ngày, tuần hoặc tháng.',
      side: 'bottom',
    },
    {
      // luôn có khi số liệu tải xong (không đặt optional: bước có điều kiện được đếm theo lúc mở tour)
      target: 'reports-stats',
      title: 'Số liệu tổng',
      body: 'Doanh thu thực thu, số đơn và số ly, giảm giá và hoàn tiền. Bên dưới chia theo phương thức thanh toán, hình thức phục vụ, ngày, giờ và món.',
      side: 'bottom',
    },
    {
      target: 'reports-export',
      title: 'Xuất Excel',
      body: 'Tải báo cáo về máy để gửi kế toán hoặc lưu trữ.',
      side: 'left',
    },
  ],
};

export const TOURS: TourDef[] = [welcome, dashboard, shop, menu, venue, shift, pos, tableMap, kitchen, serving, orders, reports];

/**
 * Hành trình đầy đủ theo thứ tự công việc của quán: chuẩn bị quán (thông tin, thực đơn, bàn) → mở ca →
 * bán hàng → phục vụ bàn → pha chế → ra đồ → lịch sử đơn → báo cáo. Màn người dùng không có quyền thì tự bỏ qua
 * (vd. barista: Bắt đầu → Quầy pha chế → Ra đồ & gọi số).
 */
export const FULL_JOURNEY: JourneyDef = {
  id: 'journey-full',
  title: 'Hướng dẫn đầy đủ',
  summary: 'Đi lần lượt qua các màn của quán, từ chuẩn bị thực đơn, bàn, mở ca tới bán hàng, pha chế, ra đồ và xem báo cáo.',
  tourIds: ['welcome', 'dashboard', 'shop', 'menu', 'venue', 'shift', 'pos', 'table-map', 'kitchen', 'serving', 'orders', 'reports'],
  autoStartRoles: ['owner'],
};
export const JOURNEYS: JourneyDef[] = [FULL_JOURNEY];

/** Checklist người mới (chỉ hiện cho chủ quán, xem CHECKLIST_PERM). */
export const CHECKLIST: ChecklistItemDef[] = [
  { id: 'shop-info', title: 'Điền thông tin quán', tourId: 'shop', fact: 'shopInfo' },
  { id: 'menu', title: 'Tạo thực đơn', tourId: 'menu', fact: 'hasMenuItem' },
  { id: 'tables', title: 'Khai báo khu vực và bàn', tourId: 'venue', fact: 'hasTable' },
  { id: 'shift', title: 'Mở ca đầu tiên', tourId: 'shift', fact: 'hasShift' },
  { id: 'first-order', title: 'Bán và thu tiền đơn đầu tiên', tourId: 'pos', fact: 'hasPaidOrder' },
  { id: 'reports', title: 'Xem báo cáo', tourId: 'reports', events: ['visit:/reports'] },
];

/** Quyền cần có để thấy checklist người mới (chủ quán). */
export const CHECKLIST_PERM = 'settings.manage';

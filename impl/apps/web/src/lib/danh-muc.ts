/**
 * Bảng tra và kiểu dữ liệu của ba màn hình tách ra từ "Danh mục" cũ.
 *
 * KHÔNG có bảng MỤC MENU ở đây. Trước P22 màn hình Danh mục có một dải thẻ khai
 * ra ba mục ấy; giờ chúng là ba mục menu ngang hàng nên `DIEU_HUONG` bên
 * `can.ts` là nguồn DUY NHẤT — hai bảng cùng khai một danh sách là hai bảng sẽ
 * lệch nhau.
 *
 * `THE_SAN_PHAM` dưới đây là chuyện khác: một dải thẻ NẰM TRONG một màn hình,
 * không phải một tầng điều hướng. Nó không trùng với `DIEU_HUONG` chỗ nào.
 *
 * Danh mục tra cứu (tỉnh · bệnh viện · kênh) đã biến khỏi phần mềm ở `0026`:
 * ngưỡng chiết khấu chỉ còn khớp theo nhóm sản phẩm × loại khách hàng, và ba mã
 * ấy không còn chỗ nào để đi tới.
 *
 * "Người ký" đã XOÁ HẲN ở `0033` — lược đồ, API, test, và ba ô trộn `signer.*`
 * của mẫu hợp đồng. Nó gỡ khỏi giao diện từ 15/08 vì yêu cầu chưa rõ, và sống
 * tiếp một năm rưỡi ở trạng thái nửa vời: có API mà không có màn hình nào tạo
 * được dữ liệu cho nó. Khách hàng chốt 16/08 là hợp đồng không cần in tên người
 * ký của Công ty.
 */
import { rate2ToNumeric } from '@csbh/domain-policy';

/**
 * Hai thẻ của màn hình Sản phẩm — CHỈ Quản trị hệ thống thấy.
 *
 * Vai trò khác không có thẻ nào: họ chỉ đọc bảng sản phẩm, và một dải thẻ một
 * mục là một dải thẻ vô nghĩa.
 *
 * Thứ tự là thứ tự PHỤ THUỘC, không phải thứ tự quan trọng: nhóm là trường bắt
 * buộc của sản phẩm, nên người mở màn hình lần đầu mà chưa có nhóm nào sẽ đứng
 * ngay ở ô đầu tiên của biểu mẫu tạo sản phẩm. Nhưng thẻ Sản phẩm vẫn đứng
 * TRƯỚC vì đó là việc hàng ngày, còn thêm nhóm là việc vài lần một năm.
 */
export type TheSanPhamKhoa = 'san-pham' | 'nhom';

export const THE_SAN_PHAM: { khoa: TheSanPhamKhoa; nhan: string }[] = [
  { khoa: 'san-pham', nhan: 'Sản phẩm' },
  { khoa: 'nhom', nhan: 'Nhóm sản phẩm' },
];

/*
 * `khongDau`, `locSanPham` và `locQuyDinh` ĐÃ GỠ ở `0049`.
 *
 * Cả ba lọc trên mảng ĐÃ TẢI VỀ, mà màn hình chỉ tải 200 dòng đầu — nên vượt 200
 * dòng là gõ tên một thứ có thật vẫn ra "không tìm thấy", trái muc 11.3. Việc
 * tìm chuyển hẳn sang máy chủ (`?q=`), và phép bỏ dấu giờ có hai bản: `norm()`
 * ở `@csbh/http-kit` cho từ khoá, `sys.khong_dau()` trong CSDL cho cột chuẩn
 * hoá. Một ca kiểm thử giữ hai bản bằng nhau.
 *
 * Giao diện KHÔNG còn bản thứ ba: một phép chuẩn hoá chạy ở trình duyệt mà lệch
 * với máy chủ chỉ tạo ra kết quả khác nhau ở hai nơi cho cùng một từ khoá.
 */

export const LOAI_GIA = ['GIA_BAN_CONG_TY'] as const;
export type LoaiGia = (typeof LOAI_GIA)[number];

/**
 * Nhãn để HIỂN THỊ, rộng hơn danh sách đặt được.
 *
 * Vẫn biết `GIA_BAN_BUON` vì lịch sử giá có thể còn dòng cũ ghi trước khi loại
 * đó rút khỏi danh mục — bảng lịch sử phải đọc ra chữ, không phải mã enum trần.
 */
export const NHAN_LOAI_GIA: Record<string, string> = {
  GIA_BAN_CONG_TY: 'Giá bán Công ty',
  GIA_BAN_BUON: 'Giá bán buôn (đã rút khỏi danh mục)',
};

export const TRANG_THAI_SAN_PHAM = ['DANG_AP_DUNG', 'DA_VO_HIEU_HOA'] as const;
export type TrangThaiSanPham = (typeof TRANG_THAI_SAN_PHAM)[number];

export const NHAN_TRANG_THAI_SAN_PHAM: Record<TrangThaiSanPham, string> = {
  DANG_AP_DUNG: 'Đang áp dụng',
  DA_VO_HIEU_HOA: 'Đã vô hiệu hoá',
};

/**
 * Khoá màu của nhãn trạng thái sản phẩm (`0123`) — tên lớp CSS, không phải mã màu.
 *
 * DÙNG LẠI hai khoá của nhãn trạng thái hồ sơ (`nhan-hieu-luc`, `nhan-hong`)
 * thay vì dựng cặp token thứ ba. Xanh và đỏ ở đây nói đúng thứ chúng nói ở kia —
 * đang dùng được, và đã dừng — nên một bảng màu riêng cho danh mục là hai chỗ
 * phải giữ đồng bộ mãi mãi để trông giống hệt nhau.
 *
 * Bảng TRA chứ không phải `if`: cùng lý do đã ghi ở `NHOM_MAU` trong `format.ts`
 * — một phép suy từ tên trạng thái sẽ lặng lẽ nuốt bất kỳ trạng thái nào thêm về
 * sau, còn thiếu một dòng ở đây thì TypeScript báo ngay.
 */
export const MAU_TRANG_THAI_SAN_PHAM: Record<TrangThaiSanPham, string> = {
  DANG_AP_DUNG: 'hieu-luc',
  DA_VO_HIEU_HOA: 'hong',
};

/** Ba loại khách hàng (CUST-06). Ngưỡng chiết khấu khai theo từng loại. */
export const LOAI_KHACH_HANG = [1, 2, 3] as const;

/**
 * TÊN THẬT của ba loại khách hàng (`0139`, khách hàng chốt 27/08).
 *
 * Chú thích cũ ở đây đoán trước đúng lượt này: *"khi nghiệp vụ đặt tên thật cho
 * ba loại thì chỉ sửa ở đây"*. Hôm nay là ngày ấy, và quả thật chỉ sửa ở đây —
 * bốn màn hình gọi `nhanLoaiKhach()` chứ không chỗ nào tự nội suy `Loại ${n}`.
 */
export const TEN_LOAI_KHACH: Record<number, string> = {
  1: 'Hộ kinh doanh của khách hàng',
  2: 'Hộ kinh doanh cộng tác',
  3: 'Hộ kinh doanh/ Công ty điểm trưng bày hàng',
};

/**
 * Nhãn của một loại khách hàng — `Loại 2 - Hộ kinh doanh cộng tác`.
 *
 * GIỮ chữ *Loại n* ở đầu chứ không thay hẳn bằng tên: con số ấy là thứ **quy
 * định chiết khấu khai theo** (`CK-SUA-L1` áp cho *loại 1*), và nó xuất hiện ở
 * màn hình Chiết khấu, trong file Excel nhập danh mục, trong câu báo lỗi. Bỏ nó
 * đi thì người đọc phải tự dịch tên sang số mỗi lần đối chiếu hai màn hình.
 *
 * Giá trị lạ vẫn hiện ra được — dữ liệu cũ không bao giờ nên hiện thành ô trống,
 * và một loại 4 lọt vào thì `Loại 4` đọc được hơn hẳn một ô rỗng.
 */
export const nhanLoaiKhach = (n: number): string => {
  const t = TEN_LOAI_KHACH[n];
  return t ? `Loại ${n} - ${t}` : `Loại ${n}`;
};

/**
 * ĐIỀU KHOẢN THANH TOÁN (`0138`) — bản sao phía giao diện.
 *
 * Máy chủ giữ bản gốc ở `services/customer/src/customers/dieu-khoan.ts` và dựng
 * sẵn câu chữ trả về; giao diện cần bảng này vì nó phải VẼ Ô CHỌN, tức phải biết
 * ba phương án trước khi người dùng chọn cái nào.
 *
 * Hai bản sao là chuyện chấp nhận có ý thức, cùng lối với bảng quyền của
 * `can.ts`: có một ca kiểm đối chiếu chúng, nên lệch là đỏ chứ không lặng lẽ.
 */
export const DIEU_KHOAN_NO = ['SAU_NHAN_HANG', 'GOI_DON_90', 'KHAC'] as const;

export type DieuKhoanNo = (typeof DIEU_KHOAN_NO)[number];

/**
 * Câu chữ trên ô chọn.
 *
 * *Khác* mang thêm chữ *(tự nhập)* — nhãn ấy CHỈ có trên ô chọn, không đi vào
 * dữ liệu: chọn nó xong thì thứ hiện ra và thứ in ra là câu người dùng gõ.
 */
export const NHAN_DIEU_KHOAN_NO: Record<DieuKhoanNo, string> = {
  SAU_NHAN_HANG: 'Thanh toán sau khi nhận hàng',
  GOI_DON_90: 'Thanh toán gối đơn, công nợ không quá 90 ngày',
  KHAC: 'Khác (tự nhập)',
};

/**
 * SỐ ĐIỆN THOẠI: ĐÚNG 10 CHỮ SỐ (`0223`) — bản sao phía giao diện.
 *
 * Bản gốc là `chuanSoDienThoai` ở `services/customer/src/customers/so-dien-thoai.ts`;
 * giao diện cần nó để báo đỏ NGAY DƯỚI Ô và làm xám nút Lưu trước khi gửi.
 * Dấu cách, dấu chấm, gạch ngang không tính — máy chủ bỏ chúng đi lúc ghi.
 * `tests/http/so-dien-thoai.test.ts` chạy một bảng ca qua cả hai bản.
 */
export const laSoDienThoai = (s: string): boolean => /^\d{10}$/.test(s.replace(/[\s.-]/g, ''));

/**
 * CHỨC DANH NGƯỜI ĐẠI DIỆN (`0223`, khách hàng chốt 27/09) — ô chọn hai
 * phương án cộng *Khác*.
 *
 * KHÔNG có mã nào: thứ lưu xuống CSDL là CHÍNH câu chữ (`Giám đốc`), vì nó in
 * thẳng ra tờ CSBH và máy chủ vẫn nhận chữ tự do — *Khác* nghĩa là chữ tự do.
 * Nên danh sách này chỉ sống ở giao diện: nó quyết định ô chọn vẽ gì, không
 * quyết định cái gì hợp lệ.
 */
export const CHUC_DANH_DAI_DIEN = ['Giám đốc', 'Chủ hộ kinh doanh'] as const;

/** Giá trị của mục *Khác* trên ô chọn — không bao giờ đi xuống máy chủ. */
export const CHUC_DANH_KHAC = '__khac__';

/**
 * Chia một chức danh ĐÃ LƯU thành (mục chọn, chữ tự gõ).
 *
 * Chức danh cũ ngoài danh sách (`Chủ nhà thuốc`, `Trưởng khoa`…) hiện thành
 * *Khác* kèm đúng chữ ấy trong ô gõ — không bao giờ thành ô trống, vì lượt Lưu
 * tiếp theo sẽ lặng lẽ xoá mất nó (bài học `0205`).
 */
export const tachChucDanh = (luu: string): { chon: string; khac: string } => {
  const s = luu.trim();
  if (s === '') return { chon: '', khac: '' };
  return (CHUC_DANH_DAI_DIEN as readonly string[]).includes(s)
    ? { chon: s, khac: '' }
    : { chon: CHUC_DANH_KHAC, khac: s };
};

/** Ngược lại: (mục chọn, chữ tự gõ) → chuỗi gửi lên máy chủ. */
export const gopChucDanh = (chon: string, khac: string): string =>
  chon === CHUC_DANH_KHAC ? khac.trim() : chon;

/**
 * SÁU MƯƠI BA TỈNH, THÀNH PHỐ (`0205`) — bản sao phía giao diện.
 *
 * Máy chủ giữ bản gốc kèm toàn bộ lập luận ở
 * `services/customer/src/customers/tinh-thanh.ts`; giao diện cần bảng này vì nó
 * phải VẼ Ô CHỌN, tức phải biết 63 tên trước khi người dùng chọn cái nào. Hai
 * bản sao là chuyện chấp nhận có ý thức, cùng lối với `DIEU_KHOAN_NO` ngay trên:
 * có một ca kiểm đối chiếu chúng, nên lệch là đỏ chứ không lặng lẽ.
 *
 * Thứ tự A–Z bỏ dấu — đúng thứ tự phím tắt gõ-để-nhảy của `<select>` đi theo.
 */
export const TINH_THANH = [
  'An Giang',
  'Bà Rịa - Vũng Tàu',
  'Bắc Giang',
  'Bắc Kạn',
  'Bạc Liêu',
  'Bắc Ninh',
  'Bến Tre',
  'Bình Định',
  'Bình Dương',
  'Bình Phước',
  'Bình Thuận',
  'Cà Mau',
  'Cần Thơ',
  'Cao Bằng',
  'Đà Nẵng',
  'Đắk Lắk',
  'Đắk Nông',
  'Điện Biên',
  'Đồng Nai',
  'Đồng Tháp',
  'Gia Lai',
  'Hà Giang',
  'Hà Nam',
  'Hà Nội',
  'Hà Tĩnh',
  'Hải Dương',
  'Hải Phòng',
  'Hậu Giang',
  'Hồ Chí Minh',
  'Hòa Bình',
  'Hưng Yên',
  'Khánh Hòa',
  'Kiên Giang',
  'Kon Tum',
  'Lai Châu',
  'Lâm Đồng',
  'Lạng Sơn',
  'Lào Cai',
  'Long An',
  'Nam Định',
  'Nghệ An',
  'Ninh Bình',
  'Ninh Thuận',
  'Phú Thọ',
  'Phú Yên',
  'Quảng Bình',
  'Quảng Nam',
  'Quảng Ngãi',
  'Quảng Ninh',
  'Quảng Trị',
  'Sóc Trăng',
  'Sơn La',
  'Tây Ninh',
  'Thái Bình',
  'Thái Nguyên',
  'Thanh Hóa',
  'Thừa Thiên Huế',
  'Tiền Giang',
  'Trà Vinh',
  'Tuyên Quang',
  'Vĩnh Long',
  'Vĩnh Phúc',
  'Yên Bái',
] as const;

export type SanPham = {
  id: string;
  code: string;
  name: string;
  groupCode: string;
  status: TrangThaiSanPham;
  /**
   * Giá bán Công ty hiện hành (`0123`).
   *
   * `null` chỉ còn ở dữ liệu CŨ: từ `0123` không tạo được sản phẩm nào không có
   * giá. Bảng vẫn phải vẽ được `null` — dữ liệu cũ không tự biến mất, và một ô
   * hiện `NaN` thì tệ hơn một dấu gạch.
   */
  price: string | null;
};

export type NhomSanPham = { id: string; code: string; name: string };

export type DongGia = {
  priceType: LoaiGia;
  amount: string;
  effectiveFrom: string;
  /** Thời điểm GHI dòng này (`0126`) — phân biệt mấy lần sửa trong cùng một ngày. */
  createdAt: string;
};

export type QuyDinhChietKhau = {
  /** Khoá riêng (`0289`) — người dùng không thấy; mã bên dưới chỉ là TÊN và sửa được. */
  id: string;
  /** Mã do Quản trị đặt, hiện ở cột *Id*; SỬA ĐƯỢC từ `0289`. */
  code: string;
  /** `false` = đã vô hiệu hoá (`0289`): không còn được chọn khi lập hồ sơ, mở lại được. */
  isActive: boolean;
  /** HAI chiều khớp, không hơn (`0026`). `null` nghĩa là "mọi giá trị". */
  productGroupCode: string | null;
  /** TẬP loại khách (`0280`); `null` = mọi loại. Một quy định mang nhiều loại, không phải nhiều dòng. */
  customerTypes: number[] | null;
  effectiveFrom: string;
  thresholdRate2: number;
  specificity: number;
};

/** Ảnh chụp một quy định trong lịch sử (`0289`) — khớp `AnhQuyDinh` của máy chủ. */
export type AnhQuyDinh = {
  code: string;
  productGroupCode: string | null;
  customerTypes: number[] | null;
  effectiveFrom: string;
  thresholdRate2: number;
  isActive: boolean;
};

export type DongLichSuQuyDinh = {
  stt: string;
  action: 'TAO' | 'SUA' | 'VO_HIEU' | 'MO_LAI';
  changedAt: string;
  before: AnhQuyDinh | null;
  after: AnhQuyDinh;
};

export const NHAN_HANH_DONG_QUY_DINH: Record<DongLichSuQuyDinh['action'], string> = {
  TAO: 'Tạo quy định',
  SUA: 'Sửa',
  VO_HIEU: 'Vô hiệu hoá',
  MO_LAI: 'Mở lại',
};

/**
 * Các giá trị đã đổi giữa hai ảnh chụp, mỗi dòng một câu *Tên: cũ → mới* (`0289`).
 *
 * `truoc` rỗng (lượt tạo) thì liệt kê giá trị khởi đầu. Hàm THUẦN để ca kiểm gọi thẳng: phần
 * này là chỗ duy nhất quyết định lịch sử nói gì với người đọc, và nó không có chỗ nào khác để
 * so lại.
 */
export function thayDoiQuyDinh(truoc: AnhQuyDinh | null, sau: AnhQuyDinh): string[] {
  const nhom = (a: AnhQuyDinh) => a.productGroupCode ?? 'mọi nhóm';
  const loai = (a: AnhQuyDinh) => tomTatLoaiKhach(a.customerTypes ?? []);
  const nguong = (a: AnhQuyDinh) => `${phanTramTuNguong(a.thresholdRate2)}%`;
  const cot: [string, (a: AnhQuyDinh) => string][] = [
    ['Mã', (a) => a.code],
    ['Nhóm sản phẩm', nhom],
    ['Loại khách hàng', loai],
    ['Ngưỡng', nguong],
    ['Hiệu lực từ', (a) => ngayTuAnh(a.effectiveFrom)],
  ];
  if (truoc === null) return cot.map(([ten, lay]) => `${ten}: ${lay(sau)}`);
  return cot
    .filter(([, lay]) => lay(truoc) !== lay(sau))
    .map(([ten, lay]) => `${ten}: ${lay(truoc)} → ${lay(sau)}`);
}

const ngayTuAnh = (v: string): string => {
  const [y, m, d] = v.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};

/**
 * Ngưỡng lưu dưới dạng PHẦN VẠN (basis point ×100): `int(0, 10_000)` ở máy chủ,
 * tức 10 000 = 100%. Giao diện nhập và hiện bằng phần trăm.
 *
 * Đổi ở đúng một chỗ. Rải phép chia 100 khắp các màn hình là cách chắc chắn để
 * có ngày một chỗ quên, và một ngưỡng sai 100 lần thì không ai đọc ra ngay.
 *
 * `0193` — "MỘT CHỖ" ẤY LÀ `rate2ToNumeric`, không phải dòng này.
 *
 * Câu trên đúng trong phạm vi gói giao diện, và đó chính là chỗ hở: `Rate2` là
 * kiểu của `domain-policy`, phép đổi của nó sống ở đó, mà dòng này chép lại phép
 * đổi ấy rồi thêm dấu phẩy. Hai bản khởi đầu bằng nhau nên không ai thấy — cho
 * tới ngày một bên đổi quy tắc làm tròn.
 *
 * Hàm KHÔNG bỏ đi: nó còn làm một việc thứ hai mà `rate2ToNumeric` cố ý không
 * làm — đổi sang dấu phẩy để BÀY RA. Chuỗi dấu chấm là dạng của CSDL và của API.
 */
export const phanTramTuNguong = (n: number): string => rate2ToNumeric(n).replace('.', ',');

/**
 * Đọc một con số người dùng gõ, chấp nhận CẢ dấu phẩy lẫn dấu chấm thập phân.
 *
 * Quy ước tiếng Việt là dấu phẩy (`FE-27`) và ô nhập hiển thị dấu phẩy, nhưng
 * bàn phím số trên laptop chỉ có dấu chấm. Nhận cả hai là nhận đúng những gì
 * người ta thật sự gõ; ép một kiểu là thỉnh thoảng có người nhập xong thấy ô
 * báo "không phải số" mà không hiểu vì sao.
 *
 * Trả `NaN` khi không đọc được — người gọi tự quyết định coi đó là lỗi hay là
 * trạng thái gõ dở.
 */
export const doiSoThapPhan = (s: string): number => {
  const t = s.trim().replace(',', '.');
  return t === '' ? NaN : Number(t);
};

export const nguongTuPhanTram = (s: string): number => Math.round(doiSoThapPhan(s) * 100);

/** Câu mô tả phạm vi áp dụng của một quy định — hai ô rời rạc đọc rất khó. */
export function phamViChietKhau(q: QuyDinhChietKhau): string {
  return [
    q.productGroupCode ? `nhóm ${q.productGroupCode}` : 'mọi nhóm sản phẩm',
    tomTatLoaiKhach(q.customerTypes ?? []),
  ].join(' · ');
}

/**
 * Câu nói tập loại khách của một quy định: *mọi loại khách* · *khách loại 1* · *khách loại 1 và 3*.
 *
 * Rỗng VÀ đủ cả ba loại đều đọc là *mọi loại khách* — máy chủ cũng chuẩn hoá hai cách viết ấy về
 * một (`chuanLoaiKhach`), nên màn hình không được hiện hai câu khác nhau cho cùng một quy định.
 */
export function tomTatLoaiKhach(loai: readonly number[]): string {
  const tap = [...new Set(loai)].sort((a, b) => a - b);
  if (tap.length === 0 || tap.length >= LOAI_KHACH_HANG.length) return 'mọi loại khách';
  return `khách loại ${tap.join(' và ')}`;
}


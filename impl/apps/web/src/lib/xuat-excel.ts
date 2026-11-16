/**
 * Phần THUẦN của *Xuất Excel* (`0304`): danh sách cột người dùng tích chọn, cột luôn có, cột đã nhớ, và phép
 * tính cửa sổ dòng của bảng xem trước.
 *
 * `COT_XUAT` là bản chép của `COLUMNS` ở `services/reporting/src/exports/sheet.ts` (gói giao diện không phụ thuộc
 * mã service). Có ca đối chiếu ở `tests/http/xuat-excel-cot.test.ts`: cùng khoá, cùng THỨ TỰ, cùng tên cột — tên
 * trên ô tích phải là tên cột người dùng sẽ thấy trong file.
 */

export type NhomCot = 'ho-so' | 'san-pham';
export type KieuCot = 'chu' | 'tien' | 'ty-le' | 'ngay' | 'ngay-gio' | 'co-khong' | 'trang-thai' | 'so';

export type CotXuat = {
  khoa: string;
  nhan: string;
  nhom: NhomCot;
  kieu: KieuCot;
  /** Bề rộng cột bảng xem trước, đơn vị `rem` — bảng `table-layout: fixed` để cột không nhảy khi cuộn. */
  rong: number;
};

/** THỨ TỰ = thứ tự cột trong file. Đừng sắp lại ở đây: ca đối chiếu đòi khớp `COLUMNS` từng vị trí. */
export const COT_XUAT: readonly CotXuat[] = [
  { khoa: 'code', nhan: 'Mã hồ sơ', nhom: 'ho-so', kieu: 'chu', rong: 13 },
  { khoa: 'versionNo', nhan: 'Phiên bản', nhom: 'ho-so', kieu: 'so', rong: 6 },
  { khoa: 'status', nhan: 'Trạng thái', nhom: 'ho-so', kieu: 'trang-thai', rong: 13 },
  { khoa: 'customerCode', nhan: 'Mã khách hàng', nhom: 'ho-so', kieu: 'chu', rong: 8 },
  { khoa: 'customerName', nhan: 'Tên khách hàng', nhom: 'ho-so', kieu: 'chu', rong: 16 },
  { khoa: 'registeredAddress', nhan: 'Địa chỉ đăng ký', nhom: 'ho-so', kieu: 'chu', rong: 18 },
  { khoa: 'taxId', nhan: 'Mã số thuế', nhom: 'ho-so', kieu: 'chu', rong: 8 },
  { khoa: 'appliedDate', nhan: 'Ngày áp dụng', nhom: 'ho-so', kieu: 'ngay', rong: 7 },
  { khoa: 'approvedAt', nhan: 'Thời gian duyệt', nhom: 'ho-so', kieu: 'ngay-gio', rong: 9 },
  { khoa: 'requesterName', nhan: 'Người đề nghị', nhom: 'ho-so', kieu: 'chu', rong: 10 },
  { khoa: 'tdvName', nhan: 'TDV phụ trách', nhom: 'ho-so', kieu: 'chu', rong: 10 },
  { khoa: 'createdAt', nhan: 'Ngày tạo', nhom: 'ho-so', kieu: 'ngay-gio', rong: 9 },
  { khoa: 'productCode', nhan: 'Mã sản phẩm', nhom: 'san-pham', kieu: 'chu', rong: 8 },
  { khoa: 'productName', nhan: 'Tên sản phẩm', nhom: 'san-pham', kieu: 'chu', rong: 18 },
  { khoa: 'groupCode', nhan: 'Nhóm SP', nhom: 'san-pham', kieu: 'chu', rong: 6 },
  { khoa: 'companyPrice', nhan: 'Giá bán Công ty', nhom: 'san-pham', kieu: 'tien', rong: 7 },
  { khoa: 'wholesalePrice', nhan: 'Giá bán buôn', nhom: 'san-pham', kieu: 'tien', rong: 7 },
  { khoa: 'cpbhTotal', nhan: 'CPBH', nhom: 'san-pham', kieu: 'tien', rong: 6 },
  { khoa: 'netPrice', nhan: 'Giá thu về', nhom: 'san-pham', kieu: 'tien', rong: 7 },
  { khoa: 'discountRate', nhan: 'Chiết khấu (%)', nhom: 'san-pham', kieu: 'ty-le', rong: 6 },
  { khoa: 'threshold', nhan: 'Ngưỡng (%)', nhom: 'san-pham', kieu: 'ty-le', rong: 6 },
  { khoa: 'overThreshold', nhan: 'Vượt ngưỡng', nhom: 'san-pham', kieu: 'co-khong', rong: 6 },
  { khoa: 'province', nhan: 'Tỉnh/Thành phố', nhom: 'ho-so', kieu: 'chu', rong: 9 },
];

/** Hai cột luôn có (chốt 16/11/2026) — khớp `COT_LUON_CO` của máy chủ, có ca đối chiếu. */
export const COT_LUON_CO: readonly string[] = ['code', 'productName'];

/** Trần số dòng bản xem trước VÀ file — khớp `EXPORT_MAX_ROWS` của máy chủ. */
export const TRAN_DONG = 20_000;

export const TAT_CA_COT: readonly string[] = COT_XUAT.map((c) => c.khoa);

/**
 * Chuẩn hoá một tập cột: bỏ khoá lạ, thêm hai cột luôn có, xếp theo thứ tự file. Dùng cho cả lượt đọc từ bộ
 * nhớ trình duyệt (dữ liệu cũ có thể mang khoá đã gỡ) lẫn lượt tích/bỏ tích.
 */
export function chuanTapCot(ds: Iterable<string>): string[] {
  const tap = new Set<string>(COT_LUON_CO);
  for (const k of ds) if (TAT_CA_COT.includes(k)) tap.add(k);
  return TAT_CA_COT.filter((k) => tap.has(k));
}

/** Phần của `Storage` dùng tới — khai riêng vì tệp này còn được dịch ở phía máy chủ (ca đối chiếu), nơi không có `lib.dom`. */
type Kho = { getItem(k: string): string | null; setItem(k: string, v: string): void };

/** Khoá bộ nhớ trình duyệt — mỗi người một trình duyệt, đủ cho *"nhớ lần chọn trước"*. */
export const KHOA_NHO_COT = 'csbh:xuat-excel:cot';

/**
 * Lần chọn trước; lần đầu (hoặc bộ nhớ hỏng / bị chặn) là ĐỦ cột. Mọi lượt đọc bọc `try` — trình duyệt chặn
 * lưu trữ thì ném ngay ở chỗ truy cập `localStorage`, và hộp chọn cột không được vì thế mà không mở.
 */
export function docCotDaNho(kho: Pick<Kho, 'getItem'> | null = layKho()): string[] {
  try {
    const tho = kho?.getItem(KHOA_NHO_COT);
    if (!tho) return [...TAT_CA_COT];
    const v: unknown = JSON.parse(tho);
    if (!Array.isArray(v)) return [...TAT_CA_COT];
    return chuanTapCot(v.filter((x): x is string => typeof x === 'string'));
  } catch {
    return [...TAT_CA_COT];
  }
}

export function ghiCotDaNho(cot: readonly string[], kho: Pick<Kho, 'setItem'> | null = layKho()): void {
  try {
    kho?.setItem(KHOA_NHO_COT, JSON.stringify(cot));
  } catch {
    // Không nhớ được thì lần sau mở ra đủ cột — một tiện ích mất, không phải một lỗi cần báo.
  }
}

function layKho(): Kho | null {
  try {
    return (globalThis as { localStorage?: Kho }).localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Cửa sổ dòng đang nhìn thấy của bảng xem trước — chỉ vẽ những dòng này (cộng `du` dòng mỗi phía), vì vẽ đủ
 * 20.000 dòng × 23 ô là gần nửa triệu nút DOM. Hàng cao cố định (`caoDong`) nên phép tính là phép chia.
 * Trả `[dau, cuoi)` theo chỉ số 0.
 */
export function cuaSo(
  cuonDoc: number,
  caoKhung: number,
  caoDong: number,
  tong: number,
  du = 12,
): { dau: number; cuoi: number } {
  if (tong <= 0 || caoDong <= 0) return { dau: 0, cuoi: 0 };
  const dau = Math.max(0, Math.floor(cuonDoc / caoDong) - du);
  const cuoi = Math.min(tong, Math.ceil((cuonDoc + Math.max(caoKhung, 0)) / caoDong) + du);
  return { dau, cuoi: Math.max(dau, cuoi) };
}

/** Dòng ĐANG NHÌN THẤY (theo số thứ tự từ 1) cho câu *"Đang xem dòng a–b / N"* — không tính phần dư. */
export function dongDangXem(
  cuonDoc: number,
  caoKhung: number,
  caoDong: number,
  tong: number,
): { tu: number; den: number } {
  if (tong <= 0 || caoDong <= 0) return { tu: 0, den: 0 };
  const tu = Math.min(tong, Math.floor(cuonDoc / caoDong) + 1);
  const den = Math.min(tong, Math.max(tu, Math.floor((cuonDoc + caoKhung) / caoDong)));
  return { tu, den };
}

/**
 * Câu chữ thông báo THÔNG TIN GIAO HÀNG (`0299`) — hàm THUẦN, một chỗ cho cả chuông lẫn thư (`0096`).
 *
 * Người nhận và BẬC đã tính sẵn ở `customer` (`giao-hang/luong.ts` → hai tập id `viec`/`tin` trong sự
 * kiện), nên ở đây chỉ còn câu chữ. Cùng lối hai bậc của hồ sơ CSBH (`0192`, `0195`):
 *
 *   - bậc VIỆC là MỆNH LỆNH gọi tên việc của người đọc (*"Duyệt thông tin giao hàng — …"*);
 *   - bậc TIN là CÂU KỂ (*"Kế toán đã duyệt thông tin giao hàng — …"*).
 *
 * Bất biến (có ca kiểm): ở mọi sự kiện có cả hai bậc, hai tiêu đề KHÁC nhau.
 */
export type Bac = 'VIEC' | 'TIN';
export type SuKienGh = 'GUI' | 'TBP_DUYET' | 'TBP_KHONG' | 'KT_DUYET' | 'KT_KHONG';
export type LoaiGh = 'THEM' | 'SUA' | 'XOA';
export type NoiDung = { diaChi: string; tenNguoiNhan: string; sdtNguoiNhan: string };

export type ThuGiaoHang = {
  suKien: SuKienGh;
  loai: LoaiGh;
  customerId: string;
  customerCode: string;
  customerName: string;
  /** Với SỬA: ba giá trị ĐỀ XUẤT; `cu` là bản đang áp dụng. */
  noiDung: NoiDung;
  cu: NoiDung | null;
  ghiChu: string | null;
  ghiChuKhongDuyet: string | null;
  tenNguoiLam: string | null;
  tenTbp: string | null;
  tenKeToan: string | null;
  at: string | null;
};

const SU_KIEN: readonly SuKienGh[] = ['GUI', 'TBP_DUYET', 'TBP_KHONG', 'KT_DUYET', 'KT_KHONG'];
const LOAI: readonly LoaiGh[] = ['THEM', 'SUA', 'XOA'];
const chuoi = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null);
const noiDungCua = (v: unknown): NoiDung | null => {
  if (typeof v !== 'object' || v === null) return null;
  const o = v as Record<string, unknown>;
  const d = chuoi(o['diaChi']);
  const t = chuoi(o['tenNguoiNhan']);
  const s = chuoi(o['sdtNguoiNhan']);
  return d && t && s ? { diaChi: d, tenNguoiNhan: t, sdtNguoiNhan: s } : null;
};

/**
 * Đọc thân sự kiện. `null` = thân hỏng — phía gọi đưa vào DLQ chứ không đoán.
 *
 * Liệt kê từng trường như `MailEvent` (bẫy `0190`): thêm khoá vào sự kiện mà quên ở đây thì dòng ấy
 * lặng lẽ vắng mặt trong thư — nên mọi khoá BẮT BUỘC đều trả `null` khi thiếu, và có ca kiểm đi hết
 * đường từ `customer` tới Mailpit.
 */
export function docThuGiaoHang(p: Record<string, unknown>): ThuGiaoHang | null {
  const suKien = p['suKien'] as SuKienGh;
  const loai = p['loai'] as LoaiGh;
  const customerId = chuoi(p['customerId']);
  const nd = noiDungCua(p);
  if (!SU_KIEN.includes(suKien) || !LOAI.includes(loai) || !customerId || !nd) return null;
  return {
    suKien,
    loai,
    customerId,
    customerCode: chuoi(p['customerCode']) ?? '',
    customerName: chuoi(p['customerName']) ?? '',
    noiDung: nd,
    cu: noiDungCua(p['cu']),
    ghiChu: chuoi(p['ghiChu']),
    ghiChuKhongDuyet: chuoi(p['ghiChuKhongDuyet']),
    tenNguoiLam: chuoi(p['tenNguoiLam']),
    tenTbp: chuoi(p['tenTbp']),
    tenKeToan: chuoi(p['tenKeToan']),
    at: chuoi(p['at']),
  };
}

const viecLoai: Record<LoaiGh, string> = {
  THEM: 'thông tin giao hàng',
  SUA: 'sửa thông tin giao hàng',
  XOA: 'xoá thông tin giao hàng',
};
const nhanLoai: Record<LoaiGh, string> = { THEM: 'Thêm mới', SUA: 'Đề xuất sửa', XOA: 'Đề xuất xoá' };
const khach = (t: ThuGiaoHang) => `${t.customerCode} ${t.customerName}`.trim();

/** Tiêu đề chuông (không mã khách thừa) — và là gốc của chủ đề thư. */
export function tieuDeGiaoHang(t: ThuGiaoHang, bac: Bac): string {
  const ten = t.customerName || t.customerCode;
  if (bac === 'VIEC') {
    // Việc của TBP (lúc gửi) và của Kế toán (sau khi TBP duyệt): DUYỆT.
    if (t.suKien === 'GUI' || t.suKien === 'TBP_DUYET') return `Duyệt ${viecLoai[t.loai]} — ${ten}`;
    // Việc của TDV khi thông tin THÊM MỚI bị từ chối: sửa-gửi lại hoặc xoá.
    return `Xem lại thông tin giao hàng không được duyệt — ${ten}`;
  }
  const ai = t.suKien.startsWith('TBP') ? 'Trưởng bộ phận' : 'Kế toán';
  const dong = t.suKien.endsWith('DUYET') ? 'đã duyệt' : 'không duyệt';
  return `${ai} ${dong} ${viecLoai[t.loai]} — ${ten}`;
}

/** Dòng mô tả ngắn dưới tiêu đề chuông. Ghi chú không duyệt CHỈ đi ở đây và trong thư (chốt 15/11). */
export function moTaGiaoHang(t: ThuGiaoHang, bac: Bac): string {
  const nd = t.noiDung;
  const phan = [`${nhanLoai[t.loai]} · ${nd.diaChi} · ${nd.tenNguoiNhan} · ${nd.sdtNguoiNhan}`];
  if (bac === 'VIEC' && t.suKien === 'TBP_DUYET' && t.tenTbp) phan.push(`Trưởng bộ phận ${t.tenTbp} đã duyệt`);
  if (t.suKien === 'GUI' && t.ghiChu) phan.push(`Ghi chú: "${t.ghiChu}"`);
  if (t.ghiChuKhongDuyet) phan.push(`Ghi chú: "${t.ghiChuKhongDuyet}"`);
  return phan.join(' · ');
}

/** Liên kết: trang khách hàng, cuộn tới mục thông tin giao hàng. */
export const duongDanGiaoHang = (t: ThuGiaoHang): string => `/khach-hang/${t.customerId}#giao-hang`;

/**
 * TIÊU ĐỀ thư giao hàng — CỐ ĐỊNH THEO KHÁCH HÀNG (`0332`, khách hàng chốt 07/12): `[CSBH] Thông tin giao hàng — <mã khách>
 * <tên hiển thị>`. Tới `0332` tiêu đề là câu của TỪNG sự kiện (*"Duyệt thông tin giao hàng — …"*, *"Kế toán đã duyệt …"*)
 * nên Gmail — chỉ gộp thư CÙNG TIÊU ĐỀ — tách mỗi bước một luồng; `0307` sửa đúng lỗi ấy cho thư hồ sơ mà để thư giao
 * hàng ngoài phạm vi. Câu sự kiện dời xuống dòng đầu thân thư (`dongDauGiaoHang`). Luồng RIÊNG, không chung luồng CSBH
 * của cùng khách (khách hàng chọn): khoá `gh.` (`khoaLuongGiaoHang`) và tiêu đề khác.
 *
 * `bac` không còn đổi tiêu đề — giữ tham số cho chỗ gọi cũ. Thư sau dùng lại tiêu đề của thư đầu trong luồng
 * (`NotifyService.tieuDeLuong`), nên đổi tên khách không tách luồng.
 */
export const chuDeGiaoHang = (t: ThuGiaoHang, _bac?: Bac): string => `[CSBH] Thông tin giao hàng — ${khach(t)}`;

/** `0332` — khoá luồng thư giao hàng: một luồng mỗi khách, tách khỏi luồng CSBH (`kh.`) của cùng khách. */
export const khoaLuongGiaoHang = (t: Pick<ThuGiaoHang, 'customerId'>): string => `gh.${t.customerId}`;

/** `0332` — dòng đầu thân thư: câu của sự kiện (trước là tiêu đề), bậc VIỆC mang nhãn *Cần bạn xử lý:* như thư hồ sơ. */
export const dongDauGiaoHang = (t: ThuGiaoHang, bac: Bac): string =>
  `${bac === 'VIEC' ? 'Cần bạn xử lý: ' : ''}${tieuDeGiaoHang({ ...t, customerName: khach(t) }, bac)}`;

/** Thân thư. Các dòng nội dung có NHÃN — cùng khung thư hồ sơ CSBH. */
export function thanThuGiaoHang(t: ThuGiaoHang, bac: Bac, webBaseUrl: string): string {
  const dong: string[] = [];
  const ai = t.tenNguoiLam ?? 'Người dùng';
  const moDau: Record<SuKienGh, string> = {
    GUI: `${ai} gửi bạn duyệt một yêu cầu ${nhanLoai[t.loai].toLowerCase()} thông tin giao hàng.`,
    TBP_DUYET:
      bac === 'VIEC'
        ? `Trưởng bộ phận ${ai} đã duyệt. Yêu cầu dưới đây chờ bạn duyệt.`
        : `Trưởng bộ phận ${ai} đã duyệt; yêu cầu chuyển sang Kế toán ${t.tenKeToan ?? ''}.`.trim(),
    TBP_KHONG: `Trưởng bộ phận ${ai} không duyệt yêu cầu dưới đây.`,
    KT_DUYET: `Kế toán ${ai} đã duyệt yêu cầu dưới đây; thông tin giao hàng đã có hiệu lực.`,
    KT_KHONG: `Kế toán ${ai} không duyệt yêu cầu dưới đây.`,
  };
  dong.push(dongDauGiaoHang(t, bac), '');
  dong.push(moDau[t.suKien]);
  if ((t.suKien === 'TBP_KHONG' || t.suKien === 'KT_KHONG') && t.loai !== 'THEM') {
    dong.push('Thông tin giao hàng giữ nguyên bản đang áp dụng.');
  }
  if (bac === 'VIEC' && t.loai === 'THEM' && (t.suKien === 'TBP_KHONG' || t.suKien === 'KT_KHONG')) {
    dong.push('Bạn có thể sửa rồi gửi duyệt lại, hoặc xoá thông tin này ngay trên trang khách hàng — không cần ai duyệt việc xoá.');
  }
  if (bac === 'TIN') dong.push('Thư này chỉ để bạn biết.');
  dong.push('');
  dong.push(`Khách hàng:           ${khach(t)}`);
  dong.push(`Loại yêu cầu:         ${nhanLoai[t.loai]}`);
  const nd = t.noiDung;
  const cu = t.cu;
  const o = (nhan: string, moi: string, cuGia?: string) =>
    `${nhan.padEnd(22)}${cuGia !== undefined && cuGia !== moi ? `${cuGia} → ${moi}` : moi}`;
  dong.push(o('Địa chỉ giao hàng:', nd.diaChi, cu?.diaChi));
  dong.push(o('Tên người nhận:', nd.tenNguoiNhan, cu?.tenNguoiNhan));
  dong.push(o('SĐT người nhận:', nd.sdtNguoiNhan, cu?.sdtNguoiNhan));
  if (t.ghiChu) dong.push(`Ghi chú của TDV:      ${t.ghiChu}`);
  if (t.ghiChuKhongDuyet) dong.push(`Ghi chú người duyệt:  ${t.ghiChuKhongDuyet}`);
  dong.push('');
  dong.push(`Mở trang khách hàng: ${webBaseUrl.replace(/\/$/, '')}${duongDanGiaoHang(t)}`);
  dong.push('');
  dong.push('Thư gửi tự động, vui lòng không trả lời.');
  return dong.join('\n');
}

/**
 * THÔNG TIN GIAO HÀNG (`0301`) — phần thuần của giao diện: kiểu dữ liệu, nhãn trạng thái, ai bấm
 * được nút nào, kiểm ô. Máy chủ là chốt thật (`customer/src/giao-hang/`); bảng ở đây chỉ để **không
 * bày một nút mà bấm vào chắc chắn bị từ chối** (cùng luật `can.ts`).
 *
 * Mockup đã duyệt 15/11/2026: https://claude.ai/artifact/JxSfnyqTkMNWqbfkjZinQ9
 */
import { laSoDienThoai } from './danh-muc.js';

export type TrangThaiGh = 'CHO_TBP' | 'CHO_KT' | 'DA_DUYET' | 'KHONG_DUYET';
export type LoaiYc = 'THEM' | 'SUA' | 'XOA';
export type NoiDungGh = { diaChi: string; tenNguoiNhan: string; sdtNguoiNhan: string };

export type YeuCauGh = {
  id: string;
  loai: LoaiYc;
  trangThai: TrangThaiGh;
  deXuat?: NoiDungGh;
  ghiChu: string | null;
  guiLuc: string;
  tbpLuc: string | null;
  nguoiGui: string | null;
  tbp: { id: string; ten: string | null };
  keToan: { id: string; ten: string | null };
  /** Người đang đọc là đúng người duyệt ở đúng bước — máy chủ tính. */
  coTheDuyet: boolean;
};

export type DongGh = NoiDungGh & {
  id: string;
  trangThai: TrangThaiGh;
  daDuyetLuc: string | null;
  taoLuc: string;
  yeuCau: YeuCauGh | null;
};

export type DanhSachGh = { laTdvPhuTrach: boolean; items: DongGh[] };

/** Nhãn + lớp màu — dùng lại bốn cặp màu trạng thái của hồ sơ, không thêm token nào. */
export const NHAN_TT_GH: Record<TrangThaiGh, { chu: string; lop: string }> = {
  CHO_TBP: { chu: 'Chờ TBP duyệt', lop: 'nhan-tbp' },
  CHO_KT: { chu: 'Chờ KT duyệt', lop: 'nhan-kt1' },
  DA_DUYET: { chu: 'Đã duyệt', lop: 'nhan-hieu-luc' },
  KHONG_DUYET: { chu: 'Không duyệt', lop: 'nhan-hong' },
};

export const NHAN_LOAI_YC: Record<LoaiYc, string> = {
  THEM: 'Thêm mới',
  SUA: 'Đề xuất sửa',
  XOA: 'Đề xuất xoá',
};

/**
 * Hai nút của TDV trên một dòng, và câu nói vì sao nút xám (hiện thành CHỮ dưới dòng — `title` không
 * hiện trên cảm ứng và không được đọc trên nút `disabled`, bài học `0160`).
 *
 *   - Đang có yêu cầu chờ → cả hai xám (luật 6: không sửa, không xoá, không rút lại).
 *   - `DA_DUYET` → sửa = gửi đề xuất sửa; xoá = gửi đề xuất xoá.
 *   - `KHONG_DUYET` → sửa = sửa rồi gửi duyệt lại; xoá = xoá ngay không cần duyệt.
 */
export function thaoTacTdv(d: DongGh): { sua: boolean; xoa: boolean; viSaoKhoa: string | null } {
  if (d.yeuCau) {
    const cau =
      d.yeuCau.loai === 'THEM'
        ? 'Đang chờ duyệt — chưa sửa hay xoá được.'
        : d.yeuCau.loai === 'SUA'
          ? 'Bản đang áp dụng vẫn dùng cho tới khi duyệt xong. Đang chờ duyệt nên chưa sửa hay xoá được.'
          : 'Thông tin vẫn dùng cho tới khi Kế toán duyệt xoá. Đang chờ duyệt nên chưa sửa được.';
    return { sua: false, xoa: false, viSaoKhoa: cau };
  }
  return { sua: true, xoa: true, viSaoKhoa: null };
}

/** Lỗi của từng ô; `{}` là hợp lệ. Cùng luật máy chủ: ba ô bắt buộc, SĐT đúng 10 chữ số. */
export function loiNoiDung(nd: NoiDungGh): Partial<Record<keyof NoiDungGh, string>> {
  const loi: Partial<Record<keyof NoiDungGh, string>> = {};
  if (nd.sdtNguoiNhan.trim() !== '' && !laSoDienThoai(nd.sdtNguoiNhan)) {
    loi.sdtNguoiNhan = 'Số điện thoại phải gồm đúng 10 chữ số.';
  }
  return loi;
}

export const duNoiDung = (nd: NoiDungGh): boolean =>
  nd.diaChi.trim() !== '' &&
  nd.tenNguoiNhan.trim() !== '' &&
  nd.sdtNguoiNhan.trim() !== '' &&
  Object.keys(loiNoiDung(nd)).length === 0;

/** Chuẩn hoá để so "có đổi gì không" — cùng phép biến đổi máy chủ làm trước khi ghi. */
export const chuanNoiDung = (nd: NoiDungGh): NoiDungGh => ({
  diaChi: nd.diaChi.replace(/\s+/g, ' ').trim(),
  tenNguoiNhan: nd.tenNguoiNhan.replace(/\s+/g, ' ').trim(),
  sdtNguoiNhan: nd.sdtNguoiNhan.replace(/[\s.-]/g, ''),
});

export const giongNhau = (a: NoiDungGh, b: NoiDungGh): boolean => {
  const x = chuanNoiDung(a);
  const y = chuanNoiDung(b);
  return x.diaChi === y.diaChi && x.tenNguoiNhan === y.tenNguoiNhan && x.sdtNguoiNhan === y.sdtNguoiNhan;
};

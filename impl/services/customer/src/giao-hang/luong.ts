/**
 * LUỒNG DUYỆT THÔNG TIN GIAO HÀNG (`0298`) — hàm THUẦN, không CSDL, không HTTP.
 *
 * Hai câu hỏi, mỗi câu một hàm, để ca kiểm thuần phủ được MỌI tổ hợp mà không dựng service:
 *
 *   - `buocDuyet` — một hành động duyệt đưa yêu cầu và TTGH về đâu.
 *   - `nguoiNhan` — một sự kiện báo cho ai, ở bậc nào (VIỆC / TIN).
 *
 * Luật chốt 15/11/2026 (`agents/KE-HOACH-GIAO-HANG.md`):
 *   - TBP trước, Kế toán sau.
 *   - TTGH đã duyệt GIỮ `DA_DUYET` trong suốt lượt sửa/xoá — bản cũ còn hiệu lực; bị từ chối thì
 *     yêu cầu huỷ, TTGH không đổi gì.
 *   - `KHONG_DUYET` của TTGH chỉ của TTGH THÊM MỚI bị từ chối.
 */
export const TRANG_THAI_GH = ['CHO_TBP', 'CHO_KT', 'DA_DUYET', 'KHONG_DUYET'] as const;
export type TrangThaiGh = (typeof TRANG_THAI_GH)[number];
export const LOAI_YC = ['THEM', 'SUA', 'XOA'] as const;
export type LoaiYc = (typeof LOAI_YC)[number];
export type HanhDongDuyet = 'TBP_DUYET' | 'TBP_KHONG' | 'KT_DUYET' | 'KT_KHONG';

/** Yêu cầu còn trong luồng — TDV không sửa, không xoá, không rút lại được TTGH của nó. */
export const DANG_CHO: readonly TrangThaiGh[] = ['CHO_TBP', 'CHO_KT'];

/**
 * Kết quả của một bước duyệt.
 *
 * `gh`:
 *   - một trạng thái → đặt TTGH về trạng thái ấy;
 *   - `'GIU'` → TTGH không đổi (sửa/xoá một TTGH đã duyệt, chưa tới bước cuối, hoặc bị từ chối);
 *   - `'XOA'` → xoá mềm TTGH (Kế toán duyệt yêu cầu xoá).
 * `apDungDeXuat` → chép ba giá trị đề xuất của yêu cầu SỬA vào TTGH (Kế toán duyệt yêu cầu sửa).
 */
export type KetQuaDuyet = {
  yc: TrangThaiGh;
  gh: TrangThaiGh | 'GIU' | 'XOA';
  apDungDeXuat: boolean;
};

/** Bước kế. `null` = hành động không hợp lệ ở trạng thái này (service trả `409`). */
export function buocDuyet(loai: LoaiYc, yc: TrangThaiGh, hd: HanhDongDuyet): KetQuaDuyet | null {
  const cuaTbp = hd === 'TBP_DUYET' || hd === 'TBP_KHONG';
  if (cuaTbp && yc !== 'CHO_TBP') return null;
  if (!cuaTbp && yc !== 'CHO_KT') return null;

  const them = loai === 'THEM';
  switch (hd) {
    case 'TBP_DUYET':
      return { yc: 'CHO_KT', gh: them ? 'CHO_KT' : 'GIU', apDungDeXuat: false };
    case 'TBP_KHONG':
    case 'KT_KHONG':
      return { yc: 'KHONG_DUYET', gh: them ? 'KHONG_DUYET' : 'GIU', apDungDeXuat: false };
    case 'KT_DUYET':
      if (loai === 'XOA') return { yc: 'DA_DUYET', gh: 'XOA', apDungDeXuat: false };
      return { yc: 'DA_DUYET', gh: 'DA_DUYET', apDungDeXuat: loai === 'SUA' };
  }
}

/** Ai làm được hành động duyệt — đúng vai trò VÀ đúng người được chọn trên yêu cầu. */
export function duocDuyet(
  hd: HanhDongDuyet,
  yc: { tbpUserId: string; keToanUserId: string },
  me: { id: string; role: string },
): boolean {
  if (hd === 'TBP_DUYET' || hd === 'TBP_KHONG') return me.role === 'TBP' && me.id === yc.tbpUserId;
  return me.role === 'KE_TOAN' && me.id === yc.keToanUserId;
}

export type SuKien = 'GUI' | HanhDongDuyet;
export type Vai = 'TDV' | 'TBP' | 'KT';

/**
 * Người nhận theo bậc (`0096`: thông báo web = người nhận thư; `0192`: VIỆC / TIN).
 *
 * Đặt ở `customer` chứ không ở `notification`: luật thuộc về luồng duyệt, và `notification` chỉ
 * phát cho đúng tập id mà sự kiện mang theo — cùng lối `customer.handover` (`0085`).
 *
 *   | Lúc            | VIỆC              | TIN                          |
 *   | gửi            | TBP               | — (Kế toán chưa có việc gì)  |
 *   | TBP duyệt      | KT                | TDV                          |
 *   | TBP không      | TDV nếu thêm mới  | TDV nếu sửa/xoá              |
 *   | KT duyệt       | —                 | TDV, TBP                     |
 *   | KT không       | TDV nếu thêm mới  | TBP; TDV nếu sửa/xoá         |
 *
 * TDV ở bậc VIỆC khi TTGH thêm mới bị từ chối: TTGH ấy nằm lại `KHONG_DUYET` chờ TDV sửa-gửi lại
 * hoặc xoá. Sửa/xoá bị từ chối thì TTGH về nguyên `DA_DUYET` — không còn gì phải làm, nên TIN.
 */
export function nguoiNhan(su: SuKien, loai: LoaiYc): { viec: Vai[]; tin: Vai[] } {
  const them = loai === 'THEM';
  switch (su) {
    case 'GUI':
      return { viec: ['TBP'], tin: [] };
    case 'TBP_DUYET':
      return { viec: ['KT'], tin: ['TDV'] };
    case 'TBP_KHONG':
      return them ? { viec: ['TDV'], tin: [] } : { viec: [], tin: ['TDV'] };
    case 'KT_DUYET':
      return { viec: [], tin: ['TDV', 'TBP'] };
    case 'KT_KHONG':
      return them ? { viec: ['TDV'], tin: ['TBP'] } : { viec: [], tin: ['TDV', 'TBP'] };
  }
}

/** Chuẩn hoá địa chỉ: gộp mọi khoảng trắng (kể cả xuống dòng) — cùng phép biến đổi của `0154`. */
export const chuanDiaChi = (s: string): string => s.replace(/\s+/g, ' ').trim();

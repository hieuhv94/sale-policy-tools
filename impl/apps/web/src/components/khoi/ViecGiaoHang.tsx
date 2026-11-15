/**
 * Khối *Việc của tôi — Thông tin giao hàng* ở Tổng quan (`0302`), TÁCH khỏi hộp việc hồ sơ CSBH (chốt
 * 15/11/2026). Đọc `GET /customers/giao-hang/viec` — máy chủ chọn theo vai trò:
 *
 *   - TDV: mọi thông tin giao hàng của khách mình phụ trách đang chờ duyệt, cộng mọi cái *Không duyệt*
 *     (đứng đầu — đó là việc của chính TDV);
 *   - TBP / Kế toán: yêu cầu đang chờ CHÍNH mình, đúng bước.
 *
 * Bấm một dòng là mở trang khách hàng, cuộn tới mục thông tin giao hàng (`#giao-hang`).
 */
import { ngayGio } from '../../lib/format.js';
import { Lien } from '../../lib/router.js';
import { useTrangMay } from '../../lib/phan-trang.js';
import { NHAN_LOAI_YC, NHAN_TT_GH, type LoaiYc, type TrangThaiGh } from '../../lib/giao-hang.js';
import { Trong } from '../Chung.js';
import { PhanTrang } from '../PhanTrang.js';
import { Khoi } from './Khung.js';

export type MucViecGh = {
  id: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  diaChi: string;
  tenNguoiNhan: string;
  sdtNguoiNhan: string;
  trangThaiGh: TrangThaiGh;
  yeuCauId: string | null;
  loai: LoaiYc | null;
  trangThaiYc: TrangThaiGh | null;
  guiLuc: string | null;
  tenNguoiNhanMoi: string | null;
  sdtNguoiNhanMoi: string | null;
  capNhatLuc: string;
};

const MOI_TRANG = 10;

/** Dòng tóm tắt: với đề xuất sửa nói cái gì đổi; còn lại là địa chỉ. */
export const tomTat = (m: MucViecGh): string => {
  if (m.loai === 'SUA' && m.tenNguoiNhanMoi && m.sdtNguoiNhanMoi) {
    const doiTen = m.tenNguoiNhanMoi !== m.tenNguoiNhan;
    const doiSdt = m.sdtNguoiNhanMoi !== m.sdtNguoiNhan;
    if (doiTen || doiSdt) {
      return `Đổi người nhận: ${m.tenNguoiNhanMoi} · ${m.sdtNguoiNhanMoi}`;
    }
  }
  return m.diaChi;
};

export function ViecGiaoHang() {
  const { muc, tong, loi, trang, soTrang, doiTrang } = useTrangMay<MucViecGh>('/customers/giao-hang/viec', MOI_TRANG);
  return (
    <Khoi tieuDe="Việc của tôi — Thông tin giao hàng" loi={loi} dangTai={muc === null && loi === null}>
      {muc && muc.length === 0 && (
        <Trong
          tieuDe="Không có thông tin giao hàng nào đang chờ"
          moTa="Yêu cầu thêm, sửa, xoá thông tin giao hàng sẽ hiện ở đây khi tới lượt bạn."
        />
      )}
      {muc && muc.length > 0 && (
        <ul className="danh-sach-viec viec-gh">
          {muc.map((m) => {
            const tt = m.trangThaiYc ?? m.trangThaiGh;
            const nhan = NHAN_TT_GH[tt];
            return (
              <li key={m.id} className="viec">
                <Lien den={`/khach-hang/${m.customerId}#giao-hang`} className="viec-lien">
                  <span className="viec-ma">{m.customerCode}</span>
                  <span className="viec-ten">{m.customerName}</span>
                  <span className="viec-han">{m.guiLuc ? `Gửi ${ngayGio(m.guiLuc)}` : ''}</span>
                  <span className="viec-duoi">
                    <span className="loai-yc">{m.loai ? NHAN_LOAI_YC[m.loai] : 'Thêm mới'}</span>
                    {nhan && <span className={`nhan ${nhan.lop}`}>{nhan.chu}</span>}
                    <span className="viec-tom-tat">{tomTat(m)}</span>
                  </span>
                </Lien>
              </li>
            );
          })}
        </ul>
      )}
      <PhanTrang trang={trang} soTrang={soTrang} tong={tong} doiTrang={doiTrang} nhan="yêu cầu" />
    </Khoi>
  );
}

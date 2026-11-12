/**
 * Hai hộp XEM mở từ bảng sản phẩm CỦA HỒ SƠ (`0294`): thông tin một sản phẩm, và thông tin một
 * quy định chiết khấu — bấm vào tên sản phẩm hoặc con số ở cột QĐCK.
 *
 * Cả hai CHỈ ĐỌC và dùng lại hộp của trang danh mục (`HopThoaiXemSanPham`, `HopThoaiXemQuyDinh`):
 * một bản của mỗi hộp nên bảng danh mục và bảng hồ sơ không thể kể hai chuyện khác nhau. Chúng đọc
 * danh mục HIỆN TẠI, không đọc ảnh chụp trong hồ sơ — nên mỗi hộp nói thêm dòng hồ sơ đã chụp gì,
 * để người xem thấy cả hai và biết chỗ nào đã đổi từ lúc đóng băng.
 *
 * Bảng hồ sơ chỉ có id sản phẩm và khoá quy định, nên mỗi hộp tự TẢI phần còn lại; hộp mở ngay với
 * chữ "Đang tải" thay vì đợi — bấm xong mà không có gì hiện là bấm lần hai.
 */
import { useEffect, useState } from 'react';
import { layJson } from '../lib/api.js';
import { phanTramTuNguong, type QuyDinhChietKhau, type SanPham } from '../lib/danh-muc.js';
import { tien } from '../lib/format.js';
import { BaoLoi, DangTai, HopThoai } from './Chung.js';
import { HopThoaiXemSanPham } from './danh-muc/SanPham.js';
import { HopThoaiXemQuyDinh } from './danh-muc/ChietKhau.js';

/** Phần của một dòng hồ sơ mà hai hộp cần — khai riêng để bảng truyền cả dòng mà không phụ thuộc kiểu của nó. */
export type DongDeXem = {
  productId: string;
  productCode: string;
  productName: string;
  companyPrice: string;
  threshold?: string | null | undefined;
  ruleCode?: string | null | undefined;
  ruleId?: string | null | undefined;
};

/** Một lượt tải: `null` đang tải, `{ loi }` hỏng, `{ gt }` xong. Huỷ khi đổi khoá hoặc gỡ hộp. */
function useTai<T>(khoa: string, tai: (huy: AbortSignal) => Promise<T>) {
  const [kq, datKq] = useState<{ gt: T } | { loi: unknown } | null>(null);
  useEffect(() => {
    const huy = new AbortController();
    datKq(null);
    tai(huy.signal)
      .then((gt) => !huy.signal.aborted && datKq({ gt }))
      .catch((loi) => !huy.signal.aborted && datKq({ loi }));
    return () => huy.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [khoa]);
  return kq;
}

export function HopThoaiXemSanPhamTrongHoSo({ d, dong }: { d: DongDeXem; dong: () => void }) {
  const kq = useTai(d.productId, (s) => layJson<SanPham>(`/catalog/products/${d.productId}`, s));
  const tieuDe = `Sản phẩm ${d.productCode}`;
  if (kq === null) {
    return (
      <HopThoai tieuDe={tieuDe} dong={dong}>
        <DangTai />
        <div className="nhom-nut">
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Đóng
          </button>
        </div>
      </HopThoai>
    );
  }
  if ('loi' in kq) {
    return (
      <HopThoai tieuDe={tieuDe} dong={dong}>
        <BaoLoi loi={kq.loi} />
        <div className="nhom-nut">
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Đóng
          </button>
        </div>
      </HopThoai>
    );
  }
  const sp = kq.gt;
  // Giá đóng băng trong dòng KHÁC giá hiện hành thì nói ra — đó chính là thứ người xem đang tìm.
  const khac = String(d.companyPrice) !== String(sp.price);
  return (
    <HopThoaiXemSanPham
      sp={sp}
      dong={dong}
      ghiChu={
        <p className="ghi-chu" role="note">
          Thông tin trên là của <strong>danh mục hiện tại</strong>. Dòng này trong hồ sơ ghi giá bán
          Công ty <strong>{tien(d.companyPrice)}</strong>
          {khac ? ', khác với giá hiện hành.' : ', trùng với giá hiện hành.'}
        </p>
      }
    />
  );
}

/**
 * Quy định tra theo KHOÁ khi dòng có khoá (`0290`), nếu không thì theo MÃ trong danh sách — dòng lập
 * trước `0290` mà quy định đã mất khoá thì không còn cách nào khác, và thiếu quy định là một câu trả
 * lời hợp lệ, không phải lỗi.
 */
async function timQuyDinh(d: DongDeXem, s: AbortSignal): Promise<QuyDinhChietKhau | null> {
  if (d.ruleId) return layJson<QuyDinhChietKhau>(`/catalog/discount-rule/${d.ruleId}`, s);
  const ma = (d.ruleCode ?? '').trim();
  if (ma === '') return null;
  const ds = await layJson<{ items: QuyDinhChietKhau[] }>(
    `/catalog/discount-rules?q=${encodeURIComponent(ma)}&limit=50`,
    s,
  );
  return ds.items.find((q) => q.code.trim().toUpperCase() === ma.toUpperCase()) ?? null;
}

export function HopThoaiXemQuyDinhTrongHoSo({ d, dong }: { d: DongDeXem; dong: () => void }) {
  const kq = useTai(`${d.ruleId ?? ''}|${d.ruleCode ?? ''}`, (s) => timQuyDinh(d, s));
  const tieuDe = `Quy định ${d.ruleCode ?? ''}`.trim();
  if (kq === null) {
    return (
      <HopThoai tieuDe={tieuDe} dong={dong}>
        <DangTai />
        <div className="nhom-nut">
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Đóng
          </button>
        </div>
      </HopThoai>
    );
  }
  if ('loi' in kq || kq.gt === null) {
    return (
      <HopThoai tieuDe={tieuDe} dong={dong}>
        {'loi' in kq ? (
          <BaoLoi loi={kq.loi} />
        ) : (
          <p className="ghi-chu">Không tìm thấy quy định này trong danh mục.</p>
        )}
        <div className="nhom-nut">
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Đóng
          </button>
        </div>
      </HopThoai>
    );
  }
  const q = kq.gt;
  const dongGhi =
    d.threshold == null ? null : `${phanTramTuNguong(Math.round(Number(d.threshold) * 100))}%`;
  const daDoiTen = d.ruleCode != null && d.ruleCode.trim().toUpperCase() !== q.code.trim().toUpperCase();
  return (
    <HopThoaiXemQuyDinh
      q={q}
      dong={dong}
      ghiChu={
        <p className="ghi-chu" role="note">
          Thông tin trên là của <strong>danh mục hiện tại</strong>.
          {dongGhi !== null && (
            <>
              {' '}
              Dòng này trong hồ sơ ghi ngưỡng <strong>{dongGhi}</strong>.
            </>
          )}
          {daDoiTen && (
            <>
              {' '}
              Quy định đã <strong>đổi tên</strong>: hồ sơ ghi mã <strong>{d.ruleCode}</strong> như lúc đóng băng.
            </>
          )}
        </p>
      }
    />
  );
}

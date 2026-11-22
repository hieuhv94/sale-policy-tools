/**
 * Tên nút KHÔNG nhắc tên ô (*"Giá bán buôn theo số tiền"*): nhãn của ô đã gắn vào ô
 * nhập bằng `htmlFor`, và một nút mang lại chữ ấy làm `getByLabelText(/Giá bán buôn/)`
 * — tức cả cách trình đọc màn hình tìm ô theo tên — khớp ba phần tử thay vì một.
 * Nhóm nút đứng liền ngay sau ô nên *"Đơn vị nhập"* đọc ra đúng ô nào.
 *
 * Ô GIÁ có công tắc đơn vị **đ | %** (`0308`, YCNV §7.3, mockup duyệt 22/11).
 *
 * Dùng cho Giá bán buôn và từng khoản CPBH ở hộp thoại thêm/sửa sản phẩm của hồ sơ.
 *
 * VÀO RA LUÔN LÀ SỐ TIỀN — `giaTri` và `doi()` nói chuỗi chữ số đồng, đúng như
 * `ONhapTien`. Nơi dùng không đổi một dòng state nào: phần trăm là chuyện riêng của
 * ô này, và đó chính là luật khách hàng chốt — *"số tiền là giá trị thực cần lưu,
 * không phải %"*. Gõ `85` ở chế độ % thì ô gọi `doi('522750')` ngay ở phím ấy.
 *
 * VÌ SAO CÓ `soan`: ở chế độ %, chữ trong ô là thứ người dùng ĐANG gõ (`85,` là một
 * trạng thái hợp lệ giữa chừng), không phải phần trăm tính ngược từ số tiền — tính
 * ngược thì `3,33%` của 100.000 thành 3.330 đ rồi hiện lại `3,33`, nhưng `85,`
 * thì mất dấu phẩy ngay dưới ngón tay. Rời ô thì `soan` về `null` và ô hiện phần trăm
 * TÍNH LẠI từ số tiền đã lưu — đúng câu trả lời khi giá Công ty đổi giữa chừng.
 *
 * Quy đổi đứng NGANG bên phải ô, không phải dòng dưới ô (`0306`: khách hàng bỏ dòng
 * số nhỏ dưới ô CPBH).
 */
import { useState } from 'react';
import { tien } from '../lib/format.js';
import { docPhanTram, locPhanTram, phanTramCua, tienCuaPhanTram, type DonViGia } from '../lib/phan-tram.js';
import { ONhapTien } from './Chung.js';

export function ONhapGia({
  id,
  giaTri,
  doi,
  giaCongTy,
  donVi,
  doiDonVi,
  docSo = true,
  ...rest
}: {
  id: string;
  giaTri: string;
  doi: (v: string) => void;
  /** Mốc 100%. `null` khi chưa chọn sản phẩm — khi ấy chỉ nhập được theo tiền. */
  giaCongTy: string | null;
  donVi: DonViGia;
  doiDonVi: (v: DonViGia) => void;
  docSo?: boolean;
} & Record<string, unknown>) {
  const [soan, datSoan] = useState<string | null>(null);
  const coMoc = giaCongTy !== null && /^\d+$/.test(giaCongTy) && giaCongTy !== '0';
  // Chưa có giá Công ty thì không có mốc 100%: ô hiện theo tiền dù đơn vị nhớ là %.
  const dv: DonViGia = coMoc ? donVi : 'tien';
  const pt = phanTramCua(giaTri, coMoc ? giaCongTy : null);

  const quyDoi = dv === 'phanTram' ? (giaTri === '' ? null : `${tien(giaTri)} đ`) : pt === null ? null : `${pt}%`;

  return (
    <div className="o-gia">
      <div className="nhom-o-gia">
        <div className="o-gia-nhap">
          {dv === 'tien' ? (
            <ONhapTien {...rest} id={id} giaTri={giaTri} doi={doi} docSo={docSo} />
          ) : (
            <input
              {...rest}
              id={id}
              className="o-nhap so"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={soan ?? pt ?? ''}
              onFocus={() => datSoan(pt ?? '')}
              onBlur={() => datSoan(null)}
              onChange={(e) => {
                const chu = locPhanTram(e.target.value);
                datSoan(chu);
                doi(tienCuaPhanTram(docPhanTram(chu), giaCongTy as string));
              }}
            />
          )}
        </div>
        <div className="cong-tac cong-tac-don-vi" role="group" aria-label="Đơn vị nhập">
          <button
            type="button"
            aria-pressed={dv === 'tien'}
            aria-label="Theo số tiền (đ)"
            title="Nhập số tiền (đồng)"
            onClick={() => doiDonVi('tien')}
          >
            đ
          </button>
          <button
            type="button"
            aria-pressed={dv === 'phanTram'}
            disabled={!coMoc}
            aria-label="Theo phần trăm giá bán Công ty (%)"
            title={coMoc ? 'Nhập phần trăm giá bán Công ty' : 'Chọn sản phẩm trước để nhập theo phần trăm'}
            onClick={() => doiDonVi('phanTram')}
          >
            %
          </button>
        </div>
      </div>
      {quyDoi !== null && (
        <span className="quy-doi so" aria-live="polite">
          = {quyDoi}
        </span>
      )}
    </div>
  );
}

/**
 * Thẻ Quy định chiết khấu — ngưỡng cảnh báo khi lập hồ sơ.
 *
 * HAI ô phạm vi (nhóm sản phẩm · loại khách hàng) đều bỏ trống được, và bỏ
 * trống nghĩa là "mọi". Nhiều dòng cùng khớp một tình huống là chuyện BÌNH
 * THƯỜNG chứ không phải lỗi cấu hình: dòng cụ thể hơn thắng.
 *
 * Chiều thứ ba — kênh bán — đã bỏ ở `0026`: ngưỡng chỉ phụ thuộc bản chất hàng
 * hoá và loại khách hàng.
 *
 * Bảng KHÔNG còn cột "Độ cụ thể" `0023`. Nó là con số nội bộ máy chủ dùng để xếp
 * thứ tự, và bày ra thì người đọc phải tự học luật trọng số mới hiểu — trong khi
 * chính cột "Áp dụng cho" ngay bên cạnh đã nói rõ dòng nào hẹp hơn dòng nào.
 * Câu hỏi "vì sao hồ sơ này lấy ngưỡng 25% chứ không phải 30%" giờ trả lời bằng
 * cột **Id**: mỗi dòng hồ sơ mang mã của đúng quy định đã cho ra ngưỡng của nó,
 * dán mã ấy vào ô tìm kiếm ở đây là ra thẳng dòng cần xem.
 */
import { NutThaoTac } from '../NutThaoTac.js';
import { BieuTuongBut, BieuTuongMat, BieuTuongMoLai, BieuTuongVoHieu } from '../BieuTuong.js';
import { useEffect, useState } from 'react';
import { dang, layJson, va } from '../../lib/api.js';
import { homNayVN, ngay, ngayGio } from '../../lib/format.js';
import {
  LOAI_KHACH_HANG,
  nhanLoaiKhach,
  doiSoThapPhan,
  nguongTuPhanTram,
  phamViChietKhau,
  tomTatLoaiKhach,
  phanTramTuNguong,
  NHAN_HANH_DONG_QUY_DINH,
  thayDoiQuyDinh,
  type DongLichSuQuyDinh,
  type NhomSanPham,
  type QuyDinhChietKhau,
} from '../../lib/danh-muc.js';
import {
  BaoLoi,
  ChuThichBatBuoc,
  DangTai,
  HopThoai,
  HopThoaiXacNhan,
  NhanSanPham,
  ONhapNgay,
  OTimKiem,
  ONhapPhanTram,
  Trong,
  Truong,
} from '../Chung.js';
import { ChonCoGo } from '../ChonCoGo.js';
import { thieuTruong } from '../../lib/bat-buoc.js';
import { PhanTrang } from '../PhanTrang.js';
import { useTrangMay } from '../../lib/phan-trang.js';
import { useBaoLoi } from '../../lib/bao-loi.js';

export function TheChietKhau({ nhom, chiXem = false }: { nhom: NhomSanPham[]; chiXem?: boolean }) {
  const [moTao, datMoTao] = useState(false);
  const [sua, datSua] = useState<QuyDinhChietKhau | null>(null);
  const [dangDoi, datDangDoi] = useState<string | null>(null);
  const [hoiTat, datHoiTat] = useState<QuyDinhChietKhau | null>(null);
  // `0293` — người không phải Quản trị chỉ XEM: mở hộp thông tin + lịch sử, không sửa được gì.
  const [xem, datXem] = useState<QuyDinhChietKhau | null>(null);
  // `0293` — ô tìm theo MÃ quy định, như ô tìm của danh sách sản phẩm (`0049`).
  const [tim, datTim] = useState('');
  const [locNhom, datLocNhom] = useState('');
  const [locLoai, datLocLoai] = useState('');
  // `0289` — mặc định bày CẢ quy định đã vô hiệu hoá, để chỗ mở lại luôn tìm thấy được.
  const [locTrangThai, datLocTrangThai] = useState('');
  const [loiGo, datLoiGo] = useState<unknown>(null);

  /*
   * HAI Ô CHỌN thay cho ô gõ tự do (`0049`).
   *
   * Ô tìm chữ cũ khớp trên bốn thứ, và hai trong số đó là chuỗi do chính màn
   * hình dựng ra: câu mô tả phạm vi, và con số phần trăm đang hiển thị. Không
   * đưa xuống máy chủ được, mà giữ ở màn hình thì nó chỉ tìm trong 200 dòng đầu.
   *
   * Hai ô chọn hợp với dữ liệu hơn hẳn: nhóm sản phẩm và loại khách hàng đều là
   * tập giá trị ĐÓNG, người dùng chọn từ danh sách chứ không phải nhớ để gõ
   * đúng. Cả hai là cột thật, lọc bằng phép so bằng, chạy trên toàn bảng.
   */
  const truyVan = new URLSearchParams();
  if (tim.trim() !== '') truyVan.set('q', tim.trim());
  if (locNhom !== '') truyVan.set('groupCode', locNhom);
  if (locLoai !== '') truyVan.set('customerType', locLoai);
  if (locTrangThai !== '') truyVan.set('status', locTrangThai);
  const duoi = truyVan.toString();

  const {
    muc: ds,
    tong,
    loi,
    trang,
    soTrang,
    doiTrang,
    taiLai,
  } = useTrangMay<QuyDinhChietKhau>(`/catalog/discount-rules${duoi ? `?${duoi}` : ''}`);

  const dangLoc = tim.trim() !== '' || locNhom !== '' || locLoai !== '' || locTrangThai !== '';

  /*
   * KHÔNG CÒN NÚT XOÁ (`0289`). Hồ sơ đã đóng băng giữ mã của quy định, nên quy định không biến
   * mất: tắt thì `resolve` bỏ qua nó, mở lại thì nó quay về nguyên vẹn.
   */
  const tat = async (q: QuyDinhChietKhau) => {
    datLoiGo(null);
    datDangDoi(q.code);
    try {
      await dang(`/catalog/discount-rules/${encodeURIComponent(q.code)}/deactivate`, {
        confirm: q.code,
      });
      taiLai();
    } catch (e) {
      datLoiGo(e);
    } finally {
      datDangDoi(null);
    }
  };

  const moLai = async (q: QuyDinhChietKhau) => {
    datLoiGo(null);
    datDangDoi(q.code);
    try {
      await dang(`/catalog/discount-rules/${encodeURIComponent(q.code)}/reactivate`);
      taiLai();
    } catch (e) {
      datLoiGo(e);
    } finally {
      datDangDoi(null);
    }
  };

  if (loi !== null && ds === null) return <BaoLoi loi={loi} thuLai={taiLai} />;
  if (!ds) return <DangTai />;

  return (
    <>
      {!chiXem && (
        <div className="hang-thao-tac">
          <button type="button" className="nut nut-chinh" onClick={() => datMoTao(true)}>
            Thêm quy định
          </button>
        </div>
      )}

      <p className="ghi-chu">
        Ngưỡng chỉ để <strong>cảnh báo</strong>. Hồ sơ vượt ngưỡng vẫn gửi duyệt được — nó chỉ được
        đánh dấu để người duyệt nhìn thấy. Cột <em>Hiệu lực</em> là <strong>ngày bắt đầu</strong>:
        mọi quy định đều vô thời hạn, chạy từ ngày đó cho tới khi bị <strong>vô hiệu hoá</strong> hoặc
        bị một dòng cụ thể hơn đè lên. Quy định không xoá được — hồ sơ đã lập vẫn ghi mã của nó —
        nhưng vô hiệu hoá rồi thì mở lại được.
      </p>

      {loi !== null && <BaoLoi loi={loi} thuLai={taiLai} />}
      {loiGo !== null && <BaoLoi loi={loiGo} />}

      <div className="hang-tim">
        <OTimKiem
          id="tim-quy-dinh"
          // Nhãn nói ĐÚNG phạm vi tìm (`0049`): theo MÃ, và cả mã đã từng dùng — một ô tìm im lặng về
          // phạm vi khiến người dùng kết luận sai rằng quy định không tồn tại.
          nhan="Tìm theo mã quy định (Id)"
          giaTri={tim}
          doi={datTim}
        />
        <Truong id="loc-nhom-ck" nhan="Nhóm sản phẩm">
          {(p) => (
            <ChonCoGo {...p} giaTri={locNhom} doi={datLocNhom} mucRong="— Mọi nhóm —" ds={nhom.map((x) => ({ gia: x.code, nhan: `${x.name} (${x.code})` }))} />
          )}
        </Truong>
        <Truong id="loc-loai-ck" nhan="Loại khách hàng">
          {(p) => (
            <select
              {...p}
              className="o-nhap"
              value={locLoai}
              onChange={(e) => datLocLoai(e.target.value)}
            >
              <option value="">— Mọi loại —</option>
              {LOAI_KHACH_HANG.map((l) => (
                <option key={l} value={String(l)}>
                  Loại {l}
                </option>
              ))}
            </select>
          )}
        </Truong>
        <Truong id="loc-trang-thai-ck" nhan="Trạng thái">
          {(p) => (
            <select
              {...p}
              className="o-nhap"
              value={locTrangThai}
              onChange={(e) => datLocTrangThai(e.target.value)}
            >
              <option value="">— Tất cả —</option>
              <option value="active">Đang áp dụng</option>
              <option value="inactive">Đã vô hiệu hoá</option>
            </select>
          )}
        </Truong>
        {dangLoc && (
          <span className="ghi-chu" role="status">
            {tong} quy định khớp
          </span>
        )}
      </div>

      {dangLoc && (
        <p className="ghi-chu">
          Danh sách gồm cả quy định <strong>chung</strong> — dòng áp cho mọi nhóm hoặc mọi loại
          khách vẫn áp cho lựa chọn này, nên giấu chúng đi là đưa ra một bức tranh thiếu đúng
          dòng đang có hiệu lực.
        </p>
      )}

      {ds.length === 0 ? (
        dangLoc ? (
          <Trong
            tieuDe="Không có quy định nào khớp"
            moTa="Không quy định nào khớp bộ lọc đang chọn. Mở các ô lọc về “Mọi …” hoặc “Tất cả” để xem rộng hơn."
          />
        ) : (
          <Trong
            tieuDe="Chưa có quy định chiết khấu nào"
            moTa="Chưa có quy định thì không sản phẩm nào bị đánh dấu vượt ngưỡng."
          />
        )
      ) : (
        <div className="khung-cuon" role="region" aria-label="Quy định chiết khấu" tabIndex={0}>
          <table className="bang">
            <thead>
              <tr>
                <th>Id</th>
                <th>Áp dụng cho</th>
                <th>Ngưỡng</th>
                <th>Hiệu lực</th>
                <th>Trạng thái</th>
                {/* Tiêu đề KHÔNG hiện ra mắt (`0132`), nhưng vẫn phải có: một
                    `<th>` rỗng thì trình đọc màn hình đọc ô nút là "cột trống",
                    và người dùng bàn phím không biết mình vừa Tab vào đâu. */}
                <th>
                  <span className="chi-doc-man-hinh">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {ds.map((q) => (
                <tr key={q.id} className={q.isActive ? undefined : 'dong-quy-dinh-tat'}>
                  <td className="ma-quy-dinh ma-quy-dinh-bang">{q.code}</td>
                  <td>{phamViChietKhau(q)}</td>
                  <td className="so">{phanTramTuNguong(q.thresholdRate2)}%</td>
                  {/* CHỈ ngày bắt đầu (`0028`). Chữ "– vô thời hạn" lặp lại y
                      nguyên ở mọi dòng nên nó không phân biệt dòng nào với dòng
                      nào; nó là một luật của CẢ BẢNG, và chỗ của luật ấy là câu
                      ghi chú trên đầu bảng — nơi nó được nói đúng một lần. */}
                  <td>{ngay(q.effectiveFrom)}</td>
                  <td>
                    <NhanSanPham trangThai={q.isActive ? 'DANG_AP_DUNG' : 'DA_VO_HIEU_HOA'} />
                  </td>
                  {chiXem ? (
                    <td className="o-thao-tac-re-chuot">
                      <div className="nhom-nut nhom-nut-gon">
                        <NutThaoTac nhan="Xem" hinh={<BieuTuongMat />} onClick={() => datXem(q)} />
                      </div>
                    </td>
                  ) : (
                    <td className="o-thao-tac-re-chuot">
                      <div className="nhom-nut nhom-nut-gon">
                        <NutThaoTac nhan="Sửa" hinh={<BieuTuongBut />} onClick={() => datSua(q)} />
                        {q.isActive ? (
                          <NutThaoTac
                            nhan="Vô hiệu hoá"
                            hinh={<BieuTuongVoHieu />}
                            nguy
                            disabled={dangDoi === q.code}
                            onClick={() => datHoiTat(q)}
                          />
                        ) : (
                          <NutThaoTac
                            nhan="Mở lại"
                            hinh={<BieuTuongMoLai />}
                            disabled={dangDoi === q.code}
                            onClick={() => void moLai(q)}
                          />
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PhanTrang
        trang={trang}
        soTrang={soTrang}
        tong={tong}
        doiTrang={doiTrang}
        nhan="quy định"
      />

      {xem && <HopThoaiXemQuyDinh q={xem} dong={() => datXem(null)} />}

      {hoiTat && (
        /* `goLai` — gõ lại MÃ quy định (`0036`). Máy chủ đòi đúng chuỗi ấy
           trong thân request, nên đây không phải một hộp thoại lịch sự mà là
           một phần của lời gọi. */
        <HopThoaiXacNhan
          tieuDe="Vô hiệu hoá quy định chiết khấu"
          hauQua={
            <p>
              Quy định ngừng được dùng cho hồ sơ <strong>lập từ bây giờ</strong>: hồ sơ ấy rơi về{' '}
              <strong>quy định rộng hơn</strong> nếu có; không có quy định nào khác phủ thì dòng sản
              phẩm sẽ <strong>không có ngưỡng nào để đối chiếu</strong> — vẫn lập được, vẫn duyệt
              được, chỉ là không đánh dấu vượt ngưỡng được nữa. Hồ sơ đã lập{' '}
              <strong>không đổi</strong>, vẫn ghi mã này. Mở lại được bất cứ lúc nào.
            </p>
          }
          nhanNut="Vô hiệu hoá quy định"
          goLai={hoiTat.code}
          dangChay={dangDoi === hoiTat.code}
          dong={() => datHoiTat(null)}
          xacNhan={() => void tat(hoiTat).then(() => datHoiTat(null))}
        />
      )}

      {moTao && (
        <HopThoaiTaoQuyDinh
          nhom={nhom}
          dong={() => datMoTao(false)}
          xong={() => {
            datMoTao(false);
            taiLai();
          }}
        />
      )}

      {sua && (
        <HopThoaiSuaQuyDinh
          q={sua}
          nhom={nhom}
          dong={() => datSua(null)}
          xong={() => {
            datSua(null);
            taiLai();
          }}
        />
      )}
    </>
  );
}

/**
 * Chọn TẬP loại khách của một quy định (`0280`) — ô tích, không phải ô chọn một.
 *
 * Không tích loại nào, hoặc tích đủ cả ba, đều nghĩa là *mọi loại*; câu dưới ô nói thẳng điều
 * ấy để người dùng không đi tìm một nút "mọi loại" riêng. Dựng bằng `fieldset` + `legend` để
 * trình đọc màn hình đọc nhóm như MỘT câu hỏi có ba đáp án.
 */
function NhomTichLoaiKhach({
  id,
  giaTri,
  doi,
}: {
  id: string;
  giaTri: number[];
  doi: (v: number[]) => void;
}) {
  const bat = (l: number, co: boolean) =>
    doi(co ? [...giaTri, l].sort((a, b) => a - b) : giaTri.filter((x) => x !== l));
  return (
    <fieldset className="nhom-tich" aria-describedby={`${id}-ghi`}>
      <legend>Loại khách hàng</legend>
      <div className="nhom-tich-lua-chon">
        {LOAI_KHACH_HANG.map((l) => (
          <label key={l} className="the-tich">
            <input
              type="checkbox"
              id={`${id}-${l}`}
              checked={giaTri.includes(l)}
              onChange={(e) => bat(l, e.target.checked)}
            />
            <span>{nhanLoaiKhach(l)}</span>
          </label>
        ))}
      </div>
      <p className="ghi-chu" id={`${id}-ghi`} role="status">
        Áp dụng cho <strong>{tomTatLoaiKhach(giaTri)}</strong>.
        {giaTri.length === 0 && ' Không tích loại nào nghĩa là mọi loại.'}
        {giaTri.length >= LOAI_KHACH_HANG.length && ' Tích đủ cả ba loại cũng là mọi loại.'}
      </p>
    </fieldset>
  );
}

/**
 * Sửa ngưỡng, ngày hiệu lực VÀ HAI ô phạm vi (`0279`, đảo `0028`).
 *
 * `0028` giữ nhóm · loại khách ở dạng chữ vì đổi chúng là đổi `specificity`, tức
 * thứ tự ưu tiên giữa các dòng cùng khớp (`CAT-11`). Khách hàng muốn sửa tại chỗ
 * thay vì xoá rồi khai lại — hậu quả ấy giờ được NÓI RA ở ghi chú dưới hai ô.
 *
 * Loại khách là ô tích giống hộp *Thêm* (`0280`: một quy định mang TẬP loại khách).
 */
function HopThoaiSuaQuyDinh({
  q,
  nhom,
  dong,
  xong,
}: {
  q: QuyDinhChietKhau;
  nhom: NhomSanPham[];
  dong: () => void;
  xong: () => void;
}) {
  const { bao } = useBaoLoi();
  const [nguong, datNguong] = useState(phanTramTuNguong(q.thresholdRate2));
  // Ô ngày chỉ nhận `yyyy-mm-dd`. Máy chủ trả về `date` của Postgres, mà `pg`
  // dựng nó thành chuỗi ISO có cả phần giờ — cắt lấy mười ký tự đầu, nếu không
  // ô ngày mở ra RỖNG và người dùng tưởng dữ liệu hỏng.
  //
  // `0208` — `ngayTuIso` cũng cắt được phần giờ, nhưng lượt cắt ở đây vẫn cần:
  // `tuNgay` là thứ gửi lên máy chủ, không chỉ là thứ bày ra màn hình.
  const [tuNgay, datTuNgay] = useState(String(q.effectiveFrom).slice(0, 10));
  const [ma, datMa] = useState(q.code);
  const [maNhom, datMaNhom] = useState(q.productGroupCode ?? '');
  const [loaiKhach, datLoaiKhach] = useState<number[]>(q.customerTypes ?? []);
  const [dangGui, datDangGui] = useState(false);

  const n = doiSoThapPhan(nguong);
  const hopLe =
    ma.trim() !== '' && nguong !== '' && Number.isFinite(n) && n >= 0 && n <= 100 && tuNgay !== '';

  const gui = async (e: React.FormEvent) => {
    e.preventDefault();
    datDangGui(true);
    try {
      // `code` luôn gửi kèm (`0289`): vẫn là mã cũ thì máy chủ thấy không đổi, và đường URL dùng
      // mã HIỆN TẠI nên đổi mã không làm lượt gửi này trỏ sai chỗ.
      // LUÔN gửi cả hai khoá phạm vi: ở máy chủ, vắng khoá là giữ nguyên còn
      // rỗng là "mọi giá trị" — biểu mẫu này trình bày đủ hai ô nên gửi đủ.
      await va(`/catalog/discount-rules/${encodeURIComponent(q.code)}`, {
        code: ma.trim(),
        thresholdRate2: nguongTuPhanTram(nguong),
        effectiveFrom: tuNgay,
        productGroupCode: maNhom,
        customerTypes: loaiKhach,
      });
      xong();
    } catch (err) {
      bao(err);
    } finally {
      datDangGui(false);
    }
  };

  return (
    <HopThoai tieuDe="Sửa quy định chiết khấu" dong={dong}>
      <form onSubmit={gui}>
        <ChuThichBatBuoc />

        <Truong id="ck-sua-ma" nhan="Mã quy định" bắtBuộc>
          {(p) => (
            <input
              {...p}
              className="o-nhap"
              autoComplete="off"
              value={ma}
              onChange={(e) => datMa(e.target.value)}
            />
          )}
        </Truong>
        <p className="ghi-chu">
          Mã chỉ là <strong>tên</strong> của quy định, đổi được. Hồ sơ đã lập vẫn ghi mã{' '}
          <strong>cũ</strong> như lúc lập, nên đổi mã không làm đổi hồ sơ nào.
        </p>

        <Truong id="ck-sua-nhom" nhan="Nhóm sản phẩm">
          {(p) => (
            <ChonCoGo
              {...p}
              giaTri={maNhom}
              doi={datMaNhom}
              mucRong="— Mọi nhóm —"
              ds={[
                // Nhóm của quy định có thể không còn trong danh sách (đã xoá): thêm thẳng một mục,
                // kẻo ô rơi về "Mọi nhóm" và lượt Lưu tiếp theo âm thầm nới phạm vi.
                ...(q.productGroupCode && !nhom.some((x) => x.code === q.productGroupCode)
                  ? [{ gia: q.productGroupCode, nhan: q.productGroupCode }]
                  : []),
                ...nhom.map((x) => ({ gia: x.code, nhan: `${x.name} (${x.code})` })),
              ]}
            />
          )}
        </Truong>

        <NhomTichLoaiKhach id="ck-sua-loai" giaTri={loaiKhach} doi={datLoaiKhach} />
        <p className="ghi-chu">
          Đổi nhóm hoặc loại khách là đổi <strong>thứ tự ưu tiên</strong> (cụ thể hơn thì thắng).
          Trùng phạm vi và ngày với quy định khác thì hệ thống từ chối.
        </p>

        <Truong
          id="ck-sua-nguong"
          nhan="Ngưỡng chiết khấu" donVi="phần trăm, hai chữ số thập phân"
          bắtBuộc
          loi={nguong !== '' && !hopLe ? 'Nhập một số từ 0 đến 100.' : undefined}
        >
          {(p) => <ONhapPhanTram {...p} giaTri={nguong} doi={datNguong} />}
        </Truong>

        <Truong id="ck-sua-tu" nhan="Hiệu lực từ" bắtBuộc>
          {(p) => (
            <ONhapNgay {...p} giaTri={tuNgay} doi={datTuNgay} />
          )}
        </Truong>
        <p className="ghi-chu">
          Sửa <strong>không</strong> làm đổi hồ sơ đã lập: mỗi dòng hồ sơ giữ ngưỡng đã chụp lúc
          lập.
        </p>

        <div className="nhom-nut">
          <button type="submit" className="nut nut-chinh" disabled={dangGui || !hopLe}>
            {dangGui ? 'Đang lưu…' : 'Lưu'}
          </button>
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Huỷ
          </button>
        </div>
      </form>
      <LichSuQuyDinh ma={q.code} />
    </HopThoai>
  );
}

/**
 * Hộp XEM một quy định cho người không phải Quản trị (`0293`): thông tin cộng lịch sử thay đổi,
 * CHỈ ĐỌC. Không có ô nhập, không có nút ghi — chỉ *Đóng*. Máy chủ cũng không mở đường ghi nào cho
 * họ (`@Roles('QUAN_TRI')`), nên đây là hình thức của một quyền đã có ở máy chủ, không phải chốt chặn.
 */
export function HopThoaiXemQuyDinh({
  q,
  dong,
  ghiChu,
}: {
  q: QuyDinhChietKhau;
  dong: () => void;
  /** Câu thêm của chỗ gọi (`0294`: bảng sản phẩm của hồ sơ nói dòng ấy đã chụp gì), đặt trên lịch sử. */
  ghiChu?: React.ReactNode;
}) {
  return (
    <HopThoai tieuDe={`Quy định ${q.code}`} dong={dong}>
      <dl className="bang-doc">
        <dt>Mã quy định</dt>
        <dd className="ma-quy-dinh ma-quy-dinh-bang">{q.code}</dd>
        <dt>Áp dụng cho</dt>
        <dd>{phamViChietKhau(q)}</dd>
        <dt>Ngưỡng chiết khấu</dt>
        <dd>{phanTramTuNguong(q.thresholdRate2)}%</dd>
        <dt>Hiệu lực từ</dt>
        <dd>{ngay(q.effectiveFrom)}</dd>
        <dt>Trạng thái</dt>
        <dd>
          <NhanSanPham trangThai={q.isActive ? 'DANG_AP_DUNG' : 'DA_VO_HIEU_HOA'} />
        </dd>
      </dl>
      {ghiChu}
      <LichSuQuyDinh ma={q.code} />
      <div className="nhom-nut">
        <button type="button" className="nut nut-nhe" onClick={dong}>
          Đóng
        </button>
      </div>
    </HopThoai>
  );
}

/**
 * Lịch sử thay đổi của một quy định (`0289`), nằm trong hộp thoại Sửa như lịch sử giá nằm trong
 * hộp Sửa sản phẩm. CHỈ ĐỌC. Máy chủ trả mới nhất trước; mỗi dòng nói hành động và những giá trị
 * đã đổi, không bày nguyên hai ảnh chụp.
 */
function LichSuQuyDinh({ ma }: { ma: string }) {
  const [ls, datLs] = useState<DongLichSuQuyDinh[] | null>(null);
  const [loi, datLoi] = useState<unknown>(null);

  useEffect(() => {
    const huy = new AbortController();
    layJson<DongLichSuQuyDinh[]>(`/catalog/discount-rules/${encodeURIComponent(ma)}/history`, huy.signal)
      .then((r) => {
        // Hình dạng sai (máy chủ cũ, proxy trả trang lỗi) thì `ls.map` ném lúc dựng và React tháo
        // CẢ hộp Sửa; ép về lỗi để hộp ở lại và chỉ khối lịch sử báo hỏng (bài học `0162`).
        if (!Array.isArray(r)) throw new Error('lich-su-quy-dinh: phản hồi không phải danh sách');
        datLs(r);
      })
      .catch((e) => {
        if (!huy.signal.aborted) datLoi(e);
      });
    return () => huy.abort();
  }, [ma]);

  return (
    <>
      <h3 className="tieu-de-lich-su-gia">Lịch sử thay đổi</h3>
      {loi !== null ? (
        <BaoLoi loi={loi} />
      ) : !ls ? (
        <DangTai />
      ) : ls.length === 0 ? (
        <p className="trong">Chưa có thay đổi nào.</p>
      ) : (
        <div
          className="khung-cuon khung-lich-su-gia"
          role="region"
          aria-label="Lịch sử thay đổi quy định"
          tabIndex={0}
        >
          <table className="bang bang-lech">
            <thead>
              <tr>
                <th>Ghi lúc</th>
                <th>Thay đổi</th>
                <th>Nội dung</th>
              </tr>
            </thead>
            <tbody>
              {ls.map((d) => (
                <tr key={d.stt}>
                  <td className="ma-phu">{ngayGio(d.changedAt)}</td>
                  <td>{NHAN_HANH_DONG_QUY_DINH[d.action] ?? d.action}</td>
                  <td>
                    {d.action === 'VO_HIEU' || d.action === 'MO_LAI' ? (
                      <span className="ma-phu">
                        {d.action === 'VO_HIEU' ? 'Ngừng dùng cho hồ sơ mới' : 'Dùng lại cho hồ sơ mới'}
                      </span>
                    ) : (
                      <ul className="ds-gon">
                        {thayDoiQuyDinh(d.before, d.after).map((dong) => (
                          <li key={dong}>{dong}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function HopThoaiTaoQuyDinh({
  nhom,
  dong,
  xong,
}: {
  nhom: NhomSanPham[];
  dong: () => void;
  xong: () => void;
}) {
  const { bao } = useBaoLoi();
  const [ma, datMa] = useState('');
  const [maNhom, datMaNhom] = useState('');
  const [loaiKhach, datLoaiKhach] = useState<number[]>([]);
  /*
   * `homNayVN()` chứ KHÔNG `new Date().toISOString().slice(0, 10)` (`0208`).
   *
   * Bản cũ lấy ngày theo giờ UTC, nên **từ 00:00 tới 07:00 giờ Việt Nam nó điền
   * sẵn NGÀY HÔM QUA** — và không có gì đỏ, vì ngày hôm qua cũng là một ngày
   * hợp lệ. Đúng lớp lỗi `0128` đã đo: `current_date` của Postgres theo giờ Việt
   * Nam, `toISOString()` theo UTC, hai bên lệch nhau đúng khung giờ ấy.
   */
  const [tuNgay, datTuNgay] = useState(() => homNayVN());
  const [nguong, datNguong] = useState('');
  const [dangGui, datDangGui] = useState(false);

  const n = doiSoThapPhan(nguong);
  const thieu = thieuTruong('chiet-khau', {
    code: ma,
    effectiveFrom: tuNgay,
    thresholdRate2: nguong,
  });
  const hopLe = thieu.length === 0 && Number.isFinite(n) && n >= 0 && n <= 100;

  const gui = async (e: React.FormEvent) => {
    e.preventDefault();
    datDangGui(true);
    try {
      await dang('/catalog/discount-rules', {
        code: ma.trim(),
        ...(maNhom ? { productGroupCode: maNhom } : {}),
        customerTypes: loaiKhach,
        effectiveFrom: tuNgay,
        thresholdRate2: nguongTuPhanTram(nguong),
      });
      xong();
    } catch (err) {
      bao(err);
    } finally {
      datDangGui(false);
    }
  };

  return (
    <HopThoai tieuDe="Thêm quy định chiết khấu" dong={dong}>
      <form onSubmit={gui}>
        <ChuThichBatBuoc />

        {/* MÃ đứng đầu biểu mẫu vì nó là thứ người dùng sẽ nhìn thấy lại: cột
            *Id* ở bảng này, cột *QĐCK* trên từng dòng hồ sơ, và là thứ họ gõ vào
            ô tìm kiếm. Đặt cuối thì nó trông như một trường phụ. */}
        <Truong id="ck-ma" nhan="Mã quy định" bắtBuộc>
          {(p) => (
            <input
              {...p}
              className="o-nhap"
              autoComplete="off"
              placeholder="VD: CK-SUA-L1"
              value={ma}
              onChange={(e) => datMa(e.target.value)}
            />
          )}
        </Truong>
        <p className="ghi-chu">
          Mã chỉ là tên, <strong>sửa được sau khi tạo</strong>. Mã không phân biệt hoa thường (
          <code>CK-01</code> = <code>ck-01</code>) và không trùng với quy định khác, kể cả quy định
          đã vô hiệu hoá.
        </p>

        <Truong id="ck-nhom" nhan="Nhóm sản phẩm">
          {(p) => (
            <ChonCoGo {...p} giaTri={maNhom} doi={datMaNhom} mucRong="— Mọi nhóm —" ds={nhom.map((x) => ({ gia: x.code, nhan: `${x.name} (${x.code})` }))} />
          )}
        </Truong>

        <NhomTichLoaiKhach id="ck-loai" giaTri={loaiKhach} doi={datLoaiKhach} />
        <p className="ghi-chu">
          Để trống nhóm hoặc loại khách là áp cho mọi giá trị; điền cả hai thì quy định{' '}
          <strong>cụ thể hơn</strong> và thắng khi nhiều dòng cùng khớp.
        </p>

        <Truong
          id="ck-nguong"
          nhan="Ngưỡng chiết khấu" donVi="phần trăm, hai chữ số thập phân"
          bắtBuộc
          loi={nguong !== '' && !hopLe ? 'Nhập một số từ 0 đến 100.' : undefined}
        >
          {(p) => <ONhapPhanTram {...p} giaTri={nguong} doi={datNguong} />}
        </Truong>

        <Truong id="ck-tu" nhan="Hiệu lực từ" bắtBuộc>
          {(p) => (
            <ONhapNgay {...p} giaTri={tuNgay} doi={datTuNgay} />
          )}
        </Truong>
        <p className="ghi-chu">
          <strong>Vô thời hạn</strong> kể từ ngày trên. Muốn dừng thì vô hiệu hoá dòng, hoặc khai một
          dòng cụ thể hơn đè lên.
        </p>

        <div className="nhom-nut">
          <button type="submit" className="nut nut-chinh" disabled={dangGui || !hopLe}>
            {dangGui ? 'Đang tạo…' : 'Tạo'}
          </button>
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Huỷ
          </button>
        </div>
      </form>
    </HopThoai>
  );
}

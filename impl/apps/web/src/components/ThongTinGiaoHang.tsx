/**
 * Mục THÔNG TIN GIAO HÀNG trên trang khách hàng (`0301`) — theo mockup đã duyệt 15/11/2026
 * (https://claude.ai/artifact/JxSfnyqTkMNWqbfkjZinQ9).
 *
 * Đứng giữa khối thông tin khách hàng và *CSBH đang áp dụng*. Nút *Thêm thông tin giao hàng* ở ngay
 * tiêu đề mục — KHÔNG ở hộp *Sửa khách hàng* (chốt 15/11). Mỗi dòng: nội dung, trạng thái, nút của
 * TDV phụ trách; dòng có yêu cầu đang chờ thì mở thêm một mặt phụ: loại yêu cầu, người gửi, hai người
 * duyệt, ghi chú của TDV, bảng so *Đang áp dụng / Đề xuất* (yêu cầu sửa), và nút Duyệt / Không duyệt
 * cho đúng người ở đúng bước.
 *
 * Luật thuần ở `lib/giao-hang.ts`; máy chủ là chốt thật.
 */
import { useEffect, useState } from 'react';
import { dang, layJson } from '../lib/api.js';
import { ngay, ngayGio } from '../lib/format.js';
import type { NguoiChon } from '../lib/nguoi-xu-ly.js';
import {
  duNoiDung,
  giongNhau,
  loiNoiDung,
  NHAN_LOAI_YC,
  NHAN_TT_GH,
  thaoTacTdv,
  type DanhSachGh,
  type DongGh,
  type LoaiYc,
  type NoiDungGh,
} from '../lib/giao-hang.js';
import { BaoLoi, ChuThichBatBuoc, DangTai, HopThoai, HopThoaiXacNhan, Truong } from './Chung.js';
import { ChonCoGo } from './ChonCoGo.js';
import { NutThaoTac } from './NutThaoTac.js';
import { BieuTuongBut, BieuTuongThung } from './BieuTuong.js';

const RONG: NoiDungGh = { diaChi: '', tenNguoiNhan: '', sdtNguoiNhan: '' };

type Mo =
  | { buoc: 'nhap'; dong: DongGh | null; nd: NoiDungGh }
  | { buoc: 'gui'; loai: LoaiYc; dong: DongGh | null; nd: NoiDungGh }
  | { buoc: 'xoaNgay'; dong: DongGh }
  | { buoc: 'duyet'; dong: DongGh }
  | { buoc: 'khongDuyet'; dong: DongGh };

export function ThongTinGiaoHang({ khachHangId, dangHopTac }: { khachHangId: string; dangHopTac: boolean }) {
  const [ds, datDs] = useState<DanhSachGh | null>(null);
  const [loi, datLoi] = useState<unknown>(null);
  const [lan, datLan] = useState(0);
  const [mo, datMo] = useState<Mo | null>(null);

  useEffect(() => {
    const huy = new AbortController();
    datLoi(null);
    layJson<DanhSachGh>(`/customers/${khachHangId}/giao-hang`, huy.signal)
      .then((r) => {
        // Kiểm HÌNH DẠNG trước khi dựng (lối `0162`): trả sai thì `items.map` ném lúc dựng và React
        // tháo CẢ trang khách hàng — một mục phụ không được kéo đổ thông tin khách và khối CSBH.
        if (!r || !Array.isArray(r.items)) throw new Error('Máy chủ trả danh sách thông tin giao hàng không đúng dạng.');
        datDs(r);
      })
      .catch((e: unknown) => {
        if (!huy.signal.aborted) datLoi(e);
      });
    return () => huy.abort();
  }, [khachHangId, lan]);

  const xong = () => {
    datMo(null);
    datLan((x) => x + 1);
  };

  const tdv = ds?.laTdvPhuTrach === true;
  const daDuyet = ds ? ds.items.filter((x) => x.trangThai === 'DA_DUYET').length : 0;

  return (
    <section id="giao-hang" aria-labelledby="tieu-de-gh" className="muc-giao-hang">
      <div className="hang-h2">
        <h2 id="tieu-de-gh">
          Thông tin giao hàng
          {ds && ds.items.length > 0 && (
            <span className="dem">
              {ds.items.length} · {daDuyet} đã duyệt
            </span>
          )}
        </h2>
        {tdv && dangHopTac && (
          <button type="button" className="nut nut-chinh" onClick={() => datMo({ buoc: 'nhap', dong: null, nd: RONG })}>
            Thêm thông tin giao hàng
          </button>
        )}
      </div>

      {loi !== null && <BaoLoi loi={loi} thuLai={() => datLan((x) => x + 1)} />}
      {loi === null && ds === null && <DangTai />}
      {ds && ds.items.length === 0 && (
        <div className="gh-ds">
          <div className="trong-gon">
            <b>Chưa có thông tin giao hàng nào</b>
            {tdv
              ? 'Bấm Thêm thông tin giao hàng để khai, rồi gửi Trưởng bộ phận và Kế toán duyệt.'
              : 'Trình dược viên phụ trách khai và gửi duyệt.'}
          </div>
        </div>
      )}
      {ds && ds.items.length > 0 && (
        <ul className="gh-ds" aria-labelledby="tieu-de-gh">
          {ds.items.map((d) => (
            <DongGiaoHang
              key={d.id}
              d={d}
              tdv={tdv}
              mo={(m) => datMo(m)}
            />
          ))}
        </ul>
      )}

      {mo?.buoc === 'nhap' && (
        <HopNhap
          dong={mo.dong}
          nd={mo.nd}
          dong_={() => datMo(null)}
          tiep={(nd) =>
            datMo({ buoc: 'gui', loai: mo.dong?.trangThai === 'DA_DUYET' ? 'SUA' : 'THEM', dong: mo.dong, nd })
          }
        />
      )}
      {mo?.buoc === 'gui' && (
        <HopGui
          khachHangId={khachHangId}
          loai={mo.loai}
          dong={mo.dong}
          nd={mo.nd}
          quayLai={mo.loai === 'XOA' ? null : () => datMo({ buoc: 'nhap', dong: mo.dong, nd: mo.nd })}
          dong_={() => datMo(null)}
          xong={xong}
        />
      )}
      {mo?.buoc === 'xoaNgay' && <HopXoaNgay khachHangId={khachHangId} d={mo.dong} dong={() => datMo(null)} xong={xong} />}
      {mo?.buoc === 'duyet' && <HopDuyet d={mo.dong} dong={() => datMo(null)} xong={xong} />}
      {mo?.buoc === 'khongDuyet' && <HopKhongDuyet d={mo.dong} dong={() => datMo(null)} xong={xong} />}
    </section>
  );
}

// --- Một dòng ---------------------------------------------------------------

function DongGiaoHang({ d, tdv, mo }: { d: DongGh; tdv: boolean; mo: (m: Mo) => void }) {
  const tt = NHAN_TT_GH[d.trangThai] ?? { chu: d.trangThai, lop: 'nhan-thuong' };
  const nut = thaoTacTdv(d);
  const yc = d.yeuCau;
  return (
    <li className={`gh${d.trangThai === 'KHONG_DUYET' ? ' gh-khong' : ''}`}>
      <div className="gh-chinh">
        <div className="gh-noi-dung">
          <div className="gh-dc">{d.diaChi}</div>
          <div className="gh-nn">
            <span>
              Người nhận: <b>{d.tenNguoiNhan}</b>
            </span>
            <span className="so">{d.sdtNguoiNhan}</span>
          </div>
        </div>
        <div className="gh-tt">
          <span className={`nhan ${tt.lop}`}>{tt.chu}</span>
          {d.trangThai === 'DA_DUYET' && d.daDuyetLuc && <small>Duyệt {ngay(d.daDuyetLuc)}</small>}
        </div>
        {tdv && (
          <div className="gh-thao-tac">
            <NutThaoTac
              nhan={d.trangThai === 'KHONG_DUYET' ? 'Sửa và gửi duyệt lại' : 'Sửa'}
              tenDayDu={d.trangThai === 'KHONG_DUYET' ? 'Sửa và gửi duyệt lại' : 'Sửa thông tin giao hàng'}
              hinh={<BieuTuongBut />}
              disabled={!nut.sua}
              onClick={() => mo({ buoc: 'nhap', dong: d, nd: { diaChi: d.diaChi, tenNguoiNhan: d.tenNguoiNhan, sdtNguoiNhan: d.sdtNguoiNhan } })}
            />
            <NutThaoTac
              nhan="Xoá"
              tenDayDu={d.trangThai === 'KHONG_DUYET' ? 'Xoá thông tin không duyệt' : 'Xoá thông tin giao hàng'}
              hinh={<BieuTuongThung />}
              nguy
              disabled={!nut.xoa}
              onClick={() =>
                d.trangThai === 'KHONG_DUYET'
                  ? mo({ buoc: 'xoaNgay', dong: d })
                  : mo({ buoc: 'gui', loai: 'XOA', dong: d, nd: { diaChi: d.diaChi, tenNguoiNhan: d.tenNguoiNhan, sdtNguoiNhan: d.sdtNguoiNhan } })
              }
            />
          </div>
        )}
      </div>

      {yc && (
        <div className="gh-yc">
          <div className="gh-yc-dau">
            <span className="loai-yc">{NHAN_LOAI_YC[yc.loai]}</span>
            {/* Thêm mới: trạng thái đã nằm trên dòng chính; sửa/xoá: dòng chính là bản ĐANG ÁP DỤNG. */}
            {yc.loai !== 'THEM' && NHAN_TT_GH[yc.trangThai] && (
              <span className={`nhan ${NHAN_TT_GH[yc.trangThai].lop}`}>{NHAN_TT_GH[yc.trangThai].chu}</span>
            )}
          </div>
          <div className="gh-yc-meta">
            <span>
              Gửi {ngayGio(yc.guiLuc)}
              {yc.nguoiGui ? ` bởi ${yc.nguoiGui}` : ''}
            </span>
            <span>
              TBP: {yc.tbp.ten ?? '—'}
              {yc.tbpLuc ? ` — đã duyệt ${ngay(yc.tbpLuc)}` : ''}
            </span>
            <span>Kế toán: {yc.keToan.ten ?? '—'}</span>
          </div>
          {yc.loai === 'SUA' && yc.deXuat && <BangSoSanh cu={d} moi={yc.deXuat} />}
          {yc.ghiChu && (
            <p className="gh-ghi-chu">
              <span>Ghi chú của TDV:</span> {yc.ghiChu}
            </p>
          )}
          {yc.coTheDuyet ? (
            <div className="nhom-nut gh-yc-nut">
              <button type="button" className="nut nut-canh-bao" onClick={() => mo({ buoc: 'khongDuyet', dong: d })}>
                Không duyệt
              </button>
              <button type="button" className="nut nut-chinh" onClick={() => mo({ buoc: 'duyet', dong: d })}>
                Duyệt
              </button>
            </div>
          ) : tdv && nut.viSaoKhoa ? (
            <p className="gh-khoa">{nut.viSaoKhoa}</p>
          ) : null}
        </div>
      )}
    </li>
  );
}

function BangSoSanh({ cu, moi }: { cu: NoiDungGh; moi: NoiDungGh }) {
  const hang = (nhan: string, a: string, b: string) => (
    <tr key={nhan}>
      <th scope="row">{nhan}</th>
      {a === b ? (
        <td colSpan={2} className="giu">
          {a} <span className="chi-doc-man-hinh">(không đổi)</span>
        </td>
      ) : (
        <>
          <td className="cu">{a}</td>
          <td className="moi">{b}</td>
        </>
      )}
    </tr>
  );
  return (
    <div className="khung-cuon">
      <table className="gh-so-sanh">
        <thead>
          <tr>
            <th>
              <span className="chi-doc-man-hinh">Mục</span>
            </th>
            <th>Đang áp dụng</th>
            <th>Đề xuất</th>
          </tr>
        </thead>
        <tbody>
          {hang('Địa chỉ giao hàng', cu.diaChi, moi.diaChi)}
          {hang('Tên người nhận', cu.tenNguoiNhan, moi.tenNguoiNhan)}
          {hang('Số điện thoại', cu.sdtNguoiNhan, moi.sdtNguoiNhan)}
        </tbody>
      </table>
    </div>
  );
}

function XemLai({ nd }: { nd: NoiDungGh }) {
  return (
    <dl className="gh-xem-lai">
      <dt>Địa chỉ giao hàng</dt>
      <dd>{nd.diaChi}</dd>
      <dt>Tên người nhận</dt>
      <dd>{nd.tenNguoiNhan}</dd>
      <dt>Số điện thoại người nhận</dt>
      <dd>{nd.sdtNguoiNhan}</dd>
    </dl>
  );
}

// --- Bước 1: khai / sửa ---------------------------------------------------------

function HopNhap({
  dong,
  nd: ban,
  dong_,
  tiep,
}: {
  dong: DongGh | null;
  nd: NoiDungGh;
  dong_: () => void;
  tiep: (nd: NoiDungGh) => void;
}) {
  const [nd, datNd] = useState<NoiDungGh>(ban);
  const loi = loiNoiDung(nd);
  const kd = dong?.trangThai === 'KHONG_DUYET';
  // Sửa một thông tin ĐÃ DUYỆT mà không đổi gì thì không có gì để duyệt (máy chủ: `GIAO_HANG_UNCHANGED`).
  const chuaDoi = dong?.trangThai === 'DA_DUYET' && giongNhau(nd, dong);
  const tieuDe = !dong ? 'Thêm thông tin giao hàng' : kd ? 'Sửa và gửi duyệt lại' : 'Sửa thông tin giao hàng';
  return (
    <HopThoai tieuDe={tieuDe} dong={dong_}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (duNoiDung(nd) && !chuaDoi) tiep(nd);
        }}
      >
        <p className="buoc-hop">Bước 1/2 · Khai thông tin</p>
        <ChuThichBatBuoc />
        <Truong id="gh-dia-chi" nhan="Địa chỉ giao hàng" bắtBuộc>
          {(p) => (
            <textarea
              {...p}
              className="o-nhap"
              rows={2}
              placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
              value={nd.diaChi}
              onChange={(e) => datNd({ ...nd, diaChi: e.target.value })}
            />
          )}
        </Truong>
        <div className="hai-cot-hop">
          <Truong id="gh-ten" nhan="Tên người nhận" bắtBuộc>
            {(p) => (
              <input
                {...p}
                className="o-nhap"
                autoComplete="off"
                value={nd.tenNguoiNhan}
                onChange={(e) => datNd({ ...nd, tenNguoiNhan: e.target.value })}
              />
            )}
          </Truong>
          <Truong id="gh-sdt" nhan="Số điện thoại người nhận" bắtBuộc loi={loi.sdtNguoiNhan}>
            {(p) => (
              <input
                {...p}
                className="o-nhap"
                inputMode="numeric"
                autoComplete="off"
                value={nd.sdtNguoiNhan}
                onChange={(e) => datNd({ ...nd, sdtNguoiNhan: e.target.value })}
              />
            )}
          </Truong>
        </div>
        {dong?.trangThai === 'DA_DUYET' && (
          <p className="ghi-chu">Bản đang áp dụng vẫn dùng cho tới khi Trưởng bộ phận và Kế toán duyệt bản sửa.</p>
        )}
        {kd && (
          <p className="ghi-chu">
            Thông tin này chưa được duyệt. Sửa xong sẽ gửi duyệt lại từ Trưởng bộ phận như một thông tin mới.
          </p>
        )}
        {chuaDoi && <p className="ghi-chu">Chưa thay đổi gì so với bản đang áp dụng.</p>}
        <div className="nhom-nut">
          <button type="button" className="nut" onClick={dong_}>
            Huỷ
          </button>
          <button type="submit" className="nut nut-chinh" disabled={!duNoiDung(nd) || chuaDoi}>
            Tiếp tục
          </button>
        </div>
      </form>
    </HopThoai>
  );
}

// --- Bước 2: kiểm tra lại, chọn người duyệt, gửi ---------------------------------

function HopGui({
  khachHangId,
  loai,
  dong,
  nd,
  quayLai,
  dong_,
  xong,
}: {
  khachHangId: string;
  loai: LoaiYc;
  dong: DongGh | null;
  nd: NoiDungGh;
  quayLai: (() => void) | null;
  dong_: () => void;
  xong: () => void;
}) {
  const [nguoi, datNguoi] = useState<{ TBP: NguoiChon[]; KE_TOAN: NguoiChon[] } | null>(null);
  const [tbp, datTbp] = useState('');
  const [kt, datKt] = useState('');
  const [ghiChu, datGhiChu] = useState('');
  const [loi, datLoi] = useState<unknown>(null);
  const [dangGui, datDangGui] = useState(false);

  useEffect(() => {
    const huy = new AbortController();
    Promise.all([
      layJson<NguoiChon[]>('/auth/nguoi-theo-vai-tro/TBP', huy.signal),
      layJson<NguoiChon[]>('/auth/nguoi-theo-vai-tro/KE_TOAN', huy.signal),
    ])
      .then(([a, b]) => datNguoi({ TBP: a, KE_TOAN: b }))
      .catch((e: unknown) => {
        if (!huy.signal.aborted) datLoi(e);
      });
    return () => huy.abort();
  }, []);

  const gui = async () => {
    datLoi(null);
    datDangGui(true);
    const nguoiDuyet = { tbpUserId: tbp, keToanUserId: kt, ...(ghiChu.trim() ? { ghiChu: ghiChu.trim() } : {}) };
    try {
      if (loai === 'XOA') await dang(`/customers/${khachHangId}/giao-hang/${dong!.id}/xoa`, nguoiDuyet);
      else if (dong) await dang(`/customers/${khachHangId}/giao-hang/${dong.id}/sua`, { ...nd, ...nguoiDuyet });
      else await dang(`/customers/${khachHangId}/giao-hang`, { ...nd, ...nguoiDuyet });
      xong();
    } catch (e) {
      // Không đóng hộp: người đã chọn và ghi chú vừa gõ phải còn nguyên để bấm lại (FE-32).
      datLoi(e);
    } finally {
      datDangGui(false);
    }
  };

  const tieuDe =
    loai === 'XOA'
      ? 'Gửi duyệt xoá thông tin giao hàng'
      : loai === 'SUA'
        ? 'Kiểm tra lại và gửi duyệt bản sửa'
        : dong
          ? 'Kiểm tra lại và gửi duyệt lại'
          : 'Kiểm tra lại và gửi duyệt';
  const o = (vai: 'TBP' | 'KE_TOAN', tenVai: string, id: string, nhan: string, gia: string, doi: (v: string) => void) => (
    <Truong id={id} nhan={nhan} bắtBuộc>
      {(p) => (
        <>
          <ChonCoGo
            {...p}
            giaTri={gia}
            doi={doi}
            goiY="Gõ tên hoặc tên đăng nhập"
            ds={(nguoi?.[vai] ?? []).map((n) => ({ gia: n.id, nhan: `${n.fullName} (${n.username})` }))}
          />
          {nguoi !== null && nguoi[vai].length === 0 && (
            <span className="ghi-chu canh-bao">
              Chưa có tài khoản {tenVai} nào đang hoạt động. Đề nghị Quản trị hệ thống tạo hoặc kích hoạt.
            </span>
          )}
        </>
      )}
    </Truong>
  );

  return (
    <HopThoai tieuDe={tieuDe} dong={dong_}>
      {loai !== 'XOA' && <p className="buoc-hop">Bước 2/2 · Kiểm tra và gửi duyệt</p>}
      <p className="ghi-chu">
        {loai === 'XOA'
          ? 'Thông tin vẫn dùng cho tới khi Kế toán duyệt xoá.'
          : 'Đọc lại thông tin trước khi gửi. Đã gửi thì không sửa, xoá hay rút lại được cho tới khi có kết quả.'}
      </p>
      {loai === 'SUA' && dong ? <BangSoSanh cu={dong} moi={nd} /> : <XemLai nd={nd} />}
      <div className="hai-cot-hop">
        {o('TBP', 'Trưởng bộ phận', 'gh-tbp', 'Trưởng bộ phận duyệt', tbp, datTbp)}
        {o('KE_TOAN', 'Kế toán', 'gh-kt', 'Kế toán duyệt', kt, datKt)}
      </div>
      <Truong id="gh-ghi-chu" nhan="Ghi chú gửi người duyệt">
        {(p) => (
          <textarea
            {...p}
            className="o-nhap"
            rows={2}
            maxLength={1000}
            placeholder="Không bắt buộc. Ví dụ: điểm bán mới, đổi người nhận…"
            value={ghiChu}
            onChange={(e) => datGhiChu(e.target.value)}
          />
        )}
      </Truong>
      {loi !== null && <BaoLoi loi={loi} />}
      <div className="nhom-nut">
        {quayLai && (
          <button type="button" className="nut nut-trai" onClick={quayLai}>
            Quay lại sửa
          </button>
        )}
        <button type="button" className="nut" onClick={dong_}>
          Huỷ
        </button>
        <button
          type="button"
          className={`nut ${loai === 'XOA' ? 'nut-canh-bao' : 'nut-chinh'}`}
          disabled={!tbp || !kt || dangGui}
          onClick={() => void gui()}
        >
          {loai === 'XOA' ? 'Gửi duyệt xoá' : dong && loai === 'THEM' ? 'Gửi duyệt lại' : 'Gửi duyệt'}
        </button>
      </div>
    </HopThoai>
  );
}

// --- Xoá ngay (thông tin không duyệt) ----------------------------------------

function HopXoaNgay({ khachHangId, d, dong, xong }: { khachHangId: string; d: DongGh; dong: () => void; xong: () => void }) {
  const [loi, datLoi] = useState<unknown>(null);
  const [dangChay, datDangChay] = useState(false);
  return (
    <HopThoaiXacNhan
      tieuDe="Xoá thông tin không được duyệt?"
      hauQua={
        <>
          <p>Thông tin này chưa từng được duyệt nên xoá ngay, không cần gửi duyệt và không gửi thông báo cho ai.</p>
          <XemLai nd={d} />
        </>
      }
      nhanNut="Xoá"
      dangChay={dangChay}
      loi={loi}
      dong={dong}
      xacNhan={async () => {
        datLoi(null);
        datDangChay(true);
        try {
          await dang(`/customers/${khachHangId}/giao-hang/${d.id}/xoa`, {});
          xong();
        } catch (e) {
          datLoi(e);
        } finally {
          datDangChay(false);
        }
      }}
    />
  );
}

// --- Duyệt / Không duyệt ----------------------------------------------------------

function NoiDungYeuCau({ d }: { d: DongGh }) {
  const yc = d.yeuCau!;
  return (
    <>
      {yc.loai === 'SUA' && yc.deXuat ? <BangSoSanh cu={d} moi={yc.deXuat} /> : <XemLai nd={d} />}
      {yc.ghiChu && (
        <p className="gh-ghi-chu">
          <span>Ghi chú của TDV:</span> {yc.ghiChu}
        </p>
      )}
    </>
  );
}

function HopDuyet({ d, dong, xong }: { d: DongGh; dong: () => void; xong: () => void }) {
  const yc = d.yeuCau!;
  const [loi, datLoi] = useState<unknown>(null);
  const [dangGui, datDangGui] = useState(false);
  const buocTbp = yc.trangThai === 'CHO_TBP';
  const sau = buocTbp
    ? `Sau khi bạn duyệt, yêu cầu chuyển sang Kế toán ${yc.keToan.ten ?? ''}.`.replace(' .', '.')
    : yc.loai === 'XOA'
      ? 'Sau khi bạn duyệt, thông tin bị xoá và thôi in trên CSBH gửi duyệt sau đó.'
      : yc.loai === 'SUA'
        ? 'Sau khi bạn duyệt, bản sửa thay bản đang áp dụng.'
        : 'Sau khi bạn duyệt, thông tin có hiệu lực và được in trên CSBH gửi duyệt sau đó.';
  const tieuDe =
    yc.loai === 'THEM' ? 'Duyệt thông tin giao hàng' : yc.loai === 'SUA' ? 'Duyệt bản sửa thông tin giao hàng' : 'Duyệt xoá thông tin giao hàng';
  return (
    <HopThoai tieuDe={tieuDe} dong={dong}>
      <p className="ghi-chu">
        {NHAN_LOAI_YC[yc.loai]} · gửi {ngayGio(yc.guiLuc)}
        {yc.nguoiGui ? ` bởi ${yc.nguoiGui}` : ''}
      </p>
      <NoiDungYeuCau d={d} />
      <p>{sau}</p>
      {loi !== null && <BaoLoi loi={loi} />}
      <div className="nhom-nut">
        <button type="button" className="nut" onClick={dong}>
          Huỷ
        </button>
        <button
          type="button"
          className="nut nut-chinh"
          disabled={dangGui}
          onClick={async () => {
            datLoi(null);
            datDangGui(true);
            try {
              await dang(`/customers/giao-hang/yeu-cau/${yc.id}/duyet`);
              xong();
            } catch (e) {
              datLoi(e);
            } finally {
              datDangGui(false);
            }
          }}
        >
          Duyệt
        </button>
      </div>
    </HopThoai>
  );
}

function HopKhongDuyet({ d, dong, xong }: { d: DongGh; dong: () => void; xong: () => void }) {
  const yc = d.yeuCau!;
  const [ghiChu, datGhiChu] = useState('');
  const [loi, datLoi] = useState<unknown>(null);
  const [dangGui, datDangGui] = useState(false);
  const hau =
    yc.loai === 'THEM'
      ? 'Thông tin chuyển sang Không duyệt; Trình dược viên sửa rồi gửi lại, hoặc xoá mà không cần gửi duyệt.'
      : 'Yêu cầu bị huỷ; thông tin giữ nguyên bản đang áp dụng.';
  return (
    <HopThoai tieuDe="Không duyệt yêu cầu này?" dong={dong}>
      <p className="ghi-chu">{NHAN_LOAI_YC[yc.loai]}</p>
      <NoiDungYeuCau d={d} />
      <Truong id="gh-ghi-chu-kd" nhan="Ghi chú gửi Trình dược viên">
        {(p) => (
          <textarea
            {...p}
            className="o-nhap"
            rows={2}
            maxLength={1000}
            placeholder="Không bắt buộc. Ví dụ: địa chỉ không thuộc tuyến giao."
            value={ghiChu}
            onChange={(e) => datGhiChu(e.target.value)}
          />
        )}
      </Truong>
      <p className="ghi-chu">Ghi chú chỉ đi trong thông báo và thư, không hiện trên dòng thông tin. {hau}</p>
      {loi !== null && <BaoLoi loi={loi} />}
      <div className="nhom-nut">
        <button type="button" className="nut" onClick={dong}>
          Huỷ
        </button>
        <button
          type="button"
          className="nut nut-canh-bao"
          disabled={dangGui}
          onClick={async () => {
            datLoi(null);
            datDangGui(true);
            try {
              await dang(`/customers/giao-hang/yeu-cau/${yc.id}/khong-duyet`, ghiChu.trim() ? { ghiChu: ghiChu.trim() } : {});
              xong();
            } catch (e) {
              datLoi(e);
            } finally {
              datDangGui(false);
            }
          }}
        >
          Không duyệt
        </button>
      </div>
    </HopThoai>
  );
}

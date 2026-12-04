/**
 * `0325` — ĐĂNG KÝ KINH DOANH trên trang khách hàng (mockup duyệt 03/12/2026, khung *Trang khách hàng*, *Sửa ĐKKD*,
 * *Đổi ĐKKD*).
 *
 *   - `KhoiDkkdTrang`: sáu trường, ảnh giấy ĐKKD, dòng *Dùng chung…* và *Sửa lần cuối*. Nút *Sửa* theo cờ `suaDuoc`
 *     CỦA MÁY CHỦ (F6 — không tự suy từ vai trò); nút *Đổi* chỉ TDV phụ trách khách đang hợp tác (luật 3.12).
 *   - `HopSuaDkkd`: khoá lạc quan (luật 3.13) — người lưu sau thấy bảng so sánh, tải bản mới rồi sửa tiếp.
 *   - `HopDoiDkkd`: MST trước, ba nhánh — đã có (*Đổi sang đăng ký này*), chưa có (*Tạo và đổi*), chính nó (nút xám).
 *
 * Không lộ khách của TDV khác: khối chỉ nói SỐ LƯỢNG (§6 của bản thiết kế).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { LoiApi, dang, va } from '../lib/api.js';
import { ngayGio } from '../lib/format.js';
import { useBaoLoi } from '../lib/bao-loi.js';
import {
  chuanMst,
  duO,
  loiMst,
  oRong,
  oTuDkkd,
  sauTra,
  taoTraMst,
  vaoTuO,
  type Dkkd,
  type DkkdCuaKhach,
  type ODkkd,
  type TraMst,
  type TrangThaiGan,
} from '../lib/dkkd.js';
import { HopThoai, Truong } from './Chung.js';
import { GoiYDaCo, TruongDkkd, goiTraMst } from './KhoiDkkd.js';
import {
  AnhDkkdSoan,
  AnhDkkdXem,
  coDoiAnh,
  huyTepTam,
  keHoachRong,
  loiAnhChuaLuu,
  luuAnhDkkd,
  type KeHoachAnh,
} from './AnhDkkd.js';

/** *"Sửa lần cuối: <tên> · <dd/mm/yyyy HH:mm>"* — tên tra hỏng thì vẫn nói được giờ. */
export const dongSuaCuoi = (suaBoiTen: string | null, suaLuc: string | Date): string =>
  `Sửa lần cuối: ${suaBoiTen ?? 'không rõ người sửa'} · ${ngayGio(suaLuc)}`;

/**
 * Dòng *Dùng chung…* (mockup duyệt). `N = 1` thì không có dòng — ĐKKD chỉ của khách này; `M = 0` thì bỏ vế giữa.
 *
 * `0331` — vế *"Sửa ở đây là sửa cho cả N."* CHỈ khi người xem sửa được (`suaDuoc`, cùng cờ máy chủ bày nút *Sửa*): với
 * người chỉ xem (Trưởng bộ phận, Kế toán, Sale Admin, Ban lãnh đạo, Quản trị, TDV không còn khách đang hợp tác gắn ĐKKD)
 * câu ấy nói về một nút họ không có. `suaDuoc` BẮT BUỘC để chỗ gọi mới phải tự trả lời câu này.
 */
export const dongDungChung = (n: number, m: number, suaDuoc: boolean): string | null =>
  n <= 1
    ? null
    : `Dùng chung cho ${n} khách hàng${m > 0 ? `, ${m} khách do trình dược viên khác phụ trách` : ''}.` +
      (suaDuoc ? ` Sửa ở đây là sửa cho cả ${n}.` : '');

export function KhoiDkkdTrang({
  dkkd,
  khachHangId,
  maKhach,
  laTdvPhuTrach,
  dangHopTac,
  taiLai,
}: {
  dkkd: DkkdCuaKhach;
  khachHangId: string;
  maKhach: string;
  /** Người xem là TDV phụ trách CHÍNH khách này — người duy nhất đổi được ĐKKD của khách (luật 3.12). */
  laTdvPhuTrach: boolean;
  dangHopTac: boolean;
  taiLai: () => void;
}) {
  const [mo, datMo] = useState<'sua' | 'doi' | null>(null);
  /** `0327` — tăng sau mỗi lượt lưu của hộp Sửa/Đổi: khối ảnh đọc lại (id ĐKKD không đổi khi chỉ sửa). */
  const [lanAnh, datLanAnh] = useState(0);
  const dungChung = dongDungChung(dkkd.soKhach, dkkd.soKhachTdvKhac, dkkd.suaDuoc);
  const doiDuoc = laTdvPhuTrach && dangHopTac;

  return (
    <>
      <div className="hang-h2">
        <h2 id="td-dkkd">Đăng ký kinh doanh</h2>
        {(doiDuoc || dkkd.suaDuoc) && (
          <div className="nhom-nut nhom-nut-gon">
            {doiDuoc && (
              <button type="button" className="nut nut-nhe" onClick={() => datMo('doi')}>
                Đổi đăng ký kinh doanh
              </button>
            )}
            {dkkd.suaDuoc && (
              <button
                type="button"
                className="nut nut-nhe"
                aria-label="Sửa đăng ký kinh doanh"
                onClick={() => datMo('sua')}
              >
                Sửa
              </button>
            )}
          </div>
        )}
      </div>
      <section className="khoi-dkkd" aria-labelledby="td-dkkd">
        <dl className="the-so">
          <div className="o-rong">
            <dt>Tên Hộ kinh doanh/Tên Công ty</dt>
            <dd>{dkkd.ten}</dd>
          </div>
          <div>
            <dt>Mã số thuế</dt>
            <dd>{dkkd.maSoThue ?? '—'}</dd>
          </div>
          <div>
            <dt>Số điện thoại</dt>
            <dd>{dkkd.dienThoai ?? '—'}</dd>
          </div>
          <div className="o-rong">
            <dt>Số nhà, Phường xã</dt>
            <dd>{dkkd.soNhaPhuongXa}</dd>
          </div>
          <div>
            <dt>Người đại diện</dt>
            <dd>{dkkd.nguoiDaiDien}</dd>
          </div>
          <div>
            <dt>Chức danh người đại diện</dt>
            <dd>{dkkd.chucDanh ?? '—'}</dd>
          </div>
        </dl>

        {/* `0326` — trang khách hàng CHỈ XEM ảnh; thêm/gỡ trong hộp *Sửa đăng ký kinh doanh* (chốt 04/12). */}
        <AnhDkkdXem dkkdId={dkkd.id} nhacSua={dkkd.suaDuoc} lan={lanAnh} />

        <div className="dkkd-chan">
          {dungChung && <p className="dkkd-dung-chung">{dungChung}</p>}
          <p className="dkkd-sua-cuoi">{dongSuaCuoi(dkkd.suaBoiTen, dkkd.suaLuc)}</p>
        </div>
      </section>

      {mo === 'sua' && (
        <HopSuaDkkd
          dkkd={dkkd}
          dong={() => datMo(null)}
          xong={() => {
            datMo(null);
            datLanAnh((x) => x + 1);
            taiLai();
          }}
        />
      )}
      {mo === 'doi' && (
        <HopDoiDkkd
          khachHangId={khachHangId}
          maKhach={maKhach}
          dkkd={dkkd}
          dong={() => datMo(null)}
          xong={() => {
            datMo(null);
            datLanAnh((x) => x + 1);
            taiLai();
          }}
        />
      )}
    </>
  );
}

// --- Hộp Sửa ĐKKD -----------------------------------------------------------------------------------------------

type BanHienTai = Dkkd & { suaLuc: string; suaBoiTen: string | null };

const NHAN_TRUONG: [keyof ReturnType<typeof vaoTuO>, string][] = [
  ['ten', 'Tên Hộ kinh doanh/Tên Công ty'],
  ['soNhaPhuongXa', 'Số nhà, Phường xã'],
  ['nguoiDaiDien', 'Người đại diện'],
  ['chucDanh', 'Chức danh người đại diện'],
  ['dienThoai', 'Số điện thoại'],
  ['maSoThue', 'Mã số thuế'],
];

/** So hai bản theo CHUẨN (MST, SĐT bỏ dấu ngăn) — `0912 888 123` và `0912888123` không phải hai giá trị khác nhau. */
const chuan = (k: string, v: string | null): string =>
  v === null ? '' : k === 'maSoThue' || k === 'dienThoai' ? chuanMst(v) : v.trim();

export function HopSuaDkkd({
  dkkd,
  dong,
  xong,
}: {
  dkkd: DkkdCuaKhach;
  dong: () => void;
  xong: () => void;
}) {
  const { bao } = useBaoLoi();
  const [o, datO] = useState<ODkkd>(oTuDkkd(dkkd));
  const [phienBan, datPhienBan] = useState(dkkd.phienBan);
  const [suaCuoi, datSuaCuoi] = useState({ ten: dkkd.suaBoiTen, luc: dkkd.suaLuc });
  const [xungDot, datXungDot] = useState<BanHienTai | null>(null);
  const [dangGui, datDangGui] = useState(false);
  /** `0326` — ảnh thêm/gỡ CÙNG lượt Lưu của hộp này. */
  const [keHoach, datKeHoach] = useState<KeHoachAnh>(keHoachRong());

  const gui = async (e: React.FormEvent) => {
    e.preventDefault();
    datDangGui(true);
    try {
      await va(`/customers/dkkd/${dkkd.id}`, { ...vaoTuO(o), phienBan });
      // Ảnh SAU sáu trường: 409 (người khác vừa lưu) thì không đụng ảnh — người dùng xem bảng so sánh trước đã.
      if (coDoiAnh(keHoach)) {
        const hong = await luuAnhDkkd(dkkd.id, keHoach);
        if (hong.length > 0) bao(loiAnhChuaLuu(hong, 'Đã lưu thông tin đăng ký kinh doanh.'));
      }
      xong();
    } catch (err) {
      // 409 khoá lạc quan: KHÔNG hộp lỗi — bảng so sánh ngay trong hộp, người dùng quyết (luật 3.13).
      const hienTai = err instanceof LoiApi && err.code === 'DKKD_CONCURRENT_UPDATE'
        ? (err.body as { hienTai?: BanHienTai }).hienTai
        : undefined;
      if (hienTai) datXungDot(hienTai);
      else bao(err);
    } finally {
      datDangGui(false);
    }
  };

  const taiBanMoi = () => {
    if (!xungDot) return;
    datO(oTuDkkd(xungDot));
    datPhienBan(xungDot.phienBan);
    datSuaCuoi({ ten: xungDot.suaBoiTen, luc: xungDot.suaLuc });
    datXungDot(null);
  };

  const n = dkkd.soKhach;
  const m = dkkd.soKhachTdvKhac;
  /** `0328` — đóng không lưu thì xoá tệp tạm đã tải. Lượt lưu thành công KHÔNG đi đường này. */
  const dongKhongLuu = () => {
    huyTepTam(keHoach.them);
    dong();
  };
  return (
    <HopThoai tieuDe="Sửa đăng ký kinh doanh" dong={dongKhongLuu}>
      <form onSubmit={gui}>
        <p className="ghi-chu">
          {dkkd.ten} · MST {dkkd.maSoThue ?? '—'}
        </p>
        {xungDot && <BangXungDot hienTai={xungDot} cuaBan={o} />}
        <div className="dkkd-bao" role="note">
          <p>
            {n > 1 ? (
              <>
                Đăng ký này đang dùng cho <b>{n} khách hàng</b>
                {m > 0 ? `, ${m} khách do trình dược viên khác phụ trách` : ''}. Bấm Lưu là sửa cho cả {n}.{' '}
              </>
            ) : null}
            CSBH đã gửi duyệt giữ nguyên thông tin cũ.
          </p>
        </div>
        <TruongDkkd
          o={o}
          doiO={datO}
          coMst
          tien="sua-dkkd"
          goiYMst="Chỉ sửa khi gõ nhầm; không được trùng đăng ký kinh doanh khác."
        />
        <AnhDkkdSoan dkkdId={dkkd.id} keHoach={keHoach} doi={datKeHoach} />
        <p className="ghi-chu dkkd-sua-cuoi">{dongSuaCuoi(suaCuoi.ten, suaCuoi.luc)}</p>
        <div className="nhom-nut">
          {xungDot ? (
            <button type="button" className="nut nut-chinh" onClick={taiBanMoi}>
              Tải bản mới rồi sửa tiếp
            </button>
          ) : (
            <button type="submit" className="nut nut-chinh" disabled={dangGui || !duO(o) || keHoach.dangTai > 0}>
              {dangGui ? 'Đang lưu…' : 'Lưu'}
            </button>
          )}
          <button type="button" className="nut nut-nhe" onClick={dongKhongLuu}>
            Huỷ
          </button>
        </div>
      </form>
    </HopThoai>
  );
}

/** Bảng *Vừa được lưu / Bạn đang sửa* — chỉ những ô KHÁC nhau giữa bản người khác vừa lưu và bản đang gõ. */
function BangXungDot({ hienTai, cuaBan }: { hienTai: BanHienTai; cuaBan: ODkkd }) {
  const moi = vaoTuO(oTuDkkd(hienTai));
  const ban = vaoTuO(cuaBan);
  const khac = NHAN_TRUONG.filter(([k]) => chuan(k, moi[k]) !== chuan(k, ban[k]));
  const ten = hienTai.suaBoiTen ?? 'Người khác';
  return (
    <div className="dkkd-xung-dot" role="alert">
      <p>
        <b>
          {ten} vừa lưu thay đổi cho đăng ký kinh doanh này lúc {ngayGio(hienTai.suaLuc).slice(11)}.
        </b>{' '}
        Bản của bạn chưa được lưu. Tải bản mới, xem lại rồi sửa tiếp.
      </p>
      {khac.length > 0 && (
        <table className="bang dkkd-so-sanh">
          <thead>
            <tr>
              <th scope="col">
                <span className="chi-doc-man-hinh">Trường</span>
              </th>
              <th scope="col">Vừa được lưu ({ten})</th>
              <th scope="col">Bạn đang sửa</th>
            </tr>
          </thead>
          <tbody>
            {khac.map(([k, nhan]) => (
              <tr key={k}>
                <th scope="row">{nhan}</th>
                <td>{moi[k] ?? '—'}</td>
                <td>{ban[k] ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// --- Hộp Đổi ĐKKD -----------------------------------------------------------------------------------------------

export function HopDoiDkkd({
  khachHangId,
  maKhach,
  dkkd,
  dong,
  xong,
  goiTra = goiTraMst,
}: {
  khachHangId: string;
  maKhach: string;
  dkkd: DkkdCuaKhach;
  dong: () => void;
  xong: () => void;
  goiTra?: (mst: string, signal?: AbortSignal) => Promise<TraMst | null>;
}) {
  const { bao } = useBaoLoi();
  const [trang, datTrang] = useState<TrangThaiGan>({ loai: 'nhap' });
  const [o, datO] = useState<ODkkd>(oRong());
  const [nhac, datNhac] = useState<string | null>(null);
  const [dangGui, datDangGui] = useState(false);
  const [daRoi, datDaRoi] = useState(false);
  /** `0326` — ảnh của ĐKKD MỚI, tải lên ngay sau lượt *Tạo và đổi*. */
  const [keHoach, datKeHoach] = useState<KeHoachAnh>(keHoachRong());
  const bo = useMemo(() => taoTraMst(goiTra), [goiTra]);
  useEffect(() => () => bo.huy(), [bo]);
  const datTrangMoi = useRef(datTrang);
  datTrangMoi.current = datTrang;

  const mstHienTai = trang.loai === 'dang-tra' || trang.loai === 'da-co' || trang.loai === 'moi' ? trang.mst : null;
  const goMst = (v: string) => {
    datO({ ...o, maSoThue: v });
    datNhac(null);
    if (chuanMst(v) === mstHienTai && loiMst(v) === null) return;
    // MST đổi thật → ĐKKD định tạo cũng khác: ảnh đã chọn cho ĐKKD trước không mang sang (tệp tạm xoá luôn, `0328`).
    huyTepTam(keHoach.them);
    datKeHoach(keHoachRong());
    const daHen = bo.tra(v, (kq, mst) => datTrangMoi.current(sauTra(kq, mst)));
    datTrang(daHen ? { loai: 'dang-tra', mst: chuanMst(v) } : { loai: 'nhap' });
  };

  /** W7 nhánh ba — MST gõ vào là của chính ĐKKD đang gắn. */
  const chinhNo = trang.loai === 'da-co' && trang.kq.id === dkkd.id;
  const loiMa = loiMst(o.maSoThue);
  const loiO = loiMa !== null && (daRoi || /[^\d\s.\-]/.test(o.maSoThue)) ? loiMa : null;

  const gui = async () => {
    datDangGui(true);
    try {
      if (trang.loai === 'da-co' && !chinhNo) {
        await dang(`/customers/${khachHangId}/doi-dkkd`, { dkkdId: trang.kq.id });
      } else if (trang.loai === 'moi' && duO(o)) {
        const kq = await dang<{ dkkdId: string }>(`/customers/${khachHangId}/doi-dkkd`, { moi: vaoTuO(o) });
        if (coDoiAnh(keHoach)) {
          const hong = await luuAnhDkkd(kq.dkkdId, keHoach);
          if (hong.length > 0) bao(loiAnhChuaLuu(hong, 'Đã đổi sang đăng ký kinh doanh mới.'));
        }
      } else {
        return;
      }
      xong();
    } catch (err) {
      // Người khác vừa tạo ĐKKD cùng MST → chuyển sang nhánh *đã có* (cùng lối hộp lập khách).
      if (err instanceof LoiApi && err.code === 'DKKD_MST_DUPLICATE' && trang.loai === 'moi') {
        try {
          const mst = chuanMst(o.maSoThue);
          const kq = await goiTra(mst);
          // `0329` — ảnh đã chọn là cho ĐKKD SẮP TẠO; ĐKKD đã có giữ ảnh của nó. Xoá tệp tạm và NÓI RA — tới `0329` ảnh
          // nằm lại trong kế hoạch rồi lặng lẽ không được gắn ở lượt đổi sau.
          const boAnh = keHoach.them.length > 0;
          huyTepTam(keHoach.them);
          datKeHoach(keHoachRong());
          datTrang(sauTra(kq, mst));
          datNhac(
            'Vừa có người tạo đăng ký kinh doanh với mã số thuế này. Kiểm tra lại rồi đổi sang đăng ký ấy.' +
              (boAnh ? ' Ảnh bạn vừa chọn đã bỏ — đăng ký ấy giữ ảnh của nó; thêm ảnh ở hộp Sửa nếu cần.' : ''),
          );
        } catch {
          bao(err);
        }
      } else {
        bao(err);
      }
    } finally {
      datDangGui(false);
    }
  };

  const nutDuoc =
    !dangGui &&
    keHoach.dangTai === 0 &&
    ((trang.loai === 'da-co' && !chinhNo) || (trang.loai === 'moi' && duO(o)));
  /** `0328` — đóng không lưu thì xoá tệp tạm đã tải. */
  const dongKhongLuu = () => {
    huyTepTam(keHoach.them);
    dong();
  };
  const conLai = dkkd.soKhach - 1;

  return (
    <HopThoai tieuDe="Đổi đăng ký kinh doanh" dong={dongKhongLuu}>
      <p className="ghi-chu">Khách hàng {maKhach}</p>
      <dl className="dkkd-xem-lai dkkd-dang-gan">
        <dt>Đang gắn</dt>
        <dd>
          {dkkd.ten} · MST {dkkd.maSoThue ?? '—'}
        </dd>
      </dl>
      <div className="dkkd-o-mst">
        <Truong id="doi-dkkd-mst" nhan="Mã số thuế của đăng ký mới" bắtBuộc {...(loiO ? { loi: loiO } : {})}>
          {(p) => (
            <input
              {...p}
              className="o-nhap"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Ví dụ 0110334455"
              value={o.maSoThue}
              onChange={(e) => goMst(e.target.value)}
              onBlur={() => datDaRoi(true)}
            />
          )}
        </Truong>
        <p className={chinhNo ? 'dkkd-loi-ich loi' : 'dkkd-loi-ich'} aria-live="polite">
          {trang.loai === 'nhap' && loiO === null && 'Gõ đủ mã số thuế, hệ thống tự kiểm tra.'}
          {trang.loai === 'dang-tra' && 'Đang kiểm tra mã số thuế…'}
          {chinhNo && 'Đây là đăng ký đang gắn.'}
        </p>
      </div>
      {nhac && (
        <p className="dkkd-nhac" role="status">
          {nhac}
        </p>
      )}

      {trang.loai === 'da-co' && !chinhNo && (
        <GoiYDaCo kq={trang.kq} phu="Khách hàng sẽ chuyển sang dùng đăng ký này." />
      )}
      {trang.loai === 'moi' && (
        <>
          <div className="dkkd-bao" role="note">
            <p>
              {trang.traLoi
                ? 'Chưa kiểm tra được mã số thuế này (lỗi kết nối). Bạn vẫn khai tiếp được — lúc đổi hệ thống kiểm tra lại.'
                : 'Chưa có đăng ký kinh doanh nào với mã số thuế này. Khai thông tin bên dưới để tạo mới; khách hàng chuyển sang đăng ký vừa tạo khi bạn bấm nút cuối hộp.'}
            </p>
          </div>
          <TruongDkkd o={o} doiO={datO} coMst={false} tien="doi-dkkd" />
          <AnhDkkdSoan keHoach={keHoach} doi={datKeHoach} />
        </>
      )}

      {((trang.loai === 'da-co' && !chinhNo) || trang.loai === 'moi') && (
        <div className="dkkd-hau-qua">
          <p>
            <b>Sau khi đổi</b>
          </p>
          <ul>
            <li>
              Chỉ <b>{maKhach}</b> đổi sang đăng ký mới.{' '}
              {conLai > 0
                ? `${conLai} khách hàng còn lại vẫn dùng đăng ký cũ, nên đăng ký cũ được giữ nguyên.`
                : null}
            </li>
            <li>
              Nếu đây là khách hàng <b>cuối cùng</b> dùng đăng ký cũ (kể cả khách đã xoá), đăng ký cũ và ảnh của nó{' '}
              <b>bị xoá</b>. Mã số thuế cũ dùng lại được.
            </li>
            <li>
              CSBH đang có hiệu lực và hồ sơ đang trong luồng duyệt <b>giữ nguyên</b> thông tin đã chụp lúc gửi duyệt.
              Hồ sơ đang soạn sẽ dùng đăng ký mới khi gửi duyệt.
            </li>
          </ul>
        </div>
      )}

      <div className="nhom-nut">
        <button type="button" className="nut nut-chinh" disabled={!nutDuoc} onClick={() => void gui()}>
          {dangGui
            ? 'Đang đổi…'
            : trang.loai === 'moi'
              ? 'Tạo và đổi sang đăng ký này'
              : 'Đổi sang đăng ký này'}
        </button>
        <button type="button" className="nut nut-nhe" onClick={dongKhongLuu}>
          Huỷ
        </button>
      </div>
    </HopThoai>
  );
}


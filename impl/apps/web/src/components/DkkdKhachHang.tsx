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
import { LoiApi, dang, guiTep, layJson, taiVe, va, xoa } from '../lib/api.js';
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
import { BaoLoi, DangTai, HopThoai, HopThoaiXacNhan, Truong } from './Chung.js';
import { GoiYDaCo, TruongDkkd, goiTraMst } from './KhoiDkkd.js';
import { TheTep } from './TheTep.js';
import { VungTaiLen } from './VungTaiLen.js';
import { XemTep } from './XemTep.js';

/** *"Sửa lần cuối: <tên> · <dd/mm/yyyy HH:mm>"* — tên tra hỏng thì vẫn nói được giờ. */
export const dongSuaCuoi = (suaBoiTen: string | null, suaLuc: string | Date): string =>
  `Sửa lần cuối: ${suaBoiTen ?? 'không rõ người sửa'} · ${ngayGio(suaLuc)}`;

/**
 * Dòng *Dùng chung…* (mockup duyệt). `N = 1` thì không có dòng — ĐKKD chỉ của khách này; `M = 0` thì bỏ vế giữa.
 */
export const dongDungChung = (n: number, m: number): string | null =>
  n <= 1
    ? null
    : `Dùng chung cho ${n} khách hàng${m > 0 ? `, ${m} khách do trình dược viên khác phụ trách` : ''}. ` +
      `Sửa ở đây là sửa cho cả ${n}.`;

type AnhDkkd = {
  id: string;
  fileName: string;
  objectKey: string;
  sizeBytes: string;
  uploadedByTen: string | null;
  uploadedAt: string;
};
type FileDto = { id: string; objectKey: string };

const laAnh = (ten: string): boolean => /\.(png|jpe?g|gif|webp|bmp)$/i.test(ten);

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
  const dungChung = dongDungChung(dkkd.soKhach, dkkd.soKhachTdvKhac);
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

        <AnhDkkdKhoi dkkdId={dkkd.id} choPhepGhi={dkkd.suaDuoc} />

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
            taiLai();
          }}
        />
      )}
    </>
  );
}

/**
 * Ảnh giấy ĐKKD (`0323`, luật 3.1) — hai bước như hồ sơ pháp lý: tải lên `document` (chủ `DKKD`), rồi gắn ở
 * `customer`. Ai đọc được một khách gắn ĐKKD thì xem được; chỉ người SỬA được ĐKKD thêm/gỡ.
 */
function AnhDkkdKhoi({ dkkdId, choPhepGhi }: { dkkdId: string; choPhepGhi: boolean }) {
  const { bao } = useBaoLoi();
  const [ds, datDs] = useState<AnhDkkd[] | null>(null);
  const [loi, datLoi] = useState<unknown>(null);
  const [lan, datLan] = useState(0);
  const [dangChay, datDangChay] = useState<string | null>(null);
  const [dangTaiLen, datDangTaiLen] = useState(false);
  const [hoiGo, datHoiGo] = useState<AnhDkkd | null>(null);
  const [duongAnh, datDuongAnh] = useState<Record<string, string>>({});
  const [dangXem, datDangXem] = useState<{ duong: string; duongTai: string; tenTep: string } | null>(null);
  const taiLai = () => datLan((x) => x + 1);

  useEffect(() => {
    const huy = new AbortController();
    datLoi(null);
    layJson<AnhDkkd[]>(`/customers/dkkd/${dkkdId}/anh`, huy.signal)
      .then((r) => {
        // Kiểm hình dạng (lối `0162`): một khối phụ trả sai hình không được kéo sập cả trang khách hàng.
        if (!Array.isArray(r)) throw new Error('Danh sách ảnh đăng ký kinh doanh trả về sai hình dạng');
        datDs(r);
      })
      .catch((e: unknown) => {
        if (!huy.signal.aborted) datLoi(e);
      });
    return () => huy.abort();
  }, [dkkdId, lan]);

  const layFileId = async (a: AnhDkkd, signal?: AbortSignal): Promise<string> => {
    const fs = await layJson<FileDto[]>(`/files?ownerKind=DKKD&ownerId=${dkkdId}`, signal);
    const f = fs.find((x) => x.objectKey === a.objectKey);
    if (!f) throw new Error('Không tìm thấy tệp trên kho lưu trữ.');
    return f.id;
  };

  // Ảnh thu nhỏ — chỉ tệp ẢNH; hỏng thì thẻ hiện đuôi tệp (trang trí, không báo lỗi — lối `HoSoPhapLy`).
  useEffect(() => {
    const anh = (ds ?? []).filter((a) => laAnh(a.fileName));
    if (anh.length === 0) return;
    const huy = new AbortController();
    void (async () => {
      try {
        const fs = await layJson<FileDto[]>(`/files?ownerKind=DKKD&ownerId=${dkkdId}`, huy.signal);
        for (const a of anh) {
          const f = fs.find((x) => x.objectKey === a.objectKey);
          if (!f || huy.signal.aborted) continue;
          const link = await layJson<{ url: string }>(`/files/${f.id}/link`, huy.signal);
          if (!huy.signal.aborted) datDuongAnh((cu) => ({ ...cu, [a.id]: `${link.url}&xem=1` }));
        }
      } catch {
        // Hỏng thì thẻ hiện đuôi tệp. Ảnh thu nhỏ là thứ trang trí.
      }
    })();
    return () => huy.abort();
  }, [dkkdId, ds]);

  const lamVoi = async (a: AnhDkkd, viec: (link: { url: string; fileName: string }) => Promise<void> | void) => {
    datDangChay(a.id);
    try {
      const link = await layJson<{ url: string; fileName: string }>(`/files/${await layFileId(a)}/link`);
      await viec(link);
    } catch (e) {
      bao(e);
    } finally {
      datDangChay(null);
    }
  };

  const go = async (a: AnhDkkd) => {
    datDangChay(a.id);
    try {
      await xoa(`/customers/dkkd/${dkkdId}/anh/${a.id}`);
      taiLai();
    } catch (e) {
      bao(e);
    } finally {
      datDangChay(null);
    }
  };

  const taiLen = async (tep: File) => {
    datDangTaiLen(true);
    try {
      const form = new FormData();
      form.append('file', tep);
      const f = await guiTep<{ objectKey: string; sizeBytes: string }>(
        `/files?ownerKind=DKKD&ownerId=${dkkdId}&purpose=DKKD&fileName=${encodeURIComponent(tep.name)}`,
        form,
      );
      await dang(`/customers/dkkd/${dkkdId}/anh`, {
        fileName: tep.name,
        objectKey: f.objectKey,
        sizeBytes: f.sizeBytes,
      });
      taiLai();
    } catch (e) {
      bao(e);
    } finally {
      datDangTaiLen(false);
    }
  };

  return (
    <div className="dkkd-anh">
      <h3>
        Ảnh giấy đăng ký kinh doanh
        {ds && ds.length > 0 && <span className="dem">{ds.length}</span>}
      </h3>
      {loi !== null && <BaoLoi loi={loi} thuLai={taiLai} />}
      {ds === null && loi === null && <DangTai />}
      {ds !== null && ds.length === 0 && !choPhepGhi && <p className="trong">Chưa có ảnh giấy đăng ký kinh doanh.</p>}
      {ds !== null && (ds.length > 0 || choPhepGhi) && (
        <div className="luoi-tep">
          {ds.map((a) => (
            <TheTep
              key={a.id}
              tenTep={a.fileName}
              phu={`${a.uploadedByTen ?? 'Không rõ người tải'} · ${ngayGio(a.uploadedAt)}`}
              duongXem={duongAnh[a.id] ?? null}
              dangChay={dangChay === a.id}
              choPhepGo={choPhepGhi}
              xem={() =>
                void lamVoi(a, (link) =>
                  datDangXem({ duong: `${link.url}&xem=1`, duongTai: link.url, tenTep: link.fileName || a.fileName }),
                )
              }
              tai={() => void lamVoi(a, (link) => taiVe(link.url, link.fileName || a.fileName))}
              go={() => datHoiGo(a)}
            />
          ))}
          {choPhepGhi && (
            <VungTaiLen
              nhan="Thêm ảnh"
              accept="image/jpeg,image/png,application/pdf"
              dangTai={dangTaiLen}
              chon={(f: File) => void taiLen(f)}
            />
          )}
        </div>
      )}
      {dangXem && (
        <XemTep
          tieuDe={dangXem.tenTep}
          duong={dangXem.duong}
          duongTai={dangXem.duongTai}
          tenTep={dangXem.tenTep}
          dong={() => datDangXem(null)}
        />
      )}
      {hoiGo && (
        <HopThoaiXacNhan
          tieuDe={`Gỡ "${hoiGo.fileName}"`}
          hauQua={
            <p>
              Ảnh này không còn trong đăng ký kinh doanh nữa — với <strong>mọi</strong> khách hàng dùng chung đăng ký
              này.
            </p>
          }
          nhanNut="Gỡ ảnh"
          dangChay={dangChay === hoiGo.id}
          dong={() => datHoiGo(null)}
          xacNhan={() => void go(hoiGo).then(() => datHoiGo(null))}
        />
      )}
    </div>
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

  const gui = async (e: React.FormEvent) => {
    e.preventDefault();
    datDangGui(true);
    try {
      await va(`/customers/dkkd/${dkkd.id}`, { ...vaoTuO(o), phienBan });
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
  return (
    <HopThoai tieuDe="Sửa đăng ký kinh doanh" dong={dong}>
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
        <p className="ghi-chu dkkd-sua-cuoi">{dongSuaCuoi(suaCuoi.ten, suaCuoi.luc)}</p>
        <div className="nhom-nut">
          {xungDot ? (
            <button type="button" className="nut nut-chinh" onClick={taiBanMoi}>
              Tải bản mới rồi sửa tiếp
            </button>
          ) : (
            <button type="submit" className="nut nut-chinh" disabled={dangGui || !duO(o)}>
              {dangGui ? 'Đang lưu…' : 'Lưu'}
            </button>
          )}
          <button type="button" className="nut nut-nhe" onClick={dong}>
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
  const bo = useMemo(() => taoTraMst(goiTra), [goiTra]);
  useEffect(() => () => bo.huy(), [bo]);
  const datTrangMoi = useRef(datTrang);
  datTrangMoi.current = datTrang;

  const mstHienTai = trang.loai === 'dang-tra' || trang.loai === 'da-co' || trang.loai === 'moi' ? trang.mst : null;
  const goMst = (v: string) => {
    datO({ ...o, maSoThue: v });
    datNhac(null);
    if (chuanMst(v) === mstHienTai && loiMst(v) === null) return;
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
        await dang(`/customers/${khachHangId}/doi-dkkd`, { moi: vaoTuO(o) });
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
          datTrang(sauTra(kq, mst));
          datNhac('Vừa có người tạo đăng ký kinh doanh với mã số thuế này. Kiểm tra lại rồi đổi sang đăng ký ấy.');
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
    !dangGui && ((trang.loai === 'da-co' && !chinhNo) || (trang.loai === 'moi' && duO(o)));
  const conLai = dkkd.soKhach - 1;

  return (
    <HopThoai tieuDe="Đổi đăng ký kinh doanh" dong={dong}>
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
        <button type="button" className="nut nut-nhe" onClick={dong}>
          Huỷ
        </button>
      </div>
    </HopThoai>
  );
}


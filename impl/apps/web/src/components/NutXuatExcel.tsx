/**
 * **Xuất Excel** — chọn cột, xem trước TOÀN BỘ file, rồi tải (`0077`, làm lại ở `0283` và `0304`).
 *
 * HAI BƯỚC (chốt 16/11/2026, mockup https://claude.ai/artifact/7eNjiB2y2xSaXrDqTmATh2):
 *
 *   1. Hộp chọn cột — hai nhóm (*Thông tin hồ sơ* · *Dòng sản phẩm*), *Mã hồ sơ* và *Tên sản phẩm* luôn có, nhớ
 *      lần chọn trước trên trình duyệt (`lib/xuat-excel.ts`). Ô *Thêm mọi sản phẩm trong CSBH* ở đây vì nó cũng
 *      là câu *"file gồm những gì"*.
 *   2. Bản xem trước PHỦ KÍN màn hình, MỌI dòng file sẽ có (không còn 50 dòng đầu), đúng các cột đã chọn và đúng
 *      thứ tự cột của file. Quá 20.000 dòng thì cả bản xem trước lẫn file chỉ gồm 20.000 dòng đầu, và màn hình
 *      nói ra tổng thật.
 *
 * TẢI ĐÚNG THEO LỰA CHỌN. Bản xem trước và lượt xuất đi qua cùng `all()` ở máy chủ, cùng thứ tự dòng, và lượt xuất
 * mang đúng `cot` + `tatCaSanPham` mà người dùng đang thấy.
 *
 * GIỮ MÀN HÌNH MỞ. File dựng ở máy chủ rồi màn hình tự tải xuống; đóng màn hình giữa chừng là bỏ lượt tải —
 * không có chỗ nào lấy lại file ấy sau, nên câu chữ không được hứa điều ngược lại.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type UIEvent } from 'react';
import { dang, layJson, taiVe } from '../lib/api.js';
import { BaoLoi, DangTai, HopThoai } from './Chung.js';
import { useBaoLoi } from '../lib/bao-loi.js';
import { ngay, ngayGio, nhanTrangThai, tien, tyLe } from '../lib/format.js';
import {
  COT_LUON_CO,
  COT_XUAT,
  chuanTapCot,
  cuaSo,
  docCotDaNho,
  dongDangXem,
  ghiCotDaNho,
  type CotXuat,
  type NhomCot,
} from '../lib/xuat-excel.js';

type ViecXuat = {
  jobId: string;
  status: string;
  rowCount: number | null;
  downloadUrl: string | null;
};

type DongXem = Record<string, unknown>;

type XemTruoc = {
  soHoSo: number;
  soHoSoTrongFile: number;
  soDong: number;
  soDongTrongFile: number;
  dong: DongXem[];
  tran: number;
};

/** Ba khoá của bộ lọc nói về MỘT dòng sản phẩm — khớp `build()` của máy chủ. */
const KHOA_SAN_PHAM = ['productName', 'productGroupCode', 'discountFrom', 'discountTo'] as const;
/** Chiều cao một hàng bảng xem trước, px — khớp `.bang-xuat-toan tbody tr` ở `app.css`. */
export const CAO_DONG = 34;

const so = (n: number) => n.toLocaleString('vi-VN');

export function NutXuatExcel({
  boLoc,
  tenTep = 'CSBH.xlsx',
}: {
  /** Bộ lọc gửi lên máy chủ. Rỗng nghĩa là cả phạm vi dữ liệu của người dùng. */
  boLoc: Record<string, string>;
  /**
   * Tên dùng khi máy chủ KHÔNG đặt tên — đường lùi, không phải tên thật. Tên thật là
   * `CSBH_20260821_143012.xlsx` do máy chủ đặt trong `Content-Disposition` (`0078`).
   */
  tenTep?: string;
}) {
  const [buoc, datBuoc] = useState<0 | 1 | 2>(0);
  const [cot, datCot] = useState<string[]>([]);
  const [tatCa, datTatCa] = useState(false);
  const coTieuChiSanPham = KHOA_SAN_PHAM.some((k) => Boolean(boLoc[k]));
  // Không tiêu chí sản phẩm nào thì ô tích không có nghĩa — ép về `false` để lượt xuất không mang một cờ mà
  // người dùng không còn thấy.
  const tatCaHieuLuc = coTieuChiSanPham && tatCa;

  const mo = () => {
    datCot(docCotDaNho());
    datBuoc(1);
  };
  const dong = useCallback(() => datBuoc(0), []);

  return (
    <>
      <button type="button" className="nut" onClick={mo}>
        Xuất Excel
      </button>
      {buoc === 1 && (
        <HopChonCot
          boLoc={boLoc}
          cot={cot}
          datCot={datCot}
          tatCa={tatCaHieuLuc}
          datTatCa={datTatCa}
          coTieuChiSanPham={coTieuChiSanPham}
          dong={dong}
          tiep={() => {
            ghiCotDaNho(cot);
            datBuoc(2);
          }}
        />
      )}
      {buoc === 2 && (
        <XemTruocToanMan
          boLoc={boLoc}
          cot={cot}
          tatCa={tatCaHieuLuc}
          tenTep={tenTep}
          chonLai={() => datBuoc(1)}
          dong={dong}
        />
      )}
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Bước 1 — chọn cột
// ---------------------------------------------------------------------------------------------------------------

const TEN_NHOM: Record<NhomCot, string> = { 'ho-so': 'Thông tin hồ sơ', 'san-pham': 'Dòng sản phẩm' };

function HopChonCot({
  boLoc,
  cot,
  datCot,
  tatCa,
  datTatCa,
  coTieuChiSanPham,
  dong,
  tiep,
}: {
  boLoc: Record<string, string>;
  cot: string[];
  datCot: (c: string[]) => void;
  tatCa: boolean;
  datTatCa: (v: boolean) => void;
  coTieuChiSanPham: boolean;
  dong: () => void;
  tiep: () => void;
}) {
  const [soHoSo, datSoHoSo] = useState<number | null>(null);
  const khoaBoLoc = JSON.stringify(boLoc);
  useEffect(() => {
    const huy = new AbortController();
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(boLoc)) if (v) q.set(k, v);
    // Nuốt lỗi có chủ ý (`0089`): con số chỉ để người dùng biết mình sắp xuất bao nhiêu hồ sơ; hỏng thì dòng ấy
    // im, hộp vẫn dùng được — bản xem trước ở bước sau mới là chỗ báo lỗi thật.
    layJson<{ total: number }>(`/reports/policies/count?${q.toString()}`, huy.signal)
      .then((r) => datSoHoSo(r.total))
      .catch(() => undefined);
    return () => huy.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [khoaBoLoc]);

  const doi = (khoa: string, bat: boolean) =>
    datCot(chuanTapCot(bat ? [...cot, khoa] : cot.filter((k) => k !== khoa)));
  const doiNhom = (nhom: NhomCot, bat: boolean) => {
    const cua = COT_XUAT.filter((c) => c.nhom === nhom).map((c) => c.khoa);
    datCot(chuanTapCot(bat ? [...cot, ...cua] : cot.filter((k) => !cua.includes(k))));
  };

  const nhom = (n: NhomCot) => {
    const ds = COT_XUAT.filter((c) => c.nhom === n);
    const soChon = ds.filter((c) => cot.includes(c.khoa)).length;
    const du = soChon === ds.length;
    return (
      <fieldset className="nhom-cot-xuat" key={n}>
        <legend className="chi-doc-man-hinh">{TEN_NHOM[n]}</legend>
        <div className="nhom-cot-xuat-dau">
          <h3 aria-hidden="true">{TEN_NHOM[n]}</h3>
          <span className="dem">
            {soChon}/{ds.length}
          </span>
          <button type="button" className="nut-lien" onClick={() => doiNhom(n, !du)}>
            {du ? 'Bỏ cả nhóm' : 'Chọn cả nhóm'}
          </button>
        </div>
        <ul className="luoi-cot-xuat">
          {ds.map((c) => {
            const khoa = COT_LUON_CO.includes(c.khoa);
            return (
              <li key={c.khoa} className={khoa ? 'khoa' : undefined}>
                <label>
                  <input
                    type="checkbox"
                    id={`cot-xuat-${c.khoa}`}
                    checked={cot.includes(c.khoa)}
                    disabled={khoa}
                    onChange={(e) => doi(c.khoa, e.target.checked)}
                  />
                  <span>{c.nhan}</span>
                  {khoa && <span className="nhan-luon-co">luôn có</span>}
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
    );
  };

  return (
    <HopThoai tieuDe="Xuất Excel — chọn cột" dong={dong} co="rong">
      <div className="xuat-than">
        <p className="xuat-dan">Tích các cột muốn có trong file. Bước sau xem trước toàn bộ file trước khi tải.</p>
        {nhom('ho-so')}
        {nhom('san-pham')}
        <label className="xuat-lua-chon">
          <input
            type="checkbox"
            checked={tatCa}
            disabled={!coTieuChiSanPham}
            onChange={(e) => datTatCa(e.target.checked)}
          />
          <span>
            <span className="xuat-lua-chon-nhan">Thêm mọi sản phẩm trong CSBH</span>
            <small className="ghi-chu">
              {coTieuChiSanPham
                ? tatCa
                  ? 'File gồm cả các sản phẩm không khớp tiêu chí của mỗi hồ sơ.'
                  : 'File chỉ gồm các sản phẩm khớp tiêu chí về sản phẩm (tên, nhóm, tỷ lệ chiết khấu).'
                : 'Bộ lọc không có tiêu chí về sản phẩm nên file luôn gồm mọi sản phẩm của hồ sơ.'}
            </small>
          </span>
        </label>
        <p className="ghi-chu">
          Thứ tự cột trong file cố định; cột không tích thì bỏ ra, các cột còn lại dồn lại.
        </p>
        <div className="nhom-nut xuat-chan">
          <span className="xuat-dem-chan" aria-live="polite">
            {soHoSo !== null && (
              <>
                <strong>{so(soHoSo)}</strong> hồ sơ khớp bộ lọc ·{' '}
              </>
            )}
            <strong>{cot.length}</strong>/{COT_XUAT.length} cột
          </span>
          <button type="button" className="nut nut-nhe" onClick={dong}>
            Huỷ
          </button>
          <button type="button" className="nut nut-chinh" onClick={tiep}>
            Xem trước ({cot.length} cột)
          </button>
        </div>
      </div>
    </HopThoai>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Bước 2 — xem trước toàn màn hình
// ---------------------------------------------------------------------------------------------------------------

/** Chữ của một ô — cùng câu trả lời với ô trong file (`sheet.ts`), chỉ khác cách viết số. */
export function chuOXuat(c: CotXuat, d: DongXem): string {
  const v = d[c.khoa];
  if (v === null || v === undefined || v === '') return '';
  switch (c.kieu) {
    case 'tien':
      return tien(v as string | number);
    case 'ty-le':
      return tyLe(v as string | number);
    case 'ngay':
      return ngay(v as string);
    case 'ngay-gio':
      return ngayGio(v as string);
    case 'co-khong':
      return v ? 'Có' : '—';
    case 'trang-thai':
      return nhanTrangThai(String(v));
    default:
      return String(v);
  }
}

function XemTruocToanMan({
  boLoc,
  cot,
  tatCa,
  tenTep,
  chonLai,
  dong,
}: {
  boLoc: Record<string, string>;
  cot: string[];
  tatCa: boolean;
  tenTep: string;
  chonLai: () => void;
  dong: () => void;
}) {
  const { bao } = useBaoLoi();
  const [xem, datXem] = useState<XemTruoc | null>(null);
  const [loiXem, datLoiXem] = useState<unknown>(null);
  const [lan, datLan] = useState(0);
  const [viec, datViec] = useState<ViecXuat | null>(null);
  const [dangTai, datDangTai] = useState(false);
  const [cuon, datCuon] = useState({ doc: 0, cao: 0 });
  /*
   * Đếm số lượt hỏi tiến độ hỏng liên tiếp (`0089`). Nuốt lỗi ở đây để lại một nút quay tròn VĨNH VIỄN: vòng hỏi
   * vẫn chạy, mỗi lượt vẫn hỏng, và người dùng ngồi chờ một file không bao giờ tới. Ba lượt là đủ để loại trừ một
   * cú vấp mạng; quá đó thì dừng hỏi và nói ra.
   */
  const hong = useRef(0);
  const khung = useRef<HTMLDivElement>(null);
  const cotChon = useMemo(() => COT_XUAT.filter((c) => cot.includes(c.khoa)), [cot]);

  const khoaBoLoc = JSON.stringify(boLoc);
  const truyVan = useMemo(() => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(boLoc)) if (v) q.set(k, v);
    q.set('limit', '20000');
    q.set('cot', cot.join(','));
    if (tatCa) q.set('tatCaSanPham', '1');
    return q.toString();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [khoaBoLoc, tatCa, cot]);

  useEffect(() => {
    const huy = new AbortController();
    datXem(null);
    datLoiXem(null);
    datViec(null);
    layJson<XemTruoc>(`/reports/exports/preview?${truyVan}`, huy.signal)
      .then((r) => {
        // Sai hình dạng (máy chủ cũ, tab cũ) thì báo lỗi có nút Thử lại — không để `dong.length` ném lỗi giữa
        // lượt dựng và React tháo CẢ trang danh sách hồ sơ (bài học `0162`).
        if (!r || !Array.isArray(r.dong)) throw new Error('Bản xem trước trả về không đúng hình dạng');
        datXem(r);
      })
      .catch((e: unknown) => {
        if (!huy.signal.aborted) datLoiXem(e);
      });
    return () => huy.abort();
  }, [truyVan, lan]);

  // Đo khung cuộn khi có dữ liệu và khi cửa sổ đổi cỡ — cửa sổ dòng tính theo chiều cao khung.
  useEffect(() => {
    const k = khung.current;
    if (!k) return;
    const do_ = () => datCuon({ doc: k.scrollTop, cao: k.clientHeight });
    do_();
    window.addEventListener('resize', do_);
    return () => window.removeEventListener('resize', do_);
  }, [xem]);

  // Hỏi tiến độ việc xuất tới khi xong.
  useEffect(() => {
    if (!viec || viec.status === 'XONG' || viec.status === 'LOI') return;
    const h = setTimeout(() => {
      void layJson<ViecXuat>(`/reports/exports/${viec.jobId}`)
        .then((v) => {
          hong.current = 0;
          datViec(v);
        })
        .catch((e: unknown) => {
          hong.current += 1;
          if (hong.current < 3) {
            // Đụng lại chính `viec` để `useEffect` chạy vòng sau — hỏng một lượt giữa chừng thì thử tiếp.
            datViec({ ...viec });
            return;
          }
          hong.current = 0;
          datViec({ ...viec, status: 'LOI' });
          bao(e);
        });
    }, 700);
    return () => clearTimeout(h);
  }, [viec, bao]);

  const tai = useCallback(
    (url: string) => {
      datDangTai(true);
      /*
       * Tải qua `taiVe()`, KHÔNG phải `<a href>`: thẻ neo không gửi header `Authorization`, và đường tải file nằm
       * sau `@Roles(...)` nên nó trả về 401 (cùng lỗi nút *Xuất hợp đồng* từng mắc).
       */
      taiVe(url, tenTep)
        .catch(bao)
        .finally(() => datDangTai(false));
    },
    [bao, tenTep],
  );

  // File dựng xong thì tải luôn: người dùng đã bấm *Tải file* một lần, không bắt họ bấm lần hai.
  const daTaiTuDong = useRef<string | null>(null);
  useEffect(() => {
    if (viec?.status === 'XONG' && viec.downloadUrl && daTaiTuDong.current !== viec.jobId) {
      daTaiTuDong.current = viec.jobId;
      tai(viec.downloadUrl);
    }
  }, [viec, tai]);

  const xuat = async () => {
    try {
      datViec(await dang<ViecXuat>('/reports/exports', { ...boLoc, cot, ...(tatCa ? { tatCaSanPham: true } : {}) }));
    } catch (e) {
      bao(e);
    }
  };

  const dangChay = viec !== null && viec.status !== 'XONG' && viec.status !== 'LOI';
  const rong = xem !== null && xem.soDong === 0;
  const quaTran = xem !== null && xem.soDong > xem.tran;
  const tong = xem?.dong.length ?? 0;
  const { dau, cuoi } = cuaSo(cuon.doc, cuon.cao, CAO_DONG, tong);
  const { tu, den } = dongDangXem(cuon.doc, cuon.cao, CAO_DONG, tong);
  const onCuon = (e: UIEvent<HTMLDivElement>) =>
    datCuon({ doc: e.currentTarget.scrollTop, cao: e.currentTarget.clientHeight });
  const beRong = cotChon.reduce((a, c) => a + c.rong, 3.5);

  return (
    <HopThoai tieuDe="Xuất Excel — xem trước" dong={dong} toanManHinh>
      <div className="xuat-toan">
        <div className="xuat-toan-dau">
          <p className="xuat-tong" aria-live="polite">
            {xem === null ? (
              'Đang đếm…'
            ) : rong ? (
              'Không có dòng nào'
            ) : (
              <>
                <strong>{so(xem.soHoSoTrongFile)}</strong> hồ sơ · <strong>{so(xem.soDongTrongFile)}</strong> dòng
                sản phẩm · <strong>{cotChon.length}</strong> cột
              </>
            )}
          </p>
          <div className="nhom-nut">
            {/* Nút Đóng nhìn thấy được (`0237`): × ở đầu hộp ra khỏi vòng Tab, người dùng bàn phím cần đường này. */}
            <button type="button" className="nut nut-nhe" onClick={dong}>
              Đóng
            </button>
            <button type="button" className="nut" onClick={chonLai} disabled={dangChay}>
              Chọn lại cột
            </button>
            {viec?.status === 'XONG' && viec.downloadUrl ? (
              <button
                type="button"
                className="nut nut-chinh"
                disabled={dangTai}
                onClick={() => tai(viec.downloadUrl!)}
              >
                {dangTai ? 'Đang tải…' : `Đã dựng xong. Tải lại (${so(viec.rowCount ?? 0)} dòng)`}
              </button>
            ) : (
              <button
                type="button"
                className="nut nut-chinh"
                disabled={xem === null || dangChay || rong}
                onClick={() => void xuat()}
              >
                {dangChay
                  ? 'Đang dựng file…'
                  : xem === null || rong
                    ? 'Tải file Excel'
                    : `Tải file Excel (${so(xem.soDongTrongFile)} dòng)`}
              </button>
            )}
          </div>
        </div>

        {quaTran && xem && (
          <p className="xuat-bao xuat-bao-loi" role="alert">
            Bộ lọc ra {so(xem.soDong)} dòng, vượt trần {so(xem.tran)} dòng. Bản xem trước và file chỉ gồm{' '}
            {so(xem.tran)} dòng đầu; muốn đủ thì thu hẹp bộ lọc rồi xuất thành nhiều lần.
          </p>
        )}
        {dangChay && (
          <p className="xuat-bao xuat-bao-dang" role="status">
            Đang dựng file, thường mất vài giây. Giữ màn hình này mở, file sẽ tự tải xuống khi xong.
          </p>
        )}
        {viec?.status === 'LOI' && (
          <p className="xuat-bao xuat-bao-loi" role="alert">
            Dựng file hỏng. Bấm <strong>Tải file Excel</strong> để thử lại.
          </p>
        )}

        {loiXem !== null && <BaoLoi loi={loiXem} thuLai={() => datLan((x) => x + 1)} />}
        {loiXem === null && xem === null && <DangTai nhan="Đang dựng bản xem trước…" />}

        {xem !== null && rong && (
          <div className="xuat-rong" role="status">
            <strong>Không có hồ sơ nào khớp bộ lọc</strong>
            <span>Đóng màn hình này, nới bộ lọc rồi xuất lại.</span>
          </div>
        )}

        {xem !== null && !rong && (
          <>
            <div
              className="bang-xuat-toan"
              ref={khung}
              onScroll={onCuon}
              role="region"
              aria-label="Bản xem trước file Excel"
              tabIndex={0}
            >
              <table className="bang" style={{ width: `${beRong}rem` }} aria-rowcount={tong + 1}>
                <colgroup>
                  <col style={{ width: '3.5rem' }} />
                  {cotChon.map((c) => (
                    <col key={c.khoa} style={{ width: `${c.rong}rem` }} />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col" className="so stt">
                      #
                    </th>
                    {cotChon.map((c) => (
                      <th key={c.khoa} scope="col" className={laSo(c) ? 'so' : undefined}>
                        {c.nhan}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* Hai hàng đệm giữ thanh cuộn đúng chiều dài của MỌI dòng, dù chỉ vẽ phần nhìn thấy. */}
                  {dau > 0 && (
                    <tr aria-hidden="true" className="dem-cuon" style={{ height: dau * CAO_DONG }}>
                      <td colSpan={cotChon.length + 1} />
                    </tr>
                  )}
                  {xem.dong.slice(dau, cuoi).map((d, i) => {
                    const stt = dau + i + 1;
                    return (
                      <tr key={stt} aria-rowindex={stt + 1}>
                        <td className="so stt">{stt}</td>
                        {cotChon.map((c) => {
                          const chu = chuOXuat(c, d);
                          const vuot = c.khoa === 'discountRate' && d['overThreshold'] === true;
                          return (
                            <td
                              key={c.khoa}
                              className={[laSo(c) ? 'so' : '', vuot ? 'vuot' : ''].filter(Boolean).join(' ') || undefined}
                              title={c.kieu === 'chu' || c.kieu === 'trang-thai' ? chu : undefined}
                            >
                              {chu}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                  {cuoi < tong && (
                    <tr aria-hidden="true" className="dem-cuon" style={{ height: (tong - cuoi) * CAO_DONG }}>
                      <td colSpan={cotChon.length + 1} />
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="xuat-toan-chan">
              <span>
                Đang xem dòng {so(tu)}–{so(den)} / {so(tong)}
              </span>
              <span className="xuat-toan-chan-phai">File tải về đúng như bản xem trước</span>
            </div>
          </>
        )}
      </div>
    </HopThoai>
  );
}

const laSo = (c: CotXuat) => c.kieu === 'tien' || c.kieu === 'ty-le' || c.kieu === 'so';

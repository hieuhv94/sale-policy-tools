/**
 * @vitest-environment jsdom
 *
 * `0325` — giao diện ĐĂNG KÝ KINH DOANH. Mã ca W1…W10 là mã ở §10 của `agents/KE-HOACH-DANG-KY-KINH-DOANH.md`.
 *
 * Khối đầu là phần THUẦN (`lib/dkkd.ts`); bản chép `chuanMst`/`loiMst` đối chiếu với máy chủ ở
 * `tests/http/ten-hien-thi.test.ts` (trường jsdom không nạp được gói máy chủ).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { taoTraMst, sauTra, loiMst, duO, oRong, oTuDkkd, vaoTuO, type TraMst } from '@csbh/web/dkkd';
import { CHUC_DANH_KHAC } from '@csbh/web/danh-muc';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BieuMauKhachHang } from '@csbh/web/sua-khach-hang';
import { PhienProvider } from '@csbh/web/auth';
import { chonMuc } from './chon-co-go.js';

const kq = (mst: string, ten: string): TraMst => ({
  id: `id-${mst}`,
  ten,
  soNhaPhuongXa: 'Số 1',
  nguoiDaiDien: 'A',
  chucDanh: null,
  dienThoai: null,
  maSoThue: mst,
  phienBan: 1,
  soKhach: 1,
  khachDaXoa: [],
});

/** Một lượt `goi` treo — test tự quyết lúc nào trả về. */
const treo = () => {
  let tra!: (v: TraMst | null) => void;
  let nem!: (e: unknown) => void;
  const p = new Promise<TraMst | null>((a, b) => {
    tra = a;
    nem = b;
  });
  return { p, tra, nem };
};

describe('`0325` W2 — tra MST chống đua (`taoTraMst`)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('lượt A về CHẬM sau lượt B → `xong` chỉ nhận B, và lượt A bị huỷ', async () => {
    const A = treo();
    const B = treo();
    const signals: Record<string, AbortSignal> = {};
    const goi = vi.fn((mst: string, s: AbortSignal) => {
      signals[mst] = s;
      return mst === '0108456721' ? A.p : B.p;
    });
    const xong = vi.fn();
    const { tra } = taoTraMst(goi);

    expect(tra('0108456721', xong)).toBe(true);
    await vi.advanceTimersByTimeAsync(400);
    expect(goi).toHaveBeenCalledTimes(1);

    expect(tra('0108 456 722', xong)).toBe(true);
    expect(signals['0108456721']!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(400);
    expect(goi).toHaveBeenCalledTimes(2);

    B.tra(kq('0108456722', 'Công ty B'));
    await vi.advanceTimersByTimeAsync(0);
    // A trả về SAU — dù `goi` giả không nghe `signal` (máy chủ trả trước khi kịp huỷ).
    A.tra(kq('0108456721', 'Công ty A'));
    await vi.advanceTimersByTimeAsync(0);

    expect(xong).toHaveBeenCalledTimes(1);
    expect(xong).toHaveBeenCalledWith(expect.objectContaining({ ten: 'Công ty B' }), '0108456722');
  });

  it('lượt A về TRƯỚC lúc B kịp hẹn giờ vẫn không được báo — B đã thay A', async () => {
    const A = treo();
    const goi = vi.fn(() => A.p);
    const xong = vi.fn();
    const { tra } = taoTraMst(goi);
    tra('0108456721', xong);
    await vi.advanceTimersByTimeAsync(400);
    tra('01084567222', xong); // 11 chữ số: không tra được, nhưng vẫn THAY lượt trước
    A.tra(kq('0108456721', 'Công ty A'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(xong).not.toHaveBeenCalled();
  });

  it('gõ chưa đủ 10 chữ số → không gọi; gõ liền tay chỉ MỘT lượt gọi sau 400ms phím cuối', async () => {
    const goi = vi.fn(async () => null);
    const xong = vi.fn();
    const { tra } = taoTraMst(goi);
    for (const go of ['0', '01', '0108', '010845672']) expect(tra(go, xong)).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(goi).not.toHaveBeenCalled();

    tra('010845672 1', xong);
    await vi.advanceTimersByTimeAsync(399);
    tra('0108456721', xong);
    await vi.advanceTimersByTimeAsync(399);
    expect(goi).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(goi).toHaveBeenCalledTimes(1);
    expect(goi).toHaveBeenCalledWith('0108456721', expect.any(AbortSignal));
    await vi.advanceTimersByTimeAsync(0);
    expect(xong).toHaveBeenCalledWith(null, '0108456721');
  });

  it('MST có chữ cái → không gọi (sai, không phải chưa có)', async () => {
    const goi = vi.fn(async () => null);
    const { tra } = taoTraMst(goi);
    expect(tra('0108A56721', vi.fn())).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(goi).not.toHaveBeenCalled();
  });

  it('tra HỎNG ở lượt mới nhất → `loi`; `huy()` lúc dỡ thì không báo gì', async () => {
    const A = treo();
    const goi = vi.fn(() => A.p);
    const xong = vi.fn();
    const bo = taoTraMst(goi);
    bo.tra('0108456721', xong);
    await vi.advanceTimersByTimeAsync(400);
    A.nem(new Error('mất mạng'));
    await vi.advanceTimersByTimeAsync(0);
    expect(xong).toHaveBeenCalledWith('loi', '0108456721');

    const B = treo();
    goi.mockImplementation(() => B.p);
    bo.tra('0108456722', xong);
    await vi.advanceTimersByTimeAsync(400);
    bo.huy();
    B.tra(null);
    await vi.advanceTimersByTimeAsync(0);
    expect(xong).toHaveBeenCalledTimes(1);
  });
});

describe('`0325` trạng thái khối sau tra · luật ô MST', () => {
  it('`sauTra`: có → `da-co`, 404 → `moi`, hỏng → `moi` kèm `traLoi`', () => {
    const k = kq('0108456721', 'X');
    expect(sauTra(k, '0108456721')).toEqual({ loai: 'da-co', mst: '0108456721', kq: k });
    expect(sauTra(null, '0108456721')).toEqual({ loai: 'moi', mst: '0108456721' });
    expect(sauTra('loi', '0108456721')).toEqual({ loai: 'moi', mst: '0108456721', traLoi: true });
  });

  it('`duO`: đủ năm ô bắt buộc + MST hợp lệ; chức danh, SĐT tuỳ chọn nhưng gõ thì phải đúng', () => {
    const du = { ...oRong('0108456721'), ten: 'T', soNhaPhuongXa: 'S', nguoiDaiDien: 'N' };
    expect(duO(du)).toBe(true);
    expect(duO({ ...du, ten: '  ' })).toBe(false);
    expect(duO({ ...du, soNhaPhuongXa: '' })).toBe(false);
    expect(duO({ ...du, nguoiDaiDien: '' })).toBe(false);
    expect(duO({ ...du, maSoThue: '' })).toBe(false);
    expect(duO({ ...du, maSoThue: '01084567' })).toBe(false);
    expect(duO({ ...du, dienThoai: '091234567' })).toBe(false);
    expect(duO({ ...du, chucChon: CHUC_DANH_KHAC })).toBe(false);
    expect(duO({ ...du, chucChon: CHUC_DANH_KHAC, chucKhac: 'Trưởng quầy' })).toBe(true);
  });

  it('`vaoTuO` cắt khoảng trắng hai đầu, ô tuỳ chọn trống thành null, MST/SĐT gửi đúng chữ đã gõ; `oTuDkkd` đi ngược lại', () => {
    const o = {
      ...oRong(' 0108 456.721 '),
      ten: ' T ',
      soNhaPhuongXa: ' S ',
      nguoiDaiDien: ' N ',
      dienThoai: '0912 345 678',
    };
    expect(vaoTuO(o)).toEqual({
      ten: 'T',
      soNhaPhuongXa: 'S',
      nguoiDaiDien: 'N',
      chucDanh: null,
      dienThoai: '0912 345 678',
      maSoThue: '0108 456.721',
    });
    const d = { ...kq('0108456721', 'T'), chucDanh: 'Trưởng quầy', dienThoai: null };
    expect(oTuDkkd(d)).toMatchObject({ chucChon: CHUC_DANH_KHAC, chucKhac: 'Trưởng quầy', dienThoai: '' });
    expect(vaoTuO(oTuDkkd(d)).chucDanh).toBe('Trưởng quầy');
  });

  it('`loiMst`: ô rỗng KHÔNG đỏ (chưa gõ), gõ sai thì đỏ', () => {
    expect(loiMst('')).toBeNull();
    expect(loiMst('0108 456.721')).toBeNull();
    expect(loiMst('0108A')).toMatch(/chỉ gồm chữ số/);
    expect(loiMst('01084567')).toMatch(/10, 12, 13 chữ số/);
  });
});

// --- Khối ĐKKD trong hộp LẬP khách hàng (`KhoiDkkd` + `BieuMauKhachHang`) ------------------------------------------


const MST = '0108456721';
const DA_CO: TraMst = {
  id: 'dk-1',
  ten: 'Hộ kinh doanh Nhà thuốc Minh Châu',
  soNhaPhuongXa: 'Số 12 ngõ 45 Trần Duy Hưng, Phường Trung Hoà',
  nguoiDaiDien: 'Nguyễn Minh Châu',
  chucDanh: 'Chủ hộ kinh doanh',
  dienThoai: '0912888123',
  maSoThue: MST,
  phienBan: 4,
  soKhach: 3,
  khachDaXoa: [],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** `fetch` giả: `POST /customers` trả `traLoi` (mặc định 201), mọi đường khác trả `[]`. */
const chanFetch = (traLoi: () => Response = () => json({ id: 'kh-moi' }, 201)) => {
  const f = vi.fn((u: string, i?: RequestInit) =>
    Promise.resolve(String(u).endsWith('/customers') && i?.method === 'POST' ? traLoi() : json([])),
  );
  vi.stubGlobal('fetch', f);
  return f;
};
const thanPost = (f: ReturnType<typeof chanFetch>) => {
  const c = f.mock.calls.find((x) => x[1]?.method === 'POST');
  return c ? (JSON.parse(String(c[1]!.body)) as Record<string, unknown>) : undefined;
};

const moHop = (goiTra: (mst: string) => Promise<TraMst | null>, xong = vi.fn()) => {
  render(
    <PhienProvider>
      <BieuMauKhachHang dong={() => undefined} xong={xong} goiTra={goiTra} />
    </PhienProvider>,
  );
  return xong;
};
const oMst = () => screen.getByLabelText(/^Mã số thuế/) as HTMLInputElement;
const nutLap = () => screen.getByRole('button', { name: 'Lập khách hàng' }) as HTMLButtonElement;
/** Bốn ô điểm bán bắt buộc — để nút Lưu chỉ còn phụ thuộc khối ĐKKD. */
const dienDiemBan = async (nguoi: ReturnType<typeof userEvent.setup>) => {
  await nguoi.type(screen.getByLabelText(/^Mã khách hàng/), 'KH-00241');
  await nguoi.type(screen.getByLabelText(/^Tên cơ sở y tế/), 'Nhà thuốc Minh Châu – Long Biên');
  await nguoi.type(screen.getByLabelText(/^Tên người phụ trách/), 'Phạm Thu Hà');
  await chonMuc(nguoi, screen.getByLabelText(/^Tỉnh\/Thành phố/) as HTMLInputElement, 'Hà Nội');
};
const doi = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('`0325` W1 — gõ MST rồi tra', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('gõ chưa đủ 10 chữ số → KHÔNG tra; có câu nhắc gõ đủ', async () => {
    chanFetch();
    const goiTra = vi.fn(async () => null);
    moHop(goiTra);
    await userEvent.setup().type(oMst(), '010845672');
    await doi(600);
    expect(goiTra).not.toHaveBeenCalled();
    expect(screen.getByText('Gõ đủ mã số thuế, hệ thống tự kiểm tra.')).toBeDefined();
    // Đang gõ dở: chưa báo đỏ. Rời ô với 9 chữ số: báo lỗi độ dài dưới ô.
    expect(oMst().getAttribute('aria-invalid')).toBeNull();
    await userEvent.setup().tab();
    expect(oMst().getAttribute('aria-invalid')).toBe('true');
  });

  it('gõ chữ cái → báo đỏ NGAY (gõ thêm không chữa được), không tra', async () => {
    chanFetch();
    const goiTra = vi.fn(async () => null);
    moHop(goiTra);
    await userEvent.setup().type(oMst(), '0108A');
    expect(oMst().getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText(/chỉ gồm chữ số/)).toBeDefined();
    await doi(600);
    expect(goiTra).not.toHaveBeenCalled();
  });

  it('gõ đủ (có dấu cách) → tra đúng MST CHUẨN; đã có → khung gợi ý đủ thông tin, KHÔNG bày ô tạo mới', async () => {
    chanFetch();
    const goiTra = vi.fn(async () => DA_CO);
    moHop(goiTra);
    await userEvent.setup().type(oMst(), '0108 456 721');
    const khung = (await screen.findByText('Đăng ký kinh doanh này đã có trong hệ thống', {}, { timeout: 2000 }))
      .closest('.dkkd-mat-phu') as HTMLElement;
    expect(goiTra).toHaveBeenCalledTimes(1);
    expect(goiTra.mock.calls[0]![0]).toBe(MST);
    const chu = khung.textContent!;
    expect(chu).toContain(DA_CO.ten);
    expect(chu).toContain(DA_CO.soNhaPhuongXa);
    expect(chu).toContain('Nguyễn Minh Châu — Chủ hộ kinh doanh');
    expect(chu).toContain('3 khách hàng');
    expect(screen.queryByLabelText(/^Tên Hộ kinh doanh/)).toBeNull();
  });

  it('chưa có (404) → câu *tạo mới* và năm ô ĐKKD', async () => {
    chanFetch();
    moHop(vi.fn(async () => null));
    await userEvent.setup().type(oMst(), MST);
    expect(await screen.findByText(/Chưa có đăng ký kinh doanh nào với mã số thuế này/, {}, { timeout: 2000 })).toBeDefined();
    for (const nhan of [/^Tên Hộ kinh doanh/, /^Số nhà, Phường xã/, /^Người đại diện/, /^Chức danh/, /^Số điện thoại/]) {
      expect(screen.getByLabelText(nhan)).toBeDefined();
    }
  });

  it('tra HỎNG → vẫn cho khai, nói rõ là chưa kiểm được', async () => {
    chanFetch();
    moHop(vi.fn(async () => Promise.reject(new Error('mất mạng'))));
    await userEvent.setup().type(oMst(), MST);
    expect(await screen.findByText(/Chưa kiểm tra được mã số thuế này/, {}, { timeout: 2000 })).toBeDefined();
    expect(screen.getByLabelText(/^Tên Hộ kinh doanh/)).toBeDefined();
  });

  it('W2 ở tầng hộp: MST A về CHẬM sau MST B → khung là của B', async () => {
    chanFetch();
    let traA!: (v: TraMst) => void;
    const goiTra = vi.fn((mst: string) =>
      mst === MST ? new Promise<TraMst>((a) => (traA = a)) : Promise.resolve({ ...DA_CO, id: 'dk-b', ten: 'Công ty B', maSoThue: mst }),
    );
    moHop(goiTra);
    const nguoi = userEvent.setup();
    await nguoi.type(oMst(), MST);
    await waitFor(() => expect(goiTra).toHaveBeenCalledTimes(1), { timeout: 2000 });
    await nguoi.clear(oMst());
    await nguoi.type(oMst(), '0108456722');
    await screen.findByText('Công ty B', {}, { timeout: 2000 });
    traA({ ...DA_CO, ten: 'Công ty A' });
    await doi(50);
    expect(screen.queryByText('Công ty A')).toBeNull();
    expect(screen.getByText('Công ty B')).toBeDefined();
  });
});

describe('`0325` W3 · W4 · W5 — gắn, sửa, đổi; nút Lưu', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('W4: nút Lưu XÁM khi chưa gắn ĐKKD — kể cả khi bốn ô điểm bán đã đủ và khung gợi ý đang hiện', async () => {
    chanFetch();
    moHop(vi.fn(async () => DA_CO));
    const nguoi = userEvent.setup();
    await dienDiemBan(nguoi);
    expect(nutLap().disabled).toBe(true);
    await nguoi.type(oMst(), MST);
    await screen.findByRole('button', { name: 'Dùng đăng ký kinh doanh này' }, { timeout: 2000 });
    expect(nutLap().disabled).toBe(true);
  });

  it('W3: *Dùng* → tóm tắt + Sửa/Đổi, ô MST biến mất; Lưu gửi `dkkd: { id }`', async () => {
    const f = chanFetch();
    const xong = moHop(vi.fn(async () => DA_CO));
    const nguoi = userEvent.setup();
    await dienDiemBan(nguoi);
    await nguoi.type(oMst(), MST);
    await nguoi.click(await screen.findByRole('button', { name: 'Dùng đăng ký kinh doanh này' }, { timeout: 2000 }));
    expect(screen.queryByLabelText(/^Mã số thuế/)).toBeNull();
    expect(screen.getByText(`MST ${MST} · dùng chung cho 3 khách hàng`)).toBeDefined();
    expect(screen.getByRole('button', { name: 'Sửa' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Đổi' })).toBeDefined();
    expect(nutLap().disabled).toBe(false);
    await nguoi.click(nutLap());
    await waitFor(() => expect(xong).toHaveBeenCalledWith('kh-moi'));
    expect(thanPost(f)!.dkkd).toEqual({ id: 'dk-1' });
    // Sáu trường pháp nhân không còn ở thân lập khách.
    for (const k of ['name', 'idNumber', 'streetWard', 'ownerName', 'ownerTitle', 'phone']) {
      expect(thanPost(f), k).not.toHaveProperty(k);
    }
  });

  it('W3: *Đổi* → về ô MST RỖNG, con trỏ nằm ở đó; nút Lưu xám lại', async () => {
    chanFetch();
    moHop(vi.fn(async () => DA_CO));
    const nguoi = userEvent.setup();
    await dienDiemBan(nguoi);
    await nguoi.type(oMst(), MST);
    await nguoi.click(await screen.findByRole('button', { name: 'Dùng đăng ký kinh doanh này' }, { timeout: 2000 }));
    await nguoi.click(screen.getByRole('button', { name: 'Đổi' }));
    expect(oMst().value).toBe('');
    await waitFor(() => expect(document.activeElement).toBe(oMst()));
    expect(nutLap().disabled).toBe(true);
  });

  it('W5: *Sửa* → cảnh báo số khách dùng chung, ô mang sẵn giá trị; Lưu gửi `{ id, sua: {…, phienBan} }`', async () => {
    const f = chanFetch();
    moHop(vi.fn(async () => DA_CO));
    const nguoi = userEvent.setup();
    await dienDiemBan(nguoi);
    await nguoi.type(oMst(), MST);
    await nguoi.click(await screen.findByRole('button', { name: 'Dùng đăng ký kinh doanh này' }, { timeout: 2000 }));
    await nguoi.click(screen.getByRole('button', { name: 'Sửa' }));
    expect(screen.getByRole('button', { name: 'Sửa' }).hasAttribute('disabled')).toBe(true);
    expect(
      screen.getByText((_c, el) =>
        el?.tagName === 'P' &&
        el.textContent === 'Đăng ký này đang dùng cho 3 khách hàng. Bấm Lưu là sửa cho cả 3; CSBH đã gửi duyệt giữ nguyên thông tin cũ.',
      ),
    ).toBeDefined();
    const ten = screen.getByLabelText(/^Tên Hộ kinh doanh/) as HTMLInputElement;
    expect(ten.value).toBe(DA_CO.ten);
    await nguoi.clear(ten);
    expect(nutLap().disabled, 'ĐKKD đang sửa thiếu tên thì xám').toBe(true);
    await nguoi.type(ten, 'HKD Minh Châu Mới');
    await nguoi.click(nutLap());
    await waitFor(() => expect(thanPost(f)).toBeDefined());
    expect(thanPost(f)!.dkkd).toEqual({
      id: 'dk-1',
      sua: {
        ten: 'HKD Minh Châu Mới',
        soNhaPhuongXa: DA_CO.soNhaPhuongXa,
        nguoiDaiDien: DA_CO.nguoiDaiDien,
        chucDanh: 'Chủ hộ kinh doanh',
        dienThoai: '0912888123',
        maSoThue: MST,
        phienBan: 4,
      },
    });
  });

  it('W4: nhánh TẠO MỚI xám tới khi đủ năm ô bắt buộc; Lưu gửi `dkkd: { moi }`', async () => {
    const f = chanFetch();
    moHop(vi.fn(async () => null));
    const nguoi = userEvent.setup();
    await dienDiemBan(nguoi);
    await nguoi.type(oMst(), MST);
    await screen.findByLabelText(/^Tên Hộ kinh doanh/, {}, { timeout: 2000 });
    expect(nutLap().disabled).toBe(true);
    await nguoi.type(screen.getByLabelText(/^Tên Hộ kinh doanh/), 'Công ty TNHH Dược phẩm Gia An');
    await nguoi.type(screen.getByLabelText(/^Số nhà, Phường xã/), 'Số 7 Nguyễn Văn Cừ');
    expect(nutLap().disabled).toBe(true);
    await nguoi.type(screen.getByLabelText(/^Người đại diện/), 'Đỗ Quang Huy');
    expect(nutLap().disabled).toBe(false);
    await nguoi.click(nutLap());
    await waitFor(() => expect(thanPost(f)).toBeDefined());
    expect(thanPost(f)!.dkkd).toEqual({
      moi: {
        ten: 'Công ty TNHH Dược phẩm Gia An',
        soNhaPhuongXa: 'Số 7 Nguyễn Văn Cừ',
        nguoiDaiDien: 'Đỗ Quang Huy',
        chucDanh: null,
        dienThoai: null,
        maSoThue: MST,
      },
    });
  });

  it('409 DKKD_MST_DUPLICATE lúc Lưu (người khác vừa tạo) → khối tự chuyển sang gợi ý dùng lại, KHÔNG hộp lỗi', async () => {
    const f = chanFetch(() =>
      json({ code: 'DKKD_MST_DUPLICATE', message: 'trùng', field: 'dkkd.maSoThue', dkkd: { ...DA_CO } }, 409),
    );
    const goiTra = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(DA_CO);
    moHop(goiTra);
    const nguoi = userEvent.setup();
    await dienDiemBan(nguoi);
    await nguoi.type(oMst(), MST);
    await nguoi.type(await screen.findByLabelText(/^Tên Hộ kinh doanh/, {}, { timeout: 2000 }), 'HKD X');
    await nguoi.type(screen.getByLabelText(/^Số nhà, Phường xã/), 'Số 1');
    await nguoi.type(screen.getByLabelText(/^Người đại diện/), 'A');
    await nguoi.click(nutLap());
    expect(await screen.findByText('Đăng ký kinh doanh này đã có trong hệ thống')).toBeDefined();
    expect(screen.getByRole('status').textContent).toContain('Vừa có người tạo đăng ký kinh doanh với mã số thuế này');
    expect(goiTra).toHaveBeenCalledTimes(2);
    expect(f.mock.calls.filter((c) => c[1]?.method === 'POST')).toHaveLength(1);
    expect(nutLap().disabled).toBe(true);
  });
});

describe('`0325` W10 — dòng nhắc khách đã xoá (luật 3.14)', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('`khachDaXoa` có một khách → dòng nhắc đủ mã, tên, TDV; nút *Dùng* vẫn bấm được', async () => {
    chanFetch();
    moHop(
      vi.fn(async () => ({
        ...DA_CO,
        khachDaXoa: [{ ma: 'KH-0039', tenHienThi: 'HKD Minh Châu (A - Cầu Giấy)', tdvTen: 'Nguyễn Văn An' }],
      })),
    );
    await userEvent.setup().type(oMst(), MST);
    const nut = await screen.findByRole('button', { name: 'Dùng đăng ký kinh doanh này' }, { timeout: 2000 });
    const nhac = document.querySelector('.dkkd-nhac')!;
    expect(nhac.textContent).toBe(
      'ĐKKD này có 1 khách đã xoá: KH-0039 — HKD Minh Châu (A - Cầu Giấy), do Nguyễn Văn An phụ trách. ' +
        'Nếu đây là điểm bán cũ quay lại thì nhờ Nguyễn Văn An khôi phục thay vì lập mới.',
    );
    expect((nut as HTMLButtonElement).disabled).toBe(false);
  });

  it('hai khách, một không tra được tên TDV → không chèn "undefined", lời nhờ chung', async () => {
    chanFetch();
    moHop(
      vi.fn(async () => ({
        ...DA_CO,
        khachDaXoa: [
          { ma: 'KH-0039', tenHienThi: 'X', tdvTen: 'An' },
          { ma: 'KH-0040', tenHienThi: 'Y', tdvTen: null },
        ],
      })),
    );
    await userEvent.setup().type(oMst(), MST);
    await screen.findByRole('button', { name: 'Dùng đăng ký kinh doanh này' }, { timeout: 2000 });
    const chu = document.querySelector('.dkkd-nhac')!.textContent!;
    expect(chu).toContain('có 2 khách đã xoá: KH-0039 — X, do An phụ trách; KH-0040 — Y.');
    expect(chu).toContain('nhờ người phụ trách khách ấy khôi phục');
    expect(chu).not.toContain('undefined');
  });

  it('`khachDaXoa` rỗng → không có dòng nhắc', async () => {
    chanFetch();
    moHop(vi.fn(async () => DA_CO));
    await userEvent.setup().type(oMst(), MST);
    await screen.findByRole('button', { name: 'Dùng đăng ký kinh doanh này' }, { timeout: 2000 });
    expect(document.querySelector('.dkkd-nhac')).toBeNull();
  });
});

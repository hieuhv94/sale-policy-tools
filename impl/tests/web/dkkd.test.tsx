/**
 * @vitest-environment jsdom
 *
 * `0325` — giao diện ĐĂNG KÝ KINH DOANH. Mã ca W1…W10 là mã ở §10 của `agents/KE-HOACH-DANG-KY-KINH-DOANH.md`.
 *
 * Khối đầu là phần THUẦN (`lib/dkkd.ts`); bản chép `chuanMst`/`loiMst` đối chiếu với máy chủ ở
 * `tests/http/ten-hien-thi.test.ts` (trường jsdom không nạp được gói máy chủ).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { taoTraMst, sauTra, loiMst, duDkkdVao, dkkdVaoRong, type TraMst } from '@csbh/web/dkkd';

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

  it('`duDkkdVao`: đủ năm ô bắt buộc + MST hợp lệ; chức danh, SĐT tuỳ chọn', () => {
    const du = { ...dkkdVaoRong('0108456721'), ten: 'T', soNhaPhuongXa: 'S', nguoiDaiDien: 'N' };
    expect(duDkkdVao(du)).toBe(true);
    expect(duDkkdVao({ ...du, ten: '  ' })).toBe(false);
    expect(duDkkdVao({ ...du, soNhaPhuongXa: '' })).toBe(false);
    expect(duDkkdVao({ ...du, nguoiDaiDien: '' })).toBe(false);
    expect(duDkkdVao({ ...du, maSoThue: '' })).toBe(false);
    expect(duDkkdVao({ ...du, maSoThue: '01084567' })).toBe(false);
  });

  it('`loiMst`: ô rỗng KHÔNG đỏ (chưa gõ), gõ sai thì đỏ', () => {
    expect(loiMst('')).toBeNull();
    expect(loiMst('0108 456.721')).toBeNull();
    expect(loiMst('0108A')).toMatch(/chỉ gồm chữ số/);
    expect(loiMst('01084567')).toMatch(/10, 12, 13 chữ số/);
  });
});

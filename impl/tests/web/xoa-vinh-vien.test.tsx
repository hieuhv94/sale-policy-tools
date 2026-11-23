/**
 * @vitest-environment jsdom
 *
 * `0316` — hai hộp **Xoá vĩnh viễn** của Quản trị (mockup duyệt 23/11/2026): bày đủ thứ sẽ mất trước ô gõ, ô gõ
 * phân biệt hoa thường, nút xám tới khi khớp, gửi đúng đường; còn phiên bản mới hơn thì không có ô gõ.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PhienProvider } from '@csbh/web/auth';
import { BaoLoiProvider } from '@csbh/web/bao-loi';
import { BoDinhTuyen } from '@csbh/web/router';
import { DaiDaXoaVinhVien, HopXoaVinhVienHoSo, HopXoaVinhVienKhach } from '@csbh/web/xoa-vinh-vien-ui';
import { goiYGoLai } from '@csbh/web/xoa-vinh-vien';
import { xoaVinhVienDuoc } from '@csbh/web/can';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(
    'csbh:phien',
    JSON.stringify({
      accessToken: 'a',
      refreshToken: 'r',
      user: { id: 'u-qt', username: 'admin01', fullName: 'QT', email: 'a@x.vn', role: 'QUAN_TRI', mustChangePassword: false },
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const HO_SO = {
  id: 'hs-2',
  code: 'CSBH-2026-000214',
  status: 'DANG_CO_HIEU_LUC',
  versionNo: 2,
  khachHang: { id: 'kh-1', code: 'KH-0231', name: 'Nhà thuốc Minh Châu' },
  thayThe: { id: 'hs-1', code: 'CSBH-2026-000150' },
  moiHon: [],
  soDong: 3,
  soTep: 2,
  soBinhLuan: 4,
};

type Goi = { url: string; method: string; body?: string };
const mayChu = (xem: unknown) => {
  const goi: Goi[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((u: unknown, init?: RequestInit) => {
      const url = String(u);
      const method = init?.method ?? 'GET';
      goi.push({ url, method, ...(typeof init?.body === 'string' ? { body: init.body } : {}) });
      if (url.includes('/auth/me')) return Promise.resolve(json(JSON.parse(localStorage.getItem('csbh:phien')!).user));
      if (url.endsWith('/xoa-vinh-vien') && method === 'GET') return Promise.resolve(json(xem));
      if (url.endsWith('/xoa-vinh-vien') && method === 'POST') return Promise.resolve(json({ ok: true }));
      return Promise.resolve(json({}));
    }),
  );
  return goi;
};
const ve = (el: React.ReactElement) =>
  render(
    <BaoLoiProvider>
      <PhienProvider>
        <BoDinhTuyen>{el}</BoDinhTuyen>
      </PhienProvider>
    </BaoLoiProvider>,
  );

describe('`0316` câu gợi ý dưới ô gõ lại mã', () => {
  it('rỗng · khác hoa thường · sai · đúng (thừa khoảng trắng hai đầu vẫn đúng)', () => {
    expect(goiYGoLai('', 'KH-1', 'khách hàng')).toEqual({ khop: false, lech: false, cau: 'Phân biệt chữ hoa và chữ thường.' });
    expect(goiYGoLai('kh-1', 'KH-1', 'khách hàng')).toMatchObject({ khop: false, lech: true, cau: 'Khác chữ hoa / chữ thường — phải gõ đúng từng ký tự.' });
    expect(goiYGoLai('KH-2', 'KH-1', 'khách hàng')).toMatchObject({ khop: false, lech: true, cau: 'Chưa khớp mã khách hàng.' });
    expect(goiYGoLai('  KH-1 ', 'KH-1', 'khách hàng').khop).toBe(true);
  });

  it('chỉ Quản trị có quyền xoá vĩnh viễn', () => {
    expect(xoaVinhVienDuoc('QUAN_TRI')).toBe(true);
    for (const v of ['TDV', 'TBP', 'KE_TOAN', 'SALE_ADMIN', 'BAN_LANH_DAO']) expect(xoaVinhVienDuoc(v), v).toBe(false);
  });
});

describe('`0316` hộp Xoá vĩnh viễn hồ sơ', () => {
  it('bày khách, trạng thái, phiên bản (thay bản nào), số thứ sẽ mất, và hệ quả với CSBH đang hiệu lực', async () => {
    mayChu(HO_SO);
    ve(<HopXoaVinhVienHoSo hoSoId="hs-2" dong={() => {}} xong={() => {}} />);
    const hop = await screen.findByRole('dialog');
    await within(hop).findByText('KH-0231 · Nhà thuốc Minh Châu');
    expect(hop.textContent).toContain('2 (thay CSBH-2026-000150)');
    expect(hop.textContent).toContain('3 dòng sản phẩm · 2 tệp · 4 bình luận');
    expect(hop.textContent).toContain('Không lấy lại được trong phần mềm.');
    expect(hop.textContent).toContain('không còn CSBH đang hiệu lực');
    expect(hop.textContent).toContain('CSBH-2026-000150 vẫn Hết hiệu lực');
    expect(hop.textContent).toContain('Nhật ký giữ nguyên');
  });

  it('nút XÁM tới khi gõ đúng từng ký tự; khác hoa thường thì nói rõ; gõ đúng → POST đúng đường, gọi xong(mã)', async () => {
    const goi = mayChu(HO_SO);
    const xong = vi.fn();
    ve(<HopXoaVinhVienHoSo hoSoId="hs-2" dong={() => {}} xong={xong} />);
    const o = await screen.findByLabelText(/Gõ lại mã hồ sơ/);
    const nut = screen.getByRole('button', { name: 'Xoá vĩnh viễn' }) as HTMLButtonElement;
    expect(nut.disabled).toBe(true);
    const u = userEvent.setup();
    await u.type(o, 'csbh-2026-000214');
    expect(screen.getByText('Khác chữ hoa / chữ thường — phải gõ đúng từng ký tự.')).toBeDefined();
    expect(nut.disabled).toBe(true);
    expect(o.getAttribute('aria-invalid')).toBe('true');
    await u.clear(o);
    await u.type(o, 'CSBH-2026-000214');
    expect(nut.disabled).toBe(false);
    await u.click(nut);
    await waitFor(() => expect(xong).toHaveBeenCalledWith('CSBH-2026-000214'));
    const post = goi.find((g) => g.method === 'POST')!;
    expect(post.url).toMatch(/\/policies\/hs-2\/xoa-vinh-vien$/);
    expect(JSON.parse(post.body!)).toEqual({ ma: 'CSBH-2026-000214' });
  });

  it('còn phiên bản MỚI HƠN: không có ô gõ, chỉ đường tới bản mới (liên kết + nhãn), nút Đóng', async () => {
    const goi = mayChu({ ...HO_SO, moiHon: [{ id: 'hs-3', code: 'CSBH-2026-000301', versionNo: 3, status: 'NHAP' }] });
    ve(<HopXoaVinhVienHoSo hoSoId="hs-2" dong={() => {}} xong={() => {}} />);
    const hop = await screen.findByRole('dialog');
    await within(hop).findByRole('heading', { name: 'Chưa xoá vĩnh viễn được hồ sơ CSBH-2026-000214' });
    expect(within(hop).queryByRole('textbox')).toBeNull();
    expect(within(hop).queryByRole('button', { name: 'Xoá vĩnh viễn' })).toBeNull();
    expect(within(hop).getByRole('link', { name: 'CSBH-2026-000301' }).getAttribute('href')).toBe('/ho-so/hs-3');
    expect(within(hop).getByText('Nháp')).toBeDefined();
    expect(within(hop).getByRole('button', { name: 'Đóng' })).toBeDefined();
    expect(goi.some((g) => g.method === 'POST')).toBe(false);
  });
});

describe('`0316` đợi danh sách bắt kịp trước khi rời hộp', () => {
  it('danh sách hồ sơ (read-model, cập nhật qua hàng đợi) còn dòng vừa xoá → hỏi lại tới khi mất rồi mới gọi xong', async () => {
    let luot = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn((u: unknown, init?: RequestInit) => {
        const url = String(u);
        const method = init?.method ?? 'GET';
        if (url.includes('/auth/me')) return Promise.resolve(json(JSON.parse(localStorage.getItem('csbh:phien')!).user));
        if (url.endsWith('/xoa-vinh-vien') && method === 'GET') return Promise.resolve(json(HO_SO));
        if (url.endsWith('/xoa-vinh-vien') && method === 'POST') return Promise.resolve(json({ ok: true }));
        if (url.includes('/reports/policies')) {
          luot += 1;
          expect(url).toContain('customerCode=KH-0231');
          expect(url).toContain('xemTatCa=1');
          // ĐÚNG hình dạng máy chủ thật: dòng mang `policyId` (bản đầu của ca này trả `{ id }` và xanh với một đoạn
          // chờ không bao giờ khớp — lộ ra ở QA trên demo).
          return Promise.resolve(json({ items: luot < 3 ? [{ policyId: 'hs-2', code: 'CSBH-2026-000214' }] : [], nextCursor: null }));
        }
        return Promise.resolve(json({}));
      }),
    );
    const xong = vi.fn();
    ve(<HopXoaVinhVienHoSo hoSoId="hs-2" dong={() => {}} xong={xong} />);
    const o = await screen.findByLabelText(/Gõ lại mã hồ sơ/);
    const u = userEvent.setup();
    await u.type(o, 'CSBH-2026-000214');
    await u.click(screen.getByRole('button', { name: 'Xoá vĩnh viễn' }));
    await waitFor(() => expect(xong).toHaveBeenCalledWith('CSBH-2026-000214'), { timeout: 4000 });
    expect(luot).toBe(3);
  });
});

describe('`0316` hộp Xoá vĩnh viễn khách hàng', () => {
  const KH = {
    id: 'kh-7',
    code: 'KH-TEST-07',
    name: 'Nhà thuốc Thử Nghiệm An Bình',
    status: 'DANG_HOP_TAC',
    hoSo: [
      { id: 'a', code: 'CSBH-2026-000301', versionNo: 3, status: 'NHAP' },
      { id: 'b', code: 'CSBH-2026-000288', versionNo: 2, status: 'DANG_CO_HIEU_LUC' },
    ],
    soTepPhapLy: 2,
    soGiaoHang: 1,
  };

  it('liệt kê MỌI hồ sơ (mã bấm được + nhãn), số tệp pháp lý, thông tin giao hàng; mã khách được trả lại', async () => {
    mayChu(KH);
    ve(<HopXoaVinhVienKhach khachHangId="kh-7" dong={() => {}} xong={() => {}} />);
    const hop = await screen.findByRole('dialog');
    const ds = await within(hop).findByRole('list', { name: 'Hồ sơ sẽ bị xoá theo' });
    expect(within(ds).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/ho-so/a', '/ho-so/b']);
    expect(within(ds).getByText('Đang có hiệu lực')).toBeDefined();
    expect(hop.textContent).toContain('2 tệp hồ sơ pháp lý');
    expect(hop.textContent).toContain('1 thông tin giao hàng');
    expect(hop.textContent).toContain('Mã khách hàng và mã số thuế được trả lại');
  });

  it('gõ đúng mã khách → POST đúng đường, xong(mã)', async () => {
    const goi = mayChu(KH);
    const xong = vi.fn();
    ve(<HopXoaVinhVienKhach khachHangId="kh-7" dong={() => {}} xong={xong} />);
    const o = await screen.findByLabelText(/Gõ lại mã khách hàng/);
    const u = userEvent.setup();
    await u.type(o, 'KH-TEST-07');
    await u.click(screen.getByRole('button', { name: 'Xoá vĩnh viễn' }));
    await waitFor(() => expect(xong).toHaveBeenCalledWith('KH-TEST-07'));
    expect(goi.find((g) => g.method === 'POST')!.url).toMatch(/\/customers\/kh-7\/xoa-vinh-vien$/);
  });
});

describe('`0316` dải sau khi xoá', () => {
  it('đọc `?daXoaVinhVien=<mã>` và nói ra đã xoá gì; không tham số thì không có gì', () => {
    window.history.pushState({}, '', '/ho-so?daXoaVinhVien=CSBH-2026-000214');
    render(<DaiDaXoaVinhVien loai="hồ sơ" />);
    expect(screen.getByRole('status').textContent).toContain('Đã xoá vĩnh viễn hồ sơ CSBH-2026-000214.');
    cleanup();
    window.history.pushState({}, '', '/ho-so');
    const { container } = render(<DaiDaXoaVinhVien loai="hồ sơ" />);
    expect(container.textContent).toBe('');
  });
});

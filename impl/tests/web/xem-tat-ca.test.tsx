/**
 * @vitest-environment jsdom
 *
 * `0310` — ô *Xem tất cả* trên danh sách hồ sơ, hộp *Xoá hồ sơ* cho hồ sơ quá hạn, và danh sách hồ sơ
 * BẤM ĐƯỢC trong hộp *Xoá khách hàng* (mockup duyệt 23/11/2026).
 *
 * Luật ẩn chạy ở máy chủ; tệp này canh phần giao diện: ô gửi đúng cờ, đếm đúng phần bị ẩn, xám khi bộ
 * lọc đã chọn đích danh, kanban không dựng ba cột kết thúc, và cờ không bị đếm là một điều kiện lọc.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PhienProvider } from '@csbh/web/auth';
import { BaoLoiProvider } from '@csbh/web/bao-loi';
import { DanhSachHoSo } from '@csbh/web/ho-so-ui';
import { XoaHoSo } from '@csbh/web/sua-ho-so-ui';
import { HopThoaiNgungHopTac, type KhachHangDayDu } from '@csbh/web/sua-khach-hang';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const dangNhap = (role = 'TDV') =>
  localStorage.setItem(
    'csbh:phien',
    JSON.stringify({
      accessToken: 'a',
      refreshToken: 'r',
      user: { id: 'u-tdv', username: 'tdv01', fullName: 'TDV', email: 't@example.com', role, mustChangePassword: false },
    }),
  );

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

type Goi = { url: string; method: string; body?: string };

/**
 * Máy chủ giả của trang danh sách. `daLuu` là bộ lọc đã lưu của phiên (`null` = chưa lưu, 404). Số đếm:
 * 5 hồ sơ khi đang ẩn, 7 khi có `xemTatCa=1` — hiệu là 2.
 */
const mayChu = (daLuu: Record<string, string> | null) => {
  const goi: Goi[] = [];
  const f = vi.fn((u: unknown, init?: RequestInit) => {
    const url = String(u);
    const method = init?.method ?? 'GET';
    goi.push({ url, method, ...(typeof init?.body === 'string' ? { body: init.body } : {}) });
    if (url.includes('/auth/me')) return Promise.resolve(json(JSON.parse(localStorage.getItem('csbh:phien')!).user));
    if (url.includes('/reports/filters/ho-so')) {
      if (method === 'PUT') return Promise.resolve(json({ filter: JSON.parse(String(init?.body)) }));
      if (method === 'POST') return Promise.resolve(json({ filter: {} }));
      return Promise.resolve(daLuu === null ? json({ code: 'NOT_FOUND' }, 404) : json({ filter: daLuu }));
    }
    if (url.includes('/reports/policies/count')) {
      return Promise.resolve(json({ total: url.includes('xemTatCa=1') ? 7 : 5 }));
    }
    if (url.includes('/reports/policies')) return Promise.resolve(json({ items: [], nextCursor: null }));
    return Promise.resolve(json([]));
  });
  vi.stubGlobal('fetch', f);
  return goi;
};

const moTrang = (cachXem: 'bang' | 'kanban' = 'bang') => {
  dangNhap();
  localStorage.setItem('csbh:ho-so-cach-xem', cachXem);
  /*
   * `BaoLoiProvider` BẮT BUỘC, như ở gốc ứng dụng: thiếu nó thì `useBaoLoi()` trả một hàm `bao` MỚI mỗi
   * lượt vẽ, và hiệu ứng nạp danh mục của bộ lọc (phụ thuộc `[bao]`) chạy lại không dứt — đo được lúc
   * viết tệp này: hơn 2.000 lượt vẽ mỗi giây, ca kiểm treo.
   */
  render(
    <BaoLoiProvider>
      <PhienProvider>
        <DanhSachHoSo />
      </PhienProvider>
    </BaoLoiProvider>,
  );
};
const o = () => screen.getByRole('checkbox', { name: 'Xem tất cả' }) as HTMLInputElement;

describe('`0310` ô Xem tất cả', () => {
  it('mặc định CHƯA tích, chú thích ngay cạnh nói ba trạng thái, dòng đếm nói phần bị ẩn', async () => {
    mayChu(null);
    moTrang();
    await screen.findByText(/5 hồ sơ khớp điều kiện/);
    expect(o().checked).toBe(false);
    expect(o().disabled).toBe(false);
    const chuThich = document.getElementById(o().getAttribute('aria-describedby')!)!;
    expect(chuThich.textContent).toBe('Bật để hiện cả hồ sơ Hết hiệu lực, Quá hạn duyệt và Đã xoá');
    expect(await screen.findByText(/đang ẩn 2 hồ sơ đã kết thúc/)).toBeDefined();
  });

  it('tích thì GỬI cờ cho danh sách VÀ lưu vào bộ lọc của phiên; phần "đang ẩn" biến mất', async () => {
    const goi = mayChu(null);
    moTrang();
    await screen.findByText(/đang ẩn 2 hồ sơ/);
    await userEvent.setup().click(o());

    await screen.findByText(/7 hồ sơ khớp điều kiện/);
    expect(o().checked).toBe(true);
    expect(screen.queryByText(/đang ẩn/)).toBeNull();
    const luu = goi.filter((g) => g.url.includes('/reports/filters/ho-so') && g.method === 'PUT');
    expect(JSON.parse(luu.at(-1)!.body!)).toEqual({ xemTatCa: '1' });
    const ds = goi.filter((g) => /\/reports\/policies\?/.test(g.url));
    expect(ds.at(-1)!.url).toContain('xemTatCa=1');
    expect(document.getElementById('xem-tat-ca-chu-thich')!.textContent).toBe(
      'Đang hiện cả hồ sơ Hết hiệu lực, Quá hạn duyệt và Đã xoá',
    );
  });

  it('cờ đã lưu thì mở trang là ĐÃ tích — và nút Bộ lọc KHÔNG đếm nó là một điều kiện', async () => {
    mayChu({ xemTatCa: '1' });
    moTrang();
    await screen.findByText(/7 hồ sơ khớp điều kiện/);
    expect(o().checked).toBe(true);
    expect(screen.getByRole('button', { name: /^Bộ lọc/ }).textContent).toBe('Bộ lọc');
  });

  it('ô Trạng thái chọn đích danh: ô XÁM coi như tích, chú thích nói vì sao, không đếm "đang ẩn"', async () => {
    const goi = mayChu({ status: 'DA_XOA' });
    moTrang();
    await screen.findByText(/5 hồ sơ khớp điều kiện/);
    expect(o().disabled).toBe(true);
    expect(o().checked).toBe(true);
    expect(document.getElementById('xem-tat-ca-chu-thich')!.textContent).toMatch(/Ô Trạng thái của bộ lọc đang chọn đích danh/);
    // Chỉ xét lượt gọi MANG bộ lọc đã lưu: lượt tải đầu tiên chạy với bộ lọc rỗng trước khi bộ lọc của
    // phiên kịp về (hành vi có từ trước), và lượt ấy đang ẩn thật nên đếm thêm là đúng.
    const sauKhiCoLoc = goi.filter((g) => g.url.includes('status=DA_XOA'));
    expect(sauKhiCoLoc.length).toBeGreaterThan(0);
    expect(sauKhiCoLoc.some((g) => g.url.includes('xemTatCa=1')), 'đếm thừa một lượt').toBe(false);
    expect(screen.queryByText(/đang ẩn/)).toBeNull();
  });

  it('Hạn xử lý = Đã quá hạn cũng quyết định thay ô', async () => {
    mayChu({ han: 'QUA_HAN' });
    moTrang();
    await screen.findByText(/5 hồ sơ khớp điều kiện/);
    expect(o().disabled).toBe(true);
    expect(document.getElementById('xem-tat-ca-chu-thich')!.textContent).toMatch(/Hạn xử lý/);
  });

  it('Xoá bộ lọc GIỮ ô Xem tất cả — nó là cách xem, không phải điều kiện', async () => {
    const goi = mayChu({ xemTatCa: '1', customerName: 'Minh' });
    moTrang();
    await screen.findByText(/7 hồ sơ/);
    const nguoi = userEvent.setup();
    await nguoi.click(screen.getByRole('button', { name: /^Bộ lọc/ }));
    await nguoi.click(screen.getByRole('button', { name: 'Xoá bộ lọc' }));
    await waitFor(() => {
      const luu = goi.filter((g) => g.url.includes('/reports/filters/ho-so') && g.method === 'PUT');
      expect(JSON.parse(luu.at(-1)!.body!)).toEqual({ xemTatCa: '1' });
    });
    expect(o().checked).toBe(true);
  });
});

describe('`0310` dạng Kanban', () => {
  const trangThaiDaDem = (goi: Goi[]) =>
    goi
      .filter((g) => g.url.includes('/reports/policies/count') && g.url.includes('status='))
      .map((g) => new URL(g.url, 'http://x').searchParams.get('status'));

  it('đang ẩn: KHÔNG hỏi đếm ba cột kết thúc', async () => {
    const goi = mayChu(null);
    moTrang('kanban');
    await waitFor(() => expect(trangThaiDaDem(goi).length).toBeGreaterThan(0));
    const da = trangThaiDaDem(goi);
    expect(da).toContain('NHAP');
    expect(da).toContain('DANG_CO_HIEU_LUC');
    for (const kt of ['HET_HIEU_LUC', 'QUA_HAN_DUYET', 'DA_XOA']) expect(da).not.toContain(kt);
  });

  it('đã tích: có cả ba cột', async () => {
    const goi = mayChu({ xemTatCa: '1' });
    moTrang('kanban');
    await waitFor(() => expect(trangThaiDaDem(goi)).toContain('DA_XOA'));
    expect(trangThaiDaDem(goi)).toEqual(expect.arrayContaining(['HET_HIEU_LUC', 'QUA_HAN_DUYET']));
  });
});

describe('`0310` hộp Xoá hồ sơ — hồ sơ Quá hạn duyệt', () => {
  it('nói đúng hậu quả: sang Đã xoá NGAY, không đợi 3 ngày; không nhắc chuyện trả lại', () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(null, { status: 204 }))));
    render(<XoaHoSo hoSoId="hs-1" ma="CSBH-0206" trangThai="QUA_HAN_DUYET" dong={() => undefined} xong={() => undefined} />);
    const chu = document.body.textContent ?? '';
    expect(chu).toContain('quá hạn duyệt');
    expect(chu).toContain('Đã xoá');
    expect(chu).toContain('không phải đợi tới lúc hệ thống tự xoá sau 3 ngày');
    expect(chu).toContain('không lùi được');
    expect(chu).not.toContain('trả lại');
    expect(chu).not.toContain('biến mất hẳn');
  });
});

describe('`0310` hộp Xoá khách hàng — hồ sơ bấm được, nói bằng NHÃN', () => {
  const KH = { id: 'kh-1', code: 'KH0102', name: 'Nhà thuốc Hồng Phúc' } as unknown as KhachHangDayDu;
  const mo = (xem: Record<string, unknown>) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(json({ id: 'kh-1', code: 'KH0102', name: 'Nhà thuốc Hồng Phúc', status: 'DANG_HOP_TAC', seXoaHan: false, dangCho: [], dangHieuLuc: [], ...xem })),
      ),
    );
    render(<HopThoaiNgungHopTac kh={KH} dong={() => undefined} xong={() => undefined} />);
  };

  it('bị chặn: mỗi hồ sơ là LIÊN KẾT mở trang hồ sơ, kèm nhãn trạng thái — không mã máy', async () => {
    mo({ dangCho: [{ id: 'p-201', code: 'CSBH-2026-000201', status: 'CHO_TBP_DUYET' }] });
    const lk = await screen.findByRole('link', { name: 'CSBH-2026-000201' });
    expect(lk.getAttribute('href')).toBe('/ho-so/p-201');
    const ds = screen.getByRole('list', { name: 'Hồ sơ đang chặn' });
    expect(within(ds).getByText('Chờ TBP duyệt')).toBeDefined();
    expect(document.body.textContent).not.toContain('CHO_TBP_DUYET');
    expect(screen.queryByRole('button', { name: 'Xoá' })).toBeNull();
  });

  it('hồ sơ quá hạn KHÔNG chặn: nói sẽ chuyển Đã xoá ngay, liệt kê và bấm được; CSBH hiệu lực cũng bấm được', async () => {
    mo({
      quaHan: [{ id: 'p-206', code: 'CSBH-2026-000206', status: 'QUA_HAN_DUYET' }],
      dangHieuLuc: [{ id: 'p-133', code: 'CSBH-2026-000133', status: 'DANG_CO_HIEU_LUC' }],
    });
    expect((await screen.findByRole('link', { name: 'CSBH-2026-000206' })).getAttribute('href')).toBe('/ho-so/p-206');
    expect(screen.getByRole('link', { name: 'CSBH-2026-000133' }).getAttribute('href')).toBe('/ho-so/p-133');
    expect(document.body.textContent).toContain('1 hồ sơ quá hạn duyệt sẽ chuyển sang Đã xoá ngay, không đợi 3 ngày');
    expect(within(screen.getByRole('list', { name: 'Hồ sơ quá hạn sẽ chuyển Đã xoá' })).getByText('Quá hạn duyệt')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Xoá' })).toBeDefined();
  });
});

/** `0313` — Quản trị xem danh sách hồ sơ nhưng không có nút xuất Excel hay lập hồ sơ (Q10). */
describe('`0313` danh sách hồ sơ của Quản trị', () => {
  it('có danh sách, KHÔNG nút Xuất Excel, KHÔNG nút Lập hồ sơ; Ban lãnh đạo vẫn có Xuất Excel', async () => {
    mayChu(null);
    dangNhap('QUAN_TRI');
    render(
      <BaoLoiProvider>
        <PhienProvider>
          <DanhSachHoSo />
        </PhienProvider>
      </BaoLoiProvider>,
    );
    await screen.findByText(/hồ sơ khớp điều kiện/);
    expect(screen.queryByRole('button', { name: /Xuất Excel/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Lập hồ sơ/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /Lập hồ sơ/ })).toBeNull();
    cleanup();

    mayChu(null);
    dangNhap('BAN_LANH_DAO');
    render(
      <BaoLoiProvider>
        <PhienProvider>
          <DanhSachHoSo />
        </PhienProvider>
      </BaoLoiProvider>,
    );
    await screen.findByText(/hồ sơ khớp điều kiện/);
    expect(screen.getByRole('button', { name: /Xuất Excel/ })).toBeDefined();
  });
});

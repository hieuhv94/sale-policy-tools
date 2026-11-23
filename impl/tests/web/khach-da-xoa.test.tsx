/**
 * @vitest-environment jsdom
 *
 * `0311` — KHÁCH HÀNG ĐÃ XOÁ (mockup duyệt 23/11/2026): ô *Xem tất cả* trên danh sách khách hàng, nhãn
 * *Đã xoá* trên thẻ, ô trống khi chỉ khách đã xoá khớp, dải ghi chú + nút *Khôi phục* trên trang khách,
 * hộp khôi phục, hộp xoá nói rõ xoá hẳn hay khôi phục được, và câu báo trùng mã số thuế với khách đã xoá.
 *
 * Luật ẩn chạy ở MÁY CHỦ (`customers.service#search`, ca ở `tests/http/customer.test.ts`); tệp này canh
 * phần giao diện: ô gửi đúng cờ, nhớ theo trình duyệt, đọc `soAn` máy chủ trả về.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PhienProvider } from '@csbh/web/auth';
import { BaoLoiProvider } from '@csbh/web/bao-loi';
import { BoDinhTuyen } from '@csbh/web/router';
import {
  ChiTietKhachHang,
  DanhSachKhachHang,
  duongDanhSachKhach,
  KHOA_XEM_TAT_CA_KHACH,
} from '@csbh/web/khach-hang-ui';
import { CauTrungMst, HopThoaiNgungHopTac, type KhachHangDayDu } from '@csbh/web/sua-khach-hang';

const TOI = '11111111-1111-1111-1111-111111111111';
const NGUOI_KHAC = '22222222-2222-2222-2222-222222222222';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const dangNhap = (id = TOI, role = 'TDV') =>
  localStorage.setItem(
    'csbh:phien',
    JSON.stringify({
      accessToken: 'a',
      refreshToken: 'r',
      user: { id, username: 'tdv01', fullName: 'TDV', email: 't@example.com', role, mustChangePassword: false },
    }),
  );

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const the = (id: string, name: string, status = 'DANG_HOP_TAC') => ({
  id,
  code: `KH-${id}`,
  name,
  customerType: 3,
  registeredAddress: '1 Lang Ha, Hà Nội',
  registeredAddresses: ['1 Lang Ha, Hà Nội'],
  province: 'Hà Nội',
  streetWard: '1 Lang Ha',
  deliveryAddresses: [],
  idNumber: '0101234567',
  ownerName: 'A',
  phone: null,
  debt: '',
  status,
});

type Goi = { url: string; method: string; body?: string };

/**
 * Máy chủ giả của danh sách: đang ẩn thì trả 2 khách + `soAn: 1`, có `xemTatCa=1` thì trả thêm khách đã
 * xoá. `chiDaXoa` = từ khoá chỉ khớp khách đã xoá (trang rỗng, `soAn: 1`).
 */
const mayChuDanhSach = (chiDaXoa = false) => {
  const goi: Goi[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((u: unknown, init?: RequestInit) => {
      const url = String(u);
      goi.push({ url, method: init?.method ?? 'GET' });
      if (url.includes('/auth/me')) return Promise.resolve(json(JSON.parse(localStorage.getItem('csbh:phien')!).user));
      if (url.includes('/customers')) {
        const tatCa = url.includes('xemTatCa=1');
        const conHopTac = chiDaXoa ? [] : [the('a', 'Nhà thuốc An'), the('b', 'Nhà thuốc Bình')];
        const items = tatCa ? [...conHopTac, the('x', 'Nhà thuốc Hồng Phúc', 'NGUNG_HOP_TAC')] : conHopTac;
        return Promise.resolve(json({ items, total: items.length, soAn: tatCa ? 0 : 1 }));
      }
      return Promise.resolve(json([]));
    }),
  );
  return goi;
};

const moDanhSach = () => {
  dangNhap();
  render(
    <BaoLoiProvider>
      <PhienProvider>
        <DanhSachKhachHang />
      </PhienProvider>
    </BaoLoiProvider>,
  );
};
const o = () => screen.getByRole('checkbox', { name: 'Xem tất cả' }) as HTMLInputElement;
const chuThich = () => document.getElementById(o().getAttribute('aria-describedby')!)!.textContent;

describe('`0311` danh sách khách hàng — ô Xem tất cả', () => {
  it('đường gọi máy chủ: cờ chỉ có khi tích, đi cùng từ khoá', () => {
    expect(duongDanhSachKhach('', false)).toBe('/customers');
    expect(duongDanhSachKhach('', true)).toBe('/customers?xemTatCa=1');
    expect(duongDanhSachKhach('Hồng Phúc', false)).toBe('/customers?q=H%E1%BB%93ng+Ph%C3%BAc');
    expect(duongDanhSachKhach('An', true)).toBe('/customers?q=An&xemTatCa=1');
  });

  it('mặc định CHƯA tích, KHÔNG gửi cờ, dòng đếm nói số khách đang ẩn, chú thích gắn với ô', async () => {
    const goi = mayChuDanhSach();
    moDanhSach();
    await screen.findByText('Nhà thuốc An');
    expect(o().checked).toBe(false);
    expect(chuThich()).toBe('Bật để hiện cả khách hàng đã xoá');
    expect(screen.getByText(/đang ẩn 1 khách hàng đã xoá/)).toBeDefined();
    expect(screen.queryByText('Nhà thuốc Hồng Phúc')).toBeNull();
    expect(goi.filter((g) => g.url.includes('/customers')).every((g) => !g.url.includes('xemTatCa'))).toBe(true);
  });

  it('tích thì gửi `xemTatCa=1`, khách đã xoá hiện với nhãn Đã xoá, phần "đang ẩn" biến mất, và NHỚ vào trình duyệt', async () => {
    const goi = mayChuDanhSach();
    moDanhSach();
    await screen.findByText('Nhà thuốc An');
    await userEvent.setup().click(o());

    const ten = await screen.findByText('Nhà thuốc Hồng Phúc');
    const li = ten.closest('li')!;
    expect(li.className).toContain('khach-da-xoa');
    expect(within(li).getByText('Đã xoá').className).toContain('nhan-ket-thuc');
    // Chỉ thẻ khách đã xoá mang nhãn — khách đang hợp tác thì không.
    expect(within(screen.getByText('Nhà thuốc An').closest('li')!).queryByText('Đã xoá')).toBeNull();
    expect(screen.queryByText(/đang ẩn/)).toBeNull();
    expect(chuThich()).toBe('Đang hiện cả khách hàng đã xoá');
    expect(goi.filter((g) => g.url.includes('/customers')).at(-1)!.url).toContain('xemTatCa=1');
    expect(localStorage.getItem(KHOA_XEM_TAT_CA_KHACH)).toBe('1');
  });

  it('đã nhớ trong trình duyệt thì mở trang là ĐÃ tích; bỏ tích thì xoá khoá nhớ', async () => {
    mayChuDanhSach();
    localStorage.setItem(KHOA_XEM_TAT_CA_KHACH, '1');
    moDanhSach();
    await screen.findByText('Nhà thuốc Hồng Phúc');
    expect(o().checked).toBe(true);
    await userEvent.setup().click(o());
    await waitFor(() => expect(screen.queryByText('Nhà thuốc Hồng Phúc')).toBeNull());
    expect(localStorage.getItem(KHOA_XEM_TAT_CA_KHACH)).toBeNull();
  });

  it('`localStorage` ném lỗi (cửa sổ riêng tư) thì trang VẪN chạy, coi như chưa tích', async () => {
    mayChuDanhSach();
    const goc = Storage.prototype.getItem;
    const doc = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, k: string) {
      if (k === KHOA_XEM_TAT_CA_KHACH) throw new Error('SecurityError');
      return goc.call(this, k);
    });
    try {
      moDanhSach();
      await screen.findByText('Nhà thuốc An');
      expect(o().checked).toBe(false);
    } finally {
      doc.mockRestore();
    }
  });

  it('chỉ khách đã xoá khớp: ô trống NÓI RA có khách bị ẩn, và nút trong ô trống bật đúng ô phía trên', async () => {
    mayChuDanhSach(true);
    moDanhSach();
    expect(await screen.findByText('Không có khách hàng đang hợp tác nào khớp')).toBeDefined();
    expect(screen.queryByText('Không tìm thấy khách hàng nào')).toBeNull();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Bật Xem tất cả' }));
    await screen.findByText('Nhà thuốc Hồng Phúc');
    expect(o().checked).toBe(true);
  });
});

// --- Trang khách hàng đã xoá ------------------------------------------------------------------------

const KHACH: KhachHangDayDu = {
  id: 'kh-1',
  code: 'KH0102',
  name: 'Nhà thuốc Hồng Phúc',
  customerType: 3,
  registeredAddress: '90 Lạch Tray, Hải Phòng',
  deliveryAddress: null,
  province: 'Hải Phòng',
  streetWard: '90 Lạch Tray',
  registeredAddresses: ['90 Lạch Tray, Hải Phòng'],
  deliveryAddresses: [],
  ownerName: 'Phạm Thị Hồng',
  ownerTitle: null,
  phone: null,
  idNumber: '0201234567',
  nguoiPhuTrachMaHang: 'A',
  coSoYTe: 'B',
  debt: '',
  debtTerm: 'SAU_NHAN_HANG',
  debtNote: null,
  tdvUserId: TOI,
  status: 'NGUNG_HOP_TAC',
  retiredAt: '2026-11-10T03:00:00.000Z',
};

/** Máy chủ giả của trang khách: lượt khôi phục đổi `trangThai` để lượt tải lại thấy khách đang hợp tác. */
const mayChuTrangKhach = (kh: KhachHangDayDu = KHACH) => {
  const goi: Goi[] = [];
  let hienTai = kh;
  vi.stubGlobal(
    'fetch',
    vi.fn((u: unknown, init?: RequestInit) => {
      const url = String(u);
      const method = init?.method ?? 'GET';
      goi.push({ url, method, ...(typeof init?.body === 'string' ? { body: init.body } : {}) });
      if (url.includes('/auth/me')) return Promise.resolve(json(JSON.parse(localStorage.getItem('csbh:phien')!).user));
      if (url.endsWith('/khoi-phuc') && method === 'POST') {
        hienTai = { ...hienTai, status: 'DANG_HOP_TAC', retiredAt: null };
        return Promise.resolve(json(hienTai));
      }
      if (url.includes('status=HET_HIEU_LUC')) {
        return Promise.resolve(json({ items: [{ id: 'hs-1', code: 'CSBH-2026-000133', status: 'HET_HIEU_LUC' }], total: 1 }));
      }
      if (url.includes('/documents')) return Promise.resolve(json([]));
      if (url.includes('/giao-hang')) return Promise.resolve(json({ dong: [], yeuCau: [] }));
      if (/\/customers\/[^/?]+$/.test(url)) return Promise.resolve(json(hienTai));
      if (url.includes('/policies/current')) return Promise.resolve(json({ code: 'NO_ACTIVE_POLICY' }, 404));
      return Promise.resolve(json({ items: [], total: 0 }));
    }),
  );
  return goi;
};

const moTrangKhach = (id = TOI, role = 'TDV') => {
  dangNhap(id, role);
  render(
    <BaoLoiProvider>
      <PhienProvider>
        <BoDinhTuyen>
          <ChiTietKhachHang id="kh-1" />
        </BoDinhTuyen>
      </PhienProvider>
    </BaoLoiProvider>,
  );
};

describe('`0311` trang khách hàng đã xoá', () => {
  it('nhãn Đã xoá XÁM (như nhãn của hồ sơ), dải ghi chú có ngày xoá, nút Khôi phục cho TDV phụ trách, không có nút Xoá', async () => {
    mayChuTrangKhach();
    moTrangKhach();
    await screen.findByRole('heading', { name: 'Nhà thuốc Hồng Phúc' });
    expect(screen.getAllByText('Đã xoá')[0]!.className).toContain('nhan-ket-thuc');
    const dai = document.querySelector('.dai-khach-da-xoa')!;
    expect(dai.textContent).toContain('đã xoá ngày 10/11/2026');
    expect(dai.textContent).toContain('Xem tất cả');
    expect(dai.textContent).toContain('Bấm Khôi phục');
    expect(screen.getByRole('button', { name: 'Khôi phục' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Xoá' })).toBeNull();
    // `0312` — không sửa được khách đã xoá: không có nút Sửa, kể cả với TDV phụ trách.
    expect(screen.queryByRole('button', { name: 'Sửa' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Lập hồ sơ CSBH' })).toBeNull();
  });

  it('TDV KHÔNG phụ trách: không có nút Khôi phục, và dải nói chỉ người phụ trách khôi phục được', async () => {
    mayChuTrangKhach({ ...KHACH, tdvUserId: NGUOI_KHAC });
    moTrangKhach();
    await screen.findByRole('heading', { name: 'Nhà thuốc Hồng Phúc' });
    expect(screen.queryByRole('button', { name: 'Khôi phục' })).toBeNull();
    expect(document.querySelector('.dai-khach-da-xoa')!.textContent).toContain(
      'Chỉ Trình dược viên phụ trách khôi phục được khách này.',
    );
  });

  it('Quản trị (thấy mọi khách) cũng KHÔNG có nút Khôi phục', async () => {
    mayChuTrangKhach({ ...KHACH, tdvUserId: TOI });
    moTrangKhach(TOI, 'QUAN_TRI');
    await screen.findByRole('heading', { name: 'Nhà thuốc Hồng Phúc' });
    expect(screen.queryByRole('button', { name: 'Khôi phục' })).toBeNull();
  });

  it('khách ĐANG hợp tác: không dải ghi chú, không nút Khôi phục', async () => {
    mayChuTrangKhach({ ...KHACH, status: 'DANG_HOP_TAC', retiredAt: null });
    moTrangKhach();
    await screen.findByRole('heading', { name: 'Nhà thuốc Hồng Phúc' });
    expect(document.querySelector('.dai-khach-da-xoa')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Khôi phục' })).toBeNull();
  });

  it('bấm Khôi phục: hộp nói CSBH cũ KHÔNG có hiệu lực lại (mã bấm được) → xác nhận gọi đúng đường → trang thành Đang hợp tác', async () => {
    const goi = mayChuTrangKhach();
    moTrangKhach();
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Khôi phục' }));

    const hop = await screen.findByRole('dialog');
    expect(within(hop).getByRole('heading', { name: 'Khôi phục khách hàng Nhà thuốc Hồng Phúc' })).toBeDefined();
    expect(hop.textContent).toContain('CSBH cũ không có hiệu lực lại.');
    const lien = await within(hop).findByRole('link', { name: 'CSBH-2026-000133' });
    expect(lien.getAttribute('href')).toBe('/ho-so/hs-1');
    expect(within(lien.closest('li')!).getByText('Hết hiệu lực').className).toContain('nhan');
    expect(hop.textContent).toContain('lập hồ sơ CSBH mới');
    // Danh sách hồ sơ cũ hỏi bằng lọc ĐÍCH DANH, nên ẩn mặc định của `0310` không nuốt nó.
    expect(goi.some((g) => g.url.includes('customerId=kh-1') && g.url.includes('status=HET_HIEU_LUC'))).toBe(true);

    await u.click(within(hop).getByRole('button', { name: 'Khôi phục' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const kp = goi.filter((g) => g.url.endsWith('/customers/kh-1/khoi-phuc'));
    expect(kp).toHaveLength(1);
    expect(kp[0]!.method).toBe('POST');

    const xong = await screen.findByRole('status');
    expect(xong.textContent).toContain('Đã khôi phục khách hàng.');
    expect(screen.queryByText('Đã xoá')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Khôi phục' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Xoá' })).toBeDefined();
    // `0312` — khôi phục xong thì nút Sửa trở lại.
    expect(screen.getByRole('button', { name: 'Sửa' })).toBeDefined();
  });

  it('Huỷ ở hộp khôi phục thì KHÔNG gọi máy chủ', async () => {
    const goi = mayChuTrangKhach();
    moTrangKhach();
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Khôi phục' }));
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Huỷ' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(goi.some((g) => g.url.endsWith('/khoi-phuc'))).toBe(false);
  });
});

// --- Hộp Xoá khách hàng -------------------------------------------------------------------------------

const moHopXoa = (seXoaHan: boolean) => {
  dangNhap();
  vi.stubGlobal(
    'fetch',
    vi.fn((u: unknown) => {
      const url = String(u);
      if (url.includes('/auth/me')) return Promise.resolve(json(JSON.parse(localStorage.getItem('csbh:phien')!).user));
      if (url.includes('/ngung-hop-tac')) {
        return Promise.resolve(
          json({ id: 'kh-1', code: 'KH0102', name: 'X', status: 'DANG_HOP_TAC', dangCho: [], dangHieuLuc: [], quaHan: [], seXoaHan }),
        );
      }
      return Promise.resolve(json([]));
    }),
  );
  render(
    <BaoLoiProvider>
      <PhienProvider>
        <BoDinhTuyen>
          <HopThoaiNgungHopTac kh={{ ...KHACH, status: 'DANG_HOP_TAC' }} dong={() => {}} xong={() => {}} />
        </BoDinhTuyen>
      </PhienProvider>
    </BaoLoiProvider>,
  );
};

describe('`0311` hộp Xoá khách hàng nói rõ xoá hẳn hay khôi phục được', () => {
  it('khách CHƯA có hồ sơ: cảnh báo "Không khôi phục được", nút là "Xoá hẳn"', async () => {
    moHopXoa(true);
    const nut = await screen.findByRole('button', { name: 'Xoá hẳn' });
    expect(nut).toBeDefined();
    const canh = document.querySelector('.hop-canh-bao.nguy')!;
    expect(canh.textContent).toContain('Không khôi phục được.');
    expect(screen.queryByText(/Khôi phục được/)).toBeNull();
  });

  it('khách ĐÃ có hồ sơ: nói rõ "Khôi phục được" về sau, nút là "Xoá", không có cảnh báo mất hẳn', async () => {
    moHopXoa(false);
    expect(await screen.findByRole('button', { name: 'Xoá' })).toBeDefined();
    expect(document.querySelector('.giai-thich')!.textContent).toMatch(/^Khôi phục được về sau/);
    expect(document.querySelector('.hop-canh-bao.nguy')).toBeNull();
    expect(screen.getByRole('dialog').textContent).toContain('ẩn khỏi danh sách khách hàng');
  });
});

// --- Câu báo trùng mã số thuế ---------------------------------------------------------------------------

const veCau = (k: Parameters<typeof CauTrungMst>[0]['k'], toiId: string | undefined) =>
  render(
    <BoDinhTuyen>
      <p data-testid="cau">
        <CauTrungMst k={k} toiId={toiId} />
      </p>
    </BoDinhTuyen>,
  );

describe('`0311` câu báo trùng mã số thuế', () => {
  it('khách ĐANG hợp tác: câu cũ, không liên kết', () => {
    veCau({ code: 'KH1', name: 'A', daXoa: false }, TOI);
    expect(screen.getByTestId('cau').textContent).toBe('Mã số thuế này đã thuộc về khách hàng KH1 — A.');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('khách ĐÃ XOÁ của CHÍNH người đang gõ: liên kết mở khách ấy để khôi phục', () => {
    veCau({ id: 'kh-9', code: 'KH0102', name: 'Hồng Phúc', daXoa: true, tdvUserId: TOI, tdvTen: 'An' }, TOI);
    const lien = screen.getByRole('link', { name: 'Mở khách hàng ấy để khôi phục' });
    expect(lien.getAttribute('href')).toBe('/khach-hang/kh-9');
    expect(screen.getByTestId('cau').textContent).toContain('khách hàng đã xoá KH0102 — Hồng Phúc');
  });

  it('khách ĐÃ XOÁ của TDV khác: tên người phụ trách, KHÔNG liên kết (mở ra cũng không khôi phục được)', () => {
    veCau({ id: 'kh-9', code: 'KH0102', name: 'Hồng Phúc', daXoa: true, tdvUserId: NGUOI_KHAC, tdvTen: 'Trần Thị Bình' }, TOI);
    expect(screen.queryByRole('link')).toBeNull();
    const cau = screen.getByTestId('cau').textContent!;
    expect(cau).toContain('do Trần Thị Bình phụ trách');
    expect(cau).toContain('Nhờ người phụ trách khôi phục, hoặc nhờ Quản trị đổi TDV phụ trách sang bạn.');
  });

  it('khách ĐÃ XOÁ, máy chủ không tra được tên: câu vẫn đủ nghĩa, không chèn "do undefined"', () => {
    veCau({ id: 'kh-9', code: 'KH0102', name: 'Hồng Phúc', daXoa: true, tdvUserId: NGUOI_KHAC }, TOI);
    const cau = screen.getByTestId('cau').textContent!;
    expect(cau).not.toContain('undefined');
    expect(cau).toContain('KH0102 — Hồng Phúc. Nhờ người phụ trách khôi phục');
  });
});

describe('`0316` nút Xoá vĩnh viễn trên trang khách hàng', () => {
  it('Quản trị thấy nút (kể cả khách đã xoá); TDV phụ trách thì không', async () => {
    mayChuTrangKhach({ ...KHACH, status: 'DANG_HOP_TAC', retiredAt: null });
    moTrangKhach(TOI, 'QUAN_TRI');
    await screen.findByRole('heading', { name: 'Nhà thuốc Hồng Phúc' });
    expect(screen.getByRole('button', { name: 'Xoá vĩnh viễn' })).toBeDefined();
    cleanup();

    mayChuTrangKhach(KHACH);
    moTrangKhach(TOI, 'QUAN_TRI');
    await screen.findByRole('heading', { name: 'Nhà thuốc Hồng Phúc' });
    expect(screen.getByRole('button', { name: 'Xoá vĩnh viễn' })).toBeDefined();
    cleanup();

    mayChuTrangKhach({ ...KHACH, status: 'DANG_HOP_TAC', retiredAt: null });
    moTrangKhach(TOI, 'TDV');
    await screen.findByRole('heading', { name: 'Nhà thuốc Hồng Phúc' });
    expect(screen.queryByRole('button', { name: 'Xoá vĩnh viễn' })).toBeNull();
  });
});

/**
 * @vitest-environment jsdom
 *
 * `0292` — hai chỉnh sửa trình bày khách hàng duyệt bằng mockup:
 *   1. cột Id của bảng Quy định chiết khấu: cỡ chữ của bảng, màu chữ chính, đậm vừa (trước đó 12px
 *      xám nhạt, đọc lướt);
 *   2. phần TRONG NGOẶC của nhãn *Tỉnh/Thành phố* và *Số nhà, Phường xã* ở hộp Lập / Sửa khách hàng:
 *      đậm và đỏ.
 *
 * Cả hai chỉ là CSS + một thuộc tính, nên cái dễ hỏng là phạm vi: tô đỏ nhầm các nhãn khác có ngoặc
 * (đơn vị, "bắt buộc"), hay làm to mã quy định ở những chỗ cỡ nhỏ là chủ ý (dấu `?` của hồ sơ).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { Truong } from '@csbh/web/chung';
import { BieuMauKhachHang } from '@csbh/web/sua-khach-hang';
import userEvent from '@testing-library/user-event';
import { PhienProvider } from '@csbh/web/auth';
import { TheChietKhau } from '@csbh/web/chiet-khau-ui';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const css = readFileSync(join(process.cwd(), 'apps/web/src/styles/app.css'), 'utf8');
/** Thân khối CSS của một bộ chọn (lần xuất hiện CUỐI — luật thắng trong cascade). */
const khoi = (boChon: string): string => {
  const re = new RegExp(`${boChon.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`, 'g');
  const tat = [...css.matchAll(re)];
  return tat.length === 0 ? '' : tat[tat.length - 1]![1]!;
};

describe('`0292` Truong: phần chú thích trong ngoặc của nhãn', () => {
  const dung = (p: Partial<React.ComponentProps<typeof Truong>> = {}) =>
    render(
      <Truong id="o-thu" nhan="Số nhà, Phường xã" {...p}>
        {(a) => <input {...a} />}
      </Truong>,
    );

  it('`chuThich` hiện thành một <span class="chu-thich-nhan"> ngay sau tên ô, mang cả dấu ngoặc', () => {
    dung({ chuThich: '(theo đăng ký kinh doanh)' });
    const nhan = document.querySelector('label')!;
    const sp = nhan.querySelector('.chu-thich-nhan');
    expect(sp?.textContent?.trim()).toBe('(theo đăng ký kinh doanh)');
    expect(nhan.textContent?.startsWith('Số nhà, Phường xã')).toBe(true);
  });

  it('tên ô cho trình đọc màn hình đọc LIỀN: tên + chú thích', () => {
    dung({ chuThich: '(theo đăng ký kinh doanh)', bắtBuộc: true });
    expect(screen.getByLabelText(/Số nhà, Phường xã \(theo đăng ký kinh doanh\)/)).toBeDefined();
  });

  it('không có `chuThich` thì KHÔNG có span nào', () => {
    dung();
    expect(document.querySelector('.chu-thich-nhan')).toBeNull();
  });

  it('đơn vị và "(bắt buộc)" trong ngoặc KHÔNG bị tô đỏ — chỉ `chuThich` mới có lớp', () => {
    dung({ donVi: 'phần trăm', bắtBuộc: true });
    expect(document.querySelector('.chu-thich-nhan')).toBeNull();
    expect(document.querySelector('.don-vi')).not.toBeNull();
  });

  it('thứ tự trong nhãn: tên → chú thích → dấu * (dấu sao vẫn đứng cuối)', () => {
    dung({ chuThich: '(x)', bắtBuộc: true });
    const lop = [...document.querySelector('label')!.children].map((c) => c.className);
    expect(lop.indexOf('chu-thich-nhan')).toBeLessThan(lop.indexOf('sao'));
  });
});

describe('`0292` hộp khách hàng: ĐÚNG hai nhãn có chú thích đỏ', () => {
  /*
   * `0325` — *Số nhà, Phường xã* dời vào khối ĐĂNG KÝ KINH DOANH và chỉ hiện ở nhánh TẠO MỚI (tra MST trả 404), nên
   * hộp phải đi tới nhánh ấy trước. Khối ĐKKD đứng ĐẦU hộp, nên thứ tự hai nhãn đảo so với `0292`.
   */
  const dungHop = async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } }))));
    render(
      <PhienProvider>
        <BieuMauKhachHang dong={() => undefined} xong={() => undefined} goiTra={async () => null} />
      </PhienProvider>,
    );
    await userEvent.setup().type(screen.getByLabelText(/^Mã số thuế/), '0109772345');
    await screen.findByLabelText(/^Số nhà, Phường xã/, {}, { timeout: 2000 });
  };

  it('Tỉnh/Thành phố và Số nhà, Phường xã, đúng chữ đã duyệt', async () => {
    await dungHop();
    const chu = [...document.querySelectorAll('label .chu-thich-nhan')].map((e) => e.textContent?.trim());
    expect(chu).toEqual(['(theo đăng ký kinh doanh)', '(theo phân cách hành chính cũ)']);
  });

  it('chữ của nhãn không đổi so với trước: tên ô ghép chú thích vẫn đúng câu cũ', async () => {
    await dungHop();
    expect(screen.getByLabelText(/Tỉnh\/Thành phố \(theo phân cách hành chính cũ\)/)).toBeDefined();
    expect(screen.getByLabelText(/Số nhà, Phường xã \(theo đăng ký kinh doanh\)/)).toBeDefined();
  });

  it('không nhãn nào khác trong hộp bị tô đỏ nhầm', async () => {
    await dungHop();
    const khac = [...document.querySelectorAll('label')].filter((l) => !/Tỉnh\/Thành phố|Số nhà/.test(l.textContent ?? ''));
    expect(khac.length).toBeGreaterThan(3);
    for (const l of khac) expect(l.querySelector('.chu-thich-nhan'), l.textContent ?? '').toBeNull();
  });
});

describe('`0292` CSS: màu đỏ và đậm cho chú thích; Id đậm, to, rõ', () => {
  it('chú thích nhãn dùng màu lỗi của phần mềm (token, không mã màu viết thẳng) và đậm', () => {
    const k = khoi('.truong label .chu-thich-nhan');
    expect(k).toMatch(/color:\s*var\(--mau-loi\)/);
    expect(k).toMatch(/font-weight:\s*700/);
  });

  it('cột Id: cỡ chữ của bảng (không còn --chu-rat-nho), màu chữ chính (không còn --mau-chu-phu), đậm 600', () => {
    const k = khoi('.ma-quy-dinh.ma-quy-dinh-bang');
    expect(k).toMatch(/font-size:\s*var\(--chu-thuong\)/);
    expect(k).toMatch(/color:\s*var\(--mau-chu\)/);
    expect(k).toMatch(/font-weight:\s*600/);
    expect(k).not.toMatch(/chu-rat-nho|mau-chu-phu/);
  });

  it('`.ma-quy-dinh` GỐC không đổi: dấu `?` của hồ sơ vẫn cỡ nhỏ, màu phụ', () => {
    const k = khoi('.ma-quy-dinh');
    expect(k).toMatch(/font-size:\s*var\(--chu-rat-nho\)/);
    expect(k).toMatch(/color:\s*var\(--mau-chu-phu\)/);
  });
});

describe('`0292` bảng Quy định chiết khấu: ô Id mang lớp mới', () => {
  it('mỗi ô Id có cả `ma-quy-dinh` lẫn `ma-quy-dinh-bang`', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              items: [
                { id: 'i1', isActive: true, code: 'CK-A', productGroupCode: null, customerTypes: null, effectiveFrom: '2026-01-01', thresholdRate2: 1000, specificity: 0 },
                { id: 'i2', isActive: false, code: 'CK-B', productGroupCode: null, customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 1200, specificity: 1 },
              ],
              total: 2,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        ),
      ),
    );
    render(<TheChietKhau nhom={[]} />);
    const bang = await waitFor(() => screen.getByRole('table'));
    for (const ma of ['CK-A', 'CK-B']) {
      const o = within(bang).getByText(ma);
      expect(o.className).toContain('ma-quy-dinh-bang');
      expect(o.className).toContain('ma-quy-dinh');
    }
  });
});

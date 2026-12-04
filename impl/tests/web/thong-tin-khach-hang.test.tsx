/**
 * @vitest-environment jsdom
 *
 * `0153` — KHỐI THÔNG TIN trên trang chi tiết khách hàng: bày ô nào, thứ tự nào.
 *
 * Khách hàng chốt 29/08: **Loại khách hàng xuống cuối**, **Địa chỉ đăng ký ra
 * khỏi khối**.
 *
 * Tới lượt này khối ấy **chưa có ca kiểm nào**. Ba tệp kiểm dựng
 * `ChiTietKhachHang` thật, nhưng cả ba đều hỏi chuyện khác — nút *Lập hồ sơ*,
 * hộp *Sửa*, phép nuốt lỗi — và không tệp nào nhìn tới `dl.the-so`. Nghĩa là
 * thêm, bớt hay đảo một ô trong khối ấy không làm đỏ bất cứ thứ gì; triệu chứng
 * duy nhất là người dùng mở màn hình ra thấy nó khác hôm qua.
 *
 * Dựng DOM THẬT chứ không quét mã nguồn. Một ca quét chuỗi sẽ khẳng định *"tệp
 * có chữ Loại khách hàng ở sau chữ Công nợ"* — đúng với thứ tự CHỮ trong tệp,
 * không đúng với thứ tự người dùng THẤY, và hai thứ ấy tách nhau ngay khi ai đó
 * bọc một ô vào nhánh điều kiện hay dời nó sang một thành phần con.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { ChiTietKhachHang } from '@csbh/web/khach-hang-ui';
import { PhienProvider } from '@csbh/web/auth';
import { BoDinhTuyen } from '@csbh/web/router';

const TDV_ID = '11111111-1111-1111-1111-111111111111';

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });

const KHACH = {
  id: 'kh-1',
  code: 'KH-0007',
  name: 'Nha thuoc Minh Chau',
  tenHienThi: 'Nha thuoc Minh Chau (Nguyễn Văn Phúc - Phòng khám Minh Châu)',
  customerType: 1,
  registeredAddress: 'So 1 Lang Ha, Ba Dinh, Ha Noi',
  deliveryAddress: null,
  registeredAddresses: ['So 1 Lang Ha, Ba Dinh, Ha Noi'],
  province: 'Hà Nội',
  streetWard: 'So 1 Lang Ha, Ba Dinh',
  deliveryAddresses: [],
  ownerName: 'Tran Thi B',
  nguoiPhuTrachMaHang: 'Nguyễn Văn Phúc',
  coSoYTe: 'Phòng khám Minh Châu',
  ownerTitle: null,
  idNumber: '0101234567',
  phone: '0912345678',
  debt: 'Thanh toan trong 30 ngay',
  tdvUserId: TDV_ID,
  status: 'DANG_HOP_TAC',
  dkkdId: 'dk-1',
  // `0325` — khối Đăng ký kinh doanh đọc trường này (sáu ô pháp nhân).
  dkkd: {
    id: 'dk-1',
    ten: 'Nha thuoc Minh Chau',
    soNhaPhuongXa: 'So 1 Lang Ha, Ba Dinh',
    nguoiDaiDien: 'Tran Thi B',
    chucDanh: null as string | null,
    dienThoai: '0912345678',
    maSoThue: '0101234567',
    phienBan: 1,
    soKhach: 1,
    soKhachTdvKhac: 0,
    suaLuc: '2026-12-02T07:20:00.000Z',
    suaBoiTen: 'Tran Thi Bich',
    suaDuoc: true,
  },
};

const dangNhapLa = (id: string, role: string) =>
  localStorage.setItem(
    'csbh:phien',
    JSON.stringify({
      accessToken: 'a',
      refreshToken: 'r',
      user: {
        id,
        username: 'u',
        fullName: 'Nguoi Dung',
        email: 'u@x.vn',
        role,
        mustChangePassword: false,
      },
    }),
  );

const chanMang = (kh: typeof KHACH = KHACH) => {
  vi.stubGlobal(
    'fetch',
    vi.fn((duong: unknown) => {
      const d = String(duong);
      if (d.includes('/auth/me')) {
        return Promise.resolve(json(JSON.parse(localStorage.getItem('csbh:phien')!).user));
      }
      if (d.includes('/documents')) return Promise.resolve(json([]));
      if (d.includes('/customers/dkkd/')) return Promise.resolve(json([]));
      if (/\/customers\/[^/?]+($|\?)/.test(d)) return Promise.resolve(json(kh));
      if (d.includes('/policies/current')) {
        return Promise.resolve(new Response('{"code":"NO_ACTIVE_POLICY"}', { status: 404 }));
      }
      return Promise.resolve(json({ items: [], total: 0 }));
    }),
  );
};

const mo = () => {
  window.history.replaceState(null, '', '/khach-hang/kh-1');
  return render(
    <BoDinhTuyen>
      <PhienProvider>
        <ChiTietKhachHang id="kh-1" />
      </PhienProvider>
    </BoDinhTuyen>,
  );
};

/** Nhãn của từng ô trong khối, đúng thứ tự đang hiện trên màn hình. */
const nhanTrongKhoi = (): string[] => {
  const dl = document.querySelector('dl.the-so');
  if (!dl) throw new Error('không tìm thấy khối thông tin khách hàng');
  return [...dl.querySelectorAll('dt')].map((o) => o.textContent ?? '');
};

/** Giá trị của ô mang nhãn `nhan` trong khối (`0229`). */
const giaTri = (nhan: string): string => {
  const dt = [...document.querySelectorAll('dl.the-so dt')].find((o) => o.textContent === nhan);
  if (!dt) throw new Error(`không có ô "${nhan}"`);
  return dt.parentElement!.querySelector('dd')!.textContent ?? '';
};

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('`0153` khối thông tin khách hàng', () => {
  it('đúng dãy ô, đúng thứ tự — Loại khách hàng ở CUỐI', async () => {
    /*
     * Khẳng định CẢ DÃY bằng `toEqual`, không kiểm từng cặp lân cận: kiểm từng
     * cặp thì chèn một ô mới vào giữa vẫn xanh, mà chèn vào giữa là cách thứ tự
     * này hỏng dễ nhất về sau. Cùng bài học `0152` vừa ghi cho thanh bên.
     *
     * `0175` thêm HAI ô địa chỉ đăng ký ngay sau mã số thuế — khách hàng chốt
     * *"hiển thị thông tin ở mục trên trong trang thông tin khách hàng"*. Đặt
     * chúng cạnh mã số thuế vì cả ba đều đọc từ giấy đăng ký kinh doanh.
     */
    dangNhapLa(TDV_ID, 'TDV');
    chanMang();
    mo();

    await waitFor(() => expect(document.querySelector('dl.the-so')).not.toBeNull());
    expect(nhanTrongKhoi()).toEqual([
      // `0297` — hai ô mới ĐỨNG ĐẦU: cùng tên HKD, chúng dựng nên tên hiển thị của khách (luật 3.8).
      'Tên cơ sở y tế',
      'Tên người phụ trách',
      // `0325` — mã số thuế, số nhà, người đại diện, chức danh, số điện thoại sang khối Đăng ký kinh doanh;
      // tỉnh ở lại vì thuộc điểm bán (luật 3.2).
      'Tỉnh/Thành phố',
      'Công nợ',
      'Loại khách hàng',
    ]);
  });

  it('`0297` hai ô mới hiện giá trị; khách cũ chưa khai thì dấu gạch', async () => {
    dangNhapLa(TDV_ID, 'TDV');
    chanMang();
    mo();
    await waitFor(() => expect(document.querySelector('dl.the-so')).not.toBeNull());
    expect(giaTri('Tên cơ sở y tế')).toBe('Phòng khám Minh Châu');
    expect(giaTri('Tên người phụ trách')).toBe('Nguyễn Văn Phúc');

    cleanup();
    dangNhapLa(TDV_ID, 'TDV');
    chanMang({ ...KHACH, nguoiPhuTrachMaHang: null, coSoYTe: null } as unknown as typeof KHACH);
    mo();
    await waitFor(() => expect(document.querySelector('dl.the-so')).not.toBeNull());
    expect(giaTri('Tên cơ sở y tế')).toBe('—');
    expect(giaTri('Tên người phụ trách')).toBe('—');
  });

  it('`0229` chức danh người đại diện hiện đúng câu chữ đã lưu (khối ĐKKD, `0325`); chưa khai thì dấu gạch', async () => {
    dangNhapLa(TDV_ID, 'TDV');
    chanMang({ ...KHACH, dkkd: { ...KHACH.dkkd, chucDanh: 'Chủ hộ kinh doanh' } });
    mo();
    await waitFor(() => expect(document.querySelector('.khoi-dkkd')).not.toBeNull());
    expect(giaTri('Chức danh người đại diện')).toBe('Chủ hộ kinh doanh');

    cleanup();
    dangNhapLa(TDV_ID, 'TDV');
    chanMang();
    mo();
    await waitFor(() => expect(document.querySelector('.khoi-dkkd')).not.toBeNull());
    expect(giaTri('Chức danh người đại diện')).toBe('—');
  });

  it('`0298` ô ĐỊA CHỈ GIAO HÀNG rời khối — kể cả khi dữ liệu cũ còn mảng', async () => {
    /*
     * ĐẢO ca `0175` (*"chỉ hiện khi có"*). Địa chỉ giao hàng thành THÔNG TIN GIAO HÀNG có duyệt, có
     * mục riêng; một máy chủ cũ còn trả mảng thì khối này cũng không được bày lại nó.
     */
    dangNhapLa(TDV_ID, 'TDV');
    chanMang({ ...KHACH, deliveryAddresses: ['Kho A - so 1', 'Kho B - so 2'] });
    mo();

    await waitFor(() => expect(document.querySelector('dl.the-so')).not.toBeNull());
    expect(nhanTrongKhoi()).not.toContain('Địa chỉ giao hàng');
    expect(document.querySelector('dl.the-so')!.textContent ?? '').not.toContain('Kho A - so 1');
  });

  it('KHÔNG còn ô địa chỉ nào trong khối', async () => {
    /*
     * Ca riêng chứ không dựa vào ca trên, và nó bắt một cách hỏng khác hẳn: ai
     * đó thêm lại địa chỉ dưới một cái NHÃN KHÁC — *Địa chỉ*, *Trụ sở*, *Nơi
     * nhận hàng* — thì ca trên đỏ vì độ dài mảng, còn ca này nói ra vì sao.
     *
     * Hỏi cả GIÁ TRỊ chứ không chỉ nhãn: một ô nhãn *Trụ sở* mang chính chuỗi
     * địa chỉ vẫn là đưa địa chỉ trở lại khối.
     */
    dangNhapLa(TDV_ID, 'TDV');
    chanMang();
    mo();

    await waitFor(() => expect(document.querySelector('dl.the-so')).not.toBeNull());
    const khoi = document.querySelector('dl.the-so')!.textContent ?? '';
    /*
     * `0175` ĐẢO MỘT NỬA ca này: hai ô địa chỉ đăng ký quay lại khối, nên phép
     * cấm *"không có chữ địa chỉ nào"* thôi đúng. Cái còn lại — và là cái ca này
     * sinh ra để canh — là **chuỗi địa chỉ GỘP không được quay lại**: nó vẫn ở
     * thẻ danh sách, và in cả hai chỗ là in cùng một thứ hai lần.
     */
    expect(khoi).not.toContain(KHACH.registeredAddress);
    // Và không ô nào mang nhãn *Địa chỉ đăng ký* trần: hai ô mới có tên riêng.
    expect(nhanTrongKhoi()).not.toContain('Địa chỉ đăng ký');
  });

  it('`0325` thẻ danh sách: tên hiển thị (hai dòng, đủ chữ ở title) và dòng phụ *Tỉnh · MST*; ô tìm vẫn khai địa chỉ', async () => {
    /*
     * Ca này canh `0153`/`0154` (*"thẻ danh sách giữ địa chỉ để phân biệt hai khách trùng tên"*). `0325` thay dòng
     * địa chỉ bằng *Tỉnh · MST* (mockup duyệt 03/12): hai điểm bán của cùng một pháp nhân trùng tên HKD và trùng địa
     * chỉ ĐKKD, nên địa chỉ thôi phân biệt được gì — tên hiển thị (mang tên cơ sở y tế và người phụ trách) cộng tỉnh
     * mới phân biệt. Ô tìm vẫn tìm theo số nhà của ĐKKD (`dieuKienTuKhoa`), nên câu hướng dẫn của nó vẫn đúng.
     */
    const ma = (await import('node:fs')).readFileSync('apps/web/src/pages/KhachHang.tsx', 'utf8');
    expect(ma).toContain('<strong className="cat-hai-dong" title={k.tenHienThi}>');
    expect(ma).toContain("{k.province || '—'} · MST {k.maSoThue ?? '—'}");
    expect(ma).not.toContain('{k.registeredAddresses[0]');
    expect(ma).toContain('Tìm theo tên, địa chỉ hoặc mã số thuế');
  });
});

describe('`0301` mục Thông tin giao hàng trên trang khách hàng', () => {
  it('đứng GIỮA khối thông tin khách hàng và *CSBH đang áp dụng* (chốt 15/11)', async () => {
    dangNhapLa(TDV_ID, 'TDV');
    chanMang();
    mo();
    await waitFor(() => expect(document.getElementById('giao-hang')).not.toBeNull());
    const khoi = document.querySelector('dl.the-so')!;
    const gh = document.getElementById('giao-hang')!;
    const csbh = [...document.querySelectorAll('h2')].find((h) => h.textContent === 'CSBH đang áp dụng')!;
    const sau = (a: Node, b: Node) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(sau(khoi, gh)).toBe(true);
    expect(sau(gh, csbh)).toBe(true);
  });

  it('hộp *Sửa khách hàng* KHÔNG còn ô địa chỉ giao hàng (`0298`)', async () => {
    const ma = (await import('node:fs')).readFileSync('apps/web/src/components/SuaKhachHang.tsx', 'utf8');
    expect(ma).not.toMatch(/id="kh-dc-gh"/);
    // Kiểu DTO còn trường `deliveryAddresses` (máy chủ vẫn trả, rỗng) — thứ phải mất là Ô và lượt GỬI.
    expect(ma).not.toMatch(/<NhomDiaChi/);
    expect(ma).not.toMatch(/deliveryAddresses: sach\(/);
  });
});

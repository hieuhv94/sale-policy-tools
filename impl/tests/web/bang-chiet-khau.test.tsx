/**
 * @vitest-environment jsdom
 *
 * 0023 — bảng Quy định chiết khấu: cột **Id**, bỏ **Độ cụ thể**, và ô tìm kiếm.
 *
 * Ba thay đổi này là một chuỗi, không phải ba việc rời: cột *Độ cụ thể* từng là
 * câu trả lời cho "vì sao hồ sơ này lấy ngưỡng 25% chứ không 30%", nhưng nó bắt
 * người đọc tự học luật trọng số. Câu trả lời mới là **mã quy định** — hồ sơ mang
 * mã ở cột QĐCK, dán vào ô tìm ở đây là ra thẳng dòng cần xem. Bỏ cột cũ mà
 * quên một trong hai mảnh kia là bỏ đi một câu trả lời và không đưa lại gì.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chonMuc, docMuc } from './chon-co-go.js';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TheChietKhau } from '@csbh/web/chiet-khau-ui';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const QUY_DINH = [
  {
    id: 'id-sua-l1',
    isActive: true,
    code: 'CK-SUA-L1',
    productGroupCode: 'SUA',
    customerTypes: [1],
    effectiveFrom: '2026-01-01',
    thresholdRate2: 2500,
    specificity: 3,
  },
  {
    id: 'id-bot-chung',
    isActive: true,
    code: 'CK-BOT-CHUNG',
    productGroupCode: 'BOT',
    customerTypes: null,
    effectiveFrom: '2026-01-01',
    thresholdRate2: 3000,
    specificity: 2,
  },
];

const phanHoi = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });

/** Mọi đường đã gọi, theo thứ tự — dùng để khẳng định ĐIỀU KIỆN LỌC gửi lên. */
let daGoi: string[] = [];

/** Phản hồi của `GET /discount-rules/:code/history` (`0289`) — ca nào cần thì đặt. */
let lichSu: unknown = [];

const chanFetch = (loc?: (d: string) => unknown) =>
  vi.stubGlobal(
    'fetch',
    vi.fn((duong: unknown) => {
      const d = String(duong);
      // `0289` — lịch sử là MỘT MẢNG, khác hình dạng với danh sách `{ items, total }`.
      if (d.includes('/history')) {
        daGoi.push(d);
        return Promise.resolve(phanHoi(lichSu));
      }
      if (d.includes('/discount-rules')) {
        daGoi.push(d);
        const items = (loc?.(d) as typeof QUY_DINH | undefined) ?? QUY_DINH;
        // `total` là thật, không phải `items.length`: từ `0049` máy chủ cắt trang
        // nên hai con số khác nhau, và thanh phân trang đọc `total`.
        return Promise.resolve(phanHoi({ items, total: items.length }));
      }
      return Promise.resolve(phanHoi({}));
    }),
  );

const NHOM = [
  { id: 'n1', code: 'SUA', name: 'Sữa nước' },
  { id: 'n2', code: 'BOT', name: 'Bột dinh dưỡng' },
];

const bay = async (loc?: (d: string) => unknown) => {
  daGoi = [];
  lichSu = [];
  chanFetch(loc);
  render(<TheChietKhau nhom={NHOM} />);
  return waitFor(() => screen.getByRole('table'));
};

describe('0023 cột Id thay cho Độ cụ thể', () => {
  it('có cột Id, và nó mang mã đầy đủ của quy định', async () => {
    const bang = await bay();
    expect(within(bang).getByText('Id')).toBeDefined();
    // Mã hiện NGUYÊN VẸN: nó dùng để chép, cắt bớt là cắt luôn công dụng.
    expect(within(bang).getByText('CK-SUA-L1')).toBeDefined();
  });

  it('KHÔNG còn cột Độ cụ thể', async () => {
    const bang = await bay();
    expect(within(bang).queryByText('Độ cụ thể')).toBeNull();
    // Và con số của nó cũng không lọt ra chỗ nào khác trong bảng.
    expect(within(bang).queryByText('3')).toBeNull();
  });

  it('vẫn còn đủ ba cột nội dung còn lại', async () => {
    const bang = await bay();
    const tieuDe = within(bang)
      .getAllByRole('columnheader')
      .map((t) => t.textContent);
    expect(tieuDe).toEqual(['Id', 'Áp dụng cho', 'Ngưỡng', 'Hiệu lực', 'Trạng thái', 'Thao tác']);
  });

  it('chế độ chỉ xem có cột Thao tác (chỉ nút Xem, `0293`) và vẫn có Id', async () => {
    chanFetch();
    render(<TheChietKhau nhom={[]} chiXem />);
    const bang = await waitFor(() => screen.getByRole('table'));
    const tieuDe = within(bang)
      .getAllByRole('columnheader')
      .map((t) => t.textContent);
    expect(tieuDe).toEqual(['Id', 'Áp dụng cho', 'Ngưỡng', 'Hiệu lực', 'Trạng thái', 'Thao tác']);
  });
});

/**
 * `0049` — hai Ô CHỌN thay cho ô gõ tự do.
 *
 * Ô tìm chữ cũ khớp trên bốn thứ, trong đó hai thứ là chuỗi do chính màn hình
 * dựng ra: câu mô tả phạm vi, và con số phần trăm đang hiển thị. Không đưa xuống
 * máy chủ được — mà giữ ở màn hình thì nó chỉ tìm trong 200 dòng đầu, trái
 * muc 11.3. Khách hàng chốt đổi sang hai ô chọn, và cả hai là cột thật.
 */
describe('`0049` lọc bằng hai ô chọn, không còn ô gõ tự do', () => {
  const oNhom = () => screen.getByLabelText(/Nhóm sản phẩm/);
  const oLoai = () => screen.getByLabelText(/Loại khách hàng/);

  it('`0293` có MỘT ô tìm chữ, và nó tìm theo MÃ (Id) — đảo câu "không còn ô tìm" của `0049`', async () => {
    await bay();
    const o = screen.getAllByRole('searchbox');
    expect(o).toHaveLength(1);
    expect(screen.getByLabelText('Tìm theo mã quy định (Id)')).toBe(o[0]);
  });

  it('có đủ hai ô chọn, mỗi ô mở đầu bằng lựa chọn "mọi"', async () => {
    await bay();
    // Lựa chọn đầu KHÔNG lọc gì. Thiếu nó thì người dùng chọn xong không có
    // đường quay lại xem toàn bộ, ngoài việc tải lại trang.
    expect((await docMuc(userEvent.setup(), oNhom())).some((m) => m.gia === '' && /Mọi nhóm/.test(m.nhan))).toBe(true);
    expect(within(oLoai()).getByRole('option', { name: /Mọi loại/ })).toBeDefined();
  });

  it('ô nhóm liệt kê đúng các nhóm được truyền vào', async () => {
    await bay();
    const ds = (await docMuc(userEvent.setup(), oNhom())).map((m) => m.nhan).join('|');
    expect(ds).toMatch(/Sữa nước/);
    expect(ds).toMatch(/Bột dinh dưỡng/);
  });

  it('chọn một nhóm thì gửi `groupCode` LÊN MÁY CHỦ', async () => {
    const nguoi = userEvent.setup();
    await bay();
    await chonMuc(nguoi, oNhom(), 'SUA');
    // Đây là cả điểm của `0049`: điều kiện lọc đi lên máy chủ, không chạy trên
    // 200 dòng đã tải. Khẳng định trên ĐƯỜNG GỌI chứ không trên bảng — bảng chỉ
    // vẽ lại thứ máy chủ trả về, nên nó không chứng minh được phép lọc ở đâu.
    await waitFor(() => expect(daGoi.at(-1)).toContain('groupCode=SUA'), { timeout: 3000 });
  });

  it('chọn loại khách thì gửi `customerType`', async () => {
    const nguoi = userEvent.setup();
    await bay();
    await nguoi.selectOptions(oLoai(), '2');
    await waitFor(() => expect(daGoi.at(-1)).toContain('customerType=2'), { timeout: 3000 });
  });

  it('hai ô chọn kết hợp trong CÙNG một lời gọi', async () => {
    const nguoi = userEvent.setup();
    await bay();
    await chonMuc(nguoi, oNhom(), 'BOT');
    await nguoi.selectOptions(oLoai(), '3');
    await waitFor(() => {
      expect(daGoi.at(-1)).toContain('groupCode=BOT');
      expect(daGoi.at(-1)).toContain('customerType=3');
    }, { timeout: 3000 });
  });

  it('mở lại về "mọi" thì bỏ hẳn điều kiện, không gửi chuỗi rỗng', async () => {
    const nguoi = userEvent.setup();
    await bay();
    await chonMuc(nguoi, oNhom(), 'SUA');
    await waitFor(() => expect(daGoi.at(-1)).toContain('groupCode=SUA'), { timeout: 3000 });
    await chonMuc(nguoi, oNhom(), '');
    // `groupCode=` rỗng cũng bị máy chủ bỏ qua, nhưng gửi nó lên là để lại một
    // đường gọi đọc như thể có điều kiện lọc — và đó là thứ người sau đi tìm khi
    // gỡ lỗi "vì sao danh sách không đổi".
    await waitFor(() => expect(daGoi.at(-1)).not.toContain('groupCode'), { timeout: 3000 });
  });

  it('đang lọc thì nói rõ danh sách VẪN GỒM quy định chung', async () => {
    const nguoi = userEvent.setup();
    await bay();
    await chonMuc(nguoi, oNhom(), 'SUA');
    // Không nói ra thì người dùng thấy một dòng "mọi nhóm sản phẩm" nằm trong
    // kết quả lọc theo nhóm SUA và tưởng bộ lọc hỏng.
    await waitFor(() => expect(document.body.textContent).toContain('vẫn áp cho lựa chọn này'), {
      timeout: 3000,
    });
  });

  it('không dòng nào khớp thì nói KHÔNG KHỚP, không bày lại cả bảng', async () => {
    const nguoi = userEvent.setup();
    await bay((d) => (d.includes('groupCode=SUA') ? [] : QUY_DINH));
    await chonMuc(nguoi, oNhom(), 'SUA');
    await waitFor(() => {
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.getByText(/Không có quy định nào khớp/)).toBeDefined();
    }, { timeout: 3000 });
  });

  it('chưa lọc gì mà bảng rỗng thì nói CHƯA CÓ, không nói KHÔNG KHỚP', async () => {
    // Hai câu cho hai tình huống khác hẳn nhau: "danh mục còn trống" bảo người
    // quản trị đi tạo quy định, "không khớp" bảo họ nới bộ lọc.
    chanFetch(() => []);
    render(<TheChietKhau nhom={NHOM} />);
    await waitFor(() => expect(screen.getByText(/Chưa có quy định chiết khấu nào/)).toBeDefined());
  });
});

/**
 * 0028 — cột Hiệu lực chỉ còn NGÀY, và hộp thoại sửa có ô ngày.
 */
describe('0028 cột Hiệu lực', () => {
  it('KHÔNG còn chữ "vô thời hạn" trong bảng', async () => {
    // Chữ ấy lặp y nguyên ở mọi dòng nên nó không phân biệt dòng nào với dòng
    // nào — đó là một luật của cả bảng, không phải dữ liệu của một dòng.
    const bang = await bay();
    expect(bang.textContent).not.toContain('vô thời hạn');
  });

  it('luật vô thời hạn vẫn được nói, ĐÚNG MỘT LẦN, ngoài bảng', async () => {
    await bay();
    expect(screen.getAllByText(/vô thời hạn/)).toHaveLength(1);
  });

  it('ô Hiệu lực vẫn hiện ngày bắt đầu', async () => {
    const bang = await bay();
    expect(within(bang).getAllByText('01/01/2026').length).toBeGreaterThan(0);
  });
});

describe('`0279`/`0280` sửa nhóm sản phẩm và TẬP loại khách hàng', () => {
  const moSua = async () => {
    const nguoi = userEvent.setup();
    await bay();
    await nguoi.click(screen.getAllByRole('button', { name: 'Sửa' })[0] as HTMLElement);
    await waitFor(() => screen.getByLabelText(/Hiệu lực từ/));
    return nguoi;
  };
  const trongHop = () => within(screen.getByRole('dialog'));
  const nhomLoai = () => trongHop().getByRole('group', { name: 'Loại khách hàng' });
  const than = () => {
    const goi = (globalThis.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.find(
      (c) => (c[1] as { method?: string } | undefined)?.method === 'PATCH',
    );
    return goi ? (JSON.parse(String((goi[1] as { body: string }).body)) as Record<string, unknown>) : null;
  };

  it('hộp sửa: nhóm là ô chọn có gõ, loại khách là BA ô tích, mã SỬA ĐƯỢC (0289)', async () => {
    await moSua();
    expect(trongHop().getByLabelText('Nhóm sản phẩm').getAttribute('role')).toBe('combobox');
    expect(within(nhomLoai()).getAllByRole('checkbox')).toHaveLength(3);
    // `0289` đảo câu cũ: mã giờ chỉ là tên, có ô nhập, đặt sẵn mã hiện tại.
    expect((trongHop().getByLabelText(/Mã quy định/) as HTMLInputElement).value).toBe('CK-SUA-L1');
  });

  it('mở ra ĐÚNG tập đang có: quy định đầu mang loại 1 thì chỉ ô loại 1 được tích', async () => {
    await moSua();
    const o = within(nhomLoai()).getAllByRole('checkbox') as HTMLInputElement[];
    expect(o.map((x) => x.checked)).toEqual([true, false, false]);
  });

  it('tích thêm loại 3 rồi Lưu: thân PATCH mang MẢNG [1,3] và cả hai khoá phạm vi', async () => {
    const nguoi = await moSua();
    await nguoi.click(within(nhomLoai()).getAllByRole('checkbox')[2]!);
    await nguoi.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(than()).not.toBeNull(), { timeout: 3000 });
    const t = than()!;
    expect(t['customerTypes']).toEqual([1, 3]);
    expect(t).toHaveProperty('productGroupCode');
  });

  it('bỏ tích hết gửi mảng RỖNG, không bỏ khoá — vắng khoá nghĩa là giữ nguyên', async () => {
    const nguoi = await moSua();
    await nguoi.click(within(nhomLoai()).getAllByRole('checkbox')[0]!);
    expect(trongHop().getByText(/Không tích loại nào nghĩa là mọi loại/)).toBeDefined();
    await nguoi.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(than()).not.toBeNull(), { timeout: 3000 });
    expect(than()!['customerTypes']).toEqual([]);
  });
});

describe('`0280` hộp Thêm quy định: tích nhiều loại khách hàng', () => {
  const moThem = async () => {
    const nguoi = userEvent.setup();
    await bay();
    await nguoi.click(screen.getByRole('button', { name: /Thêm quy định/ }));
    return nguoi;
  };
  const trongHop = () => within(screen.getByRole('dialog'));
  const ticks = () => within(trongHop().getByRole('group', { name: 'Loại khách hàng' }));
  const thanPost = () => {
    const goi = (globalThis.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.find(
      (c) => (c[1] as { method?: string } | undefined)?.method === 'POST',
    );
    return goi ? (JSON.parse(String((goi[1] as { body: string }).body)) as Record<string, unknown>) : null;
  };
  const dienVaGui = async (nguoi: ReturnType<typeof userEvent.setup>) => {
    await nguoi.type(trongHop().getByLabelText(/Mã quy định/), 'CK-MOI');
    await nguoi.type(trongHop().getByLabelText(/Ngưỡng chiết khấu/), '20');
    await nguoi.click(trongHop().getByRole('button', { name: 'Tạo' }));
    await waitFor(() => expect(thanPost()).not.toBeNull(), { timeout: 3000 });
  };

  it('mở ra KHÔNG tích loại nào và câu dưới nói đó là mọi loại', async () => {
    await moThem();
    expect((ticks().getAllByRole('checkbox') as HTMLInputElement[]).map((x) => x.checked)).toEqual([false, false, false]);
    expect(trongHop().getByText(/mọi loại khách/)).toBeDefined();
  });

  it('tích loại 1 và 3: thân POST mang `customerTypes: [1, 3]` — MỘT yêu cầu, không phải hai', async () => {
    const nguoi = await moThem();
    await nguoi.click(ticks().getAllByRole('checkbox')[0]!);
    await nguoi.click(ticks().getAllByRole('checkbox')[2]!);
    expect(trongHop().getByText(/khách loại 1 và 3/)).toBeDefined();
    await dienVaGui(nguoi);
    expect(thanPost()!['customerTypes']).toEqual([1, 3]);
    const soPost = (globalThis.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.filter(
      (c) => (c[1] as { method?: string } | undefined)?.method === 'POST',
    );
    expect(soPost).toHaveLength(1);
  });

  it('tích rồi bỏ tích: thứ tự bấm không quyết định thứ tự gửi', async () => {
    const nguoi = await moThem();
    await nguoi.click(ticks().getAllByRole('checkbox')[2]!);
    await nguoi.click(ticks().getAllByRole('checkbox')[0]!);
    await dienVaGui(nguoi);
    expect(thanPost()!['customerTypes']).toEqual([1, 3]);
  });

  it('tích đủ ba loại: câu dưới nhắc đó cũng là mọi loại', async () => {
    const nguoi = await moThem();
    for (const c of ticks().getAllByRole('checkbox')) await nguoi.click(c);
    expect(trongHop().getByText(/Tích đủ cả ba loại cũng là mọi loại/)).toBeDefined();
  });

  it('bảng đọc một quy định nhiều loại thành MỘT câu', async () => {
    await bay(() => [{ ...QUY_DINH[0]!, customerTypes: [1, 3] }]);
    expect(document.body.textContent).toContain('khách loại 1 và 3');
  });
});

describe('0028 sửa được ngày hiệu lực', () => {
  const moSua = async () => {
    const nguoi = userEvent.setup();
    await bay();
    await nguoi.click(screen.getAllByRole('button', { name: 'Sửa' })[0] as HTMLElement);
    return nguoi;
  };

  it('hộp thoại sửa có ô Hiệu lực từ, đặt sẵn ngày hiện tại của dòng', async () => {
    await moSua();
    const o = (await waitFor(() => screen.getByLabelText(/Hiệu lực từ/))) as HTMLInputElement;
    // `0208` — ô CHỮ `dd/mm/yyyy`, không phải ô ngày của trình duyệt. Giá trị
    // vào ra vẫn là chuỗi ISO; thứ đổi là lối viết trên màn hình.
    expect(o.type).toBe('text');
    expect(o.value).toBe('01/01/2026');
  });

  it('gửi lên CẢ ngưỡng lẫn ngày, không chỉ ngưỡng', async () => {
    const nguoi = await moSua();
    const o = (await waitFor(() => screen.getByLabelText(/Hiệu lực từ/))) as HTMLInputElement;
    await nguoi.clear(o);
    await nguoi.type(o, '01062027');
    await nguoi.click(screen.getByRole('button', { name: 'Lưu' }));

    await waitFor(() => {
      const goi = (globalThis.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.find(
        (c) => (c[1] as { method?: string } | undefined)?.method === 'PATCH',
      );
      expect(goi).toBeDefined();
      const than = JSON.parse(String((goi![1] as { body: string }).body)) as Record<string, unknown>;
      expect(than['effectiveFrom']).toBe('2027-06-01');
      expect(than['thresholdRate2']).toBe(2500);
    }, { timeout: 3000 });
  });

  it('xoá trắng ô ngày thì nút Lưu tắt — cột này KHÔNG cho rỗng', async () => {
    const nguoi = await moSua();
    const o = (await waitFor(() => screen.getByLabelText(/Hiệu lực từ/))) as HTMLInputElement;
    await nguoi.clear(o);
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Lưu' }) as HTMLButtonElement).disabled).toBe(true),
    );
  });
});

/**
 * `0208` — NGÀY MẶC ĐỊNH của hộp thoại *Thêm quy định* theo giờ VIỆT NAM.
 *
 * Bản cũ lấy `new Date().toISOString().slice(0, 10)`, tức ngày theo giờ UTC —
 * nên **từ 00:00 tới 07:00 giờ Việt Nam nó điền sẵn NGÀY HÔM QUA**, và không có
 * gì đỏ vì hôm qua cũng là một ngày hợp lệ.
 */
describe('`0208` ngày mặc định khi thêm quy định', () => {
  afterEach(() => vi.useRealTimers());

  it('điền HÔM NAY theo giờ Việt Nam, kể cả lúc UTC còn là hôm qua', async () => {
    /*
     * 18:00 UTC ngày 19/09 = 01:00 sáng ngày 20/09 giờ Việt Nam. Đây đúng là
     * khung giờ hai lịch lệch nhau, và là khung giờ duy nhất phân biệt được bản
     * đúng với bản cũ — mọi mốc khác cho cùng một kết quả ở cả hai bản.
     */
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-09-19T18:00:00.000Z'));

    const nguoi = userEvent.setup();
    await bay();
    await nguoi.click(screen.getByRole('button', { name: 'Thêm quy định' }));

    const o = (await waitFor(() => screen.getByLabelText(/Hiệu lực từ/))) as HTMLInputElement;
    expect(o.value).toBe('20/09/2026');
  });
});

/**
 * `0289` — quy định KHÔNG xoá được, chỉ vô hiệu hoá và mở lại; mã sửa được; có lịch sử.
 *
 * Cả ba là một câu chuyện: hồ sơ đã đóng băng giữ CHỮ mã của quy định, nên quy định không được
 * biến mất; mã đổi được vì khoá thật là `id` ở máy chủ; và lịch sử cho người đọc biết mã trên hồ
 * sơ cũ từng là của dòng nào.
 */
describe('`0289` vô hiệu hoá thay cho xoá', () => {
  const TAT = [
    ...QUY_DINH,
    {
      id: 'id-da-tat',
      isActive: false,
      code: 'CK-DA-TAT',
      productGroupCode: null,
      customerTypes: null,
      effectiveFrom: '2025-01-01',
      thresholdRate2: 1000,
      specificity: 0,
    },
  ];
  const trongHop = () => within(screen.getByRole('dialog'));
  const goiCuaNut = (duoi: string) =>
    (globalThis.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.find(
      (c) => String(c[0]).endsWith(duoi) && (c[1] as { method?: string } | undefined)?.method === 'POST',
    );
  const dongCua = (ma: string) => screen.getByText(ma).closest('tr') as HTMLElement;

  it('KHÔNG còn nút Xoá nào, ở bất kỳ dòng nào', async () => {
    await bay(() => TAT);
    expect(screen.queryByRole('button', { name: /^Xoá/ })).toBeNull();
  });

  it('dòng đang áp dụng có Vô hiệu hoá, dòng đã tắt có Mở lại — không dòng nào có cả hai', async () => {
    await bay(() => TAT);
    const bat = within(dongCua('CK-SUA-L1'));
    expect(bat.getByRole('button', { name: 'Vô hiệu hoá' })).toBeDefined();
    expect(bat.queryByRole('button', { name: 'Mở lại' })).toBeNull();
    const tat = within(dongCua('CK-DA-TAT'));
    expect(tat.getByRole('button', { name: 'Mở lại' })).toBeDefined();
    expect(tat.queryByRole('button', { name: 'Vô hiệu hoá' })).toBeNull();
    // Dòng đã tắt vẫn SỬA được (đổi tên, đổi ngưỡng trước khi mở lại).
    expect(tat.getByRole('button', { name: 'Sửa' })).toBeDefined();
  });

  it('cột Trạng thái nói đúng từng dòng bằng nhãn dùng chung với sản phẩm', async () => {
    await bay(() => TAT);
    expect(within(dongCua('CK-SUA-L1')).getByText('Đang áp dụng')).toBeDefined();
    expect(within(dongCua('CK-DA-TAT')).getByText('Đã vô hiệu hoá')).toBeDefined();
  });

  it('dòng đã tắt mang lớp làm mờ, dòng đang áp dụng thì không', async () => {
    await bay(() => TAT);
    expect(dongCua('CK-DA-TAT').className).toContain('dong-quy-dinh-tat');
    expect(dongCua('CK-SUA-L1').className).not.toContain('dong-quy-dinh-tat');
  });

  it('Vô hiệu hoá đòi GÕ LẠI MÃ: chưa gõ thì nút xác nhận tắt, gõ sai vẫn tắt, gõ đúng mới gọi', async () => {
    const nguoi = userEvent.setup();
    await bay(() => TAT);
    await nguoi.click(within(dongCua('CK-SUA-L1')).getByRole('button', { name: 'Vô hiệu hoá' }));
    const xacNhan = trongHop().getByRole('button', { name: 'Vô hiệu hoá quy định' }) as HTMLButtonElement;
    expect(xacNhan.disabled).toBe(true);
    const o = trongHop().getByLabelText(/Gõ lại để xác nhận/);
    await nguoi.type(o, 'CK-SAI');
    expect(xacNhan.disabled).toBe(true);
    await nguoi.clear(o);
    await nguoi.type(o, 'CK-SUA-L1');
    expect(xacNhan.disabled).toBe(false);
    expect(goiCuaNut('/deactivate')).toBeUndefined();
    await nguoi.click(xacNhan);
    await waitFor(() => expect(goiCuaNut('/deactivate')).toBeDefined(), { timeout: 3000 });
    const goi = goiCuaNut('/deactivate')!;
    expect(String(goi[0])).toBe('/api/catalog/discount-rules/CK-SUA-L1/deactivate');
    expect(JSON.parse(String((goi[1] as { body: string }).body))).toEqual({ confirm: 'CK-SUA-L1' });
  });

  it('hộp xác nhận nói hồ sơ đã lập KHÔNG đổi và mở lại được — không còn chữ "biến mất"', async () => {
    const nguoi = userEvent.setup();
    await bay(() => TAT);
    await nguoi.click(within(dongCua('CK-SUA-L1')).getByRole('button', { name: 'Vô hiệu hoá' }));
    expect(trongHop().getByText(/Hồ sơ đã lập/)).toBeDefined();
    expect(trongHop().getByText(/Mở lại được/)).toBeDefined();
    expect(trongHop().queryByText(/biến mất/)).toBeNull();
  });

  it('Mở lại gọi ngay, KHÔNG hỏi, KHÔNG gửi mã xác nhận', async () => {
    const nguoi = userEvent.setup();
    await bay(() => TAT);
    await nguoi.click(within(dongCua('CK-DA-TAT')).getByRole('button', { name: 'Mở lại' }));
    await waitFor(() => expect(goiCuaNut('/reactivate')).toBeDefined(), { timeout: 3000 });
    expect(screen.queryByRole('dialog')).toBeNull();
    const goi = goiCuaNut('/reactivate')!;
    expect(String(goi[0])).toBe('/api/catalog/discount-rules/CK-DA-TAT/reactivate');
    expect((goi[1] as { body?: string }).body).toBeUndefined();
  });

  it('mã có ký tự đặc biệt được mã hoá trong đường dẫn', async () => {
    const nguoi = userEvent.setup();
    await bay(() => [{ ...TAT[2], code: 'CK/SỮA 1' }]);
    await nguoi.click(screen.getByRole('button', { name: 'Mở lại' }));
    await waitFor(() => expect(goiCuaNut('/reactivate')).toBeDefined(), { timeout: 3000 });
    expect(String(goiCuaNut('/reactivate')![0])).toContain(encodeURIComponent('CK/SỮA 1'));
  });

  it('chế độ chỉ xem: thấy trạng thái nhưng KHÔNG có nút Vô hiệu hoá / Mở lại nào', async () => {
    chanFetch(() => TAT);
    render(<TheChietKhau nhom={[]} chiXem />);
    await waitFor(() => screen.getByRole('table'));
    expect(screen.queryByRole('button', { name: /Vô hiệu hoá|Mở lại|Sửa/ })).toBeNull();
    // Chữ ấy còn nằm trong ô lọc Trạng thái ngay trên bảng — tìm trong BẢNG.
    expect(within(screen.getByRole('table')).getByText('Đã vô hiệu hoá')).toBeDefined();
  });

  it('ô lọc Trạng thái gửi `status` lên máy chủ; "Tất cả" thì không gửi gì', async () => {
    const nguoi = userEvent.setup();
    await bay(() => TAT);
    expect(daGoi.every((d) => !d.includes('status='))).toBe(true);
    await nguoi.selectOptions(screen.getByLabelText('Trạng thái'), 'inactive');
    await waitFor(() => expect(daGoi.some((d) => d.includes('status=inactive'))).toBe(true), { timeout: 3000 });
    await nguoi.selectOptions(screen.getByLabelText('Trạng thái'), 'active');
    await waitFor(() => expect(daGoi.some((d) => d.includes('status=active'))).toBe(true), { timeout: 3000 });
  });

  it('chỉ có bộ lọc trạng thái mà không dòng nào khớp thì nói KHÔNG KHỚP, không nói CHƯA CÓ', async () => {
    const nguoi = userEvent.setup();
    await bay((d) => (d.includes('status=inactive') ? [] : TAT));
    await nguoi.selectOptions(screen.getByLabelText('Trạng thái'), 'inactive');
    await waitFor(() => expect(screen.getByText(/Không có quy định nào khớp/)).toBeDefined(), { timeout: 3000 });
  });
});

describe('`0289` đổi mã quy định', () => {
  const trongHop = () => within(screen.getByRole('dialog'));
  const thanPatch = () => {
    const goi = (globalThis.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.find(
      (c) => (c[1] as { method?: string } | undefined)?.method === 'PATCH',
    );
    return goi
      ? { url: String(goi[0]), body: JSON.parse(String((goi[1] as { body: string }).body)) as Record<string, unknown> }
      : null;
  };
  const moSua = async () => {
    const nguoi = userEvent.setup();
    await bay();
    await nguoi.click(screen.getAllByRole('button', { name: 'Sửa' })[0] as HTMLElement);
    await waitFor(() => screen.getByLabelText(/Hiệu lực từ/));
    return nguoi;
  };

  it('gõ mã mới rồi Lưu: URL vẫn là mã CŨ, thân mang mã MỚI', async () => {
    const nguoi = await moSua();
    const o = trongHop().getByLabelText(/Mã quy định/);
    await nguoi.clear(o);
    await nguoi.type(o, 'CK-TEN-MOI');
    await nguoi.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(thanPatch()).not.toBeNull(), { timeout: 3000 });
    expect(thanPatch()!.url).toBe('/api/catalog/discount-rules/CK-SUA-L1');
    expect(thanPatch()!.body['code']).toBe('CK-TEN-MOI');
  });

  it('không đổi mã: vẫn gửi mã hiện tại — máy chủ thấy không đổi gì', async () => {
    const nguoi = await moSua();
    await nguoi.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(thanPatch()).not.toBeNull(), { timeout: 3000 });
    expect(thanPatch()!.body['code']).toBe('CK-SUA-L1');
  });

  it('khoảng trắng hai đầu bị cắt trước khi gửi', async () => {
    const nguoi = await moSua();
    const o = trongHop().getByLabelText(/Mã quy định/);
    await nguoi.clear(o);
    await nguoi.type(o, '  CK-CAT  ');
    await nguoi.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(thanPatch()).not.toBeNull(), { timeout: 3000 });
    expect(thanPatch()!.body['code']).toBe('CK-CAT');
  });

  it('xoá trắng mã (hoặc chỉ gõ dấu cách) thì nút Lưu tắt — mã KHÔNG được rỗng', async () => {
    const nguoi = await moSua();
    const o = trongHop().getByLabelText(/Mã quy định/);
    const luu = screen.getByRole('button', { name: 'Lưu' }) as HTMLButtonElement;
    await nguoi.clear(o);
    expect(luu.disabled).toBe(true);
    await nguoi.type(o, '   ');
    expect(luu.disabled).toBe(true);
    await nguoi.type(o, 'X');
    expect(luu.disabled).toBe(false);
  });

  it('câu dưới ô nói mã chỉ là tên và hồ sơ đã lập vẫn ghi mã cũ', async () => {
    await moSua();
    expect(trongHop().getByText(/chỉ là/)).toBeDefined();
    expect(trongHop().getByText(/Hồ sơ đã lập vẫn ghi mã/)).toBeDefined();
    expect(trongHop().queryByText(/không sửa được/)).toBeNull();
  });

  it('hộp Thêm không còn nói mã "không sửa được sau khi tạo"', async () => {
    const nguoi = userEvent.setup();
    await bay();
    await nguoi.click(screen.getByRole('button', { name: /Thêm quy định/ }));
    expect(trongHop().queryByText(/không sửa được sau khi tạo/)).toBeNull();
    expect(trongHop().getByText(/sửa được sau khi tạo/)).toBeDefined();
  });
});

describe('`0289` lịch sử thay đổi trong hộp Sửa', () => {
  const trongHop = () => within(screen.getByRole('dialog'));
  const LS = [
    {
      stt: '3',
      action: 'VO_HIEU',
      changedAt: '2026-11-10T03:00:00Z',
      before: { code: 'CK-B', productGroupCode: 'SUA', customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 2500, isActive: true },
      after: { code: 'CK-B', productGroupCode: 'SUA', customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 2500, isActive: false },
    },
    {
      stt: '2',
      action: 'SUA',
      changedAt: '2026-11-09T03:00:00Z',
      before: { code: 'CK-A', productGroupCode: 'SUA', customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 2000, isActive: true },
      after: { code: 'CK-B', productGroupCode: 'SUA', customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 2500, isActive: true },
    },
    {
      stt: '1',
      action: 'TAO',
      changedAt: '2026-11-08T03:00:00Z',
      before: null,
      after: { code: 'CK-A', productGroupCode: null, customerTypes: null, effectiveFrom: '2026-01-01', thresholdRate2: 2000, isActive: true },
    },
  ];
  const moSua = async () => {
    const nguoi = userEvent.setup();
    await bay();
    lichSu = LS;
    await nguoi.click(screen.getAllByRole('button', { name: 'Sửa' })[0] as HTMLElement);
    await waitFor(() => screen.getByLabelText(/Hiệu lực từ/));
    return nguoi;
  };

  it('có mục Lịch sử thay đổi, gọi đúng đường `/history` của mã đang sửa', async () => {
    await moSua();
    await waitFor(() => expect(trongHop().getByRole('heading', { name: 'Lịch sử thay đổi' })).toBeDefined());
    expect(daGoi.some((d) => d.endsWith('/discount-rules/CK-SUA-L1/history'))).toBe(true);
  });

  it('bày đúng thứ tự máy chủ trả (mới nhất trước), mỗi dòng một hành động', async () => {
    await moSua();
    const vung = await waitFor(() => trongHop().getByRole('region', { name: 'Lịch sử thay đổi quy định' }));
    const hang = within(vung).getAllByRole('row').slice(1);
    expect(hang.map((h) => within(h).getAllByRole('cell')[1]!.textContent)).toEqual([
      'Vô hiệu hoá',
      'Sửa',
      'Tạo quy định',
    ]);
  });

  it('dòng Sửa nói những giá trị ĐÃ ĐỔI dưới dạng cũ → mới, không nhắc giá trị giữ nguyên', async () => {
    await moSua();
    const vung = await waitFor(() => trongHop().getByRole('region', { name: 'Lịch sử thay đổi quy định' }));
    expect(within(vung).getByText('Mã: CK-A → CK-B')).toBeDefined();
    expect(within(vung).getByText('Ngưỡng: 20,00% → 25,00%')).toBeDefined();
    expect(within(vung).queryByText(/Nhóm sản phẩm: SUA/)).toBeNull();
  });

  it('dòng Tạo liệt kê giá trị khởi đầu; dòng tắt/mở nói bằng một câu', async () => {
    await moSua();
    const vung = await waitFor(() => trongHop().getByRole('region', { name: 'Lịch sử thay đổi quy định' }));
    expect(within(vung).getByText('Nhóm sản phẩm: mọi nhóm')).toBeDefined();
    expect(within(vung).getByText('Ngừng dùng cho hồ sơ mới')).toBeDefined();
  });

  it('lịch sử rỗng thì nói CHƯA CÓ, không để khung trống', async () => {
    const nguoi = userEvent.setup();
    await bay();
    await nguoi.click(screen.getAllByRole('button', { name: 'Sửa' })[0] as HTMLElement);
    await waitFor(() => expect(trongHop().getByText('Chưa có thay đổi nào.')).toBeDefined());
  });

  it('phản hồi SAI HÌNH DẠNG chỉ làm khối lịch sử báo lỗi — hộp Sửa vẫn dùng được', async () => {
    const nguoi = userEvent.setup();
    await bay();
    lichSu = { items: [], total: 0 };
    await nguoi.click(screen.getAllByRole('button', { name: 'Sửa' })[0] as HTMLElement);
    await waitFor(() => screen.getByLabelText(/Hiệu lực từ/));
    // Hộp không sập: nút Lưu vẫn có mặt.
    expect(trongHop().getByRole('button', { name: 'Lưu' })).toBeDefined();
    await waitFor(() => expect(trongHop().queryByText('Chưa có thay đổi nào.')).toBeNull());
  });
});

/**
 * `0293` — ô tìm theo MÃ (Id) và nút Xem cho người không phải Quản trị.
 *
 * Ô tìm chạy ở MÁY CHỦ (như ô tìm sản phẩm, `0049`): màn hình chỉ gửi `?q=`. Nó khớp cả mã đã từng dùng
 * của quy định, nhưng phép khớp ấy nằm trong SQL — ở đây chỉ canh cái màn hình gửi đi và bày ra.
 */
describe('`0293` ô tìm theo mã quy định (Id)', () => {
  const oTim = () => screen.getByLabelText('Tìm theo mã quy định (Id)') as HTMLInputElement;
  const cuoi = () => daGoi[daGoi.length - 1] ?? '';

  it('KHÔNG gửi `q` khi ô trống — chuỗi rỗng không phải một điều kiện lọc', async () => {
    await bay();
    expect(daGoi.every((d) => !d.includes('q='))).toBe(true);
  });

  it('gõ chữ → gửi `?q=` đúng chữ đó, đã cắt khoảng trắng hai đầu', async () => {
    const nguoi = userEvent.setup();
    await bay();
    await nguoi.type(oTim(), '  ck-sua ');
    await waitFor(() => expect(daGoi.some((d) => d.includes('q=ck-sua'))).toBe(true), { timeout: 3000 });
    expect(daGoi.some((d) => /[?&]q=(%20|\+)/.test(d))).toBe(false);
  });

  it('gõ liền một chuỗi chỉ ra MỘT lượt gọi cho cả chuỗi (đợi gõ xong), không mỗi phím một lượt', async () => {
    const nguoi = userEvent.setup();
    await bay();
    const truoc = daGoi.length;
    await nguoi.type(oTim(), 'sua');
    await waitFor(() => expect(daGoi.some((d) => d.includes('q=sua'))).toBe(true), { timeout: 3000 });
    const moi = daGoi.slice(truoc).filter((d) => d.includes('q='));
    expect(moi.every((d) => d.includes('q=sua'))).toBe(true);
  });

  it('kết hợp được với ba ô lọc: `q` cùng `status` trong một lượt gọi', async () => {
    const nguoi = userEvent.setup();
    await bay();
    await nguoi.selectOptions(screen.getByLabelText('Trạng thái'), 'inactive');
    await nguoi.type(oTim(), 'cu');
    await waitFor(() => expect(cuoi()).toMatch(/q=cu/), { timeout: 3000 });
    expect(cuoi()).toContain('status=inactive');
  });

  it('có chữ tìm thì hiện "n quy định khớp"; xoá hết chữ thì thôi hiện và bỏ `q`', async () => {
    const nguoi = userEvent.setup();
    await bay();
    expect(screen.queryByText(/quy định khớp/)).toBeNull();
    await nguoi.type(oTim(), 'sua');
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/quy định khớp/), { timeout: 3000 });
    await nguoi.clear(oTim());
    await waitFor(() => expect(screen.queryByText(/quy định khớp/)).toBeNull(), { timeout: 3000 });
    expect(cuoi()).not.toContain('q=');
  });

  it('không dòng nào khớp → nói KHÔNG KHỚP (không nói "chưa có quy định")', async () => {
    const nguoi = userEvent.setup();
    await bay((d) => (d.includes('q=zzz') ? [] : QUY_DINH));
    await nguoi.type(oTim(), 'zzz');
    await waitFor(() => expect(screen.getByText(/Không có quy định nào khớp/)).toBeDefined(), { timeout: 3000 });
    expect(screen.queryByText(/Chưa có quy định chiết khấu nào/)).toBeNull();
  });

  it('nhãn nói ĐÚNG phạm vi tìm: theo mã (Id)', async () => {
    await bay();
    expect(screen.getByText('Tìm theo mã quy định (Id)')).toBeDefined();
  });

  it('ô tìm có ở cả chế độ chỉ xem', async () => {
    chanFetch();
    render(<TheChietKhau nhom={[]} chiXem />);
    await waitFor(() => screen.getByRole('table'));
    expect(screen.getByLabelText('Tìm theo mã quy định (Id)')).toBeDefined();
  });
});

describe('`0293` nút Xem cho người không phải Quản trị', () => {
  const trongHop = () => within(screen.getByRole('dialog'));
  const bayXem = async (ds: unknown[] = QUY_DINH) => {
    daGoi = [];
    lichSu = [];
    chanFetch(() => ds);
    render(<TheChietKhau nhom={NHOM} chiXem />);
    return waitFor(() => screen.getByRole('table'));
  };
  const LS_MAU = [
    {
      stt: '2',
      action: 'SUA',
      changedAt: '2026-11-10T03:00:00Z',
      before: { code: 'CK-CU', productGroupCode: 'SUA', customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 2000, isActive: true },
      after: { code: 'CK-SUA-L1', productGroupCode: 'SUA', customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 2500, isActive: true },
    },
    {
      stt: '1',
      action: 'TAO',
      changedAt: '2026-11-08T03:00:00Z',
      before: null,
      after: { code: 'CK-CU', productGroupCode: 'SUA', customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 2000, isActive: true },
    },
  ];

  it('mỗi dòng có nút Xem — và KHÔNG có nút ghi nào (Sửa · Vô hiệu hoá · Mở lại · Thêm quy định)', async () => {
    await bayXem();
    expect(screen.getAllByRole('button', { name: 'Xem' })).toHaveLength(QUY_DINH.length);
    expect(screen.queryByRole('button', { name: /^(Sửa|Vô hiệu hoá|Mở lại)$/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Thêm quy định/ })).toBeNull();
  });

  it('Quản trị (không chiXem) thì KHÔNG có nút Xem — đã có Sửa chứa sẵn lịch sử', async () => {
    await bay();
    expect(screen.queryByRole('button', { name: 'Xem' })).toBeNull();
  });

  it('bấm Xem → hộp mang mã, phạm vi, ngưỡng, ngày hiệu lực, trạng thái của ĐÚNG dòng ấy', async () => {
    const nguoi = userEvent.setup();
    await bayXem();
    await nguoi.click(screen.getAllByRole('button', { name: 'Xem' })[1]!);
    const hop = screen.getByRole('dialog');
    expect(within(hop).getByRole('heading', { name: 'Quy định CK-BOT-CHUNG' })).toBeDefined();
    expect(hop.textContent).toContain('nhóm BOT');
    expect(hop.textContent).toContain('30,00%');
    expect(hop.textContent).toContain('01/01/2026');
    expect(hop.textContent).toContain('Đang áp dụng');
  });

  it('hộp CHỈ ĐỌC: không ô nhập, không Lưu, chỉ Đóng', async () => {
    const nguoi = userEvent.setup();
    await bayXem();
    await nguoi.click(screen.getAllByRole('button', { name: 'Xem' })[0]!);
    expect(trongHop().queryAllByRole('textbox')).toHaveLength(0);
    expect(trongHop().queryAllByRole('checkbox')).toHaveLength(0);
    expect(trongHop().queryByRole('button', { name: 'Lưu' })).toBeNull();
    expect(trongHop().queryByRole('button', { name: /Vô hiệu hoá|Xoá|Mở lại/ })).toBeNull();
    expect(trongHop().getByRole('button', { name: 'Đóng' })).toBeDefined();
  });

  it('gọi đúng đường lịch sử của mã đang xem, và bày bảng Lịch sử thay đổi mới nhất trước', async () => {
    const nguoi = userEvent.setup();
    await bayXem();
    lichSu = LS_MAU;
    await nguoi.click(screen.getAllByRole('button', { name: 'Xem' })[0]!);
    const vung = await waitFor(() => trongHop().getByRole('region', { name: 'Lịch sử thay đổi quy định' }));
    expect(daGoi.some((d) => d.endsWith('/discount-rules/CK-SUA-L1/history'))).toBe(true);
    const hang = within(vung).getAllByRole('row').slice(1);
    expect(hang.map((h) => within(h).getAllByRole('cell')[1]!.textContent)).toEqual(['Sửa', 'Tạo quy định']);
    expect(within(vung).getByText('Mã: CK-CU → CK-SUA-L1')).toBeDefined();
  });

  it('quy định đã vô hiệu hoá: hộp nói "Đã vô hiệu hoá"', async () => {
    const nguoi = userEvent.setup();
    await bayXem([{ ...QUY_DINH[0], id: 'tat', code: 'CK-TAT', isActive: false }]);
    await nguoi.click(screen.getByRole('button', { name: 'Xem' }));
    expect(screen.getByRole('dialog').textContent).toContain('Đã vô hiệu hoá');
  });

  it('Đóng đóng hộp; mở dòng khác thì hiện dòng ấy, không dính dữ liệu dòng trước', async () => {
    const nguoi = userEvent.setup();
    await bayXem();
    await nguoi.click(screen.getAllByRole('button', { name: 'Xem' })[0]!);
    await nguoi.click(trongHop().getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await nguoi.click(screen.getAllByRole('button', { name: 'Xem' })[1]!);
    expect(screen.getByRole('dialog').textContent).toContain('CK-BOT-CHUNG');
    expect(screen.getByRole('dialog').textContent).not.toContain('CK-SUA-L1');
  });

  it('lịch sử trả SAI hình dạng: hộp vẫn mở, chỉ khối lịch sử báo lỗi', async () => {
    const nguoi = userEvent.setup();
    await bayXem();
    lichSu = { items: [] };
    await nguoi.click(screen.getAllByRole('button', { name: 'Xem' })[0]!);
    expect(trongHop().getByRole('button', { name: 'Đóng' })).toBeDefined();
    await waitFor(() => expect(trongHop().queryByText('Chưa có thay đổi nào.')).toBeNull());
  });
});

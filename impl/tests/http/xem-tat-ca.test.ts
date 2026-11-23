/**
 * `0310` — luật *Xem tất cả* của danh sách hồ sơ: phần THUẦN, chạy không cần CSDL.
 *
 * Luật sống ở HAI chỗ có chủ ý: máy chủ (`reporting/filter.ts` — danh sách, số đếm, file Excel) và giao
 * diện (`apps/web/src/lib/xem-tat-ca.ts` — chọn cột kanban, vì mỗi cột hỏi máy chủ bằng một trạng thái
 * ĐÍCH DANH nên máy chủ không ẩn gì hộ). Hai bản trôi khỏi nhau thì kanban hiện ba cột mà danh sách giấu,
 * hoặc ngược lại — nên tệp này đối chiếu chúng trên cùng một bảng ca.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  anKetThuc as anMayChu,
  build,
  buildDanhSach,
  cleanFilter,
  KHOA_XEM_TAT_CA as KHOA_MAY_CHU,
  TRANG_THAI_KET_THUC as KT_MAY_CHU,
} from '@csbh/reporting/testing';
import {
  anKetThuc as anGiaoDien,
  boLocQuyetDinh,
  chuThichXemTatCa,
  KHOA_XEM_TAT_CA as KHOA_GIAO_DIEN,
  TRANG_THAI_KET_THUC as KT_GIAO_DIEN,
  trangThaiCotKanban,
} from '@csbh/web/xem-tat-ca';
import { LUONG } from '@csbh/web/kanban';

const PV = { ids: ['00000000-0000-0000-0000-000000000001'], vaiTro: 'TDV' };

/** Bảng ca: bộ lọc → có ẩn ba trạng thái kết thúc không. */
const CA: [Record<string, string>, boolean][] = [
  [{}, true],
  [{ customerName: 'Minh' }, true],
  [{ xemTatCa: '1' }, false],
  [{ status: 'DA_XOA' }, false],
  [{ status: 'NHAP,HET_HIEU_LUC' }, false],
  [{ status: 'NHAP' }, false],
  [{ han: 'QUA_HAN' }, false],
  [{ han: 'SAP_QUA_HAN' }, true],
  [{ pendingStep: 'B4_TBP_DUYET' }, true],
  [{ xemTatCa: '1', status: 'DA_XOA' }, false],
];

describe('`0310` hai bản của luật ẩn trả lời giống hệt nhau', () => {
  it('cùng ba trạng thái, cùng tên cờ', () => {
    expect([...KT_GIAO_DIEN]).toEqual([...KT_MAY_CHU]);
    expect(KHOA_GIAO_DIEN).toBe(KHOA_MAY_CHU);
    expect([...KT_MAY_CHU].sort()).toEqual(['DA_XOA', 'HET_HIEU_LUC', 'QUA_HAN_DUYET']);
  });

  for (const [f, mong] of CA) {
    it(`${JSON.stringify(f)} → ${mong ? 'ẩn' : 'không ẩn'}`, () => {
      expect(anMayChu(f)).toBe(mong);
      expect(anGiaoDien(f)).toBe(mong);
    });
  }
});

describe('`0310` buildDanhSach — một vế SQL, chỉ khi đang ẩn', () => {
  it('đang ẩn: thêm đúng một điều kiện loại ba trạng thái, tham số là chính danh sách ấy', () => {
    const goc = build({}, PV);
    const ds = buildDanhSach({}, PV);
    expect(ds.where).toBe(`${goc.where} AND NOT (status = ANY($${ds.params.length}::text[]))`);
    expect(ds.params.at(-1)).toEqual([...KT_MAY_CHU]);
  });

  it('không ẩn thì y hệt `build` — không thêm vế nào', () => {
    for (const [f, mong] of CA) {
      if (mong) continue;
      const loc = cleanFilter(f);
      expect(buildDanhSach(loc, PV)).toMatchObject({ where: build(loc, PV).where, params: build(loc, PV).params });
    }
  });

  it('ĐƯỜNG DANH SÁCH đi qua `buildDanhSach`, báo cáo TỔNG HỢP đi qua `build`', () => {
    /*
     * Quét `reports.service.ts`: tên hàm → hàm dựng mệnh đề nó gọi. Lệch một chỗ là một trong hai lỗi
     * không ai báo — danh sách lộ hồ sơ đã kết thúc, hoặc tỷ lệ trả lại đếm thiếu hồ sơ Đã xoá.
     */
    const src = readFileSync('services/reporting/src/reports/reports.service.ts', 'utf8');
    const hamDung: Record<string, string> = {};
    const re = /\n {2}async (\w+)\([\s\S]*?\n {2}\}\n/g;
    for (const m of src.matchAll(re)) {
      const than = m[0];
      const goi = than.match(/\b(buildDanhSach|build)\(/);
      if (goi) hamDung[m[1]!] = goi[1]!;
    }
    expect(hamDung).toMatchObject({
      list: 'buildDanhSach',
      count: 'buildDanhSach',
      all: 'buildDanhSach',
      demDong: 'buildDanhSach',
      demHoSoTrongTran: 'buildDanhSach',
      progress: 'build',
      returnRate: 'build',
      sla: 'build',
    });
  });
});

describe('`0310` cleanFilter nhận cờ Xem tất cả', () => {
  it('`1` giữ, rỗng bỏ, giá trị khác là lỗi 400', () => {
    expect(cleanFilter({ xemTatCa: '1' })).toEqual({ xemTatCa: '1' });
    expect(cleanFilter({ xemTatCa: ' 1 ' })).toEqual({ xemTatCa: '1' });
    expect(cleanFilter({ xemTatCa: '' })).toEqual({});
    for (const sai of ['true', '0', 'co']) {
      expect(() => cleanFilter({ xemTatCa: sai }), sai).toThrow();
    }
  });
});

describe('`0310` phần giao diện', () => {
  it('kanban: đang ẩn thì bỏ đúng ba cột; ô Trạng thái thắng; tích thì mọi cột', () => {
    expect(trangThaiCotKanban({}, LUONG)).toEqual(LUONG.filter((s) => !KT_MAY_CHU.includes(s as never)));
    expect(trangThaiCotKanban({}, LUONG)).toHaveLength(LUONG.length - 3);
    expect(trangThaiCotKanban({ xemTatCa: '1' }, LUONG)).toEqual([]);
    expect(trangThaiCotKanban({ status: 'DA_XOA,NHAP' }, LUONG)).toEqual(['DA_XOA', 'NHAP']);
    // Hạn = Đã quá hạn: không ẩn, mọi cột (chỉ cột Quá hạn có hồ sơ; cột trống tự ẩn ở `cotHien`).
    expect(trangThaiCotKanban({ han: 'QUA_HAN' }, LUONG)).toEqual([]);
  });

  it('ô bị bộ lọc quyết định thay khi chọn đích danh, kèm câu nói vì sao', () => {
    expect(boLocQuyetDinh({})).toBeNull();
    expect(boLocQuyetDinh({ xemTatCa: '1' })).toBeNull();
    expect(boLocQuyetDinh({ status: 'DA_XOA' })).toMatch(/Trạng thái/);
    expect(boLocQuyetDinh({ han: 'QUA_HAN' })).toMatch(/Hạn xử lý/);
    expect(chuThichXemTatCa({})).toBe('Bật để hiện cả hồ sơ Hết hiệu lực, Quá hạn duyệt và Đã xoá');
    expect(chuThichXemTatCa({ xemTatCa: '1' })).toBe('Đang hiện cả hồ sơ Hết hiệu lực, Quá hạn duyệt và Đã xoá');
  });
});

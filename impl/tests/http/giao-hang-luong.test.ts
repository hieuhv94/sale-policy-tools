/**
 * `0298` — luồng duyệt thông tin giao hàng, phần THUẦN (`services/customer/src/giao-hang/luong.ts`).
 *
 * Phủ MỌI tổ hợp loại yêu cầu × trạng thái yêu cầu × hành động (3 × 4 × 4 = 48) bằng một bảng mong
 * đợi viết tay — không suy ra từ chính hàm. Phía HTTP ở `giao-hang.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import {
  buocDuyet,
  chuanDiaChi,
  DANG_CHO,
  duocDuyet,
  LOAI_YC,
  nguoiNhan,
  TRANG_THAI_GH,
} from '@csbh/customer/testing';

const HD = ['TBP_DUYET', 'TBP_KHONG', 'KT_DUYET', 'KT_KHONG'] as const;

/** Bảng mong đợi — chỉ những ô HỢP LỆ; mọi ô khác phải trả `null`. */
const MONG: Record<string, { yc: string; gh: string; apDungDeXuat: boolean }> = {
  'THEM|CHO_TBP|TBP_DUYET': { yc: 'CHO_KT', gh: 'CHO_KT', apDungDeXuat: false },
  'THEM|CHO_TBP|TBP_KHONG': { yc: 'KHONG_DUYET', gh: 'KHONG_DUYET', apDungDeXuat: false },
  'THEM|CHO_KT|KT_DUYET': { yc: 'DA_DUYET', gh: 'DA_DUYET', apDungDeXuat: false },
  'THEM|CHO_KT|KT_KHONG': { yc: 'KHONG_DUYET', gh: 'KHONG_DUYET', apDungDeXuat: false },
  // Sửa/xoá một TTGH đã duyệt: TTGH GIỮ nguyên tới bước cuối (bản cũ còn hiệu lực).
  'SUA|CHO_TBP|TBP_DUYET': { yc: 'CHO_KT', gh: 'GIU', apDungDeXuat: false },
  'SUA|CHO_TBP|TBP_KHONG': { yc: 'KHONG_DUYET', gh: 'GIU', apDungDeXuat: false },
  'SUA|CHO_KT|KT_DUYET': { yc: 'DA_DUYET', gh: 'DA_DUYET', apDungDeXuat: true },
  'SUA|CHO_KT|KT_KHONG': { yc: 'KHONG_DUYET', gh: 'GIU', apDungDeXuat: false },
  'XOA|CHO_TBP|TBP_DUYET': { yc: 'CHO_KT', gh: 'GIU', apDungDeXuat: false },
  'XOA|CHO_TBP|TBP_KHONG': { yc: 'KHONG_DUYET', gh: 'GIU', apDungDeXuat: false },
  'XOA|CHO_KT|KT_DUYET': { yc: 'DA_DUYET', gh: 'XOA', apDungDeXuat: false },
  'XOA|CHO_KT|KT_KHONG': { yc: 'KHONG_DUYET', gh: 'GIU', apDungDeXuat: false },
};

describe('`0298` buocDuyet — đủ 48 tổ hợp', () => {
  for (const loai of LOAI_YC) {
    for (const tt of TRANG_THAI_GH) {
      for (const hd of HD) {
        const khoa = `${loai}|${tt}|${hd}`;
        it(khoa, () => {
          expect(buocDuyet(loai, tt, hd)).toEqual(MONG[khoa] ?? null);
        });
      }
    }
  }

  it('bảng mong đợi có đúng 12 ô hợp lệ — 3 loại × 2 bước × 2 kết quả', () => {
    expect(Object.keys(MONG)).toHaveLength(12);
  });

  it('`KHONG_DUYET` của TTGH CHỈ xảy ra với yêu cầu THÊM MỚI', () => {
    for (const loai of LOAI_YC) {
      for (const tt of TRANG_THAI_GH) {
        for (const hd of HD) {
          const b = buocDuyet(loai, tt, hd);
          if (b?.gh === 'KHONG_DUYET') expect(loai).toBe('THEM');
        }
      }
    }
  });

  it('chỉ Kế toán duyệt bước CUỐI mới áp dụng / xoá — TBP duyệt không bao giờ đổi bản đang áp dụng', () => {
    for (const loai of LOAI_YC) {
      const b = buocDuyet(loai, 'CHO_TBP', 'TBP_DUYET')!;
      expect(b.apDungDeXuat).toBe(false);
      expect(b.gh).not.toBe('XOA');
      expect(b.gh).not.toBe('DA_DUYET');
    }
  });

  it('DANG_CHO là hai trạng thái chờ', () => {
    expect([...DANG_CHO].sort()).toEqual(['CHO_KT', 'CHO_TBP']);
  });
});

describe('`0298` duocDuyet — đúng vai trò VÀ đúng người được chọn', () => {
  const yc = { tbpUserId: 'tbp-1', keToanUserId: 'kt-1' };
  it('TBP được chọn làm được bước TBP, không làm được bước KT', () => {
    expect(duocDuyet('TBP_DUYET', yc, { id: 'tbp-1', role: 'TBP' })).toBe(true);
    expect(duocDuyet('TBP_KHONG', yc, { id: 'tbp-1', role: 'TBP' })).toBe(true);
    expect(duocDuyet('KT_DUYET', yc, { id: 'tbp-1', role: 'TBP' })).toBe(false);
  });
  it('Kế toán được chọn làm được bước KT, không làm được bước TBP', () => {
    expect(duocDuyet('KT_DUYET', yc, { id: 'kt-1', role: 'KE_TOAN' })).toBe(true);
    expect(duocDuyet('KT_KHONG', yc, { id: 'kt-1', role: 'KE_TOAN' })).toBe(true);
    expect(duocDuyet('TBP_DUYET', yc, { id: 'kt-1', role: 'KE_TOAN' })).toBe(false);
  });
  it('TBP KHÁC (cùng vai trò, không được chọn) không làm được', () => {
    expect(duocDuyet('TBP_DUYET', yc, { id: 'tbp-2', role: 'TBP' })).toBe(false);
  });
  it('đúng id nhưng SAI vai trò (tài khoản đổi vai trò sau khi được chọn) không làm được', () => {
    expect(duocDuyet('TBP_DUYET', yc, { id: 'tbp-1', role: 'KE_TOAN' })).toBe(false);
    expect(duocDuyet('KT_DUYET', yc, { id: 'kt-1', role: 'TBP' })).toBe(false);
  });
});

describe('`0298` nguoiNhan — bảng thông báo đã chốt', () => {
  const MONG_N: Record<string, { viec: string[]; tin: string[] }> = {
    'GUI|THEM': { viec: ['TBP'], tin: [] },
    'GUI|SUA': { viec: ['TBP'], tin: [] },
    'GUI|XOA': { viec: ['TBP'], tin: [] },
    'TBP_DUYET|THEM': { viec: ['KT'], tin: ['TDV'] },
    'TBP_DUYET|SUA': { viec: ['KT'], tin: ['TDV'] },
    'TBP_DUYET|XOA': { viec: ['KT'], tin: ['TDV'] },
    'TBP_KHONG|THEM': { viec: ['TDV'], tin: [] },
    'TBP_KHONG|SUA': { viec: [], tin: ['TDV'] },
    'TBP_KHONG|XOA': { viec: [], tin: ['TDV'] },
    'KT_DUYET|THEM': { viec: [], tin: ['TDV', 'TBP'] },
    'KT_DUYET|SUA': { viec: [], tin: ['TDV', 'TBP'] },
    'KT_DUYET|XOA': { viec: [], tin: ['TDV', 'TBP'] },
    'KT_KHONG|THEM': { viec: ['TDV'], tin: ['TBP'] },
    'KT_KHONG|SUA': { viec: [], tin: ['TDV', 'TBP'] },
    'KT_KHONG|XOA': { viec: [], tin: ['TDV', 'TBP'] },
  };
  for (const [khoa, mong] of Object.entries(MONG_N)) {
    it(khoa, () => {
      const [su, loai] = khoa.split('|') as [Parameters<typeof nguoiNhan>[0], Parameters<typeof nguoiNhan>[1]];
      expect(nguoiNhan(su, loai)).toEqual(mong);
    });
  }
  it('Kế toán KHÔNG nhận gì lúc TDV gửi — chỉ có việc sau khi TBP duyệt', () => {
    for (const loai of LOAI_YC) {
      const n = nguoiNhan('GUI', loai);
      expect([...n.viec, ...n.tin]).not.toContain('KT');
    }
  });
  it('không ai nằm ở CẢ HAI bậc trong cùng một sự kiện', () => {
    for (const k of Object.keys(MONG_N)) {
      const [su, loai] = k.split('|') as [Parameters<typeof nguoiNhan>[0], Parameters<typeof nguoiNhan>[1]];
      const n = nguoiNhan(su, loai);
      expect(n.viec.filter((v) => n.tin.includes(v))).toEqual([]);
    }
  });
});

describe('`0298` chuanDiaChi', () => {
  it('gộp xuống dòng và khoảng trắng thừa', () => {
    expect(chuanDiaChi('  Kho 5\nKCN  Quế Võ\r\n Bắc Ninh ')).toBe('Kho 5 KCN Quế Võ Bắc Ninh');
  });
});

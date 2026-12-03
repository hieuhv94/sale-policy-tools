import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Check } from '@csbh/http-kit';
import { soDienThoai } from '../customers/so-dien-thoai.js';
import { chuanMst } from './ten-hien-thi.js';

/**
 * `0322` — sáu trường của một ĐĂNG KÝ KINH DOANH gửi lên (luật 3.1). MST là bản CHUẨN (chỉ chữ số).
 */
export type DkkdVao = {
  ten: string;
  soNhaPhuongXa: string;
  nguoiDaiDien: string;
  chucDanh: string | null;
  dienThoai: string | null;
  maSoThue: string;
};

/** Khối `dkkd` của thân lập khách: tạo MỚI, gắn một ĐKKD ĐÃ CÓ, hoặc gắn VÀ sửa nó (luật 3.5, A8). */
export type DkkdChon = { moi: DkkdVao } | { id: string } | { id: string; sua: DkkdVao & { phienBan: number } };

/** Phiên bản khoá lạc quan gửi kèm lượt sửa (luật 3.13). */
export const docPhienBan = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number.NaN;
  if (!Number.isInteger(n) || n < 1) {
    throw new BadRequestException({ code: 'VALIDATION_FAILED', field: 'phienBan', message: 'phienBan: phải là số nguyên dương' });
  }
  return n;
};

/** Độ dài hợp lệ của MST/CCCD sau chuẩn hoá — cùng bảng `taxId()` (`customers/tax-id.ts`). */
const DO_DAI_MST = [10, 12, 13];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const chu = (v: unknown, toiDa: number, truong: string): string => {
  if (v !== undefined && v !== null && typeof v !== 'string') {
    throw new BadRequestException({ code: 'VALIDATION_FAILED', field: truong, message: `${truong}: phải là chuỗi` });
  }
  const s = (v ?? '').trim();
  if (s.length > toiDa) {
    throw new BadRequestException({
      code: 'VALIDATION_FAILED',
      field: truong,
      message: `${truong}: tối đa ${toiDa} ký tự`,
    });
  }
  return s;
};

/**
 * Đọc sáu trường. Thiếu trường bắt buộc thì MỖI TRƯỜNG MỘT MÃ (A5) — câu báo xuống đúng ô của biểu mẫu, không
 * phải *"phải có tối thiểu 1 ký tự"* của `str()`.
 */
export function docDkkdVao(v: unknown, tienTo = 'dkkd'): DkkdVao {
  if (typeof v !== 'object' || v === null) {
    throw new BadRequestException({ code: 'VALIDATION_FAILED', field: tienTo, message: `${tienTo}: phải là đối tượng` });
  }
  const o = v as Record<string, unknown>;
  /*
   * MỖI MÃ VIẾT THẲNG `code: '…'` trong một lệnh `throw` riêng: `tests/web/loi.test.tsx` tìm mã lỗi của máy chủ
   * theo đúng khuôn ấy — ghép mã qua tham số là ca quét mù (đo được ở lượt viết đầu của `0322`).
   */
  const ten = chu(o['ten'], 300, `${tienTo}.ten`);
  if (ten === '') {
    throw new BadRequestException({ code: 'DKKD_TEN_REQUIRED', field: `${tienTo}.ten`, message: 'Phải điền Tên Hộ kinh doanh/Tên Công ty.' });
  }
  const soNhaPhuongXa = chu(o['soNhaPhuongXa'], 500, `${tienTo}.soNhaPhuongXa`);
  if (soNhaPhuongXa === '') {
    throw new BadRequestException({
      code: 'DKKD_SO_NHA_REQUIRED',
      field: `${tienTo}.soNhaPhuongXa`,
      message: 'Phải điền Số nhà, Phường xã theo đăng ký kinh doanh.',
    });
  }
  const nguoiDaiDien = chu(o['nguoiDaiDien'], 200, `${tienTo}.nguoiDaiDien`);
  if (nguoiDaiDien === '') {
    throw new BadRequestException({
      code: 'DKKD_NGUOI_DAI_DIEN_REQUIRED',
      field: `${tienTo}.nguoiDaiDien`,
      message: 'Phải điền Người đại diện.',
    });
  }
  const mstGo = chu(o['maSoThue'], 40, `${tienTo}.maSoThue`);
  const maSoThue = chuanMst(mstGo);
  // `chuanMst` chỉ bỏ dấu NGĂN CÁCH; chữ cái hay ký tự lạ là gõ sai, không được lặng lẽ bỏ đi (CUST-04).
  if (/[^\d\s.\-]/.test(mstGo)) {
    throw new BadRequestException({
      code: 'DKKD_MST_INVALID',
      field: `${tienTo}.maSoThue`,
      message: 'Mã số thuế chỉ gồm chữ số (được có dấu cách, dấu chấm, gạch nối).',
    });
  }
  if (maSoThue === '') {
    throw new BadRequestException({
      code: 'DKKD_MST_REQUIRED',
      field: `${tienTo}.maSoThue`,
      message: 'Phải điền Mã số thuế.',
    });
  }
  if (!DO_DAI_MST.includes(maSoThue.length)) {
    throw new BadRequestException({
      code: 'DKKD_MST_INVALID',
      field: `${tienTo}.maSoThue`,
      message: `Mã số thuế phải gồm ${DO_DAI_MST.join(', ')} chữ số.`,
    });
  }
  const chucDanh = chu(o['chucDanh'], 120, `${tienTo}.chucDanh`);
  const sdt = chu(o['dienThoai'], 40, `${tienTo}.dienThoai`);
  return {
    ten,
    soNhaPhuongXa,
    nguoiDaiDien,
    chucDanh: chucDanh === '' ? null : chucDanh,
    dienThoai: sdt === '' ? null : soDienThoai().parse(sdt, `${tienTo}.dienThoai`),
    maSoThue,
  };
}

/** Id ĐKKD không phải uuid thì 404 — để nó tới Postgres là `22P02` thành 500 (lối `0315`). */
export const laIdDkkd = (id: unknown): string => {
  if (typeof id !== 'string' || !UUID.test(id)) throw new NotFoundException({ code: 'DKKD_NOT_FOUND' });
  return id;
};

/** Bộ kiểm khối `dkkd` của `POST /customers`. Vắng mặt → `CUSTOMER_DKKD_REQUIRED` (A7, luật 3.4). */
export const dkkdChon = (): Check<DkkdChon> => ({
  parse: (v, field) => {
    if (v === undefined || v === null) {
      throw new BadRequestException({
        code: 'CUSTOMER_DKKD_REQUIRED',
        field,
        message: 'Khách hàng phải gắn một đăng ký kinh doanh.',
      });
    }
    if (typeof v !== 'object') {
      throw new BadRequestException({ code: 'VALIDATION_FAILED', field, message: `${field}: phải là đối tượng` });
    }
    const o = v as Record<string, unknown>;
    if (o['moi'] !== undefined) return { moi: docDkkdVao(o['moi'], `${field}`) };
    if (o['id'] !== undefined && o['sua'] !== undefined) {
      const sua = o['sua'] as Record<string, unknown> | null;
      return { id: laIdDkkd(o['id']), sua: { ...docDkkdVao(sua, `${field}`), phienBan: docPhienBan(sua?.['phienBan']) } };
    }
    if (o['id'] !== undefined) return { id: laIdDkkd(o['id']) };
    throw new BadRequestException({
      code: 'CUSTOMER_DKKD_REQUIRED',
      field,
      message: 'Khách hàng phải gắn một đăng ký kinh doanh.',
    });
  },
});

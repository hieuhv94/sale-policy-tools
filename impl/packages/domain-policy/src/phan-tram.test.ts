/**
 * `0308` — quy đổi tiền ↔ phần trăm giá bán Công ty (YCNV §7.3).
 */
import { describe, expect, it } from 'vitest';
import { computeLine } from './discount.js';
import { phanTramTuTien, tienTuPhanTram } from './phan-tram.js';

describe('0308 · gõ phần trăm → số tiền được lưu', () => {
  it('85% của 615.000 là 522.750 — "bằng" 85%, không phải giảm 85%', () => {
    expect(tienTuPhanTram(8500, 615000n)).toBe(522750n);
  });

  it('làm tròn tới đồng, nửa lên: 2,5% của 137.500 = 3.437,5 → 3.438', () => {
    expect(tienTuPhanTram(250, 137500n)).toBe(3438n);
  });

  it('dưới nửa đồng thì làm tròn xuống: 0,01% của 12.345 = 1,2345 → 1', () => {
    expect(tienTuPhanTram(1, 12345n)).toBe(1n);
  });

  it('0% là 0 đồng; trên 100% không bị chặn', () => {
    expect(tienTuPhanTram(0, 615000n)).toBe(0n);
    expect(tienTuPhanTram(12000, 100000n)).toBe(120000n);
  });

  it('phần trăm âm hoặc quá hai chữ số thập phân thì từ chối', () => {
    expect(() => tienTuPhanTram(-1, 100000n)).toThrow(RangeError);
    expect(() => tienTuPhanTram(8500.5, 100000n)).toThrow(RangeError);
  });

  it('giá Công ty không dương thì từ chối — không có mốc 100%', () => {
    expect(() => tienTuPhanTram(8500, 0n)).toThrow(RangeError);
    expect(() => phanTramTuTien(1000n, 0n)).toThrow(RangeError);
  });
});

describe('0308 · số tiền → phần trăm để xem', () => {
  it('522.750 trên 615.000 là 85,00%', () => {
    expect(phanTramTuTien(522750n, 615000n)).toBe(8500);
  });

  it('làm tròn HAI chữ số sau dấu phẩy, nửa lên (17.531 / 20.000 = 87,655% → 87,66%)', () => {
    expect(phanTramTuTien(17531n, 20000n)).toBe(8766);
  });

  it('GIÁ CÔNG TY ĐỔI thì tiền đứng yên, phần trăm tính lại (chốt 22/11)', () => {
    const tien = tienTuPhanTram(8500, 615000n);
    expect(phanTramTuTien(tien, 615000n)).toBe(8500);
    expect(phanTramTuTien(tien, 650000n)).toBe(8042); // 522.750 / 650.000 = 80,4230…%
  });

  it('cùng phép làm tròn với Tỷ lệ CK: 100% − %Giá thu về khớp cột Tỷ lệ CK khi chia hết', () => {
    const r = computeLine({ companyPrice: 100000n, wholesalePrice: 85000n, cpbh: [3000n, 2000n] });
    expect(phanTramTuTien(r.netPrice, 100000n)).toBe(8000);
    expect(r.discountRate).toBe(2000);
  });
});

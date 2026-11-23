/**
 * `0316` — bản chép luật so mã của giao diện (`khopGoLaiPhanBiet`) phải khớp ĐÚNG luật máy chủ
 * (`khopGoLai(…, true)` ở `@csbh/http-kit`) trên cùng một bảng ca. Hai bản lệch nhau là nút sáng mà máy chủ từ chối,
 * hoặc nút xám mãi dù gõ đúng.
 */
import { describe, expect, it } from 'vitest';
import { khopGoLai } from '@csbh/http-kit';
import { khopGoLaiPhanBiet } from '@csbh/web/xoa-vinh-vien';

const MA = 'CSBH-2026-000214';
const CA: [string, boolean][] = [
  [MA, true],
  [`  ${MA}  `, true],
  [MA.toLowerCase(), false],
  ['csbh-2026-000214', false],
  ['CSBH-2026-00021', false],
  ['', false],
  ['   ', false],
  [`${MA}x`, false],
];

describe('`0316` luật so mã: giao diện khớp máy chủ', () => {
  for (const [go, dung] of CA) {
    it(`"${go}" → ${dung}`, () => {
      expect(khopGoLai(go, MA, true)).toBe(dung);
      expect(khopGoLaiPhanBiet(go, MA)).toBe(dung);
    });
  }
  it('luật THƯỜNG (không phân biệt) vẫn là mặc định cho mọi chỗ khác', () => {
    expect(khopGoLai(MA.toLowerCase(), MA)).toBe(true);
  });
});

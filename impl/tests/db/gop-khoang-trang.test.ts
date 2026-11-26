/**
 * `0321` — GỘP KHOẢNG TRẮNG của mã: hai bản của cùng một phép, một ở TypeScript (`gopKhoangTrang`, đường ghi) và một ở
 * SQL (`public.gop_khoang_trang`, migration `0145` dọn dữ liệu cũ). Hai bản trôi khỏi nhau thì dữ liệu cũ được dọn theo
 * một luật còn dữ liệu mới theo luật khác — nên một bảng ca, hai bản phải trả lời giống hệt.
 *
 * Ca đáng giá nhất là NBSP (U+00A0): thủ phạm hay gặp nhất (chép từ Excel), và là ký tự mà lớp `[[:space:]]` của
 * Postgres có thể KHÔNG phủ tuỳ locale — lý do bản SQL liệt kê ký tự tường minh.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';
import { admin } from './helpers';
import { gopKhoangTrang } from '@csbh/http-kit';

let db: Client;
beforeAll(async () => {
  db = admin();
  await db.connect();
});
afterAll(async () => {
  await db.end();
});

const CA: [string, string][] = [
  ['BN 99 - ( test )', 'BN 99 - ( test )'],
  ['BN  99 - ( test )', 'BN 99 - ( test )'],
  ['BN 99 - ( test )', 'BN 99 - ( test )'],
  ['BN 99 -  ( test )', 'BN 99 - ( test )'],
  ['BN 99 - (\ttest )', 'BN 99 - ( test )'],
  ['  KH-01　', 'KH-01'],
  ['KH - 01', 'KH - 01'],
  ['﻿KH-01', 'KH-01'],
  ['KH\r\n01', 'KH 01'],
  ['Khách Đợt  1', 'Khách Đợt 1'],
  ['   ', ''],
];

describe('`0321` gộp khoảng trắng — bản SQL khớp bản TypeScript', () => {
  it.each(CA)('%j → %j', async (vao, ra) => {
    expect(gopKhoangTrang(vao)).toBe(ra);
    const r = await db.query<{ v: string }>(`SELECT public.gop_khoang_trang($1) AS v`, [vao]);
    expect(r.rows[0]!.v).toBe(ra);
  });

  it('không đụng chữ hoa thường, không bỏ dấu', async () => {
    const r = await db.query<{ v: string }>(`SELECT public.gop_khoang_trang($1) AS v`, ['kh-Đợt-1']);
    expect(r.rows[0]!.v).toBe('kh-Đợt-1');
    expect(gopKhoangTrang('kh-Đợt-1')).toBe('kh-Đợt-1');
  });

  it('dữ liệu đang có đã sạch: không mã khách / mã hồ sơ nào còn khoảng trắng thừa', async () => {
    const r = await db.query<{ n: string }>(
      `SELECT (SELECT count(*) FROM cus.customer WHERE code <> public.gop_khoang_trang(code))
            + (SELECT count(*) FROM pol.policy   WHERE code <> public.gop_khoang_trang(code)) AS n`,
    );
    expect(Number(r.rows[0]!.n)).toBe(0);
  });
});

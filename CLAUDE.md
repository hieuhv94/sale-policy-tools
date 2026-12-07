# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repo này là gì

Phần mềm **Chính sách bán hàng (CSBH)** của Công ty TNHH Dược phẩm Nutricare: trình dược viên lập hồ
sơ CSBH cho từng khách hàng, hồ sơ đi qua **luồng duyệt 10 bước** rồi có hiệu lực vô thời hạn.

Bản 1.0.0 đã viết xong (chặng P1–P8) và đang trong **vòng sửa theo phản hồi khách hàng** — mỗi lượt
là một chặng `P<số>` mang một **mã thay đổi** `00xx`. Toàn bộ mã nguồn, chú thích, tài liệu và câu
chữ trên màn hình đều bằng **tiếng Việt**.

Repo cũng giữ lại phần tài liệu tiền lập trình (`agents/`, `artifacts/`, `tai-lieu-goc/`) — giai
đoạn rà soát hợp nhất ba tài liệu `.docx` mâu thuẫn nhau của khách hàng.

| Thư mục | Nội dung |
|---|---|
| `impl/` | Kho mã sản phẩm: 11 service NestJS, web React + Vite (không dùng thư viện component), 102 migration SQL thuần, bộ test |
| `agents/` | Tài liệu nguồn: yêu cầu nghiệp vụ · kiến trúc · nhật ký triển khai |
| `impl/docs/` | Ba tài liệu bàn giao: chạy test · dựng demo · hướng dẫn sử dụng |
| `workspace/` | Log, dump, báo cáo, file tải về khi chạy thử — trong `.gitignore`, **không bao giờ commit** |
| `tai-lieu-goc/` · `artifacts/` | Ba `.docx` gốc của khách hàng và hai bản web đã publish |
| `ui-templates/` | Bộ mẫu Bootstrap admin của bên thứ ba, chỉ để tham khảo giao diện |

## Thứ tự hiệu lực của tài liệu

| File | Vai trò |
|---|---|
| `agents/YEU-CAU-NGHIEP-VU-CSBH.md` | **Bản hợp nhất v4.1, hiệu lực cao nhất.** Mâu thuẫn với bất kỳ nguồn nào thì bản này thắng. Phụ lục B là nhật ký 70+ quyết định của khách hàng, có ghi ngày chốt |
| `agents/KIEN-TRUC-CSBH.md` | Kiến trúc, mô hình dữ liệu, máy trạng thái, danh mục test case |
| `agents/NHAT-KY-TRIEN-KHAI.md` | Nhật ký triển khai theo chặng: **lệch so với thiết kế ở đâu và vì sao**, vướng gì, gỡ ra sao. Đọc chặng gần nhất trước khi động vào vùng liên quan |
| `impl/db/migrations/*.sql` | **Nguồn sự thật của lược đồ.** Tên file mang chính mã thay đổi (`0080_rpt_dong_san_pham.sql`) |
| `tai-lieu-goc/*.docx` | YCNV v3.0/v3.1 và Quy trình — nguồn lịch sử, chỉ để tra dẫn chứng |

## Lệnh

Mọi thứ chạy **trong Docker**. Không lệnh nào chạy Node native trên máy.

```bash
cd impl
make up          # hạ tầng: Postgres, Redis, RabbitMQ, MinIO, Mailpit, Gotenberg + migration
make install     # cài phụ thuộc vào volume
make test        # toàn bộ bộ test — tự chạy migrate + seed trước
make typecheck
make demo        # http://localhost:8080 — CSDL trống, chỉ có admin01
make demo-mau    # nạp thêm 10 tài khoản mẫu + dữ liệu nghiệp vụ; mật khẩu Test@1234
make demo-down

make anh          # dựng ba ảnh bản giao
make day-anh      # đẩy lên registry (cần docker login) — thẻ số VÀ `latest`, thẻ số trước
make goi          # gói tệp nén -> workspace/dong-goi/
make dong-goi     # dựng ảnh + gói, một lượt
```

**Bọc mọi lệnh docker trong `sg docker -c '…'`.** Phiên shell không tương tác không kế thừa nhóm
`docker` dù `/etc/group` đã liệt kê đúng; `sg` xin lại quyền ngay trong tiến trình hiện tại.

**Chồng demo và bộ test dùng chung một Postgres/RabbitMQ/MinIO.** Chạy đồng thời thì hỏng theo kiểu
khó đoán nhất (test đỏ ở bốn tệp không tệp nào có lỗi thật) — `make test` có chốt chặn, báo dừng và
bảo chạy `make demo-down`. Chạy demo rồi chạy test cũng xoá sạch 10 tài khoản mẫu, nên `make test`
luôn kéo theo `migrate` + `seed`.

> **DEMO BẬT THÌ KHÔNG GÕ BẤT KỲ LỆNH NÀO DÙNG `compose.test.yml` — kể cả `make typecheck`.** Hai tệp
> compose dùng CHUNG tên project `csbh`, nên `compose run` đưa project về tập service của bản kiểm:
> nó **hạ mười service ứng dụng của demo** rồi chạy `pg-init` + `migrate` trên chính CSDL ấy, và
> triệu chứng là `localhost:8080` chết trong khi `docker ps` vẫn đầy container hạ tầng "healthy".
> Đã dính **bốn lần** (`0134`, `0135`, P235 với `make typecheck`, và một lượt `make demo-mau` chỉ
> lặng lẽ tháo cổng của `caddy`).
>
> **Cách an toàn khi demo đang bật**: `make demo-down` TRƯỚC, hoặc `docker run` một ảnh rời
> (`csbh-test:latest`) gắn repo vào với `--network none` và gắn đúng những volume `csbh_nm_*`. Đường
> thứ hai chạy được `pnpm typecheck` và cả `tests/web` lẫn các tệp kiểm THUẦN mà không chạm gì tới
> demo.

Test chạy **tuần tự** (`fileParallelism: false`) vì dùng chung một Postgres thật — chậm hơn, nhưng
mọi lần đỏ đều là lỗi thật.

## Một chặng làm việc

Người dùng đưa một phản hồi, thường bằng lời khách hàng. Mỗi chặng phải làm đủ:

1. Sửa mã **ở nguồn**, không vá cái bóng — nếu hai chỗ trả lời khác nhau về cùng một câu hỏi thì đặt
   luật ở nguồn thay vì cho chỗ thứ hai suy lại (xem `0085`).
2. Viết ca kiểm, rồi **phá lại**: hoàn tác đúng bản sửa và xác nhận ca kiểm đỏ **ở đúng tầng**. Ca
   nào vẫn xanh lúc phá thì ghi ra và nói vì sao — ca dựng trên stub chỉ đúng chừng nào có một ca
   đối chiếu giữ cho stub không trôi.
3. Nếu luật nghiệp vụ đổi: đồng bộ `agents/YEU-CAU-NGHIEP-VU-CSBH.md` (thân bài **và** Phụ lục B) và
   `impl/docs/03-HUONG-DAN-SU-DUNG.md`.
4. **Thêm một mã lỗi ở máy chủ thì khai câu cho nó ở `impl/apps/web/src/lib/loi.ts`** trong cùng
   lượt — câu tiếng Việt và dạng hiển thị (`0088`). `tests/web/loi.test.tsx` quét mã nguồn máy chủ
   nên bỏ sót là đỏ; mã nội bộ không dành cho người dùng thì khai `dang: 'im'`.
5. Thêm một mục `## P<số> — …` vào `agents/NHAT-KY-TRIEN-KHAI.md`, kết bằng dòng `**N/N xanh.**`.
   Ghi thứ mà sáu tháng sau đọc mã nguồn sẽ không tự suy ra được, không phải danh sách công việc.
6. Commit sau khi test xanh, thông điệp `P<số>: <mô tả không dấu>`. Nhánh `main`, **không push**.

Nghi ngờ một lỗi thì **dựng lại trên chồng demo thật** và dán con số đo được vào nhật ký, đừng mô tả
suông — hai lỗi của `0085` đều tìm ra theo đường này.

## Trạng thái hiện tại (04/12/2026)

**XONG — ĐĂNG KÝ KINH DOANH (ĐKKD)** (P372–P375, `0322`–`0325`, migration `0146`–`0149`; nhánh `dkkd` **đã gộp vào
`main` 04/12**, fast-forward, cùng P376–P381 — `main` là nhánh làm việc, `v1.0` dừng ở P311): thiết kế `agents/KE-HOACH-DANG-KY-KINH-DOANH.md`, kế hoạch `agents/KE-HOACH-DANG-KY-KINH-DOANH-TRIEN-KHAI.md`,
sổ tiến độ `.superpowers/sdd/KE-HOACH-DANG-KY-KINH-DOANH-TRIEN-KHAI/progress.md` (mọi quyết định tự chốt ghi ở đó). Khách
hàng = ĐIỂM BÁN; sáu trường pháp nhân ở `cus.dang_ky_kinh_doanh` (MST duy nhất ở đây), khách đọc qua `KHACH_COT` giữ
TÊN CỘT CŨ nên internal API không đổi hình dạng. Sửa ĐKKD: TDV phụ trách ≥1 khách đang hợp tác gắn nó (DẪN XUẤT, cờ
`suaDuoc` của máy chủ), khoá lạc quan `phien_ban`; ĐKKD tự xoá khi khách cuối cùng rời đi. **Tên hiển thị** (luật 3.8)
ghép ở MỘT chỗ `tenHienThi` của `customer` — bản SQL `public.ten_hien_thi` chỉ để `0149` chép cho read-model cũ, có ca
đối chiếu. Giao diện: `lib/dkkd.ts` (`taoTraMst` chống đua), `KhoiDkkd.tsx` (hộp lập), `DkkdKhachHang.tsx` (trang
khách, hộp Sửa/Đổi). **`0147` DỪNG khi hai khách trùng MST sau chuẩn hoá** — `04-TRIEN-KHAI` có câu SQL kiểm trước.
Diễn tập nâng cấp từ `1.7.2` sạch (12 giây); `./csbh cap-nhat` thật chưa chạy, `VERSION` chưa nâng.
**P375: 4413/4413 xanh.** **P376** (`0326`, CHỈ GIAO DIỆN, phản hồi demo 04/12): thẻ danh sách khách bỏ *Loại*; ảnh giấy
ĐKKD thêm/gỡ CÙNG ĐKKD trong hộp tạo/sửa (kế hoạch ảnh chạy sau lượt lưu — `components/AnhDkkd.tsx`), trang khách chỉ
xem. **P377** (`0327`): ảnh trên trang khách cập nhật ngay sau lượt lưu hộp Sửa. **P378** (`0328`, migration `0150`): ảnh
ĐKKD TẢI LÊN NGAY khi chọn — chủ tệp `TAM` (= người tải, chỉ người ấy đọc/gỡ), Lưu thì `customer` gọi `document`
chuyển chủ sang `DKKD`, Huỷ thì xoá, bỏ dở thì *Dọn dữ liệu* xoá sau 24 giờ (khách hàng chọn phương án này thay cho xem
trước thuần trình duyệt). **4435/4435 xanh.** **P379** (`0329`, migration `0151`, soát toàn nhánh): `go-bo` của `document`
chỉ gỡ tệp ĐÚNG CHỦ, và đường TỪ CHỐI đính kèm còn đòi đúng NGƯỜI TẢI (`chu.nguoiTai: string | null` bắt buộc ở hai
client) — lỗ CÓ TỪ `0149`: khoá kho do người dùng gửi lên, một lượt đính kèm bị từ chối xoá được bản scan của người khác;
dạng thân cũ gắn ảnh ĐKKD gỡ hẳn (chỉ còn tệp tạm); tìm khách theo TỈNH trở lại (`0148` sót) + MST gõ có dấu; tra MST có
chữ cái → 400; tên hiển thị ở ô chọn *Lập hồ sơ* và hộp xoá vĩnh viễn; 409 MST trùng / đóng hộp lúc đang tải thì xoá ảnh
tạm và nói ra. **4447/4447 xanh.** **P380** (`0330`, chỉ hướng dẫn): trang *Hướng dẫn* có ĐKKD cho CẢ SÁU vai trò — mục chung *Khách hàng và
đăng ký kinh doanh*, bước `buocDkkdChiXem` (năm vai trò chỉ xem, mỗi vai trò một ảnh), TDV thêm bước ảnh giấy (thẻ *Chưa
lưu*); 18 ảnh chụp lại/mới; còn 81 ảnh cũ chỉ lệch tên khách. **1549/1549 xanh.** **P381** (`0331`): câu *"Sửa ở đây là sửa cho cả N"* của
khối ĐKKD chỉ hiện khi `suaDuoc` (cùng cờ bày nút Sửa). **1550/1550 xanh.** **P382**: **`VERSION` → `1.8.0`** (sáu migration
`0146`–`0151` từ `1.7.2`; `04-TRIEN-KHAI` §8 — `0147` dừng thì `lui-lai` KHÔNG cứu được vì `0146` đã áp: `phuc-hoi` →
`lui-lai` → sửa → `cap-nhat`). Ảnh `1.8.0` đã dựng; `csbh kiem-nghiem` với chính ba ảnh ấy **21/21** (91 giây). **Chưa đẩy**,
`cap-nhat` VPS chưa chạy (người dùng tự chạy). **P383** (`0332`): **MỘT LUỒNG THƯ CSBH MỖI KHÁCH** —
đảo `0307` (mỗi hồ sơ một luồng): khoá `kh.<id khách>`, tiêu đề `[CSBH] <mã khách> — <tên hiển thị>` KHÔNG mã hồ sơ,
mã hồ sơ ở dòng đầu thân thư; thư giao hàng một luồng riêng `gh.<id khách>`, tiêu đề cố định; tiêu đề CHỐT ở thư đầu
của luồng (`tieuDeLuong`, đổi tên khách không tách). Đo demo: tbp01 82 → 33 luồng (= 33 khách). **4456/4456 xanh.** **P384**: **`VERSION` → `1.8.1`** (gói P383, không migration từ `1.8.0`), **đã đẩy** (kiểm nghiệm 21/21);
`cap-nhat` VPS người dùng tự chạy.

Đã xong **trang Vận hành** cho Quản trị (P280–P286) — kế hoạch + quyết định đã chốt ở `agents/KE-HOACH-VAN-HANH.md`, mockup
đã duyệt (https://claude.ai/artifact/AWQwN7fnZu7cRAB1w7keat). Quản trị **không có chuyên môn IT**: trang không
dùng thuật ngữ kỹ thuật, không lộ lệnh máy chủ, không có phục hồi.

**XONG — tính năng BÌNH LUẬN trên hồ sơ CSBH** (P297–P301, `0261`–`0265`). Yêu cầu đã duyệt ở
`agents/comment_system_requirements.md`; kế hoạch + trạng thái + quyết định chốt thêm ở **`agents/KE-HOACH-BINH-LUAN.md`**
(đọc phần đầu trước). **Mockup bản 2 ĐÃ DUYỆT 07/11** (https://claude.ai/artifact/M9CzyKU338eAmjFuVpMip9, nguồn
`artifacts/binh-luan-mockup.html`) và tài liệu yêu cầu đã chép đủ quyết định. Chặng P297–P301 (`0261`–`0265`);
**P297 XONG** (lược đồ + API ở `policy`), **P298 XONG** (thông báo chuông — ngoại lệ có chủ ý của `0096`, không thư;
kiểm quyền LÚC ĐỌC; chuông 30 giây), **P299 XONG** (tệp đính kèm — mục đích `BINH_LUAN`, quyền đọc tệp hỏi
`policy`, 404 không 403, dọn ở *Dọn dữ liệu* bằng con trỏ), **P300 XONG** (giao diện `components/binh-luan/`, phần thuần
`lib/binh-luan.ts`; `di()` hỏi lại khi rời trang còn chữ — `dangKyChanRoi`), 3289/3289 xanh. **P301 XONG** (bình luận mẫu ở `make demo-mau`; QA 36 ảnh thật qua
Chrome không giao diện + CDP — không khổ nào cuộn ngang; nhịp hỏi 48 byte · 2,9ms), 3290/3290 xanh.
**Ban lãnh đạo bình luận được nhưng KHÔNG được nhắc tên, KHÔNG nhận thông báo bình luận** (theo P296).

**XONG — QUẢN TRỊ XOÁ VĨNH VIỄN dữ liệu thử** (P361–P364, `0313`–`0316`): bản thiết kế
`agents/KE-HOACH-XOA-VINH-VIEN.md` (Q1–Q15), kế hoạch chặng `agents/KE-HOACH-XOA-VINH-VIEN-TRIEN-KHAI.md`, mockup
https://claude.ai/artifact/R2st6HCNV5jXTjSQimfGkM. **P361 XONG** (`0313`, migration `0142`): Quản trị đọc TOÀN BỘ như
Ban lãnh đạo (`idn.scope_user_ids`), chỉ xem — `/reports/exports…` khai năm vai trò không có Quản trị; đảo `0133`.
**4207/4207 xanh.**
**P362 XONG** (`0314`, migration `0143`): `POST /policies/:id/xoa-vinh-vien` — gõ lại mã phân biệt hoa thường
(`xacNhanGoLai` + `phanBietHoaThuong`), chỉ phiên bản mới nhất, khoá `forbid_delete_rejected` mở bằng cờ phiên
`csbh.xoa_vinh_vien`; tệp xoá qua `POST /internal/files/xoa-vinh-vien` TRƯỚC dòng (fail closed); `policy.purged` →
`notification` dọn, `reporting` tự dọn. **4224/4224 xanh.**
**P363 XONG** (`0315`): `POST /customers/:id/xoa-vinh-vien` — `policy` xoá mọi hồ sơ của khách (mới nhất trước) →
`document` xoá tệp pháp lý → một transaction xoá khách + phát `customer.purged`; mỗi bước fail closed, làm lại được.
**4232/4232 xanh.** **P364 XONG** (`0316`): nút + hộp *Xoá vĩnh viễn* (`components/XoaVinhVien.tsx`, chỉ trên trang
chi tiết), hộp **đợi danh sách bắt kịp** (read-model trễ ~0,9 giây; dòng báo cáo mang `policyId`, KHÔNG `id`), dải
`?daXoaVinhVien=` trên danh sách, khách thử `KH-TEST-07` ở `make demo-mau`, hướng dẫn Quản trị kèm ảnh. **4251/4251 xanh.**
**P365 XONG** (`0317`, soát cuối độc lập): khoá dòng hồ sơ (`FOR UPDATE`) TRƯỚC khi xoá tệp — bản đầu xoá tệp
ngoài khoá, phiên bản mới chen vào thì 409 mà tệp của hồ sơ còn sống đã mất; **outbox chưa gửi KHÔNG dọn** (nguồn của
nhật ký, Q12). **4254/4254 xanh.**

**XONG — MÃ GỘP KHOẢNG TRẮNG** (P370, `0321`, migration `0145`): mã khách hàng và mã hồ sơ gộp mọi dãy khoảng trắng
(dấu cách đôi, NBSP, tab ở mã khách) thành một dấu cách lúc lưu — `gopKhoangTrang` (`http-kit`), bản SQL
`public.gop_khoang_trang` có ca đối chiếu. Gốc: khách production `BN 99 - ( test )` lưu 17 ký tự, trình duyệt vẽ 16, hộp
*Xoá vĩnh viễn* (đúng từng ký tự) không bao giờ khớp. Migration DỪNG nếu gộp xong thành trùng. **4279/4279 xanh.**

**XONG — MẪU RÚT GỌN A4 DỌC** (P366, `0318`): mẫu mặc định thứ TƯ `ho-so-rut-gon-a4-doc.docx`, cùng loại `HO_SO_RUT_GON`;
nội dung phải khớp XML với bản ngang (ca `0318` ở `bo-mau.test.ts`) — sửa một tệp thì sửa cả hai. **4256/4256 xanh.**
**P368–P369** (`0319`, `0320`, migration `0144`, bản `1.7.1`): ba mẫu CSBH mọi chữ 12pt trừ tiêu đề (bảng sản phẩm lấy kiểu
`Normal` của mẫu), mẫu đổi tên *25/11/2026*; cột chữ co trước cột số (`vungChuEm`); hàng chữ ký `cantSplit`. **4261/4261 xanh.**

**XONG — KHÁCH ĐÃ XOÁ KHÔNG SỬA ĐƯỢC** (P360, `0312`): nút *Sửa* ẩn và máy chủ chặn lượt sửa thông tin (`409
CUSTOMER_RETIRED`, đứng SAU `assertChinhTdv`); lượt chỉ đổi TDV phụ trách của Quản trị VẪN được — đường để khách về tay
TDV khác khôi phục. **4200/4200 xanh.**

**XONG — KHÁCH HÀNG ĐÃ XOÁ · KHÔI PHỤC** (P359, `0311`, migration `0141`): danh sách khách hàng mặc định **ẩn**
khách đã xoá — luật ở MÁY CHỦ (`customers.service#search`, `xemTatCa=1`, `soAn` là câu đếm RIÊNG để trang rỗng vẫn nói ra
số bị ẩn); ô *Xem tất cả* nhớ theo `localStorage`. **Khôi phục** (`POST /customers/:id/khoi-phuc`) chỉ TDV phụ trách,
KHÔNG đụng hồ sơ (CSBH cũ giữ *Hết hiệu lực*). **Mã số thuế duy nhất trên MỌI khách, kể cả đã xoá** — đảo `0175`; trùng
khách đã xoá → `CUSTOMER_ID_NUMBER_RETIRED` + tên TDV phụ trách. Bộ nạp demo lập riêng `KH-0039`/`KH-0040` đã xoá. Mockup
https://claude.ai/artifact/KyRNkAMvWADzLWtmgjc46p. **4196/4196 xanh.**

**XONG — XOÁ HỒ SƠ QUÁ HẠN · Ô *XEM TẤT CẢ*** (P358, `0310`; `P357`/`0309` để dành cho lượt làm tròn): TDV phụ trách
xoá được hồ sơ *Quá hạn duyệt* ngay (`XOA_DUOC`; lượt ghi chốt `AND status = $2` vì `sla-worker` là người ghi thứ hai →
`409 CONCURRENT_UPDATE`). Danh sách hồ sơ mặc định **ẩn** Hết hiệu lực · Quá hạn duyệt · Đã xoá — luật ở MÁY CHỦ
(`anKetThuc` + `buildDanhSach` ở `reporting/filter.ts`, CHỈ cho đường danh sách/đếm/xuất; báo cáo tổng hợp vẫn `build`),
bản chép cho kanban ở `apps/web/src/lib/xem-tat-ca.ts` có ca đối chiếu. Xoá khách hàng: Quá hạn duyệt là kết thúc, chuyển
`DA_XOA` cùng lượt (`CUSTOMER_RETIRED_DISCARD`); mã hồ sơ trong hộp xác nhận bấm được. Mockup
https://claude.ai/artifact/XpjuXpKUKGLaDnngE7V7m5.

**XONG — NHẬP THEO PHẦN TRĂM GIÁ BÁN CÔNG TY** (P356, `0308`, CHỈ FRONTEND): ô Giá bán buôn và từng CPBH có công tắc
**đ | %** (`components/ONhapGia.tsx`); *85%* = BẰNG 85% giá Công ty; **chỉ lưu SỐ TIỀN** — giá Công ty đổi thì tiền đứng
yên, % tính lại; quy đổi ở `domain-policy/phan-tram.ts` (cùng phép làm tròn Tỷ lệ CK). Bảng sản phẩm có *Xem theo: Số
tiền | Phần trăm*, đơn vị `(đ)`/`(%)` cạnh tên cột (`donViCot`, nhãn `COT_*` không đổi để khớp bản in). YCNV §7.3 +
**luật làm tròn hai chữ số cho MỌI số thập phân** (§7, chốt 22/11 — chỗ lệch còn lại để P357). Mockup
https://claude.ai/artifact/F7RqooB4fTYVsknagTTN64. **1593/1593 xanh** (bộ ngoại tuyến).

**XONG — XUẤT EXCEL HAI BƯỚC** (P351, `0304`): hộp **chọn cột** (Mã hồ sơ + Tên sản phẩm luôn có, nhớ lần chọn ở
trình duyệt) → **xem trước phủ kín màn hình** với MỌI dòng (chỉ vẽ phần nhìn thấy) → tải file chỉ có các cột đã chọn,
thứ tự cố định. **Quá 20.000 dòng thì CẮT** (xem trước + file cùng 20.000 dòng đầu), không chặn. File ghi trạng thái
bằng chữ. Mockup https://claude.ai/artifact/7eNjiB2y2xSaXrDqTmATh2. Phần thuần ở `apps/web/src/lib/xuat-excel.ts` (bản chép
`COLUMNS`, có ca đối chiếu `tests/http/xuat-excel-cot.test.ts`).

**XONG — THÔNG TIN GIAO HÀNG CÓ DUYỆT + hai ô khách hàng mới + mẫu CSBH mới** (P344–P350, `0297`–`0303`,
migration `0138`–`0140`). Kế hoạch + luật đã chốt: **`agents/KE-HOACH-GIAO-HANG.md`**; mockup đã duyệt
https://claude.ai/artifact/JxSfnyqTkMNWqbfkjZinQ9. Thông tin giao hàng ở service `customer` (`giao-hang/`, luật thuần
`luong.ts`): thêm/sửa/xoá đều qua **TBP rồi Kế toán**, bản đã duyệt còn hiệu lực trong lúc chờ sửa/xoá, đang chờ thì khoá;
thông báo qua `giao_hang.*` (người nhận tính sẵn ở `customer`). Tờ CSBH chỉ in thông tin ĐÃ DUYỆT (`deliveryAddress` của
đường nội bộ), không còn rơi về địa chỉ đăng ký. **Nâng cấp VPS** (`1.5.1` dừng ở `0136`) áp `0137`–`0140`, xoá địa chỉ
giao hàng cũ — ca kiểm `tests/db/nang-cap-giao-hang.test.ts` + diễn tập trên dữ liệu thật. **`VERSION` chưa nâng.**
**4043/4043 xanh.**

Trước đó chặng **P317** (`0277`): **Quản trị sửa tài khoản CHƯA kích hoạt** (họ tên · tên tài khoản · email · vai trò) — mọi lượt
sửa có đổi giá trị thu hồi thư mời cũ rồi gửi thư mới trong cùng transaction; tài khoản ĐÃ kích hoạt vẫn chỉ sửa họ tên
(`409 USER_ACTIVATED_LOCKED` nếu gửi trường khác). Nút *Sửa thông tin* nằm trong hộp *Xem*. Chốt kiểm lại trong transaction
(`FOR UPDATE`) **chưa có ca kiểm** (cần hai lượt song song). **3463/3463 xanh.** Trước đó **P315** (`0276`, CHỈ FRONTEND): trang *Hướng dẫn* — **XONG CẢ SÁU VAI TRÒ** (thêm Sale Admin · Ban lãnh đạo ·
Quản trị, 38 ảnh mới). Chunk `lazy` 23,6KB nén. **`tests/web` 1191/1191 xanh.** Trước đó **P314** (`0275`): Kế toán (12 ảnh).

Trước đó **P313** (`0274`, CHỈ FRONTEND): trang *Hướng dẫn* — viết đủ **Trưởng bộ phận** (7 trang, 10 ảnh `tbp/`). Còn Kế toán ·
Sale Admin · Ban lãnh đạo · Quản trị. **`tests/web` 1186/1186 xanh.**

Trước đó **P312** (`0273`, CHỈ FRONTEND): **trang *Hướng dẫn*** — mục CUỐI menu của mọi vai trò, mỗi người **chỉ thấy phần
của vai trò mình** + phần chung; có ảnh chụp màn hình thật (`apps/web/public/huong-dan/<vai-trò>/`, chụp bằng Chrome không
giao diện + CDP trên `make demo-mau`). Cả sáu vai trò đã viết đủ (P312–P315); trang thêm sau mà chưa xong thì đánh dấu `chiTiet: false` ở `lib/huong-dan.ts` →
màn hình ghi *"đang được biên soạn"*. Trang tải `lazy` (chunk riêng).
**Ca đo `FE-38` từng đo gói React bản phát triển** (`NODE_ENV=test` kế thừa) — giờ dựng bản production, trần 250KB giữ nguyên.
**`tests/web` 1185/1185 xanh.**

Trước đó **P311** (`0272`): healthcheck RabbitMQ dùng `check_port_connectivity` thay `ping`.

Trước đó **P309** (`0270`): **kiểm nghiệm đủ chức năng trên CHỒNG KIỂM RIÊNG** ở lần cài đầu (bước 10/14,
đỏ thì không dựng chồng thật) và mỗi `cap-nhat` (bước 5/7, sau kéo ảnh, TRƯỚC migration; đỏ thì trả ảnh cũ) —
`compose.kiem.yml` (dự án `csbh-kiem`, volume thường, không cổng, hộp thư giả bí danh `mailpit`, cờ
`CSBH_KIEM_NGHIEM=1` mở chốt thư theo CẢ HAI chiều), compose chạy qua **`env -i`** (biến của chồng thật thắng
`--env-file`), `scripts/kiem-nghiem.ts` 21 ca qua gateway thật, dọn theo nhãn dự án dù xanh hay đỏ. Chạy thật:
21/21 · 87 giây · dọn 0/0/0; **SIGINT từng làm rò cả chồng** (`dash` không chạy trap EXIT khi chết vì tín hiệu
→ `trap 'exit 130' INT` ở `lib-buoc.sh`). **Chưa dựng trên VPS thật.** **3418/3418 xanh.**

Trước đó **P308** (`0270`): **`sudo ./cai-dat.sh` cài cả hệ, KHÔNG hỏi gì, đọc MỘT tệp `/etc/csbh/csbh.env`**
(12 bước `▶`/`✔`, gom lỗi cấu hình một lần, tự cài Docker, kiểm DNS, login qua stdin, Quản trị đầu từ env rồi xoá
mật khẩu, cron + tác tử). **Ba chỗ**: chương trình `/opt/csbh/releases/<bản>` + `current` (bung TỪ ẢNH ops bằng
`scripts/ban-cai.sh` — một danh sách cho gói lẫn `cap-nhat`) · cấu hình `/etc/csbh/csbh.env` · workspace
`${CSBH_WORKSPACE}` (data/ bind qua `compose.du-lieu.yml`, giữ tên volume). Bí mật người dùng trong env KHÔNG compose
nào nhắc → không lộ `docker inspect`. Hướng dẫn: **`impl/docs/06-CAI-DAT-VPS.md`**. **3397/3397 xanh.**

Trước đó **P307** (`0270`): **máy chủ chạy thẻ `-latest`** cho bốn ảnh của ta (kể cả `minio-latest`) — ĐẢO
`0218`; `APP_VERSION` nướng vào ảnh, `.env` hết `CSBH_TAG`, `phien-ban` đọc nhãn ảnh của container đang chạy;
**`./csbh cap-nhat`** (hỏi registry bằng digest KHÔNG kéo → sao lưu bằng ảnh CŨ → `-truoc-cap-nhat` → kéo →
migrate → dựng) và **`lui-lai`** (chỉ khi chưa có migration mới); `nang-cap <thẻ>` gỡ; `len` KHÔNG kéo khi đủ ảnh.
**Hiển thị bước** `[i/N] ▶ / ✔ / ✘ / –` (`buoc_tong`·`buoc`·`buoc_xong`·`buoc_bo`). Kế hoạch ba chặng P307–P309
(một lệnh cài trên VPS, `/etc/csbh/csbh.env`, workspace riêng, chồng kiểm nghiệm) ở
`~/.claude/plans/gi-t-i-mu-n-ng-modular-dijkstra.md`. **3364/3364 xanh.**

Trước đó **P306**: **`VERSION` → `1.3.0`** (gói `P277`–`P305`; chín migration `0124`–`0132` từ `1.1.0`, phải chép
tay compose/`postgresql.conf`/`csbh` + cài cron và tác tử — `04-TRIEN-KHAI` §8). **Chưa dựng/đẩy ảnh.**

Trước đó **P304** (`0268`): **nội dung từng khoản CPBH** — `pol.policy_line.cpbh_noi_dung text[]` song song
với `cpbh` (migration `0132`, ràng buộc không dài hơn), căn mảng ở `upsertLine` (thiếu đệm, thừa
`CPBH_NOI_DUNG_LECH`); dấu `?` cạnh đúng con số; KHÔNG in bản mềm, KHÔNG vào phép so *Chỉnh sửa*, đi theo khoản sang
phiên bản mới. Kèm: luật dính đáy ngăn trượt chỉ áp hàng có nút gửi (`:has(button[type="submit"])`) — dải *Thêm
khoản chi phí* từng đè khối giá 24px. `make test` 3344/3345 (ca tài liệu, đã sửa) · **`tests/web` 1179/1179.**

Trước đó **P303** (`0267`, CHỈ GIAO DIỆN WEB): **bảng sản phẩm của hồ sơ** — *Tên* đầu bảng, cột GHIM
DUY NHẤT, rộng vừa tên dài nhất (đo CẢ Ô trong `useLayoutEffect`, trần 18rem + lề); mã là dòng dưới tên; *Ngày áp
dụng* ngay sau; cột *Mã*/*Ghi chú* rời bảng web (ghi chú = `DauGhiChu`, ô chữ `position: fixed`); Sửa/Xoá = biểu
tượng. **Bản mềm KHÔNG đổi** — luật *"web khớp thứ tự bản in"* (`0231`) chỉ còn áp cho bản in; tên cột chung vẫn
khớp. Mockup chốt: https://claude.ai/artifact/HbAVvphMfvv1u3qn3Yti9E. **`tests/web` 1175/1175.**

Trước đó **P302** (`0266`, CHỈ CSS): **màn hình cảm ứng** — khối `@media (pointer: coarse)` ở CUỐI `app.css`:
ô nhập `1rem` (Safari iPhone tự phóng to trang khi chạm ô dưới 16px), vùng chạm `--vung-cham` — nút có chỗ thì phóng
to thật, dấu/chữ giữa dòng thì chỉ nới vùng nhận chạm bằng lớp `::after` trong suốt (trong ô bảng CHẶN ở lề ô, kẻo
`.khung-cuon` mọc thanh cuộn lẻ). Thêm một nút biểu tượng nhỏ hơn 44px thì phải phóng lại nó trong khối ấy —
`tests/web/cam-ung.test.ts` có ca chốt. **`tests/web` 1148/1148.**

Chặng gần nhất **P296** (`0260`): **Ban lãnh đạo không nhận bất kỳ thư hay thông báo nào** — `KHONG_NHAN_THONG_BAO`
ở identity, áp cả ba đường tra người nhận (`notify-targets` · `users/mail-targets` · `users/quan-tri`); lỗ thật
duy nhất là lá "để biết" (tra theo id, không qua `pick`). Thư kích hoạt / đặt lại mật khẩu vẫn gửi. Tiền đề sai
của bản đầu (*`target_role` là nhãn ô*) — `notify_targets` trả `u.role`, đọc hàm trước khi khẳng định.
**3107/3107 xanh.**

Trước đó **P295** (`0259`): ảnh nền đăng nhập mẫu C (`NenDangNhap.tsx`, SVG nội tuyến đọc token) — bản đầu đè chữ
ở 6/7 khổ, chỉ ĐO khung bao mới thấy; rà khổ 768: **kanban làm cả thân trang cuộn ngang** (chữ ẩn `position: absolute`
thoát khung cuộn không định vị — có cả ở 1440), dải năm chỉ số 4+1, nút Chiết khấu xếp chồng. **`tests/web` 1069/1069.**

Trước đó **P294** (`0258`): nửa giới thiệu màn hình đăng nhập = câu *"Phần mềm số hóa quy trình xử lý chính sách
bán hàng"* + năm chức năng nổi bật (thay ba bước luồng duyệt). **`tests/web` 1066/1066.**

Đã **thiết kế lại toàn bộ giao diện** (`0257`, CHỈ giao diện — không đụng máy chủ/hạ tầng), mockup đã duyệt
(https://claude.ai/artifact/6iodETdNwHXXsYMj5gohpd), kế hoạch chia P288–P293 — **XONG**. Chặng cuối **P293**: rà mọi trang bằng ảnh thật; nút nguy hiểm ngoài hộp thoại
thành viền + chữ đỏ; **bẫy `*/` trong CHÚ THÍCH CSS nuốt mất luật ngay sau mà không gì báo** (giờ có ca quét). Còn
ghi lại: mã máy (`LOGIN_OK`…) ở Nhật ký và *Hoạt động hôm nay*. `make test` đầy đủ chưa chạy suốt lượt (demo bật).
**`tests/web` 1065/1065.**
Trước đó **P292**: danh sách hồ sơ = KANBAN theo vai trò (`lib/kanban.ts`,
`components/KanbanHoSo.tsx`) — mỗi trạng thái một cột theo thứ tự luồng, mức theo ma trận đã duyệt, *Việc của bạn* =
`CHU_BUOC` + Nháp, cột trống ẩn ở mọi mức; nút Kanban | Bảng. **`tests/web` 1060/1060.**
Trước đó **P291**: trang hồ sơ hai cột — *Tiến trình duyệt* (`lib/tien-trinh.ts`)
thay dải "đã duyệt", chỉ phần đầu chia cột. **`tests/web` 1043/1043.**
Trước đó **P290**: thành phần — `--vung-cham` 38px khi `pointer: fine` ≥1024px (cảm ứng
vẫn 44), nhãn chấm màu, tiêu đề cột chữ thường, hộp thoại có nút × (`tabIndex=-1`), `HopThoai ngan` = ngăn trượt cho ba
biểu mẫu dài. **`tests/web` 1030/1030.**
Trước đó **P289**: khung — thanh bên THU GỌN được (nút ở đầu, nhớ `localStorage`,
chỉ từ 1024px), thanh trên nói tên mục, phiên bản ở chân trang bên phải, đăng nhập hai nửa. QA thật: Caddy demo
bind-mount `apps/web/dist` → `pnpm build:web` là demo chạy giao diện mới (nhớ `chown` dist). **`tests/web` 1024/1024.**
Trước đó **P288**: nền — giữ TÊN
token, đổi giá trị (11 cặp màu trạng thái không đổi), thanh bên sáng, phông Be Vietnam Pro **tự host** ở `public/fonts/`
(CSP chặn Google Fonts lặng lẽ), logo mới (`logo.png` đầy đủ, `logo-bieu-tuong.png` cho thanh bên). Chạy kiểm khi demo
bật: ảnh rời `csbh-test` `--network none`. **`tests/web` 1014/1014 xanh.**

Trước đó **P287** (`0256`): thành phần hệ thống trên trang Vận hành gọi **đúng tên tiếng Anh** (`gateway`,
`redis`…) ở bảng, câu cảnh báo và ô chọn của thẻ Tệp log — ngoại lệ có chủ ý của luật "không thuật ngữ máy".
**3042/3042 xanh.**

Trước đó **P286** (`0255`, C): **giao diện trang Vận hành** — `/van-hanh`, mục cuối menu Quản trị, sáu thẻ
(Sức khoẻ · Ổ đĩa · Sao lưu · Tệp log · Thư & hàng đợi · Lịch tự động), thẻ đang mở trên `#…`. Phần thuần ở
`lib/van-hanh.ts` (bản chép giới hạn có ca đối chiếu máy chủ); `KhoiLich` MỘT component cho ba chỗ sửa lịch. Thẻ
*Hệ thống* dời khỏi trang Người dùng. **Lỗ có sẵn**: `di()` không tách `#` — liên kết `/van-hanh#o-dia` của thư cảnh
báo ra "không có màn hình". Ca quét chữ: không thuật ngữ máy trên màn hình. **Chưa xem bằng trình duyệt thật.**
**3042/3042 xanh.** Trang Vận hành xong (A → C).

Trước đó **P285** (`0254`, B4): **tác tử vận hành** `./csbh tac-tu` dưới systemd
(`deploy/systemd/csbh-tac-tu.service`) — không container nào cầm `docker.sock`; nói với ứng dụng CHỈ QUA CSDL
(`exec -T postgres psql -f -`), mọi câu SQL là một hàm `ops.*` (migration `0127`). "Sao lưu ngay" (`POST
/van-hanh/sao-luu/chay-ngay` → `ops.viec_tay`, danh sách trắng ở `CHECK` + `case`), trạng thái container, log sáu
container hạ tầng **ghi qua container `van-hanh`** (ghi thẳng trên máy chủ là `Permission denied` — chỉ dựng thật
bắt được), cỡ volume. **Bẫy lần ba**: `f || true` tắt `set -e` cho cả thân `f`, kể cả subshell `( set -e; … )` → sao
lưu hỏng báo THÀNH CÔNG. **Ảnh `ops-1.1.0` trên registry là bản trước `0250` — dựng ảnh mới trước khi giao.**
**2986/2986 xanh.**

Trước đó **P284** (`0253`, B3b): `van-hanh` thêm **bản sao lưu** (liệt kê · tải bản CSDL · xoá; không xoá bản
mới nhất, không xoá khi lượt cùng loại đang chạy; bản chụp kho tệp không tải được), **ổ đĩa** (`statfs` hai ổ, cỡ theo
hạng mục đếm mỗi inode một lần, mẫu mỗi giờ, dự báo ngày đầy, MỘT ngưỡng, thư tới mọi Quản trị **chỉ khi đi từ dưới
lên**), **thẻ Sức khoẻ** (đọc `/readyz` của gateway + hàm `SECURITY DEFINER` ở `0126`). Lỗi thật: `checkQueue` hàng đợi
chưa có làm **chết cả tiến trình** (sự kiện `error` của kênh) → `Bus.demHangDoi` mở kênh riêng. **2921/2921 xanh.**

Trước đó **P283** (`0252`, B3a): **service thứ 11 `van-hanh`** (cổng 3011, gateway `/van-hanh`, role CSDL
`csbh_ops` chỉ thấy schema `ops`, mọi đường `@Roles('QUAN_TRI')`, ghi nhật ký qua `ops.outbox`): API lịch tự động +
lượt chạy, tệp log (liệt kê · xem đuôi tệp hôm nay · tra mã mọi tệp · tải · xoá), **nén log hằng ngày** thành một
`log-<ngày>.tar.gz` giữ tối đa N. **Thêm service mới phải sửa BA danh sách gõ tay** (`make demo`, `xuat-chuyen-may`,
`luu-log.sh`) — không ca nào canh. **2871/2871 xanh.**

Trước đó **P282** (`0251`, B2): **lịch tự động cấu hình được** — schema `ops` (`cau_hinh_viec` + `lan_chay`), MỘT
phép tính lịch `ops.den_han`/`moc_truoc`/`moc_ke_tiep` cho cron, `sla-worker` và trang web. Cron hỏi mỗi 15 phút
`./csbh sao-luu[-tep] --neu-den-han` (khoá `flock` chung; CSDL không trả lời thì vẫn chạy trong 15 phút từ giờ mặc
định). Dọn dữ liệu rời cron sang `sla-worker` (hỏi ở mỗi nhịp quét), dọn thêm `doc.outbox`. **`luu-audit` gỡ hẳn.**
Bẫy đã gặp: `CHECK … BETWEEN` để lọt NULL; `if "$ham"` tắt `set -e` cho cả thân hàm. **2825/2825 xanh.**

Trước đó **P281** (`0250`, B1): **bỏ bản nền + WAL** (RPO = một chu kỳ sao lưu, `archive_mode = off`,
`basebackup.sh` + volume `pgarchive` gỡ); `backup.sh` **giữ tối đa N bản** (`GIU_TOI_DA`, đếm số bản, chỉ dọn sau khi
bản mới đọc lại được); kho tệp thành **bản chụp liên kết cứng** `pgbackup/kho-tep/<mốc>/tep/<bucket>` (`GIU_TOI_DA_TEP`).
**Đoạn `CHUP_KHO_TEP` chạy TRONG ảnh MinIO — không có `grep/sed/awk/find`, `mc mirror --remove` từ gốc kho hỏng ở
lượt hai; mirror theo từng bucket.** Ca kiểm chạy nó với PATH chỉ gồm lệnh ảnh ấy có. **2770/2770 xanh.**

Trước đó **P280** (`0249`, chặng A): **mỗi service ghi tệp log riêng** — `LoggerTep` ở `http-kit`,
`<CSBH_LOG_DIR>/dang-ghi/<service>-<ngày VN>.log`, mỗi dòng JSON mang `traceId`; bind mount từ máy chủ nên sống qua
mọi lần dựng lại container. Lỗi 500 tự mang `traceId` + stack qua `ExceptionsHandler` của Nest. **2749/2749 xanh.**
Kế tiếp: chặng B (nén log + giữ N, sao lưu theo lịch cấu hình được — **bỏ bản nền + WAL**, tác tử máy chủ, service
`van-hanh`), chặng C (giao diện).

Trước đó **P279** (`0248`): **mọi ảnh bên ngoài ghim `thẻ-phiên-bản@sha256:…`** — Postgres 16.15,
Redis 7.4.10, RabbitMQ 3.13.7, Gotenberg 8.34.0, Mailpit 1.20.7, Caddy 2.8.4, Node 22.9.0, cloudflared
2026.8.2, MinIO (gốc cho dev, nhân bản cho prod — HAI digest khác nhau, đừng chép lẫn). Ghim ĐÚNG bản đã qua
bộ kiểm; dựng thật: image id sáu container hạ tầng không đổi. `tests/http/ghim-anh.test.ts` quét mọi compose
và Dockerfile. Nâng một ảnh ngoài = đổi mọi chỗ → `make test` → dựng thật. **2727/2727 xanh.**

Trước đó **P278** (`0247`): **ảnh MinIO nhân bản trong kho của ta** — MinIO ngừng phát hành ảnh
Community (10/2025) và xoá `minio/minio` khỏi Docker Hub (09/2026). `docker tag` đúng ảnh đang dùng thành
`<CSBH_IMAGE>:minio-RELEASE.2024-09-22T00-33-43Z` (cùng image id, 9 lớp), **đã đẩy**; `compose.prod.yml` kéo
từ đó. `MINIO_GOC` ở `dong-goi.sh` là chỗ duy nhất khai bản MinIO; `make day-minio` đẩy riêng nó. Kèm hai lỗi
thật của `ban-ke` (`0246`) lộ ra từ một ca chập chờn: kê cả **bảng tạm** của phiên khác, và đường ống `psql |
psql` hỏng câu đầu mà vẫn thoát 0 → **KHỚP giả** (giờ `pipefail` + chốt *"không dòng bảng nào"*). Cái giá: bản
MinIO đứng yên, không còn bản vá. **2722/2722 xanh.**

Trước đó **P277** (`0246`): **chuyển máy không mất gì** — `./csbh xuat-chuyen-may` (chặn lối vào →
chờ xả outbox + RabbitMQ → dump · kho tệp · `logarchive` → gói dữ liệu + gói bí mật MÃ HOÁ) và
`nhap-chuyen-may` (lệnh duy nhất chạy khi chưa có `.env`; dựng lại BẢNG KÊ trên máy mới và **đối chiếu
trước khi bật**). Lõi là `scripts/chuyen-may.sh ban-ke` (ảnh `ops`): mọi bảng → số dòng + md5 nội dung (đặt
múi giờ bằng `SET`, không `PGOPTIONS` — `PGTZ` thắng nó), mọi sequence, sha256 từng tệp, khoá tệp thiếu.
Kho tệp đi bằng `mc` trong container MinIO dựng riêng (`mc_sh`), không sửa compose. `sao-luu-tep` /
`phuc-hoi-tep` có, **chưa vào cron**. Diễn tập thật: xuất 31s, nhập 78s, KHỚP. **2714/2714 xanh.**

Trước đó **P276**: **`VERSION` → `1.1.0`** (gói `P265`–`P275`). Không migration nào từ `1.0.5`; muốn
bật Google trên máy đang chạy phải chép `compose.prod.yml` + `.env.mau` mới (`nang-cap` chỉ đổi ảnh) —
`04-TRIEN-KHAI` §8. **Chưa đẩy lên registry.** **2684/2684 xanh.**

Trước đó **P275** (`0245`): **màn hình đăng nhập có số phiên bản** — dòng phiên bản ra khỏi nhánh
`!rutGon` của `ChanTrang`; câu chữ khác giữ nguyên (chốt *"giữ nội dung hiện tại và thêm phiên bản"*).
**2684/2684 xanh.**

Trước đó **P274** (`0244`): **chân trang** (`ChanTrang.tsx` — bản quyền · quyền sở hữu · phiên bản,
câu chữ khách hàng duyệt; màn hình đăng nhập chỉ dòng bản quyền; số phiên bản DỜI khỏi đáy thanh bên) và
**không bày mã lỗi**: `traceId` + `chiTiet` gỡ khỏi `LoiDaDoc` (đảo vế bày của `0088`). Màn hình *Nhật ký*
của Quản trị GIỮ cột mã tra cứu — ca quét cấm chữ ấy ở mọi `.tsx` khác. Tên công ty phía giao diện ở
`lib/cong-ty.ts` (`TEN_CONG_TY`), so thẳng với `COMPANY.name`. **2683/2683 xanh.**

Trước đó **P273** (`0243`): **gateway chỉ chuyển cookie CUỐI của mỗi phản hồi** — `setHeader` từng
dòng `entries()` thì dòng `Set-Cookie` sau đè dòng trước; giờ đặt một lần bằng `getSetCookie()`. Lộ ra
trên chồng production chạy thử (cửa sổ con Google mất cookie mã cửa sổ), không ở bộ kiểm — mọi ca HTTP gọi
thẳng service. Ca `tests/http/gateway-cookie.test.ts` dựng gateway THẬT trước một máy giả. **2674/2674 xanh.**

Trước đó **P272** (`0242`): **hết phiên ở bất kỳ cửa sổ nào — che kín, nhiều tab, Google ở ô đăng
nhập lại**. Lớp phủ `LopPhuHetPhien` (`App.tsx`) dựng bằng `createPortal` thẳng vào `body`, `z-index` 1000
(ca kiểm đòi lớn hơn MỌI `z-index`), và khoá MỌI anh em trong `body` bằng `inert` + `aria-hidden` +
`.an-khi-het-phien` — hộp lỗi của `BaoLoiProvider` là anh em của `App`, không phải con. Màn hình đổi mật
khẩu nằm trong nhánh có lớp phủ; `<Fragment key={nguoiDung.id}>` dỡ màn hình khi NGƯỜI KHÁC đăng nhập vào
lớp phủ. **Lỗi có từ `0042`**: hai tab quá 15 phút là cả hai bị đá ra (`REFRESH_REUSED` thu hồi cả họ) —
`lamMoiToken` giờ đọc bản lưu trước. Sự kiện `storage`: đăng xuất có chủ ý (dấu `csbh:dang-xuat`) ≠ dọn
phiên chết (lớp phủ, giữ nháp). Tab im lặng hỏi `/auth/me` lúc quay lại · focus · mỗi 5 phút. Google ở lớp
phủ chạy trong **cửa sổ bật lên** (`lib/google-cua-so.ts`, `BroadcastChannel` + `cua_so` ngẫu nhiên, cookie
`csbh_g_cua_so`); trang `/dang-nhap/google` không khôi phục phiên (cuộc đua xoá phiên mới). **Giới hạn**:
`BroadcastChannel` của jsdom không chuyển tin — bộ kiểm dùng bản giả; đường thật chưa kiểm bằng máy.
**2673/2673 xanh.**

Trước đó **P271** (`0241`): **đăng nhập bằng tài khoản Google** — Authorization Code + PKCE chạy ở
MÁY CHỦ (`identity/src/auth/google.*.ts`), không thư viện JS nào nên CSP không đổi; trình duyệt chỉ
điều hướng. `prompt=select_account` là hộp chọn tài khoản. **Chỉ ghép email đã có**, miền Workspace
`GOOGLE_HOSTED_DOMAIN`, tài khoản chưa kích hoạt **coi như kích hoạt** (thu hồi thư mời, không đụng
`password_hash`). State ở Redis + cookie (chống login-CSRF), mã một lần 60s ở FRAGMENT, `exchange` trả
cùng hình dạng `/auth/login` qua `hoanTatDangNhap` — một chỗ phát phiên. Không khai `GOOGLE_CLIENT_ID` là
TẮT; cấu hình là provider `CAU_HINH_GOOGLE` để bộ kiểm bật bằng `createTestAppWith`. Lớp phủ hết phiên
KHÔNG có nút Google. **Chưa nghiệm thu với Google thật** (cần client id của Công ty, `04-TRIEN-KHAI` §4).
**2634/2634 xanh.**

Trước đó **P270** (`0240`): **sao lưu/phục hồi diễn tập thật** trên chồng cô lập bằng ảnh
`ops-1.0.5`, bốn lỗ đã sửa: `restore.sh` **xoá CSDL đang chạy trước khi kiểm tệp** (giờ kiểm → nạp CSDL
tạm → đổi tên, bản cũ GIỮ dưới `csbh_truoc_phuc_hoi_<giờ>`) · mốc dọn WAL **kẹt ở bản nền đầu tiên**
(PG16 không xoá `.backup`; giờ đọc `backup_label`) · bản sao ngoài không dọn, không WAL, và WAL chép bằng
root làm PITR **dừng sớm không báo lỗi** (`cp -p`) · phục hồi lên cụm mới **không có role** (tự tạo).
Quy trình PITR ở `05-VAN-HANH` §3, **đã chạy nguyên văn**. OPS-08 cũ **xanh vô điều kiện** (không gắn
`/archive`). **Chưa làm**: sao lưu MinIO · lệnh PITR · cảnh báo `pg_stat_archiver`. Cần `1.0.6` để tới
tay khách. **2595/2595 xanh.**

Trước đó **P269** (`0239`): **tính năng *Yêu cầu cập nhật* hoãn sang phiên bản sau** — công tắc
`TINH_NANG.yeuCauCapNhat` ở `@csbh/domain-policy` (`tinh-nang.ts`), **mặc định TẮT**. Tắt: box Tổng quan
(`khoiCua`), khối lệch + nút *Tự động cập nhật* trang hồ sơ, câu hậu quả ở hộp sửa sản phẩm/khách, và ba
đường máy chủ (`impacted` rỗng · `byId` `lech: []` · `ap-dung-thay-doi` 404 `FEATURE_NOT_ENABLED`).
**Không tắt**: consumer vẫn ghi `pol.policy_impact`; gửi duyệt vẫn chụp số hiện hành (luật `0029`). **Bộ
kiểm chạy với công tắc BẬT** (`setupFiles: tests/bat-tinh-nang.ts`), ca cũ giữ nguyên. Bật = đổi mặc
định + đảo ca ghim + gỡ ghi chú `sửa 24/10` ở HDSD/YCNV (danh sách đủ ở nhật ký P269). **2586/2586 xanh.**

Trước đó **P268** (`0238`): **đổi nhóm sản phẩm** ở hộp *Sửa* (`PATCH` nhận `groupCode`), và
**đổi MÃ quy định cũng là lệch** dù ngưỡng bằng nhau (chốt khi hỏi) — `DongDaChup.ruleCode` bắt buộc, mục
RULE mang `<ngưỡng>|<mã>` hai vế khi mã đổi, số trần khi chỉ ngưỡng đổi. Đường báo đổi nhóm → box ĐÃ CÓ
sẵn (`catalog.changed` + `rules.resolve` theo nhóm hiện tại). Ba ca cũ sửa theo hành vi mới. **Lượt phá
đầu sai** — bỏ `$4` khỏi SQL làm mọi `PATCH` hỏng (bẫy `0154`); mốc đối chứng bắt được. **2576/2576 xanh.**

Trước đó **P267** (`0237`): **hộp thoại không đóng khi bấm ra ngoài** — gỡ `onMouseDown` lớp phủ
của `HopThoai`; Escape giữ; menu thả xuống không đụng. Rà 21 `<HopThoai>` + 13 `HopThoaiXacNhan`: chỉ
*Xem trước thay đổi danh mục* thiếu nút đóng → thêm *Huỷ*. Ca quét đòi mỗi khối `<HopThoai>` có nút gọi
chính biểu thức `dong` của nó. **899/899 ca giao diện xanh.**

Trước đó **P266** (`0236`): trang Người dùng — cột thao tác thành *Xem · Vô hiệu hoá · Gửi lại thư
mời* (cột có thể trống xuống cuối). **Lệch đã nêu, chưa sửa**: trang không có nút *Sửa* (*Xem* chỉ đọc từ
`0031`) trong khi HDSD viết *"Sửa đổi được họ tên"* và máy chủ có `PATCH /admin/users/:id`.

Trước đó **P265** (`0235`): **`nang-cap` chịu được ảnh bên thứ ba không kéo được** — kho
`minio/minio` đã biến khỏi Docker Hub (đo 29/09, cả thẻ ghim). Đường vòng của `len` (`0107`) gom thành
`keo_anh`, `nang-cap` gọi chung; thiếu ảnh thật thì trả `CSBH_TAG` về thẻ cũ. Ca chạy chính `scripts/csbh`
với `docker` giả. **Chưa có đường cho cài MỚI** (máy chưa từng có ảnh MinIO) — đề xuất nhân bản ảnh sang
registry của ta.

Trước đó **P264** (`0234`): **ảnh `ops` thiếu `pg_archivecleanup`** — hồi quy từ `0105` (chỉ cài
`postgresql16-client`; lệnh này ở gói máy chủ `postgresql16`). Lộ ra ở `./csbh nang-cap` thật; hệ quả rộng
hơn: MỌI lượt sao lưu từ `1.0.1` chết sau khi ghi bản nền, nên WAL chưa từng được dọn và **bản sao
`BACKUP_MIRROR_DIR` chưa từng được chép**. `VERSION` → **`1.0.5`** (`1.0.4` đã trên registry với lỗi);
nâng từ bản cũ phải đổi `CSBH_TAG` TRƯỚC rồi mới `nang-cap` (`04-TRIEN-KHAI` §8). Ca bảng tra lệnh → gói
ở `tests/http/anh-ops.test.ts`. `04-TRIEN-KHAI` thêm mục migration `0119` dừng.

Trước đó **P263** (`0233`): **cột tên sản phẩm về màu như cũ** — gỡ nền xanh nhạt, màu chữ tiêu đề
và chữ đậm tự khai của `0230`; ca quét mọi khối `.cot-khoa` cấm ba thuộc tính ấy. Của `0230` giờ chỉ còn bề
rộng sàn/trần cột tên và nút Sửa/Xoá cỡ thường. **904/904 ca giao diện xanh**; `make test` đầy đủ chưa chạy
từ P260 (demo bật).

Trước đó **P261–P262** (`0231`, `0232`), cùng ngày: khách hàng xem `0230` trên demo rồi **lùi thứ
tự cột về *Ngày · Mã · Tên* và bỏ ghim hẳn** — không cột nào của bảng sản phẩm đứng yên khi cuộn (ca quét
MỌI khối `.bang-san-pham` cấm `sticky`); màn hình và bản in lại khớp thứ tự không ngoại lệ. Giữ nền nhạt +
chữ đậm cột tên và nút cỡ thường. **`0232`**: khối *Thông tin chung* hết khoảng trống giữa khối — *Tên*
cặp với *Mã KH*, *Loại KH* xuống ô lẻ cuối (như trang khách hàng); cờ `rong` của `O` gỡ. **904/904 ca giao
diện xanh**, chạy bằng `docker run` rời vì demo bật; `make test` đầy đủ chưa chạy.

Trước đó **P260** (`0230`): **bảng sản phẩm — *Tên sản phẩm* là cột ĐẦU, khoá khi cuộn ngang và
NỔI** (nền `--mau-thuong-hieu-nhat`, chữ đậm, bóng mép phải — token mới `--bong-cot-khoa`); **cột thao tác
thôi ghim**, nút Sửa/Xoá cỡ thường. Thay ba cột khoá của `0228` (`COT_DINH` gỡ). **Chỉ màn hình** (chốt khi
hỏi): bản in giữ tên sau mã — chỗ DUY NHẤT hai bảng xếp khác nhau, ca đối chiếu thứ tự miễn đúng cột này
kèm ca ghim chỗ đứng của nó ở cả hai bên. Lượt phá *"gắn `cot-khoa` vào ô mã"* xanh với ca quét mã nguồn
→ thêm ca DOM: mỗi hàng đúng một ô khoá, là ô đầu. **2548/2548 xanh.**

Trước đó **P259** (`0229`): **chức danh người đại diện ở trang khách hàng**, và **bỏ ô *Trạng thái
khách hàng*** khỏi trang hồ sơ. Mười ba ô lẻ một, nên *Tên Hộ kinh doanh/Tên Công ty* (ô từng đi cặp với
nó) chiếm trọn hàng (`O rong` → `.o-rong`) để các cặp không đảo chéo — ca đòi đúng MỘT ô trọn hàng. Cái
mất: hồ sơ của khách ngừng hợp tác thôi nói điều ấy trên trang hồ sơ. Chỉ giao diện: **894/894 ca giao
diện xanh**, `make test` đầy đủ không chạy (demo bật, không đụng máy chủ).

Trước đó **P258** (`0228`): **bố cục trang hồ sơ**. *Thông tin chung* thành **mười bốn ô luôn có
mặt**, bảy hàng đôi — bốn ô "chỉ hiện khi có" (mỗi ô một lý do đúng) cộng lại làm *Mã KH* đổi cột giữa
các CSBH; thiếu dữ liệu thì nói thành lời. Nút **Sửa** lên hàng tiêu đề (`aria-label` giữ đủ nghĩa).
**Chức danh người đại diện** lên màn hình (ảnh chụp có từ `0101`). Bảng sản phẩm **khoá 3 cột đầu** ở
mọi khổ — bề rộng cố định, `left` = tổng bề rộng cột trước, có ca canh phép cộng; nút **Sửa/Xoá luôn
hiện**, cột ghim phải — CHỈ bảng này, sáu bảng khác giữ rê chuột `0132`. Lỗi có sẵn từ `0186`: nút
*Thêm lại* mờ suốt vì `opacity` của ô cha nhân lên con. **2546/2546 xanh.**

Trước đó **P257** (`0227`): **chỉ TDV phụ trách sửa thông tin khách hàng**. Quyền sửa của Kế
toán · Sale Admin · Quản trị (· TBP ở máy chủ) đến từ danh sách `WRITERS` của bản đầu, không yêu cầu
nào cấp (YCNV 2.4 · 2.5 · 2.7) — HDSD chỉ chép lại hành vi của mã. Luật tách theo TRƯỜNG vì cùng
`PATCH` gánh lượt đổi TDV của Quản trị: có trường nào CÓ GIÁ TRỊ ngoài `tdvUserId` thì `assertChinhTdv`
(đếm KHOÁ là chặn nhầm Quản trị — bộ kiểm dữ liệu vào trả khoá vắng dưới dạng `undefined`). Giao diện:
`suaKhachHang: ['TDV']` + vế đúng người. **Chưa làm, đã nêu**: đường LẬP khách lệch cùng kiểu (UI `TDV`,
máy chủ `WRITERS`). **SỰ CỐ CỦA CHÍNH TÔI**: script chèn quên `+ s[k:]`, `customer.test.ts` mất 47 ca mà
mọi thứ vẫn xanh — lộ ra chỉ vì tổng số ca GIẢM; đọc số ca, không chỉ chữ "xanh". **2536/2536 xanh.**

Trước đó **P256** (`0226`): **mã khách hàng sửa được — chỉ TDV phụ trách, chỉ khi khách chưa
có CSBH đang hiệu lực**; mã cũ dùng lại được. Trigger `trg_customer_code_immutable` (`0006`, CUST-15)
**gỡ** (`0123`): lý do của nó — *"hồ sơ cũ trỏ sang khách khác"* — sai, vì mọi bảng nối bằng
`customer_id`, và hồ sơ đã gửi giữ ảnh chụp `kh_ma_snap`. Chốt ở service: `assertChinhTdv`
(`NOT_OWNING_TDV`, người khác gửi lại đúng mã cũ vẫn được) · `hoSoCua` hỏi `policy`, có
`DANG_CO_HIEU_LUC` → `409 CUSTOMER_CODE_LOCKED`, fail closed · trùng → hỏi trước + bắt `23505` theo tên
`UQ_MA_KHACH`. **Bẫy: `str()` tự cắt khoảng trắng** — `str(1, …)` biến nhánh `CUSTOMER_CODE_REQUIRED`
thành mã chết, phải `str(0, …)` (lối `0175`). Biểu mẫu tự hỏi `/policies/current` khi người mở là TDV
phụ trách; giờ gọi `usePhien()` nên tệp kiểm bọc `PhienProvider`. Kèm: tìm ra nguyên nhân ca Thống kê
chập chờn (đọc `daGoi` trước khi effect kịp gọi). Tám lượt phá, tám đỏ. **2523/2523 xanh.**

Trước đó **P255** (`0225`): **trạng thái thứ mười một *Sale Admin sửa bản cứng***
(`SA_SUA_BAN_CUNG`) — đích của `KT_REQUEST_REPRINT`, tách khỏi *Sale Admin đang xử lý*. Hai lối ra:
*Bàn giao* (lại) và *Hoàn duyệt* của TBP (khách hàng chốt giữ). Có SLA, có chủ Sale Admin, cùng bước
B8 (`pending_step`). **Mốc `reprint_requested_at` của `0045` GỠ HẲN** ở cả `pol` lẫn `rpt` — nó từng
gánh đúng phân biệt này, và nó có lỗ: `0185` thêm Hoàn duyệt mà không dọn mốc (đo được trên demo).
Mọi câu *"Sale Admin đang cầm hồ sơ"* đọc hằng **`BAN_SALE_ADMIN`**; bản chép `WAITING_STATES` ở
`workflow.service` đã gỡ. Bộ lọc `reprint` gỡ; thẻ *Lỗi bản cứng* (giữ tên) đếm và lọc theo `status`.
Màu tím mận. Migration hai tệp (`0121` chỉ `ADD VALUE` — giá trị enum mới không dùng được trong cùng
transaction); `0122` chạy lại được. Ca tài liệu số viết bằng chữ giờ so với `STATUSES`. Mười một lượt
phá, mười một đỏ. **2500/2500** ở lượt chạy lại (lượt đầu 2499 — một ca Thống kê chập chờn, ngoài diff).

Trước đó **P254** (`0224`): **hồ sơ trả về TDV thì bỏ đóng băng khách hàng**, và TDV **sửa
khách hàng ngay trên trang hồ sơ**. Không phải "không sửa được" mà là "sửa rồi không thấy": `byId`
đọc ảnh chụp hễ có, và lượt trả về chỉ xoá chữ ký. Giờ đích `YEU_CAU_CHINH_SUA` xoá mười một cột
`kh_*_snap` (theo TRẠNG THÁI ĐÍCH, cùng lẽ ba cột chữ ký), đường đọc rơi về nhánh đọc sống có sẵn từ
`0101`; ai mở hồ sơ trong quãng ấy cũng thấy dữ liệu sống. Danh sách cột là CẶP `[cột, lấy giá trị]`
(`ANH_CHUP_KHACH`) dùng chung cho lượt chụp và lượt xoá, đối chiếu với `information_schema`. Nút *Sửa
thông tin khách hàng* ở khối *Thông tin chung* (điều kiện `dangSua`) mở CHÍNH `BieuMauKhachHang` từ
`GET /customers/:id` — **không** từ `hoSo.khachHang` (thiếu mã số thuế → lượt Lưu xoá trắng). Mã hồ sơ
ngoài phạm vi. Migration `0120` dọn hồ sơ đang bị trả về. **Bẫy `-t` lần hai**: năm ca `0101` đỏ dưới
bộ lọc cả trên mã nguyên vẹn — phá lại phải so với MỐC ĐỐI CHỨNG. Sáu lượt phá, sáu đỏ.

Trước đó **P253** (`0223`): **số điện thoại khách hàng đúng 10 chữ số** — ô vẫn tuỳ chọn,
gõ sai thì đỏ dưới ô và nút Lưu xám; máy chủ chốt `CUSTOMER_PHONE_INVALID` và **lưu bản chuẩn**
(`chuanSoDienThoai` bỏ cách/chấm/gạch, trả về giá trị — lối `0205`), bản chép `laSoDienThoai` ở giao
diện, một bảng ca đối chiếu hai bản. **Chức danh người đại diện là ô chọn** *Giám đốc* · *Chủ hộ kinh
doanh* · *Khác* — lưu CÂU CHỮ, chữ cũ ngoài danh sách mở thành *Khác*. Nút chốt hộp thoại thêm sản
phẩm *Thêm dòng* → **Xác nhận** (nút ở bảng đã là *Thêm sản phẩm* từ P119). Bẫy: `base()` của
`customer.test.ts` đè `phone` SAU `...over`. Năm lượt phá lại, năm đỏ; demo dựng lại, 38/38 số chuẩn.

Trước đó **P252** (`0222`): **con mắt hiện/ẩn ở MỌI ô mật khẩu** — sáu ô ở ba màn hình, một
component `OMatKhau` (`Chung.tsx`). Ca quét mã nguồn cấm `type="password"` ngoài `Chung.tsx`; nút
phải `type="button"` (trong `<form>` nó mặc định là nút GỬI); nhãn *"Hiện mật khẩu"* làm
`getByLabelText(/Mật khẩu/i)` khớp hai phần tử — tìm ô bằng `/^Mật khẩu/`. Ba lượt phá lại, ba đỏ.

Trước đó **P251** (`0221`): **khối *Lý do gần nhất* chỉ hiện khi còn việc phải làm** — ở
*Yêu cầu chỉnh sửa*, hoặc ở `SA_DANG_XU_LY` khi lý do gần nhất là `KT_REQUEST_REPRINT`. Luật ở máy chủ
(`policies/ly-do.ts`, `lyDoTraLai: null` ngoài hai lúc ấy); đường lùi `lastReason` của giao diện **gỡ**
vì chuỗi ấy sống qua mọi bước sau. Đảo ca `0189` *"gửi lại vẫn giữ lý do cũ"*. Vế Sale Admin hỏi
HÀNH ĐỘNG, vì `SA_DANG_XU_LY` cũng là bước thường sau tiếp nhận L1. Hai lượt phá lại, hai đỏ.

Trước đó **P250** (`0220`): **mỗi khách hàng chỉ một hồ sơ CSBH đang xử lý** — sáu trạng
thái của `CHUA_DUYET_XONG`; không tính *Đang có hiệu lực*, *Hết hiệu lực*, *Đã xoá* và *Quá hạn duyệt*
(chốt khi được hỏi). Chỉ mục `uq_policy_dang_do_moi_khach` thay chỉ mục Nháp của `0197`, mã lỗi mới
`POLICY_IN_PROGRESS` cạnh `DRAFT_EXISTS`, `phienBanSau` hỏi theo khách bằng CHÍNH câu SQL của chốt
chặn, cảnh báo *"bản mới đang dở"* của `0191` gỡ. **Migration DỪNG trên CSDL còn dữ liệu cũ** — CSDL
demo cũ có 22 khách × 4–6 hồ sơ dở; bộ nạp demo viết lại quanh bộ cấp khách `dangDo` (tdv01 lên 32
khách). Lượt phá lại định hình khối ca: thu phép kiểm service về `NHAP` mà chỉ mục còn thì chỉ ca THỨ
TỰ với `NEW_VERSION_REQUIRED` đỏ. Tám lượt phá lại, tám đỏ.

Trước đó **P249** (`0220`): **khối *Thông tin chung* của hồ sơ — nhãn ở trên, giá trị ở
dưới**, dùng CHÍNH lớp `the-so` của trang khách hàng. Luật nhãn-trái `.tom-tat-nhom dl` đặc hơn và
thắng, mà nó vẫn còn chủ (`ChiTietMau`), nên nó đổi thành `:not(.the-so)`; cột nhãn `auto` của `0179`
gỡ theo. Ba lượt phá lại, ba đỏ.

Trước đó **P248** (`0219`): **nhãn *Nháp* đổi sang ô liu — vàng lục** (`#5a6a10` / `#f1f5d8`,
tối `#c5d36a` / `#252a0d`), khách hàng chọn trong ba phương án. Màu cũ `#6b5f56` có sắc 26° nhưng
**bão hoà 11%** — mắt đọc ra XÁM, lẫn với *Hết hiệu lực* / *Đã xoá*; đọc mã màu không thấy, phải đo.
**LỖ HỔNG THẬT CỦA CHẶNG**: chú thích `tokens.css` khẳng định từ `0064` rằng mọi cặp đạt AA và
*"`nguon-giao-dien.test.ts` canh chỗ này"* — **không ca nào đo tương phản**. Giờ có ca đo mười khoá ×
ba khối, cộng ca ghim Nháp ở dải ô liu (bão hoà ≥ 40, sắc 55°–95°, cách mọi trạng thái có sắc ≥ 30°).
Kèm một câu HDSD sai từ `0155` (cặp xám đá nói hai lần, vế *Từ chối + Quá hạn* bị thay tên mà không
đọc lại). Sáu lượt phá lại, sáu đỏ.

Trước đó **P247** (`0218`): **`./csbh upgrade` — lên bản mới nhất, xoá sạch dữ liệu, giữ địa
chỉ đường hầm**, và **`VERSION` lên `1.0.3`**. Câu hỏi đi kèm (*"đóng gói và triển khai có đổi gì
không"*) trả lời bằng số đo: `deploy/`, `cai-dat.sh`, `csbh`, `dong-goi.sh` không đổi một dòng từ
`1.0.2`, không migration mới — thứ lệch là `VERSION` đứng yên trong khi P234–P246 chưa đóng gói.
**THẺ `latest` ĐẢO MỘT QUYẾT ĐỊNH ĐÃ GHI HAI CHỖ** (*"không bao giờ là `latest`"*), và cả hai lý do cũ
vẫn đúng — ranh giới giữ chúng: **`latest` sống trên registry như CON TRỎ, không bao giờ vào `.env`**.
Nó đứng được nhờ một dữ kiện phải đo trước: **ảnh `service` và `ops` KHÔNG tự biết mình là bản nào**
(nhận `APP_VERSION` từ `.env` lúc chạy), nên ghi `CSBH_TAG=latest` là mười service tự báo phiên bản
là `latest`. Chữa bằng **nhãn OCI trên cả ba ảnh**: `upgrade` kéo `…-latest`, đọc số, gắn thẻ số lên
ảnh ngay trên máy, ghim CON SỐ vào `.env`; nhãn rỗng thì DỪNG. **XOÁ DỮ LIỆU TRÊN CHỒNG PRODUCTION
phải đi vòng SEC-14** — chép `-e NODE_ENV=` của `make demo-reset` vào `./csbh` là biến SEC-14 thành
hình vẽ trên đúng máy nó bảo vệ; nên lệnh con `csbh-ops lam-sach` đòi `XAC_NHAN_XOA_SACH=XOA-SACH`,
**gọi** `reset-db.sh` chứ không chép `DROP DATABASE`, và chốt `NODE_ENV` của `reset-db.sh` giữ nguyên
cho mọi người gọi khác. **`cloudflared` được ĐO**: không `$DC pull` trần (nó kéo cả
`cloudflare/cloudflared:latest`), không `--force-recreate`, và id container ghi trước/sau. **Bốn lượt
phá lại XANH, ba cái cùng một lớp — phép quét trúng nhầm chuỗi thứ hai** (khối cảnh báo phía trên,
`exit 1` của lượt hỏi khác, chuỗi thẻ trong lệnh `docker tag`), cái thứ tư vì **chú thích của chính
nhánh nhắc tên hàm**; chữa chung: hỏi CHÍNH cấu trúc cần có, không hỏi một chuỗi có mặt ở đâu đó.
**Dựng thật**: nhãn đọc qua `ops-latest` ra `1.0.3`; `lam-sach` trên ảnh `ops` thật với
`NODE_ENV=production` từ chối/xoá đúng, và `reset-db.sh` gọi thẳng vẫn từ chối; đoạn dọn MinIO chạy
nguyên văn trong một MinIO cô lập với mật khẩu chỉ nằm ở tệp bí mật. **SỰ CỐ CỦA CHÍNH TÔI, bắt được
trước khi thành thiệt hại**: lượt thử MinIO đầu chạy trên kho của chồng kiểm — **mà bucket `csbh` ở
đó là của demo, 93 object**; lượt dọn không chạy chỉ vì biểu thức trích đoạn hỏng. **2408/2408 xanh**,
phủ luôn P245–P246.

Trước đó **P246** (`0217`): **rà toàn bộ tài liệu theo triển khai thật**. Bốn tệp trôi bốn mức, và
ranh giới không ngẫu nhiên — hai tệp có luật bắt đồng bộ (YCNV, HDSD) thì khớp, ba tệp không ai nhắc
thì trôi theo tốc độ của việc chúng mô tả. **Lớp lệch thứ BA mà `0178` không có công cụ để thấy**:
`KIEN-TRUC` khai `applied_date` như một cột đang sống, mười sáu chặng sau khi `0180` `DROP` nó — tìm
ra bằng cách **hỏi `information_schema`** chứ không đọc. Chốt chặn mới `tests/db/tai-lieu-luoc-do.test.ts`
**không quét migration dù rẻ hơn** (`cpbh`, `cpbh_total`, `net_price` nằm trong danh sách `DROP
COLUMN` vì bị xoá rồi dựng lại dưới kiểu khác). `01-CHAY-TEST` **mô tả đúng thiết kế `0156` đã bác
bỏ**; `02-CHAY-DEMO` dạy khai ba danh mục đã gỡ từ `0026`.

Trước đó **P245** (`0216`): **bấm ra ngoài thì ô chữ giá trị cũ đóng** — lỗi của chính `0215`,
người dùng tìm ra. Ô chữ hiện ra từ **BA NGUỒN ĐỘC LẬP** — `:hover`, `:focus`, và lớp `dau-mo` do
state React — nên bấm ra ngoài tắt hai nguồn đầu mà nguồn thứ ba nằm lại, vì nó chỉ đảo khi bấm lại
ĐÚNG cái dấu ấy. **Không lộ ra lúc thử bằng chuột** vì hai nguồn kia tự đóng. Hệ quả thứ hai cùng gốc
và nặng hơn, người dùng chưa nêu: mỗi dấu giữ state RIÊNG (chúng không loại trừ nhau như `dangMo` của
`0204` vốn là một tập ở cấp bảng), nên bấm năm dấu là năm ô chữ cùng đè lên bảng. **HAI LỚP, và lớp
thứ hai KHÔNG thừa**: `onBlur` lo chuột · bàn phím · lượt bấm sang dấu khác, nhưng đường bấm sinh ra
chính là để phục vụ CẢM ỨNG, mà trên iOS Safari một cú chạm không phải lúc nào cũng trao tiêu điểm
cho `<button>` — nút chưa từng nhận tiêu điểm thì cũng không bao giờ mất. Nên thêm listener
`pointerdown` cấp tài liệu, **chỉ gắn trong lúc đang mở**; `pointerdown` chứ không `click` (nó nổ
trước), và vế `contains` giữ cho cú chạm vào chính cái dấu đi đường `onClick` — thiếu nó thì một lượt
bấm đi hai bước ngược nhau và cái dấu thành nút không bao giờ tắt. **LƯỢT PHÁ LẠI XANH ĐỊNH HÌNH HAI
CA KIỂM MỚI**: gỡ hẳn listener mà cả 65 ca vẫn xanh — ba ca đầu đều đi qua `onBlur`, vì
`userEvent.click` LUÔN kéo theo một lượt đổi tiêu điểm. Ca đúng phải **bắn thẳng một `pointerdown`,
KHÔNG đụng tiêu điểm** (kèm một khẳng định nói ra điều đó, nếu không nó lại lặng lẽ trôi về đường
`onBlur`), và phải bọc `act()` — sự kiện bắn ngoài hệ sự kiện React thì lượt `setState` không vẽ lại
ngay, thiếu `act()` là ca kiểm đọc **lần vẽ CŨ** rồi đỏ ở chỗ không có gì sai. Lượt phá `[nut.current]`
làm phụ thuộc `useEffect` **xanh có lý do**: ở render mà `mo` thành `true` thì `nut.current` đã đổi từ
`null` sang phần tử thật nên effect vẫn chạy — bẫy `0172` không cắn ở đây; cái sai của nó là listener
thôi được gỡ ở lượt đóng, một rò rỉ không quan sát được. **845/845 ca ngoại tuyến xanh; `make test`
đầy đủ chưa chạy ở chặng này.**

Trước đó **P244** (`0215`): **dấu tam giác cạnh giá trị đã đổi**, thay hẳn hàng *bản trước* của
`0204`/`0213`/`0214`. Xanh hướng lên khi giá trị mới lớn hơn, đỏ hướng xuống khi bé hơn, rê chuột thì
hiện giá trị cũ. **MÁY CHỦ KHÔNG ĐỔI MỘT CHỮ NÀO CỦA HỢP ĐỒNG** — `SQL_BAN_TRUOC_TRA_VE` vẫn trả cả
dòng ở bản trước cộng danh sách khoá đã đổi, vì cả hai vẫn cần; thứ giao diện tự làm lấy là **CHIỀU**,
và đó không phải phép so thứ hai đi ngược `0213`: *"ô này có đổi không"* vẫn của máy chủ (nó so trên
`numeric` nên `615000` và `615000.00` là một), còn ở đây hai giá trị **đã được khẳng định là khác
nhau** và việc còn lại là xếp thứ tự hai con số. **CÂU TRẢ LỜI THỨ HAI CỦA KHÁCH HÀNG LÀ MỘT LUẬT
NGHIỆP VỤ MỚI**: hỏi bày thế nào cho ô *Ghi chú* (thứ không có lớn bé), họ trả lời *"ghi chú không
phải là trường để đánh giá sản phẩm có bị chỉnh sửa không"* — đảo một phần chốt `07/09`, và ranh giới
đọc ra được từ bốn trường còn lại: **cả bốn đều đi ra tờ giấy khách hàng ký**. `note` rời khỏi CẢ HAI
danh sách; cái mất đã nêu: sửa ghi chú thôi thì trên hàng không còn dấu vết nào. **`khac` là câu trả
lời THẬT, không phải nhánh lỗi** — một khoản CPBH vừa có giá trị từ chỗ trống đã đổi mà không lớn hơn
cái gì; dấu tròn hổ phách, rê vào vẫn hiện giá trị cũ. Khoản CPBH là chỗ DUY NHẤT giao diện được so
hai bên (máy chủ chỉ nói được *"mảng đã đổi"*), và phép so ở đó là **so chuỗi thô** — đúng ngữ nghĩa
`IS DISTINCT FROM` trên `bigint[]`, áp cho từng phần tử. **NGÀY: hai vế tới dưới HAI HÌNH**, và so
`getTime()` thì lệch bảy tiếng, **nhỏ hơn một ngày nên ra đúng thứ tự — đúng TÌNH CỜ**; thêm
`ngayISO()` vào `format.ts` quy cả hai về ngày lịch Việt Nam, `ngay()` viết lại trên nó. **LƯỢT PHÁ
LẠI XANH LÀ PHÁT HIỆN CỦA CẢ CHẶNG**: thêm `'note'` lại vào `O_BAN_TRUOC` mà 62 ca giao diện vẫn xanh
— **không ô nào gọi `<Dau o="note">`**, nên khoá thừa là mã chết cho tới ngày ai đó đọc danh sách rồi
tin rằng ghi chú có mang dấu; thứ bắt được phải là một phép ĐỐI CHIẾU với máy chủ, nên phần thuần dời
sang `apps/web/src/lib/ban-truoc.ts` (`tests/http/` không bật `jsx` — cùng đường `0172`) và có ca đòi
hai danh sách **bằng nhau kể cả thứ tự**. Một ca `0180` phải **ĐẢO CHIỀU** (*"đổi CHỈ GHI CHÚ cũng là
Chỉnh sửa"*), và lượt `grep` trước khi gõ **không thấy nó** vì chuỗi `'CHINH_SUA'` nằm cách chữ `note`
ba dòng — thứ tìm ra là lượt chạy cả bộ, **1 đỏ trên 2389**. **2389/2389 xanh.**

Trước đó **P243** (`0214`): **hàng *bản trước* khớp TỪNG CỘT** với dòng ở trên, thay bảng dọc của
`0213` — *"so hai con số cùng cột thì mắt chỉ cần đi thẳng xuống"*. `colSpan` chính là thứ làm các con
số không thẳng cột. Ô *CPBH* tổng phải thêm ở MÁY CHỦ chứ không cộng mảng ở trình duyệt (`cpbh_total`
là cột SINH). **LỖI CỦA CHÍNH LƯỢT SỬA**: `cpbhTotal` chèn nhầm vào `TRUONG_SO_VOI_BAN_TRUOC` (tập
quyết định NHÃN) vì hai danh sách có chung dòng `{ khoa: 'cpbh', … }` và phép thay chuỗi dừng ở lần
khớp đầu — **không ca kiểm nhãn nào đỏ**, vì tổng đổi thì mảng cũng đổi; thứ bắt được là ca ghim TẬP
KHOÁ, ở tận lượt chạy cả bộ. Chốt chặn: ghim tập khoá của TỪNG danh sách bằng `toEqual`. Vế THẺ giữ
bảng dọc (dưới 640px không còn cột nào để khớp).

Trước đó **P242** (`0213`): bảng chi tiết bày **cả dòng ở bản trước**, ô đổi bôi vàng — đảo NỘI DUNG
của `0204`, giữ cơ chế mở. Giao diện **không tính gì**: `cpbh_total`, `net_price`, `over_threshold` là
cột SINH, `discount_rate` và `threshold_snap` là cột LƯU, nên bản trước đã có đủ mọi con số. **`doi`
đến TỪ MÁY CHỦ, không do giao diện so hai bên** — máy chủ trả số dưới dạng chuỗi nên `615000` và
`615000.00` là hai chuỗi khác nhau trong khi `IS DISTINCT FROM` trên `numeric` nói chúng là một; ô
vàng sẽ nói dối ở đúng chỗ không ai kiểm lại được. **HAI TẬP TRƯỜNG, hai câu hỏi**: tập quyết định
nhãn (thứ TDV gõ) và tập bày ra (rộng hơn, thêm con số dẫn xuất).

Trước đó **P240–P241** (`0211`, `0212`): **hộp xem ảnh chỉ còn câu hướng dẫn**. `0211` đếm ra rằng ở
cỡ vừa khung — trạng thái MỌI tấm ảnh mở ra — hai trong ba nút đang xám, nên hai nút `−`/`+` là một
đường THỨ HAI tới việc lăn chuột đã làm được. `0212` bỏ nốt nút phần trăm, và **bỏ được vì một dữ kiện
phải KIỂM**: cái nút làm HAI việc (về mức 1 **và** đưa ảnh về giữa), mà `dungPhong` đã kẹp ở
`PHONG_MIN = 1` rồi `datLech({x:0,y:0})` — nên lăn ngược hết cỡ cho ra đúng trạng thái nó từng dựng
lại. Ca kiểm **ĐỔI TẦNG chứ không đổi số**: mệnh đề chuyển từ MỘT CÁI NÚT sang MỘT TÍNH CHẤT của phép
kẹp, đúng chỗ luật nằm từ đầu.

Trước đó **P239** (`0210`): **bản xem PDF và ảnh phủ kín màn hình, bỏ khung bọc** — lượt thứ NĂM của
cùng một dòng CSS (`0073` → `0129` → `0130` → `0164` → `0210`), và là lượt gỡ chính cái cơ chế: bề
rộng khoá theo CHIỀU CAO nên trên màn hình 16:9 một tờ A4 dọc chỉ dùng được ~2/3 bề ngang dù hộp đã
cao hết cỡ. Ba thứ giữ lại, mỗi thứ chặn một kiểu hỏng: **dải nút** (phủ kín màn hình thì không còn
mép lớp phủ để bấm ra ngoài, nên nút Đóng thành đường thoát DUY NHẤT nhìn thấy được) · **ảnh vẫn chặn
ở cỡ THẬT** (luật `0164` đổi chỗ chứ không mất) · **Word/Excel giữ hộp thoại thường**. `min-height: 0`
trên khung và thân hộp là thứ giữ hàng nút khỏi trôi khỏi màn hình.

Trước đó **P238** (`0209`): mẫu rút gọn bỏ hai dòng ngày duyệt — và **hai dòng không cùng giá**: dòng
dưới Kế toán bỏ tự do, dòng dưới TBP vẫn nằm trong sáu mục bắt buộc nên bỏ nó là mẫu rút gọn trả
`TEMPLATE_MISSING_REQUIRED` **lúc khởi động service**, xa nhất có thể khỏi chỗ gây ra. Chữa bằng
**MIỄN TRỪ (`MIEN_O_RUT_GON`), không phải hai danh sách** — khai phần LỆCH thì mục bắt buộc thứ bảy ai
đó thêm vào sau này tự lan sang cả hai loại (cùng lối `0169`: một mảng cho ra hai thứ tự), và
`NGUON_BAT_BUOC_HO_SO` giữ nguyên tên nên **26 chỗ trong bộ kiểm không phải sửa dòng nào**.

Trước đó **P237** (`0208`): **ô nhập ngày `dd/mm/yyyy`**, và một lượt rà mọi chỗ hiển thị ngày. **PHÉP
ĐO MỞ ĐẦU QUYẾT ĐỊNH CẢ CHẶNG**: dựng bốn ô `<input type="date">` trên Chromium thật, một không khai
`lang` và ba khai `vi` · `vi-VN` · `en-GB` — **cả bốn ra `MM/DD/YYYY`**. Chromium định dạng theo ngôn
ngữ GIAO DIỆN của trình duyệt, không theo tài liệu; nên không tồn tại bản sửa kiểu *"thêm một thuộc
tính"*, và cách sửa hấp dẫn nhất (`lang="vi"`) *trông* đúng, chạy không lỗi, còn hiện đúng trên máy
người sửa. Chốt: ô chữ tự vẽ + nút lịch mượn `showPicker()` (ô `type=date` ẩn **không được**
`display: none`, và nút VẮNG MẶT khi trình duyệt không có hàm ấy). Lượt rà tìm ra **một lớp lỗi khác
hẳn**: ba chỗ dựng một NGÀY TRÊN LỊCH từ `toISOString()` — sai đúng bảy tiếng mỗi ngày, và không cái
nào làm gì đỏ vì hôm qua cũng là một ngày hợp lệ (bẫy `0128`, lần thứ tư). **Ranh giới là nửa quan
trọng**: `toISOString()` để gửi một MỐC THỜI GIAN thì ĐÚNG; chỉ phép lấy một NGÀY (`.slice(0, 10)`)
mới sai — chốt chặn là một ca QUÉT MÃ NGUỒN cấm đúng khuôn ấy (`0208b` mở rộng sang `scripts/`).

Trước đó **P236** (`0207`): bốn con số của hộp thoại thêm dòng trên một hàng, **cột BẰNG NHAU** — và
đó là luật NGƯỢC với `0172`/`0179`/`0206`, vì **bốn con số này đổi theo TỪNG PHÍM người dùng gõ**: cột
đo theo nội dung thì mỗi chữ số thêm vào làm ba ô không liên quan nhảy chỗ. Ca kiểm nối HAI THẾ GIỚI —
số cột khai ở `app.css` phải bằng số ô dựng ra trong DOM — vì một ca chỉ đọc CSS sẽ xanh mãi mãi kể
cả khi ai đó thêm ô thứ năm.

Trước đó **P235** (`0206`): **một khối thông tin ở đầu trang hồ sơ**, trạng thái cạnh mã. Hai thẻ cũ
không cân đối vì đếm ra bốn ô và tám ô, nên khoảng trống rơi đúng nửa trên bên trái. Phần thật nằm ở
chỗ không ai nhìn thấy: **tiêu đề nhóm đang gánh nghĩa cho ba cái nhãn** — bỏ chữ *Khách hàng* mà giữ
nguyên *Mã* · *Loại* · *Trạng thái* thì `Mã` đứng cạnh `Phiên bản` trong khi mã hồ sơ là `<h1>` của
chính trang, và ô *Trạng thái* của khách (chỉ hiện khi đã ngừng hợp tác) đọc ra là trạng thái hồ sơ.

Trước đó **P234** (`0205`): **Tỉnh/Thành phố là ô chọn, 63 đơn vị**. Đo trước khi hỏi: cùng một thành
phố nằm trong dữ liệu dưới **ba** lối viết, bộ kiểm còn lối thứ tư — mà chuỗi ấy đi thẳng ra dòng địa
chỉ trên bản CSBH hai bên ký. Chốt ở **TẦNG ỨNG DỤNG**, không `CHECK` ở CSDL, **không migration quy
đổi** (khách hàng chọn dựng lại từ dữ liệu sạch). **`chuanTinhThanh` TRẢ VỀ một giá trị, không gật
đầu**: tiếng Việt viết được bằng HAI dạng Unicode (NFC/NFD) trông giống hệt nhau, nên một hàm boolean
sẽ xanh rồi service ghi nguyên chuỗi NFD xuống CSDL — đúng cái lộn xộn cả chặng dựng ra để dẹp. Giá
trị cũ ngoài danh sách **bày ra và `disabled`**: thiếu vế ấy thì lượt Lưu tiếp theo, dù chỉ sửa số
điện thoại, **âm thầm ghi đè địa chỉ pháp nhân**. Mục RỖNG đứng đầu cũng bắt buộc — `<select>` không
có mục `value=""` thì trình duyệt tự chọn mục đầu tiên.

Trước đó **P233**: nâng phiên bản lên **`1.0.2`** (`1.0.1` cắt ở P199; `1.0.2` gói `0172`–`0204`).
`VERSION` là nguồn DUY NHẤT, canh bằng `VER-04`; cái giá nằm ngoài mã — **mỗi lần giao phải là một số
MỚI**, dựng lại cùng thẻ là ghi đè trên registry và `docker compose pull` không kéo gì cả.

Trước đó **P232** (`0204`): dòng *Chỉnh sửa* nói ra nó đổi những gì — chặng dựng ra
`TRUONG_SO_VOI_BAN_TRUOC` như **DỮ LIỆU**, và cả hai biểu thức SQL sinh ra từ nó: nhãn và bảng chi
tiết là hai câu trả lời cho cùng một câu hỏi, gõ tay hai lần là lượt thêm trường thứ sáu sửa một chỗ
rồi quên chỗ kia, và `tsc` không canh được gì vì cả hai là chuỗi. Bản in canh bằng cách **không thêm
trường vào `internal.controller`** — cửa duy nhất `document` và `reporting` đọc hồ sơ.

Trước đó **P231** (`0203`): **sửa một dòng thì Giá bán Công ty là giá HIỆN HÀNH**. Cùng gốc với
`0201`, ở nửa tôi đã cầm trên tay rồi đặt xuống: câu *"đường LẬP hồ sơ giữ nguyên `0029`"* đúng cho
`create` và **sai cho `addLine`/`updateLine`** — chúng không phải lượt LẬP, chúng là TDV đang ngồi sửa
một dòng, hôm nay. Vế không ai báo: `updateLine` chụp lại giá ở MỖI lượt sửa, nên **sửa một ô chẳng
liên quan gì tới giá sẽ ghi đè ngược con số vừa cập nhật** — và từ `0202` ngay cả cột trạng thái cũng
không lộ ra gì. Chỗ tốn công: `customer.on` làm HAI việc (tra bảng giá **và** ghi `ngay_ap_dung`) với
một chú thích khẳng định hai con số *"không thể lệch nhau"* — lượt này cần chúng lệch.

Trước đó **P230** (`0202`): **Giá bán Công ty đổi so với bản trước cũng là *Chỉnh sửa***. Một dòng
SQL, và cả chặng nằm ở chỗ **lý do cũ đã chết từ sáu chặng trước mà không ai gỡ**: `0180` loại cột ấy
vì *"`lamMoiDong` chụp lại ở mỗi lượt đọc"*, mà `0194` gỡ đúng mệnh đề ấy. **Một chú thích giải thích
vì sao KHÔNG làm X thì không có gì đỏ khi tiền đề của nó mất** — nó chỉ lặng lẽ tiếp tục thuyết phục
người đọc sau. Giữ NGUYÊN VĂN lập luận cũ rồi viết ra nó chết ở đâu. Khách hàng đúng ở điểm không ai
nêu lúc chốt: cột *Tỷ lệ CK cũ* chỉ hiện cho dòng *Chỉnh sửa*, nên trước `0202` nó **tắt đúng ở những
dòng cần nó nhất**.

Trước đó **P229** (`0201`): hai lỗi người dùng báo cùng lúc, **cả hai là hệ quả của một tiền đề không
ai viết ra**. (1) Nhận lời mở bản Nháp thì hộp thoại nằm lại: gọi `di()` rồi bỏ mặc state là mã sai ở
khắp nơi, chỉ có điều trang đích thường là màn hình KHÁC nên React tháo cả cây — đây là chỗ DUY NHẤT
mà trang đích là chính màn hình đang đứng với một id khác. Hai nửa, hai lý do: `xacNhan` tự đóng (hợp
đồng của hộp thoại) và **`key={id}`** (câu trả lời cho *"trang này thuộc về hồ sơ nào"*, và là nửa
đóng được cả LỚP — hơn mười ô state của một hồ sơ, trong đó hai danh sách TÊN MẶT HÀNG). (2) **Lượt
đổi giá biến mất khỏi phiên bản mới**: hai luật đúng cộng lại thành một **câu lệnh rỗng** — `0180` bảo
tra danh mục theo ngày áp dụng của DÒNG, `0123` bảo mọi lượt đổi giá hiệu lực TỪ HÔM NAY, nên so ảnh
chụp của ngày X với bảng giá của ngày X **không bao giờ tìm ra được gì**. Không dừng ở một cảnh báo
mất tích: `lamMoiDong` đọc cùng bộ số nên nút trả `conLai: 0`, gửi duyệt chụp lại đúng số cũ,
`STALE_LINE` không có gì để chặn — **bản CSBH mới đi hết mười bước rồi được ký với giá đã lỗi thời**.
Chữa bằng `ngayTraDanhMuc = max(ngày áp dụng, hôm nay)`, **không phải "luôn hôm nay"** (vế ấy hỏng
theo chiều ngược: dòng đề ngày tháng sau sẽ bị ghi đè bằng giá hôm nay).

Trước đó **P228** (`0200`), năm việc của một lượt phản hồi: (1) nút *Lập phiên bản mới* bấm không có
gì xảy ra — `DRAFT_EXISTS` khai `dang: 'im'` có chủ ý, mà lối tắt `0191` không có nhánh ấy nên nó nuốt
lỗi rồi đứng yên; chữa bằng cách để hộp thoại **BIẾT TRƯỚC**, và **HAI hộp thoại chứ không hai nhánh**
(đấu nhầm `xacNhan` nghĩa là người dùng bấm *Mở bản Nháp* rồi hệ thống đi lập một hồ sơ). (2) Box *Yêu
cầu cập nhật* kể cả hồ sơ *Nháp*: `pol.policy_impact` từ nay có **HAI vai trò** — ở box nó là một CHỈ
MỤC (*"hồ sơ nào đáng mở ra xem"*), còn màn hình hồ sơ vẫn TÍNH TẠI CHỖ và đó mới là câu trả lời có
thẩm quyền; nửa còn lại là dấu vết phải bị QUÊN khi chính dòng được ghi lại tay. (3) Mặt hàng vô hiệu
hoá thì nút rút luôn khỏi CSBH — **CỜ, không phải hành vi mặc định**: lượt GỬI DUYỆT cũng gọi
`lamMoiDong`, bật mặc định là hồ sơ âm thầm mất một mặt hàng ngay lúc rời tay người lập. (4) **CSBH có
hiệu lực thì MỌI dòng là *Đang áp dụng*** — và vế khách hàng không nêu: cột *Tỷ lệ CK cũ* phải tắt
theo, để nó còn số là dựng lại bằng một cột số cái phân biệt vừa được yêu cầu bỏ đi. (5) Giảm số hồ sơ
*Yêu cầu cập nhật* của bộ nạp demo từ 95 xuống.

Trước đó **P227** (`0199`): **tự động cập nhật chịu được sản phẩm vắng mặt**. Phép đo quyết định cả
chặng: hai hồ sơ **cùng hai dòng, cùng trạng thái danh mục**, khác đúng một chuyện — hồ sơ đóng băng
báo lệch, hồ sơ Nháp nói *"không có gì lệch"*. Phép so đúng là một bản (`soSanhLech`); thứ bị chép làm
hai là **bước đi lấy ảnh chụp TRƯỚC khi so**, và chỉ một bản chịu được sản phẩm vắng mặt. `traAnhChup`
có nhánh lùi từ `0083` kèm chú thích **nói đúng cái bẫy này** — hiểu biết ấy CÓ trong repo, viết rõ,
đúng một chỗ, và `0194` thêm người gọi thứ hai không thừa kế được gì: **một chú thích cảnh báo không
đi theo được người gọi mới; chỉ có hàm mới đi theo**. Kèm `.catch(() => [])` biến một lỗi thành một
lời nói dối: `[]` mang hai nghĩa loại trừ nhau — *"đã so, không lệch gì"* và *"không so được"*.
**Ranh giới là nửa quan trọng hơn**: chịu được *vắng mặt* thì đúng, chịu được *tra hụt* thì sai theo
hướng PHÁ DỮ LIỆU. **Hậu P227**: `make demo-mau` chết vì `0197` — **lần thứ BA bộ nạp demo bị bỏ quên
trong một lượt đổi luật** — và vế ít ai nghĩ tới là **khách đang giữ Nháp thì không lập thêm được hồ
sơ NÀO nữa**, kể cả lượt lập phiên bản mới.

---

## Trạng thái trước đó (10/09/2026)

Chặng cuối của giai đoạn ấy là **P226** (`0198`): **mã hồ sơ do TDV đặt** — hệ thống đề xuất lúc lập, sửa được bằng
bút chì ở tiêu đề khi còn *Nháp*, và không cho trùng. **TIỀN ĐỀ TÔI ĐO SAI, và cách nó lộ ra là bài
học**: báo cáo *"`pol.policy.code` chưa có ràng buộc duy nhất nào"* rồi viết hẳn migration `0119` —
sai, cột khai `code text UNIQUE NOT NULL` ở **`0001_init.sql`**, còn tôi `grep` `0007_policy.sql`
(tệp chứa `next_policy_code()`). Lộ ở lượt CHẠY THẬT: ca trùng mã trả `500`, log nói ràng buộc tên
**`policy_code_key`** — tên Postgres TỰ ĐẶT cho một `UNIQUE` khai inline. **Một `grep` mã nguồn không
bao giờ tìm ra cái tên ấy vì nó không tồn tại trong mã nguồn**; chỗ duy nhất trả lời *"cột này có
ràng buộc gì"* là `pg_constraint`. `0119` xoá hẳn; tên thành hằng `UQ_MA` kèm ca kiểm hỏi thẳng CSDL.
**LỖ HỔNG CÓ SẴN, và là ĐIỀU KIỆN của chặng**: `render.controller` + `contracts.controller` nhét tên
tệp thẳng vào `filename="…"` — an toàn suốt từ `0011` nhờ một tiền đề KHÔNG AI VIẾT RA (*chuỗi này là
máy sinh*), và TDV gõ được mã là một `"` thoát ra khỏi header, `\r\n` chèn được header mới. Ba đường
tải dựng header theo HAI cách, `files.controller` vốn đã đúng RFC 5987 — bản lệch có sẵn, chưa ai đối
chiếu; gom về **`tenTepTaiVe`** ở `http-kit`. **HAI NỬA đều cần**: `chuanHoaMa` chặn ở đường VÀO,
`tenTepTaiVe` đúng dù tên tệp tới từ đâu (mã cũ chưa từng qua nửa đầu). Ba quyết định khách hàng chốt:
mã **TỰ DO** (ép khuôn thì *"sửa"* thu còn đổi số thứ tự) · **giữ chỗ VĨNH VIỄN** (ngược `0114`: mã số
thuế định danh PHÁP NHÂN đang sống, mã hồ sơ định danh VĂN BẢN còn trong nhật ký) · **sửa chỉ ở
`NHAP`**, không phải cả `EDITABLE`. **CÁI GIÁ TÔI NÊU LÚC CHỐT KHÔNG TỒN TẠI**: bản Nháp xoá là xoá
HẲN dòng (`0035`) nên mã dùng lại được — hai vế, hai ca kiểm. Đề xuất mã **ĐỐT một số** của dãy có chủ
ý (cách kia cho hai TDV cùng một mã). **HAI LỖI trong mã của chính chặng**: `layJson<{code:string}>`
là một **LỜI HỨA, không phải phép kiểm** — thân thiếu `code` thì biến khai `string|null` mang
`undefined`, và `ma.trim()` ném `TypeError` NGAY TRONG tay bấm nên nút không làm gì mà không lỗi nào
hiện ra; và **`useEffect(…, [])` KHÔNG có nghĩa "một lần mỗi màn hình"** — `ChonCachLap` tháo rồi dựng
lại mỗi lượt *Chọn khách khác*, mỗi lượt đốt thêm một số. Bẫy **`opt()`: RỖNG không phải VẮNG MẶT**
(lớp bẫy `0154` ghi cho `trong()`), nên `code` đọc THẲNG từ thân ở cả hai đường. Năm lượt phá lại, năm
đỏ đúng chỗ.

Trước đó **P225** (`0197`): **một khách hàng chỉ giữ MỘT bản Nháp**; chọn khách đã có Nháp thì
phần mềm nói ra và cho nút mở thẳng bản ấy. **RANH GIỚI LÀ CẢ CHẶNG**: `NHAP` và `YEU_CAU_CHINH_SUA`
nằm chung hằng `SUA_DUOC`, nên viết phép kiểm bằng hằng ấy là chuyện tự nhiên nhất — và nó dựng ra
một luật KHÁC HẲN (cấm lập hồ sơ cho khách đang có hồ sơ **bị trả về**), nên có một ca CHIỀU DƯƠNG
đứng riêng. **Chốt thật ở CSDL**: kịch bản sinh ra yêu cầu này là người dùng BẤM ĐÚP, tức hai request
song song cùng đọc thấy *"chưa có Nháp nào"* — chỉ mục phần `uq_policy_nhap_moi_khach` là thứ duy
nhất đóng được khe ấy. **Phép kiểm ở service vẫn phải có, vì HAI lý do**: thứ tự với
`NEW_VERSION_REQUIRED` (chỉ nó đưa ra được một việc làm ngay), và **`saoChepGiayTo` chạy TRƯỚC
transaction** — thiếu phép kiểm sớm thì mỗi lượt bấm trùng vẫn chép giấy tờ lên kho rồi mới lăn
ngược. Hai đường trả **cùng một câu và cùng `draftPolicyId`** (`daCoNhap()` một chỗ); lượt bắt
`23505` đối chiếu **TÊN CHỈ MỤC** chứ không chỉ mã lỗi (`pol.policy` sắp có chỉ mục duy nhất thứ hai
ở `0198`). **MÌN TRONG BỘ KIỂM, gỡ trước khi nổ**: `don-rac-truoc-luot.ts` lật `DA_XOA` → `NHAP` để
đi vòng trigger cấm xoá, và từ `0197` lượt lật ấy ném `23505` ở `globalSetup` — **giết cả bộ kiểm
trước khi chạy ca nào**, mà chỉ khi rác xếp đúng hình; đổi đích sang `HET_HIEU_LUC`. Migration **DỪNG**
nếu còn khách nhiều hơn một Nháp (đo được: 2 khách × 3 bản trên CSDL kiểm), và **bản đầu in
`customer_id`** — vô dụng với người vận hành, giờ in *mã — tên khách*. Bốn lượt phá lại; **một lượt
XANH vì CA KIỂM SAI**: `await makeProduct()` nằm ngay trong mảng `Promise.all` nên hai lượt KHÔNG
chạy song song — *một `Promise.all` không tự làm hai việc chạy song song*. Kèm **bẫy `psql -c "A; B;"`
lần đầu ghi lại**: cả chuỗi chạy trong MỘT transaction nên `CREATE` hỏng lăn ngược cả `DROP`, và lượt
phá ấy chưa hề chạy (lớp bẫy của `0171`/`0174`, lần thứ BA).

Trước đó **P224** (`0196`): **dòng VIỆC trong hộp thông báo chỉ còn MỘT KẺ DỌC XANH, bỏ nền**.
Bước thứ hai của cùng hướng `0195` đi nửa đường — `0195` HẠ CHÓI mảng nền hổ phách, khách hàng xem
xong bảo **bỏ hẳn** và đổi dải sang xanh. **Bỏ hẳn RẺ HƠN hạ chói**: `0195` đã đo rằng chỗ chói là
mảng NỀN chứ không phải dải 3px, nên đây là đi tới cùng phép đo ấy — và **`.tb-viec:hover` thành mã
chết** (nó có mặt chỉ để đè lại nền bậc), một dòng CSS biến mất chứ không thêm vào. `--mau-viec-nen`
**GỠ HẲN** khỏi cả ba bảng màu: một token không ai đọc thì không gì đỏ, và người sau mở `tokens.css`
sẽ đọc ra rằng chỗ này vốn có nền rồi tô lại — ca kiểm quét **CẢ HAI tệp** đòi cái tên ấy biến mất.
**XANH — ĐẢO lập luận `0192`** (*"xanh đã là màu của chưa đọc ở `.tb-cham`"*), giữ nguyên văn vì nó
không sai: vế thắng là hai thứ ấy **KHÁC HÌNH và KHÁC CHỖ** — một đường dọc cao hết dòng ở mép trái,
một chấm tròn 8px trong lòng dòng; lập luận cũ đúng cho hai MẢNG cùng màu, không áp được cho một
đường kẻ và một chấm. Khoản được không ai nêu: hộp thông báo **thôi có màu cảnh báo nào** — đúng lập
luận `0188` viết cho nhãn *Đã xoá* (*một việc phải làm là chuyện bình thường, không phải sự cố*).
**SÁNG HƠN màu thương hiệu là PHÉP ĐO**: ở 3px, `#034ea2` đọc ra gần như đen, tức mất luôn cái *xanh*
vừa được yêu cầu; bảng tối thì thương hiệu đã sáng sẵn nên dải phải sáng hơn nữa. `--mau-viec-dai`
GIỮ là token riêng dù cùng cung màu — hai câu hỏi khác nhau (*màu của phần mềm* / *màu của việc phải
làm*). **HAI ca kiểm phải THAY** (chúng khẳng định có một mảng NỀN mang màu bậc, và hỏi sắc màu so
với `--mau-canh-bao`); ca mới hỏi sắc màu so với `--mau-thuong-hieu` **cộng cung lam 190°–250°** —
hai phép so canh hai chuyện. **BẪY TRONG CHÍNH CA KIỂM `0195`**: hàm `hsl()` của nó rút gọn theo giả
định *kênh đỏ luôn lớn nhất* (có chú thích nói ra), và giả định ấy chết **IM LẶNG** khi màu chuyển
sang xanh — vẫn trả về một con số, chỉ là con số vô nghĩa. Năm lượt phá lại, năm đỏ đúng chỗ; lượt
*"dải bằng đúng màu thương hiệu"* **bắt chính bản đầu của chặng này**. **2197/2197 xanh.**

Trước đó **P223** (`0195`): **bỏ nhãn bậc khỏi tiêu đề thông báo, hạ chói dải VIỆC, chấm chuông
thành ĐỎ**. Ba câu khách hàng gửi cùng lúc và chúng **KHÔNG rời nhau**: câu một làm màu thành thứ DUY
NHẤT còn nói ra bậc trên màn hình, nên câu hai (*hạ chói*) đụng thẳng vào chính thứ vừa được giao thêm
việc — đọc ba câu như ba lượt sửa độc lập là làm dòng VIỆC nhạt đi đúng lượt nó phải nói to hơn.
**VÌ SAO BỎ NHÃN ĐƯỢC MÀ KHÔNG MẤT GÌ** — lý do mạnh hơn *"cho gọn"*: hai bậc ĐÃ nói ra bằng **NGỮ
PHÁP**, ở ngay câu chữ `0192` dựng — bậc VIỆC là MỆNH LỆNH gọi tên việc của người đọc (*"Duyệt bản
mềm — Trưởng bộ phận đã ký"*), bậc TIN là CÂU KỂ (*"Trưởng bộ phận đã ký, hồ sơ sang Kế toán duyệt bản
mềm"*); nhãn chỉ dán tên cho một khác biệt đã có sẵn, và nó ăn mất ~14 ký tự đầu — đúng phần chủ đề
thư điện thoại còn hiện được. Lập luận thứ tự mảnh của `0192` **MẠNH LÊN**: phần biến thiên
(*Phiên bản 4*) tụt lên ký tự đầu tiên. **BẤT BIẾN THAY CHỖ CHO NHÃN, và là cách DUY NHẤT chặng này
hỏng**: `titleFor(e,'VIEC') !== titleFor(e,'TIN')` ở mọi hành động **có chủ bước** — nhãn bảo đảm điều
ấy rẻ tiền, bỏ nhãn là giao lại cho câu chữ. **Ca kiểm mới bắt đúng một chỗ tôi khái quát quá tay**:
bản đầu quét MỌI cặp và đỏ ở `KT_RECEIVE_L2` — đỏ đúng phép so, sai câu hỏi, vì `DANG_CO_HIEU_LUC`
không có chủ bước nên KHÔNG AI ở bậc VIỆC (mặt trái của chính cơ chế `0192`, một câu về HÀNH VI mà tôi
đọc thành câu về TẬP THAM SỐ HỢP LỆ). **BA CHỖ GIỮ LẠI CÓ CHỦ Ý**: hai câu riêng `Sắp quá hạn` (cắt
đuôi *"— cần bạn xử lý"*) và `Dừng xử lý` — chúng không phải nhãn bậc; **đoạn *"chỉ để bạn biết"*
trong thân thư** — **HỘP THƯ KHÔNG CÓ DẢI MÀU NÀO**, nên nó thôi là phần thừa kể từ đây; và `duongDan`
theo bậc. **Bộ kiểm mất phép đo bậc** (5 ca dò `Subject.includes('Cần bạn xử lý')`), tìm lại ở NGUỒN:
`bacCua()` đọc đường dẫn trong thân thư — chính cái boolean tiêu đề đọc. Màu: **CẶP TOKEN RIÊNG**
(`--mau-viec-dai`/`--mau-viec-nen`), không sửa `--mau-canh-bao` (cặp ấy còn tô CHỮ trên nền, cần tương
phản); chỗ chói là **mảng NỀN** trải hết bề ngang dòng nên nền nhạt hẳn còn **dải giữ nguyên độ đậm**.
Ca kiểm **đo trên HSL** (cùng sắc màu < 8°, độ bão hoà thấp hơn) chứ không ghim hex, ở **CẢ BA bảng
màu**. Chấm chuông ĐỎ **đảo lập luận `0192`** — vế thắng: hai hình LOẠI TRỪ NHAU nên không bao giờ
đứng cạnh nhau để so mức khẩn, còn chấm xanh trên nút xanh thương hiệu thì chìm; **chấm từng DÒNG vẫn
XANH** (câu khác: *chưa đọc*, không phải *có việc*). Bảy lượt phá lại, bảy đỏ đúng chỗ — **lượt hai
XANH ở lần đầu**: ca hỏi `startsWith(':')` trong khi mảnh rỗng ra `undefined:`, canh đúng lớp lỗi mà
sai đúng một ký tự của nó; đổi sang `/^\p{Lu}/u` + không chứa `undefined`. **2197/2197 xanh.**

Trước đó **P222** (`0194`): **khối *Yêu cầu cập nhật* hiện cả khi TDV đang sửa, kèm nút *Tự
động cập nhật***. Đo trước khi gõ: **BA cổng độc lập** cùng giấu khối này khỏi hồ sơ sửa được — consumer
chỉ ghi `policy_impact` cho `DA_DONG_BANG`, `byId` chỉ trả `lech` cho `DA_DONG_BANG`, và `lamMoiDong`
**ghi đè âm thầm ở MỖI lượt đọc**. Cổng thứ ba là cổng thật; hai cổng đầu là hệ quả của nó. Yêu cầu
thứ hai chỉ có nghĩa nếu bỏ phép ghi đè ấy (một nút không làm gì nhìn thấy được thì không phải một
nút), nên `0194` **ĐẢO phép làm mới ở đường ĐỌC** của `0029`. **An toàn nhờ một dữ kiện phải kiểm
trước khi quyết**: `lamMoiDong` vẫn chạy ở lượt GỬI DUYỆT kèm chốt `STALE_LINE`, nên bản nháp không
bao giờ vào luồng với số cũ — bất biến của `0029` (*số đọc được = số sẽ đóng băng*) còn nguyên, chỉ
đổi chỗ được bảo đảm. **Phép so dời sang `policies/lech.ts` thành hàm THUẦN `soSanhLech`**, consumer
và đường đọc cùng gọi: chênh lệch của bản nháp KHÔNG đọc được từ `policy_impact` (bảng ấy không có
dòng nào cho hồ sơ sửa được, và cũng không nên có — chênh lệch của nháp đổi theo từng lượt sửa dòng,
consumer chỉ chạy lúc danh mục đổi). Nút gọi **chính `lamMoiDong`** — chỉ dời THỜI ĐIỂM của một việc
vẫn luôn xảy ra, không thêm đường ghi thứ hai; khối tự biến mất vì máy chủ tính lại, **không có bước
ẩn khối nào ở giao diện** (ẩn tay sẽ nói dối ở ca có dòng không áp được). Ba ranh giới: `mustEdit` gác
cả ba vế (nút chỉ hiện khi sửa được là chốt THỨ HAI, không thay phép kiểm) · **không đụng giá bán buôn
và CPBH** · `hong` KHÔNG ném lỗi (khác gửi duyệt — ở đó dòng không kiểm được sắp đi vào văn bản ký).
**LỖI CÓ SẴN từ `0029`, sửa kèm**: `policy_impact` không ai dọn khi DÒNG được làm mới, nên chuỗi
*lệch → trả về → làm mới → gửi lại* đưa hồ sơ về luồng kèm khối cảnh báo nói về chênh lệch **đã sửa
xong**; dọn theo `product_id` ĐÃ ÁP DỤNG, dòng `hong` giữ dấu vết vì nó vẫn đúng. **5 ca cũ phải THAY**
(chúng khẳng định *"mở lại thì thấy số MỚI"* — câu về CƠ CHẾ). Gom kèm một **N+1** ở đường đọc. Ca kiểm
theo yêu cầu *"tất cả các trường hợp"*: **14 nhánh thuần · 21 ca HTTP · 6 ca giao diện**. Sáu lượt phá
lại, sáu đỏ đúng chỗ.

Trước đó **P221** (`0193`): **hộp thoại thêm dòng bày luôn bốn con số** — CPBH tổng · Giá thu về
· Tỷ lệ CK · QĐCK — thay vì phải thêm dòng rồi ra bảng nhìn. Yêu cầu này **đâm thẳng vào `FE-27`**
(*"giao diện KHÔNG TÍNH TOÁN"*, ghi ở đầu `format.ts`), và cách thoát nằm ở chỗ luật ấy sợ **một bản
CÀI ĐẶT thứ hai** của phép làm tròn: hộp thoại gọi **chính `computeLine` + `rate2ToNumeric`** mà
`upsertLine` gọi. Cái giá là `apps/web` có **phụ thuộc workspace đầu tiên** (`@csbh/domain-policy`) —
đo trước: gói 126,2KB / trần 250KB, và gói ấy không phụ thuộc gì (có ca kiểm giữ cả hai điều kiện).
**LỖI CÓ SẴN, và là điều kiện tiên quyết**: hộp thoại bày giá bán Công ty **HÔM NAY** lấy từ danh mục
(`0124`, khi ngày áp dụng còn là thuộc tính của HỒ SƠ), trong khi `0180` đưa ngày xuống TỪNG DÒNG và
máy chủ chụp giá theo ngày ấy — chú thích của chính `threshold-preview` viết ra điều phải tránh và máy
chủ **vẫn trả `companyPrice` theo ngày**, giao diện chỉ vứt nó đi; tỷ lệ CK chia cho con số ấy nên
không sửa thì cả khối mới hiện sai. Nhánh rơi về `dongCu.companyPrice` **gỡ hẳn** — nó che đúng lượt
tra HỎNG, chỗ bày ra con số đã đóng băng trong khi máy chủ sắp ghi con số của ngày mới. **BẢY bản chép
của `(x / 100).toFixed(2)`** gom về `rate2ToNumeric` ở `money.ts`; ca kiểm quét mã nguồn tìm ra bản
thứ bảy ở giao diện (`phanTramTuNguong`), một hàm có docstring *"Đổi ở đúng một chỗ"* — đúng trong
phạm vi gói giao diện, và đó chính là chỗ hở. **Ca đáng giá nhất**: giá 20.000 / thu về 17.531 →
`computeLine` cho **12,35%**, bản viết tay bằng số thực cho **12,34%** (12,345 không biểu diễn được
chính xác); ca quét mã nguồn KHÔNG bắt được lượt phá ấy và đúng ra là không nên — hai chốt, hai lớp
lỗi. **Giá thu về là thứ thêm ngoài yêu cầu, đã nêu**. **KHÔNG làm**: cảnh báo giá thu về âm — bảng
không đánh dấu nó ở đâu cả. Sáu lượt phá lại, sáu đỏ đúng chỗ. **2155/2155 xanh.**

Trước đó **P220** (`0192`): **tiêu đề thông báo nói rõ VIỆC CỦA AI**. Mười bảy tiêu đề cũ đều kể
*ai vừa làm gì*, trong khi cùng một tiêu đề đi tới 2–4 vai trò có việc khác hẳn nhau — *"Kế toán đã
tiếp nhận lần 1"* với Sale Admin là MỆNH LỆNH, với TBP và TDV là một mẩu tin. **BẬC là DẪN XUẤT**:
`vaiTroNguoiDoc === CHU_BUOC[toStatus]` → *Cần bạn xử lý*, còn lại → *Để bạn biết*. Bản đầu có BA bậc
và người dùng chỉ ra bậc ba cũng là tin; họ đúng, và lý do mạnh hơn "gộp cho gọn" — **bốn trạng thái
không có chủ bước trả `undefined`, mà `undefined` không bằng vai trò nào, nên sáu hành động ấy TỰ rơi
về TIN**; bậc ba là một nhánh viết tay dựng lại kết quả phép so đã cho sẵn. Gộp còn làm lằn ranh SLA
SẮC HƠN: *nhắc* là VIỆC, *quá hạn* là TIN — đúng thứ vừa xảy ra (`QUA_HAN_DUYET` là trạng thái kết
thúc từ `0047`, nên tiêu đề cũ đọc như lời giục suốt từ đó). `OWNER_ROLE` của `sla-worker` dời sang
`domain-policy` thành **`CHU_BUOC`**, thêm `YEU_CAU_CHINH_SUA: 'TDV'` — dòng khiến bảng này KHÔNG suy
ra được từ `WAITING` (`0155`: trạng thái ấy có việc mà không có hạn). Chỗ nặng nhất: **`CHINH` co về
đúng chủ bước**, người có tên mà không phải chủ bước chuyển sang lá "để biết" — **không `kind` mới,
không migration**. Ba bẫy: `nhomViec` rỗng là HỢP LỆ (giữ phép kiểm cũ là đẩy sáu hành động vào DLQ);
`0147` siết lại đúng NỬA của nó (Sale Admin vẫn nhận khi `RECIPIENTS` gọi tên — `KT_RECEIVE_L2` và
`TBP_RECALL`); lá TIN **ném thay vì nuốt** khi chưa có lá nào đi (`0037` đứng trên tiền đề vừa mất).
**Cái giá đã đo: 5 lá → 8 lá một vòng duyệt, số thư MỖI NGƯỜI không đổi** (13 lượt). Chuông: **con số
đếm VIỆC, dấu chấm cho tin** — không đảo quyết định 23/08 (*chấm THAY CHO số*) mà trả con số về đúng
câu khách hàng đặt cho nó (*"còn 12 VIỆC chưa xem"*); luật loại trừ nằm trong KIỂU DỮ LIỆU
(`dauChuong` trả `'so'|'cham'|'khong'`), máy chủ trả HAI con số vì nhãn trình đọc màn hình là đường
duy nhất dấu chấm tới được họ. Chip *để biết* **nghỉ** (đánh dấu cái không quan trọng, và tiêu đề đã
tự nói ra bậc), thay bằng dải hổ phách trên cả dòng. **26 đỏ ở lượt chạy đầu, chạy riêng thì xanh
hết**: `flush(n)` trả về sớm nên lá còn trên đường đáp xuống sau lượt dọn của ca kế — khoảng hở CÓ
SẴN, chỉ chưa cắn vì tới `0191` mỗi bước sinh một lá. Sáu lượt phá lại, sáu đỏ đúng chỗ.
**2140/2140 xanh.**

Trước đó **P219** (`0191`): **lập phiên bản mới ngay từ trang hồ sơ**, khỏi vòng qua trang khách
hàng. **KHÔNG có đường máy chủ mới** — gọi đúng `POST /policies` với `mode: NEW_VERSION` mà trang *Lập
hồ sơ* vẫn gọi, nên mọi chốt của `create` (phạm vi TDV · khách ngừng hợp tác · `NO_ACTIVE_POLICY`) giữ
nguyên; một đường thứ hai là một bản sao sẽ trôi. **Nút này KHÔNG thuộc máy trạng thái**:
`allowed-actions` liệt kê bước của MÁY TRẠNG THÁI trên chính hồ sơ này, còn đây là lượt LẬP MỘT HỒ SƠ
KHÁC — `DANG_CO_HIEU_LUC` không đi đâu tới khi bản mới duyệt xong, khai nó thành `Action` là dựng một
bước chuyển không có thật và bắt `RULES` ↔ `ACTION_OF` (`0185`) mang một dòng nói dối. Điều kiện bày
nút có HAI VẾ, cả hai đều cần (hồ sơ đang hiệu lực cũng mở ra với TBP · KT · SA vì họ ở trong bốn cột
người), mỗi vế có ca phá riêng. **THỨ THÊM NGOÀI YÊU CẦU, đã nêu**: `create` không chặn bản thứ hai
khi một bản mới đang dở — hành vi có sẵn, nhưng lối tắt làm nó dễ vấp hơn hẳn vì trang hồ sơ không bày
danh sách hồ sơ của khách. Không chặn (đó là luật nghiệp vụ mới), chỉ NÓI RA: `phienBanSau` +
cảnh báo kèm liên kết trong hộp xác nhận; câu `SELECT` ấy chỉ chạy ở `DANG_CO_HIEU_LUC`. **Bẫy đã
dính**: `db.one` trả `undefined` và `JSON.stringify` XOÁ HẲN khoá ấy — trường biến mất thay vì bằng
rỗng, nên giao diện không phân biệt được *"chưa có bản dở"* với *"máy chủ cũ không biết trường này"*;
chuẩn hoá `?? null` tại chỗ trả về. Bảy lượt phá lại, bảy đỏ đúng chỗ. **2112/2112 xanh.**

Trước đó **P218** (`0190`): **thông báo nói rõ CSBH MỚI hay BẢN THAY THẾ**. Đọc *"khách hàng
mới"* là **khách chưa có CSBH nào** (đã nêu giả định): thứ đổi việc của người duyệt là *hồ sơ này có
thay thế một CSBH đang hiệu lực không* — bản đầu không có gì để đối chiếu, bản thay thế thì duyệt
xong là bản cũ vô hiệu TOÀN BỘ. Phân biệt bằng `version_no`, **không thêm trường nào** (`create` đặt
nó cùng câu lệnh với `supersedes_id` nên hai vế không lệch được). Gửi **CON SỐ**, không phải cờ: *"Phiên
bản 4"* nói hồ sơ đã qua ba lần thay thế. Đặt ở `ctx` của `workflow` nên đi kèm MỌI sự kiện của luồng.
**BẪY `0128` LẦN ĐẦU Ở `notification`**: `notify.service` dựng `MailEvent` bằng cách LIỆT KÊ TỪNG
TRƯỜNG — quên một khoá thì dòng lặng lẽ vắng mặt trong thư, `tsc` im vì trường khai `?`; ba ca gọi
thẳng `bodyFor` đều XANH với đúng cái hỏng ấy, ca bắt được là ca đi HẾT ĐƯỜNG qua Mailpit thật.
**PHÁ LẠI XANH — hai nửa của một đường**: gỡ `versionNo` khỏi `policy` mà cả khối ca kiểm
`notification` vẫn xanh, vì chúng dựng payload BẰNG TAY nên chỉ canh phần ĐỌC VÀ IN. Bịt bằng ba ca
đọc thẳng outbox, ca rộng nhất quét MỌI sự kiện có `recipients` và đòi không cái nào thiếu trường ấy.
Dòng ấy chèn **ngay sau mã hồ sơ** (cụm định danh, không phải cụm trạng thái) và có ca đo VỊ TRÍ;
`splice` chứ không viết cứng, vì `policy.superseded` dùng chung khung thư mà nói về bản CŨ. Chuông
cũng nói, ở dạng NGẮN (`0096` — thư và chuông là hai mặt của một thông báo). **2100/2100 xanh.**

Trước đó **P217** (`0189`): **lý do trả về nói rõ AI và TỪ BƯỚC NÀO**. `last_reason` chỉ giữ
CÂU CHỮ, trong khi hồ sơ đi qua mười bước và có **bốn** hành động kèm lý do (`TBP_RETURN` ·
`TBP_RECALL` · `KT_RETURN_L1` · `KT_RETURN_L2`) ở ba bàn — cùng câu *"thiếu chứng từ"* từ hai bàn là
hai việc phải làm khác nhau, mà người đọc chỉ phân biệt được bằng cách tự mở Nhật ký ra dò.
**DẪN XUẤT, KHÔNG THÊM CỘT** (lối `0180`): ba vế còn thiếu đã nằm trên chính dòng `pol.policy_event`
đã ghi ra câu ấy. **Hai chi tiết quyết định đúng/sai**: lấy dòng cuối **CÓ LÝ DO** chứ không dòng cuối
— sau `RESUBMIT_AFTER_EDIT` (không mang lý do) thì khối rỗng trong khi `lastReason` bên cạnh vẫn còn
chữ, hai chỗ nói hai điều; và `ORDER BY seq` chứ không `at` (cùng transaction thì `at` giống hệt
nhau). Trả về **bước XUẤT PHÁT**, không phải bước hiện tại. **CA KIỂM ĐẦU TIÊN TÌM RA MỘT CHỖ LẶP và
bản sửa NHỎ ĐI vì nó**: nhãn hành động đã nói ra vai trò (*"Kế toán không tiếp nhận lần 1"*), và từ
`0185` mỗi hành động thuộc đúng MỘT vai trò — nên `actor_role` rời khỏi cả `SELECT`, DTO lẫn màn
hình. Cái được: hồ sơ không tra được tên **vẫn trả lời được** câu *"bàn nào trả về"*. Bảy lượt phá
lại, bảy đỏ đúng chỗ. **2090/2090 xanh.**

Trước đó **P216** (`0188`): **màu bốn nhãn trạng thái dòng** — *Đang áp dụng* **XANH**, *Đã
xoá* **XÁM**, *Chỉnh sửa* hổ phách, *Bổ sung* **chàm**. Một hàm ba dòng, và thứ đáng nhớ nằm ngoài
bản sửa. **`0180` KHÔNG SAI — khách hàng đảo TRỤC**: màu ở `0180` trả lời *"chỗ nào đáng soi"*, giờ
nó trả lời *"mặt hàng này đang thế nào"*; và họ đúng ở điểm cả `0180` lẫn `0186` bỏ qua — nhãn trạng
thái SẢN PHẨM trong danh mục đã dùng đúng quy ước ấy từ `0123`, nên hai bảng dùng chung chữ *Đang áp
dụng* mà tô hai màu ngược nhau. Chú thích tại chỗ **giữ lại lập luận cũ**, không xoá: bỏ đi là mời
người sau đề xuất lại bảng màu cũ với đúng lý lẽ ấy. **Vế khách hàng KHÔNG nêu và nó bắt buộc**:
*Đang áp dụng* lấy xanh thì *Bổ sung* phải rời khỏi xanh, nếu không hai trạng thái khác hẳn nhau
trông giống hệt nhau. *Đã xoá* cũng thôi mang màu LỖI — rút một mặt hàng là quyết định bình thường,
không phải sự cố, và đỏ ở đó tranh chỗ với hai cảnh báo thật của cột *Tỷ lệ CK*. **Bốn ca kiểm có
mặt vì một lượt PHÁ LẠI XANH ở `0187`**: hoàn tác cả bảng màu mà cả bộ vẫn xanh — màu bốn nhãn chưa
từng có ai canh. Ca đáng giá nhất canh đúng cái HỆ QUẢ khách hàng không nêu. **2082/2082 xanh.**

> **`0187` ĐÃ REVERT.** P215 làm cả ba yêu cầu của 08/09 — màu nhãn · bảng soạn thẳng · dấu cộng chèn
> dòng — rồi khách hàng cho lùi lại và chỉ giữ vế màu. Commit `2fa0b37` cùng commit revert `3aef6f5`
> **còn trong lịch sử**; muốn lấy lại phần bảng soạn thẳng thì `git revert 3aef6f5` cho phần mã, **và
> phải chạy lại `make migrate`** vì `0118` đã bị gỡ khỏi CSDL bằng tay (phần nghịch chạy trực tiếp,
> không qua migration — 720/720 dòng còn nguyên). Nhật ký P215 giữ lại: nó ghi bốn thứ vẫn đúng dù mã
> đã lùi — vì sao ô trống phải LƯU ĐƯỢC thì câu *"không cho gửi duyệt"* mới có nghĩa, vì sao dấu cộng
> đòi cột `thu_tu`, bẫy `viTri` đếm từ 0 còn `thu_tu` từ 1, và hai lượt phá lại xanh.

Trước đó **P214** (`0186`): **rút một mặt hàng khỏi phiên bản mới** — trạng thái dòng thứ TƯ
*Đã xoá*, và POL-08 bị **đảo hẳn**. Chặng bắt đầu từ một **bế tắc có thật**: mặt hàng bị vô hiệu hoá
trong danh mục làm dòng thừa kế thành `STALE_LINE`, mà câu lỗi của chính nó bảo *"xoá sản phẩm đó rồi
gửi lại"* — và `MISSING_INHERITED_PRODUCT` chặn đúng lượt xoá ấy. Hai chốt cách nhau **53 dòng trong
cùng một hàm**, cấm nhau tuyệt đối, hồ sơ chết hẳn ở *Nháp*. **Bỏ POL-08 một mình là sai**: nó là hệ
quả của ba câu ở `muc 5` (một CSBH hiệu lực · bản mới vô hiệu bản cũ TOÀN BỘ · hiệu lực ở cấp hồ sơ),
nên mặt hàng vắng mặt ở bản mới **không rơi về bản cũ** mà rơi khỏi mọi CSBH — một quyền lợi bị thu
hồi lặng lẽ. Thứ thay nó là **làm cho việc rút nhìn thấy được**: dòng nằm lại, làm mờ, đi hết luồng
duyệt, xoá hẳn ở `DANG_CO_HIEU_LUC`. **`da_xoa` là CỘT trong khi ba trạng thái kia là dẫn xuất** —
nó là một Ý ĐỊNH, không phải một phép so, và không vế thứ hai nào trong CSDL trả lời được nó.
`uq_policy_line_product` **giữ**, nên *thêm lại* khôi phục đúng dòng cũ — đường DUY NHẤT đưa về một
mặt hàng đã vô hiệu hoá. Đọc theo MỤC ĐÍCH một chỗ (đã nêu giả định): điều kiện là **dòng THỪA KẾ**,
không phải chữ *"đang áp dụng"* khách hàng viết — dòng *Chỉnh sửa* cũng đến từ bản trước, và đọc
nghĩa đen biến *sửa rồi mới xoá* thành đường vòng qua chính phép canh này. **Xoá hẳn ở bước có hiệu
lực là bắt buộc**: `create` chép dòng của bản đang hiệu lực, giữ lại là mặt hàng **mọc lại** ở bản
sau mãi mãi. Lọc ở **đúng một cửa** (`internal.controller`) nên bản mềm · hợp đồng · read-model đều
thôi thấy mà không service nào biết cột ấy tồn tại; đường đọc giao diện thì NGƯỢC LẠI. **PHÁ LẠI XANH
là phát hiện của cả chặng**: dựng lại POL-08 **y như cũ** → 10 xanh, vì `NOT EXISTS` vẫn khớp dòng
xoá mềm — **nó đã thành câu lệnh rỗng ngay khi xoá mềm ra đời**; viết đúng cho `0186` (`AND NOT
cur.da_xoa`) thì 3 đỏ. Hai câu đầu của khách hàng **không độc lập**. Ba ca phải THAY chứ không sửa
số, trong đó `0124` quét mã nguồn đỏ **mà không có gì hỏng** → chuyển sang đọc DOM. Bẫy **backtick
trong template literal lần thứ BA**. **2078/2078 xanh.**

Trước đó **P213** (`0185`): **Hoàn duyệt — Trưởng bộ phận rút lại chữ ký của chính mình**, đưa
hồ sơ về *Yêu cầu chỉnh sửa*. Danh sách trừ của khách hàng bỏ sót ba trạng thái, và **mệnh đề mở đầu
trả lời hộ**: *"những CSBH đang trong luồng duyệt"* cắt nốt `HET_HIEU_LUC`, `QUA_HAN_DUYET`, `DA_XOA`
— hai câu ghép lại ra **đúng ba** trạng thái (`CHO_KT_L1` · `SA_DANG_XU_LY` · `CHO_KT_L2`). Chỗ nặng
nhất là **một lỗ hổng phân quyền CÓ SẴN mà tính năng này mở ra**: `Rule` không mang tên hành động,
nên `transition` tra luật bằng `(from, to, by)` — đúng chỉ vì tới `0184` mỗi cặp `(from, to)` có đúng
MỘT hành động. Thêm *Hoàn duyệt* là `CHO_KT_L1` có hai, và đo được `transition({action:
'KT_RETURN_L1', role: 'TBP'})` **đi qua** — TBP làm được hành động của Kế toán, `allowedActionsFor`
bày ra đúng nút ấy. Chữa bằng `action: Action` trên `Rule` (kiểu bắt buộc, `tsc` chỉ ra đủ mười ba
luật cũ), kèm ca đối chiếu **`RULES` ↔ `ACTION_OF` hai chiều** — hai bản mô tả của cùng một máy trạng
thái thì trôi khỏi nhau được, và lượt trôi đầu tiên đã là một lỗ hổng. **Không một dòng nào ở
`workflow.service` phải xử chuyện xoá chữ ký**: `0101` viết luật ấy theo ĐÍCH ĐẾN chứ không theo tên
hành động; `da_qua_tbp` (`0142`) đứng ngoài nhánh xoá và đúng thế — hồ sơ đã từng qua bàn TBP thật.
**`RECIPIENTS` báo cho CẢ BA** (khác `TBP_RETURN` chỉ báo TDV: lúc hoàn duyệt hồ sơ đang nằm trên bàn
Kế toán hoặc Sale Admin), và bảng ấy là `Partial<Record<…>>` với `if (to)` ở chỗ dùng — **thiếu một
dòng thì `tsc` xanh, bước chuyển vẫn đúng, và không lá thư nào được gửi**; chín ca của `0185` bên
`policy.test.ts` xanh hết với đúng cái hỏng ấy, nên có thêm một ca THƯ. **Một phá lại xanh có lý do**:
đổi `hoanDuyet` thành `traLaiTbp` vẫn xanh vì hai khoá cấp cùng `['TBP']` — khoá riêng là quyết định
về **chỗ sửa sau này**, không phải về hành vi hôm nay. **2063/2063 xanh.**

Trước đó **P212** (`0184`): khối *bản mềm và bản cứng của phiên bản trước* mở thêm cho **TDV
trong lúc soạn và lúc sửa**. Đây là **hệ quả tôi đã nêu ra ở `0183` và khách hàng đảo lại** — bản
chốt đầu mở đúng bốn bàn duyệt nên khối tắt khi hồ sơ về tay TDV; họ đúng ở điểm cả hai bỏ qua lúc
chốt: *người đang soạn cần đối chiếu TRƯỚC người đang duyệt*, sửa cho khớp rồi mới gửi thì đỡ một
vòng trả lại. Hằng đổi cả TÊN: `DANG_TRONG_LUONG` → **`CHUA_DUYET_XONG`**, dựng **từ `SUA_DUOC`**
chứ không chép hai chuỗi, và MỘT hằng cho cả điều kiện bày khối lẫn phép nới quyền. Ca `0183` khẳng
định *"hồ sơ Nháp trả null"* nên phải **THAY chứ không sửa số**. **2036/2036 xanh.**

Trước đó **P211** (`0183`): **bản mềm và bản cứng của PHIÊN BẢN TRƯỚC** hiện trên hồ sơ đang
duyệt, chỉ đọc. Chốt chặn có thật làm chặng này không phải một lượt sửa giao diện: quyền đọc tệp tính
theo **bốn cột người của chính hồ sơ chủ tệp** (`0031`), mà `0141` cho mỗi phiên bản chọn người duyệt
riêng — nên đúng những lượt đổi người giữa hai bản, tức đúng lúc cần đối chiếu nhất, khối sẽ đầy thẻ
tệp mà bấm vào cái nào cũng 403. `assertCanRead` giờ có hai mức (`DAY_DU` · `BAN_TRUOC`) lấy trong
**một** lời gọi `policy` vốn đã có; khe siết bằng ba vế: chỉ ĐỌC (`assertCanWrite` đi đường riêng),
chỉ hai loại (`BAN_CSBH`/`SCAN`), và `listFor` **lọc danh sách** chứ không để giao diện tự giấu.
`purpose` phải đi cùng ở **ba** đường đọc — `meta`, `link`, **và `read`**. Component RIÊNG chứ không
thêm khối vào `TepDinhKem`: nó đóng đinh vào `hoSoId` ở sáu chỗ, và gọi nhầm id ở đường `go` là gỡ
mất tệp của bản đã ký. **Phá lại lộ một ca xanh vì lý do sai**: ca *"không gỡ được"* gọi `DELETE
/files/:id` bằng TBP, mà đường ấy chặn ở tầng VAI TRÒ trước khi tới phạm vi — bộ tài khoản mẫu không
dựng nổi người vừa ở mức `BAN_TRUOC` vừa có vai trò ghi, nên ca viết lại hỏi **thẳng hai hàm** qua
container Nest. **2034/2034 xanh.**

Trước đó **P210** (`0182`): dòng *Tên khách hàng* trên văn bản mẫu nối **năm phần** — *người
đại diện – tên pháp nhân – số nhà/phường xã – tỉnh thành phố – MST*. Hai phần thêm vào, và mỗi phần
**đảo lại một quyết định cũ ở đúng chỗ nó hết đúng**: `ten_khach_hang` quay lại tờ giấy (`0171` bỏ nó
vì khi ấy hai cái tên tranh MỘT chỗ; chuỗi năm phần cho cả hai một chỗ riêng, nên cái giá `0171` ghi
ra — *"bản CSBH thôi mang tên pháp nhân"* — biến mất theo), và địa chỉ tách HAI vì cột gộp do trigger
dựng bằng `', '` (`0175`) nên **tách ngược ở dấu phẩy là cắt sai chỗ**. Hai ảnh chụp `kh_so_nha_snap`/
`kh_tinh_thanh_snap` đã có từ `0177` mà **chưa ai đọc tới**; nối chúng ra tới tờ giấy phải qua bốn
mắt xích, và mắt thiếu đúng là `SELECT` liệt kê từng cột của `policy/internal.controller` — bẫy
`0128`/`0144` lần thứ ba. `khachHangCua` map hai ô mà **KHÔNG rơi về đọc sống** (hồ sơ gửi trước
`0177` in ra hai chỗ trống, và đó là câu đúng). Ca `0171` ghim TẬP ô trống nên **không thấy được thứ
tự**; ca mới đọc CHỮ của đoạn văn và đòi vị trí năm ô trống tăng dần. **2025/2025 xanh.**

Trước đó **P209** (`0181`): khối tệp trên trang hồ sơ đổi nhãn ***Bản cứng*** → ***File SCAN
bản cứng***. Một chuỗi, và cả chặng nằm ở câu hỏi **đổi ở đâu**: phần mềm gọi *bản cứng* theo HAI
nghĩa — **vật** (bước *KT duyệt bản cứng*, việc *Sale Admin bàn giao bản cứng*, khối *Bản cứng* của
màn hình Thống kê đếm lượt bàn giao) và **file** (khối tệp). Nhãn mới chỉ đúng ở nghĩa thứ hai, nên
phép đổi dừng ở đúng một hằng cộng câu "khối rỗng" của chính khối ấy. **Lỗi có sẵn tìm ra vì đi ngang
qua**: dòng nhắc của `0160` bảo *"tải bản scan lên ở khối **Tệp đính kèm**"* — một cái tên đã đổi từ
`0054`, tức câu chỉ đường sai suốt hai mươi ba chặng, và ca `0160` xanh vì nó chỉ đòi có chữ *"chưa
có bản scan"*. Ca mới canh **phép đối chiếu**, không canh chuỗi: mọi tên khối câu nhắc nhắc tới phải
là tên một khối thật sự dựng ra trên trang. **2024/2024 xanh.**

Trước đó **P208** (`0180`): **ngày áp dụng chuyển từ HỒ SƠ xuống TỪNG DÒNG sản phẩm**, ba trạng
thái cho mỗi dòng, cột *Tỷ lệ CK cũ*, cột QĐCK bày ngưỡng %, và hai nút *Bổ sung*/*Chỉnh sửa* gộp làm
một. Sáu câu khách hàng gửi cùng lúc, và **bốn chỗ phải hỏi lại trước khi gõ**: `applied_date` không
phải một ô trên màn hình — nó quyết định bảng giá được chụp (`0029`), chặn gửi duyệt (`0171`), in ra
cả năm mẫu `.docx`, và là bộ lọc báo cáo. Khách hàng chốt **gỡ hẳn**, ngược với đề xuất của tôi (giữ
một cột dẫn xuất bằng ngày sớm nhất) — và họ đúng ở điểm phương án kia không có: hồ sơ bốn dòng bốn
ngày thì *"ngày áp dụng của hồ sơ"* là câu **không có câu trả lời đúng**. **Trạng thái dòng và tỷ lệ
CK cũ là DẪN XUẤT, không thêm cột**: cả hai vế đã có sẵn trong CSDL (`supersedes_id` + `product_id`),
và vế bản trước là bất biến — nên phép so cho cùng câu trả lời mãi mãi, mà không phải giữ đồng bộ một
bản sao ở **bốn** đường ghi. Cái được: **sửa nhầm rồi sửa trả lại thì dòng quay về *Đang áp dụng***.
**Hai nút chưa bao giờ làm hai việc** — `mode` chỉ chọn CÂU HỎI, và máy chủ chọn câu ấy bằng cách dò
`input.lines` mà giao diện **luôn gửi rỗng**, nên câu hỏi trên thực tế luôn là *"chỉnh sửa"*. **Ba mẫu
mặc định KHÔNG tự nạp lại** (bộ nạp idempotent tính cả dòng đã vô hiệu — `0165`), nên migration phải
XOÁ ba dòng ấy. **Phá lại chín lượt, lượt XANH là lượt đáng giá nhất**: ca kiểm tập cột đọc `cot_bang`
đã nạp trong CSDL nên nó chỉ đo được ở lượt chạy đầu tiên — chữa bằng cách tách quyết định thành hàm
thuần `cotBangMauMacDinh(kind)`. **Một chẩn đoán sai đã hoàn tác**: `2,9994%` là làm tròn số nguyên
của `w:tcW` (tổng ra 5001), không phải `apDungSan` không hội tụ. **Bộ nạp demo hỏng ở BA chỗ** và
chỗ nguy hiểm nhất *không làm hỏng gì*: gửi `appliedDate` ở cấp hồ sơ thì trường ấy bị bỏ qua, bộ nạp
vẫn in *"199 hồ sơ"*, và ba năm lịch sử chụp bảng giá HÔM NAY — nên có `tests/db/bo-nap-demo.test.ts`
đối chiếu cột SQL thô của bộ nạp với `information_schema`. Nghiệm thu trên chồng demo thật: 713 dòng ·
0 thiếu ngày · **288 *Bổ sung* · 236 *Đang áp dụng* · 189 *Chỉnh sửa***, bản mềm hai mẫu mặc định
HTTP 200 và in đúng cột *Ngày áp dụng*. **2023/2023 xanh.**

Trước đó **P207** (`0179`): **cột nhãn khối *Khách hàng* trên trang hồ sơ đo TỪ NỘI DUNG**, để
*Tên Hộ kinh doanh/Tên Công ty* thôi xuống dòng. Đo trước khi sửa, trên Chromium thật (Gotenberg dựng
riêng **không** có `--chromium-disable-javascript`, nạp CHÍNH `tokens.css` + `app.css` của repo): nhãn
cần **191,6px**, `0177` đặt **11rem = 176px** — nên nó xuống hai dòng ở **MỌI** bề rộng thẻ (640 · 520
· 420 · 320px đều 2 dòng), không riêng màn hình hẹp; `0177` ghi nhầm nguyên nhân là *"khối này cần cột
rộng hơn"*. **Không nới thành 12rem**: `system-ui` là phông của MÁY người dùng (Segoe UI · Roboto ·
DejaVu), nên mọi con số ở đây là một phép **đo hộ trình duyệt**, đúng cho đúng một phông — `auto` để
nó tự đo, cùng lối `0172` bỏ hằng số bề rộng cột bảng sản phẩm. Chỗ tốn công: **`auto` chỉ nói được
*"rộng bằng nhãn dài nhất"* khi CẢ DANH SÁCH dùng chung MỘT lưới** — lưới cũ đặt ở TỪNG HÀNG nên mỗi
hàng tự đo cột của nó và khối thành hình răng cưa; lưới dời lên `dl`, hàng `<div>` mang
`display: contents`. **Ba mảnh ấy là một cơ chế, không phải ba lựa chọn rời**: bỏ mảnh nào thì hai
mảnh kia thành vô nghĩa mà trang vẫn dựng ra được. Kéo theo chú thích của `O` ở **cả hai** chỗ dùng —
chúng khẳng định `<div>` bọc dựng nên hàng, từ nay sai (giữ `<div>` vì bộ kiểm quét
`dt.parentElement`). Khổ điện thoại **giữ 7.5rem và đó là luật NGƯỢC LẠI**: `auto` không bao giờ chịu
xuống dòng nên trên thẻ rộng bằng màn hình nó lấy 192px; ở khổ ấy nhãn hai dòng dễ đọc hơn địa chỉ bị
bẻ vụn. Ca `0177` phải **THAY chứ không sửa số** — nó khẳng định *"lớn hơn 7.5rem"*, một câu về CON
SỐ, mà lượt này bỏ hẳn con số. **2002/2002 xanh.**

Trước đó **P206** (`0178`): **rà soát tài liệu theo triển khai thật**, và ba tệp trôi ba mức
khác hẳn nhau. `impl/docs/` **khớp** (theo kịp `0177` — vì mỗi chặng bắt sửa chúng), lệch đúng một CON
SỐ. `YEU-CAU-NGHIEP-VU-CSBH.md` có **một lệch nặng và nó TỰ MÂU THUẪN**: mục 4 vẫn liệt kê `Từ chối`
là trạng thái hiện hành trong khi Phụ lục B của chính nó viết *"BỎ HẲN"* — `0155` sửa Phụ lục B mà bỏ
sót thân bài, đúng nửa việc luật ở đây đã viết ra để chống. `KIEN-TRUC-CSBH.md` trôi theo **hai cách**:
phần thiết kế ban đầu chưa bao giờ sửa (**Prisma · Playwright + Chromium · BullMQ · docxtemplater ·
Ant Design · Testcontainers · k6 · Lighthouse — không gói nào có trong `package.json`**; cộng cây tổ
chức 12 chỗ, 14 tiêu chí lọc, `sign-file`), và **ngừng theo kịp từ `0129`** (nó CÓ được sửa 51 lần,
dừng ở `0128`). **Cái bẫy giải thích phần đầu nằm ngay ở đầu tệp**: ghi chú *"sinh tự động từ HTML
bằng `python3 tools/html2md.py`, đừng sửa tay"* — **script ấy không tồn tại** và HTML đông cứng ở
07/08; câu ấy chỉ người ta sang một quy trình không chạy được, đúng cái tệp duy nhất đang được đọc.
Chữa bằng cách **nói ra thứ đã đảo** (*"Đảo lựa chọn X của bản thiết kế"* kèm lý do), không xoá lặng
lẽ — bỏ câu hỏi *"sao không dùng Prisma?"* không trả lời là mời người sau đề xuất lại. Một chỗ ở §13
phải viết **ngược hẳn**: bản thiết kế dặn *"KHÔNG dùng chung CSDL"*, thực tế dùng CHUNG một Postgres
và chạy TUẦN TỰ. Chốt chặn `tests/http/tai-lieu.test.ts` đối chiếu **hai vế ở hai thế giới** — văn bản
tiếng Việt vs `STATUSES` và `package.json`; **tài liệu nằm ngoài `impl/`** nên compose phải mount
`../../agents` đọc-chỉ, và phép kiểm tồn tại tệp **ĐỎ chứ không skip** (bài học `0156`). Ba chỗ ca
kiểm tự sai, tìm ra lúc phá lại: quét theo DÒNG cắt đôi câu tiếng Việt (đơn vị đúng là ĐOẠN);
`Chromium` phải **ra khỏi** danh sách cấm vì nó vẫn chạy thật **bên trong Gotenberg**; và một ca
**XANH VÌ LÝ DO SAI** — đổi *"`pg` thuần"* thành *"Prisma 5"* vẫn xanh vì đoạn ấy còn cụm *"Đảo lựa
chọn"*, danh sách phủ định ban đầu có cả `sửa` và `thay`. **2002/2002 xanh.**

Trước đó **P205** (`0177`): **khối *Khách hàng* trên trang hồ sơ — bốn ô thành tám**, và
***"bỏ mục tên"* KHÔNG phải bỏ tên**: câu kế tiếp của cùng yêu cầu đòi *tên hộ kinh doanh/tên công
ty*, đúng dữ liệu ô ấy đang mang — `0175` đã đổi nhãn nó ở biểu mẫu, trang hồ sơ là chỗ còn sót. **Mô
-típ `0171` lần thứ hai.** Bốn trong năm trường đã có ảnh chụp từ `0101`; chỗ tốn công là **`0175` để
lại một nửa việc đóng băng** — nó biến `registered_address` thành cột DẪN XUẤT của
`street_ward`/`province`, mà `0101` đóng băng đúng cột dẫn xuất ấy, nên hệ thống **đóng băng cái bóng
mà không đóng băng cái nguồn**; không ai thấy tới khi màn hình đòi hai ô. Tách ngược chuỗi gộp ở dấu
phẩy cuối **chạy được hôm nay** và hỏng NGẦM ngày trigger đổi dấu ngăn → `0115` thêm
`kh_so_nha_snap`/`kh_tinh_thanh_snap`. **Không backfill** (đọc `cus` là lấy địa chỉ HÔM NAY, tức viết
lại một ảnh chụp), nên chỗ đọc có **BA nhánh** và nhánh ba là nhánh dễ viết sai vì bản sai TRÔNG ĐÚNG:
`?? khach?.streetWard` chỉ lộ ra với khách ĐÃ đổi địa chỉ. Hình dạng một-ô tự hết — `0101` chụp lại cả
khối ở MỖI lượt gửi. **Địa chỉ giao hàng tách ngược ĐƯỢC** (ràng buộc cấm `\n` của `0154`), địa chỉ
đăng ký thì không (`', '` là chuỗi hợp lệ giữa lòng một địa chỉ). Bẫy `0128` lại đúng chỗ cũ:
`province`/`street_ward` thiếu trong `SELECT` liệt kê từng cột của `customer/internal.controller` →
**2 đỏ**. Cột nhãn nới bằng biến trên KHỐI (`0176`), ca kiểm canh **BA vế** — vế thứ ba là *class có
mặt trên `<section>`*, thiếu nó thì hai vế kia thành mã chết. **1998/1998 xanh.**

Trước đó **P204** (`0176`): **nút *Xoá* của hàng địa chỉ tụt xuống 12px** — một dòng CSS, lý do
đáng nhớ hơn bản sửa. `.hang-dia-chi` căn `align-items: end` (chủ ý), `.truong` mang
`margin-bottom: var(--k3)` (cũng chủ ý) — và **flexbox căn theo HỘP CÓ LỀ**, nên nút thẳng mép dưới
của cái LỀ chứ không của ô nhập. Hai luật đều đúng ở chỗ của chúng; đọc CSS không thấy, nhìn thì thấy
ngay. Lỗi có từ `0154`, chỉ lộ ra khi `0175` bỏ nhóm ô địa chỉ đăng ký và còn mỗi *Địa chỉ giao hàng*.
Chữa ở HÀNG chứ không ở `.truong` (toàn cục là dịch mọi ô nhập của cả phần mềm). Ca kiểm đọc thẳng
`app.css` và canh CẢ HAI vế — lề 0 **và** `align-items: end` — vì đổi sang `center` cũng làm vế đầu
xanh mà lệch theo kiểu khác. **1988/1988 xanh.**

Trước đó **P203** (`0175`): **địa chỉ đăng ký thành HAI Ô và chỉ MỘT; mã số thuế BẮT BUỘC và
DUY NHẤT.** Sáu câu một lượt, và hai câu nặng nhất **khoá vào nhau đúng như `0154` đã viết trước**:
`0006` cho trùng MST vì *"một chủ hộ nhiều điểm bán"*, `0154` mở đường thay thế, lượt này thu địa chỉ
ĐĂNG KÝ về một (theo giấy ĐKKD) và đẩy nhiều điểm bán sang địa chỉ GIAO HÀNG — tới đó cấm trùng mới là
siết một đường thừa. `registered_address` **vẫn là cột dẫn xuất, chỉ đổi NGUỒN** (ba lý do của `0154`
còn nguyên); trigger dời sang `BEFORE INSERT/UPDATE` trên `cus.customer`, và `tr_gop_dia_chi` **phải
thôi đụng** cột ấy nếu không mỗi lượt sửa địa chỉ giao hàng ghi đè nó thành rỗng. **Migration DỪNG
LẠI** khi dữ liệu còn trùng MST, in ra danh sách mã khách — hệ thống không chọn hộ được. Chỉ mục là
chỉ mục PHẦN (`status <> 'NGUNG_HOP_TAC'`) và `findByIdNumber` **phải cùng phạm vi**. Tách địa chỉ cũ
thì **để trống chứ không đoán bừa**. Ô hỏi trùng ngay lúc gõ: `@Get('kiem-tra-mst')` **khai trước
`@Get(':id')`**, đợi 400ms, và **trừ chính mình**. **PHÁ LẠI TÌM RA MỘT CA XANH VÌ LÝ DO SAI**: ca
"khách đã ngừng không giữ chỗ MST" gọi đường xoá thật, mà khách chưa có hồ sơ thì `ngungHopTac` **xoá
hẳn dòng** (`0034`) — nên nó xanh dù có lọc trạng thái hay không. **1985/1985 xanh.**

Trước đó **P202** (`0174`): **mẫu hồ sơ ĐẦY ĐỦ bỏ ô *Phó Giám đốc*** — trả lời thẳng cho giả
định `0173` vừa nêu. Lập luận cũ (*"bản đầy đủ mới là tờ đem trình BLĐ ký"*) **suy từ quy trình chứ
không từ tờ giấy khách hàng đưa**; tờ mẫu họ gõ có ô ấy ở bản rút gọn và không có ở bản đầy đủ, và đó
đã là câu trả lời từ đầu — **lần thứ hai trong ba chặng** một suy luận "cho nhất quán" phải nhường lại
cho bản vẽ của họ (xem `0171`). Hai mẫu giờ hai dãy chức danh, ca kiểm khai thành **BẢNG TRA** chứ
không nới thành `toContain`. **Bỏ một `<w:tc>` thì phải bớt một `<w:gridCol>`**: ở `tblLayout=fixed`
trình xem nghe theo LƯỚI (`0135`), nên ba ô chia theo lưới bốn cột là cả khối dồn sang trái mà không
gì đỏ — ca kiểm đối chiếu số `gridCol` với số ô. **BẪY lần thứ HAI trong bốn chặng:** phá lại lượt một
không hề chạy (script ném `re.error`) rồi bộ kiểm in `14 passed` trên file nguyên vẹn — y hệt `0171`,
chỉ khác nguyên nhân. **1981/1981 xanh.**

Trước đó **P201** (`0173`): **khối chữ ký hai mẫu hồ sơ — một dòng bốn ô, không kẻ ô, chừa chỗ
ký tay.** Câu *"bỏ ô kẻ ở phần chữ ký"* **không nằm ở chỗ nó trông như đang nằm**: bảng chữ ký chưa
bao giờ khai `tblBorders`; nó DÍNH vào bảng sản phẩm — `mergeDocx` thay cả đoạn `{{bang_san_pham}}`
bằng một `<w:tbl>`, và **hai `<w:tbl>` liền nhau thì Word gộp làm một**, bảng gộp lấy đường kẻ của
bảng ĐẦU. Bẫy này `0165` đã ghi rồi vẫn cắn ở đúng file `0165` dựng. Chữa bằng **một đoạn văn ngăn
giữa**, không phải tắt thuộc tính — nên ca kiểm đọc KHOẢNG GIỮA hai chỗ, chứ ca chỉ kiểm `nil` sẽ
xanh với đúng tờ giấy đang hỏng. **Bản đầy đủ chưa từng có ô *Phó Giám đốc*** nên câu "chen Kế toán
vào giữa" đọc nghĩa đen chỉ áp được cho bản rút gọn; chọn cho hai mẫu dùng CHUNG một khối chữ ký vì
bản ĐẦY ĐỦ mới là tờ đem trình BLĐ ký ở B8 — đã nêu giả định. Ô ấy không mang ô trống dữ liệu nào nên
**tập 12 khoá của `0171` không đổi**. Khoảng trống ký tay **đo chứ không chọn**: 3×14pt và 4×14pt đều
tràn trang 2, chốt **2 đoạn × 18pt** — lớn nhất còn giữ một trang; giá là bản đầy đủ chứa **ít hơn ~2
dòng sản phẩm** ở trang một. Xoá `templates/mau-ho-so-a4-ngang-{day-du,rut-gon}.docx`: **không script
nào nạp, không ca kiểm nào đọc** — bản sao phải nhớ giữ đồng bộ bằng tay, mà `dong-goi.sh` vẫn gói
chúng đi. **1981/1981 xanh.**

Trước đó **P200** (`0172`): **bốn việc rời nhau trong một lượt phản hồi.** (1) **Bỏ khối *Giấy
tờ hồ sơ*** — và nó rộng hơn một khối bị ẩn: đó là chỗ DUY NHẤT giao diện đính được tệp `HO_SO`, nên
TDV thôi đính giấy tờ vào hồ sơ (đường máy chủ GIỮ, tệp cũ còn nguyên). Bỏ ở `KHOI` chứ không chỉ ở
trang, vì `ChiTietHoSo` là nơi duy nhất dựng component ấy. **`chiKhoi` của `0170` gỡ theo và đó là
khoản ĐƯỢC**: hai khối lại liền nhau → một lượt gọi → `/files` trở lại MỘT lần. Hai chỗ suýt nói sai:
câu cảnh báo lúc gỡ (nhánh "không phải SCAN" giờ là BẢN MỀM, mà gỡ bản mềm **có** chặn bàn giao), và
`NHAN_LOAI` là **mã chết từ `0097`** — hằng cấp mô-đun không ai đọc không làm `tsc` đỏ. (2) **Phóng
to ẢNH** (nút − · % · +, lăn chuột, kéo); **PDF cố ý KHÔNG thêm gì** — trình xem của trình duyệt đã
có, điều khiển nó từ ngoài phải qua `#zoom=` tức nạp lại tài liệu; có ca kiểm ghim ranh giới. **BẪY:**
`onWheel` của React là listener THỤ ĐỘNG nên `preventDefault` vô tác dụng — phải `addEventListener`
tay với `passive:false`; và để `ref.current` làm phụ thuộc `useEffect` là **listener không bao giờ
được gắn** (React so phụ thuộc lúc RENDER, ref gán lúc COMMIT). (3) **Đồng bộ tên cột** hai bảng —
khách hàng tìm ra ba cặp, có **cặp thứ tư** (*Mã SP*/*Mã sản phẩm*) họ không nêu; tên lấy từ tờ mẫu
họ gõ. Hai bảng không gộp được (gói giao diện vs mã service) nên chốt là ca ĐỐI CHIẾU **kèm chiều
ngược**; tên cột dời sang `lib/bang-cot.ts` vì `tests/http/` không bật `jsx`. (4) **Bề rộng cột đo từ
NỘI DUNG**, bỏ hẳn `trongSo` của `0135`: nhu cầu = ô dài nhất, **tiêu đề tính theo TỪ dài nhất** (nó
được xuống dòng giữa hai từ), hai cột chữ có `tran`. `apDungSan` phải LẶP và có lúc bó tay (số cột ×
3% > 100%). Cái mất: hai bản CSBH của hai khách **không còn khớp lưới cột**. **1978/1978 xanh.**

Trước đó **P199** (`0171`): **hai mẫu hồ sơ mặc định bỏ bốn dòng, và HAI CHỐT CHẶN gửi duyệt gỡ
theo**. *"Bỏ người đại diện"* KHÔNG phải bỏ người đại diện: câu kế tiếp bảo dòng *Tên khách hàng* in
chính tên ấy — hai câu nói về cùng một người, ngược chiều nhau, đọc riêng câu đầu là làm sai cả hai.
Khối thông tin còn **bốn dòng**; **bản CSBH thôi mang tên pháp nhân khách hàng** ở bất kỳ đâu (còn mã
khách và MST — khách hàng đã chốt khi được nêu). `NGUON_BAT_BUOC_HO_SO` mất ba mục, phép kiểm lúc lưu
mẫu còn **7/13** của muc 11.1 — và **hai trong ba là thứ chính tôi chèn vào ở `0165`** vì danh sách ấy
đòi, trong khi tờ mẫu họ gõ tay không có; nên **danh sách là thứ phải nhường**. Chỗ đắt nhất nằm ngoài
yêu cầu: `chuc_danh_dai_dien` (`0104`) và `dien_thoai` (`0128`) phải thôi chặn, vì `0134` đã viết ra
luật **trường nào chặn gửi duyệt thì phải in ra ở đâu đó** — giữ chặn mà bỏ khỏi tờ giấy là dựng lại
đúng cái hỏng `0134` sinh ra để chống. Đây là chỗ duy nhất dừng hỏi, khách hàng đáp *"thôi bắt buộc
luôn"*; còn **hai** trường chặn. Hai trường ấy cần **nhóm THỨ NĂM `de-trong`** chứ không chuyển vào
nhóm có sẵn: `dien-sau` khẳng định *"bước nào đó sau này điền"* — một câu **sai sự thật** ở đây, và
`0134`/`0104` đọc bảng ấy để trả lời hai câu hỏi khác nhau. Ca kiểm mới ghim **NỘI DUNG** hai mẫu (đọc
`placeholdersOf` trong zip, `toEqual` 12 khoá) vì hai vế ở hai thế giới — TypeScript và một file nhị
phân. **BẪY, suýt đọc nhầm:** phá lại lượt ba **không hề xảy ra** — `templates/default/` là `root:root`
nên script ném `PermissionError` rồi bộ kiểm chạy trên file NGUYÊN VẸN và in `11 passed`; **một phá lại
mà bản sửa không ghi được trông giống hệt một phá lại xanh**, phải `docker run -u 0`. **1967/1967
xanh.**

Trước đó **P198** (`0170`): ***Bản mềm* và *Bản cứng* xuống cuối trang hồ sơ**, ngay trên
*Lịch sử*. `TepDinhKem` dựng CẢ BA khối trong một lượt gọi, nên việc này là **tách component ra hai
chỗ trên trang** (prop `chiKhoi`). Có đường rẻ hơn — đẩy *Hồ sơ pháp lý* lên trên cả cụm, giữ một lượt
gọi — nhưng nó **lặng lẽ đẩy *Giấy tờ hồ sơ* xuống theo**, một khối khách hàng không nhắc tới; và chỗ
tách đúng theo nghĩa: *Giấy tờ hồ sơ* là thứ TDV đính LÚC LẬP, hai khối kia là **sản phẩm của bước
B8**. **Cảnh báo *bản scan cũ* phải ĐI THEO** — câu của nó là *"bản scan DƯỚI ĐÂY"*, để lại chỗ cũ là
trỏ vào một khối không còn ở đó, và không test nào bắt được vì không có gì hỏng. **Suýt dựng ra vòng
lặp gọi mạng**: mảng lọc `tepCua` tính thẳng trong thân component là tham chiếu mới mỗi render, mà nó
nằm trong deps của `useEffect` dựng ảnh thu nhỏ → gọi `/files` → `setState` → render → lặp vô hạn, và
**không ca kiểm nào đỏ**; `useMemo` với khoá `chiKhoi?.join(',')` vì `chiKhoi` cũng khai tại chỗ. Cái
giá chấp nhận: hai lượt gọi `/files` khi cả hai nhóm có ảnh. Ca `0167` đọc `.khoi-tep h2` nên **mù với
mục xen giữa** — ca mới đọc CẢ DÃY `<h2>` của trang; **lần thứ BA** một yêu cầu TRÌNH BÀY rơi vào vùng
chưa ai canh (`0152`, `0153`). **1966/1966 xanh.**

Trước đó **P197** (`0169`): **thứ tự menu riêng cho Quản trị hệ thống** — Tổng quan · Người
dùng · Khách hàng · Sản phẩm · Chiết khấu · Văn bản mẫu · Thống kê · Nhật ký; năm vai trò trong luồng
giữ nguyên `0152`. Nghe như phải có **thứ tự theo vai trò**, và đó là suy sai đắt nhất: nó dựng ra một
bảng thứ hai phải giữ đồng bộ. Ba mục *Người dùng* · *Văn bản mẫu* · *Nhật ký* CHỈ Quản trị thấy, nên
xê dịch chúng không chạm ai khác — chen vào giữa những mục chung thì **MỘT mảng cho ra cả hai thứ tự**,
không thêm một dòng logic nào, `dieuHuongCho` vẫn là một `filter`. Giới hạn đã ghi: cách này sống được
chừng nào yêu cầu chỉ đụng vị trí của mục RIÊNG; đòi đổi thứ tự tương đối của hai mục CHUNG theo vai
trò thì phải đổi cấu trúc. **Ca kiểm `slice(0, 6)` phải THAY chứ không sửa số** — nó khẳng định sáu
mục chung nằm ở sáu vị trí đầu MẢNG GỐC, một tính chất tình cờ đúng chứ chưa bao giờ là luật; ca mới
canh bất biến thật mà cả cơ chế đứng lên: **menu của mọi vai trò là một DÃY CON của `DIEU_HUONG`**
(chỉ số tăng dần). Phá lại `dieuHuongCho` bằng một `sort` cho **3 đỏ**, kể cả hai ca có từ `0152`.
**1965/1965 xanh.**

Trước đó **P196** (`0168`): **`make demo-mau` chạy lại được**, và một lỗ hổng gateway lộ ra.
`make demo` không hỏng; `make demo-mau` hỏng ở BA chỗ chồng lên nhau. (1) `0167` thêm chốt
`BAN_MEM_REQUIRED` và tôi vá 22 chỗ trong **bộ kiểm** mà quên `seed-demo.ts` — nơi cũng đẩy hồ sơ qua
B8. Bản mềm của demo dựng bằng **đường API thật** (88 lượt Gotenberg), không chèn con trỏ giả như bản
scan: không API nào sinh ra được bản giấy đã ký, còn bản mềm thì phần mềm dựng ra nó. (2) **Gateway
không định tuyến `render/luu`** — mẫu `chiTiet` kết thúc bằng `render)$` nên lượt gọi rơi xuống
`policy` và nhận `404 "Cannot POST …"`, một câu không nhắc gì tới gateway. **Bộ kiểm không thể bắt
được**: mọi ca http gọi thẳng `http(doc)`. Chú thích ở `routes.ts` đã ghi đúng điều này từ `0055` và
vẫn không ngăn được lần thứ hai — nên giờ có `tests/http/gateway.test.ts` **quét decorator** của hai
controller `@Controller('policies')` rồi đối chiếu với mẫu, kèm ca chiều ngược cấm nới mẫu thành `.*`.
(3) `CSBH-CSBH-2026-000020` — `policy.code` đã mang tiền tố, ba chỗ ghép thêm; lỗi có từ lâu, chỉ lộ
khi `0167` bắt đầu LƯU cái tên ấy, và ca kiểm cũ `toMatch(/^CSBH-.+/)` **xanh với cả tên hỏng**.
**BẪY:** chồng demo chạy từ ẢNH ĐÃ DỰNG, không bind-mount — sửa `routes.ts` rồi `docker restart`
không đổi gì, phải `up -d --build`. Nghiệm thu thật: `kt01` tải bản mềm qua gateway — 200, 34.711
byte, `%PDF-`. **1965/1965 xanh.**

Trước đó **P195** (`0167`): **bản mềm thành một TỆP của hồ sơ, đóng băng như bản cứng**. Câu
thứ nhất của khách hàng đã đúng sẵn từ `0165` (ô chọn bày cả hai loại hồ sơ) — lượt này chỉ thêm nhãn
*đầy đủ*/*rút gọn*. **KHÔNG phải `0098` quay lại**: `0098` đóng băng **id của MẪU**, `0167` đóng băng
**chính tờ giấy** — byte PDF trên kho, nên vô hiệu hết mẫu thì lượt DỰNG MỚI trả 404 còn tệp ĐÃ LƯU
vẫn tải được (có ca kiểm nói thẳng ra). `BAN_CSBH` của `doc.file_purpose` có từ `0011` mà **chưa từng
ai dùng** — đây đúng là chỗ nó chờ. Bản lưu **chỉ nhận mẫu ĐẦY ĐỦ** (`chon('HO_SO', …)`, không
`LOAI_HO_SO`), vì nó là bản trình ký và bàn giao. **Bàn giao đòi CẢ HAI tệp, hai MÃ LỖI riêng**:
thiếu scan → nút XÁM (việc ngoài phần mềm); thiếu bản mềm → nút VẪN SÁNG, mở hộp tạo trước rồi hỏi
xác nhận (việc phần mềm làm được). Gộp một mã là mất đúng sự phân biệt ấy. **`purpose=BAN_CSBH` cố ý
đứng ngoài `oneOf` của `POST /files`** — mở ra là cho đính bất kỳ PDF nào dưới nhãn bản mềm.
**`loaiTepGhiDuoc` lần đầu trả HAI phần tử**, và giao diện đang đọc `loaiGhiDuoc[0]` — tệp thả ở khối
*Bản cứng* bị ghi dưới nhãn khối kia, im lặng; giờ lấy loại từ CHÍNH KHỐI đang bấm, và ca kiểm ghim
cả thứ tự. **70 ca đỏ trong một lượt** khi thêm chốt — không ca nào sai, chúng nói đúng rằng luật vừa
đổi; vá bằng lượt chèn có kịch bản 22 chỗ, cộng ba ca phải sửa tay vì đọc `attachments[0]` hoặc đếm
`toHaveLength(1)` trên cả mảng — câu hỏi đúng là *"có mấy tệp LOẠI SCAN"*. **1962/1962 xanh.**

Trước đó **P194** (`0166`): **`make demo-mau` thôi cuốn theo ba mẫu mặc định** — hồi quy do
chính `0165` sinh ra. `xoaDuLieuCu()` của `seed-demo` quét sạch `doc.contract_template` từ lâu và
**vô hại cho tới `0165`**: bộ nạp dựng lại ngay một bộ mẫu của riêng nó, xoá rồi tạo là một cặp cân
bằng. `0165` bỏ vế TẠO nên lượt xoá thành một chiều — bảng trống tới khi ai đó khởi động lại
`document`. **Không tệp nào một mình nhìn thấy cái lệch này.** Ranh giới đúng có sẵn ngay trong khối
ấy: nó không đụng `idn.app_user`, vì tài khoản là hệ thống chứ không phải dữ liệu demo — ba mẫu mặc
định cùng nhóm. Bản sửa là một mệnh đề `WHERE` đọc từ `MAU_MAC_DINH`, không phải một bước nạp lại.
Ba chỗ phải để ý: **tham số buộc tách khỏi khối nhiều câu lệnh** (node-pg chỉ cho tham số ở giao thức
mở rộng — giữ MỘT transaction bằng cách khối trên thôi `COMMIT`, khối dưới đóng); **`NOT EXISTS` chứ
không `NOT IN`** (gặp NULL là trả rỗng cho mọi dòng, không xoá gì và không báo gì); và tệp xoá SAU
mẫu vì `file_id` có khoá ngoại. Nghiệm thu trên **chồng demo thật**: `make demo` → 3 mẫu,
`make demo-mau` → vẫn 3 mẫu, rồi `sa01` dựng bản mềm bằng mẫu rút gọn qua gateway — HTTP 200, PDF
34.842 byte. **Hệ nào đã lỡ chạy `make demo-mau` của bản `0165` thì phải khởi động lại `document`.**
**1948/1948 xanh.**

Trước đó **P193** (`0165`): **loại mẫu thứ ba, ba mẫu mặc định đi cùng hệ thống, bảng sản phẩm
đúng màu**. `HO_SO_RUT_GON` là một LOẠI chứ không phải một cờ, vì `cot_bang` không nói được ba thứ:
một **thẻ riêng**, một **mẫu mặc định riêng** (khoá idempotent `(kind, name)`), và **tập cột suy từ
loại**. Chỗ nguy hiểm nhất: `tsc` chỉ ra mọi chỗ khai `Loai` thiếu nhánh nhưng **không chỉ ra một
truy vấn viết `kind = 'HO_SO'`** — vẫn dịch, vẫn chạy, chỉ là mẫu rút gọn **vô hình** với Sale Admin;
nên có hằng `LOAI_HO_SO` và một ca đi hết đường thật (dựng mẫu → tìm trong ô chọn `sa01` → dựng PDF).
**MỘT controller** cho hai loại hồ sơ: lý do tách `PolicyTemplates` khỏi `ContractTemplates` là *"hai
tập vai trò khác hẳn"*, không áp được ở đây. **Hai lỗi thật tìm ra bằng cách IN RA GIẤY**: `textOf`
khớp `<w:t[^>]*>` nên nuốt luôn `<w:tabs>`/`<w:tab/>` rồi trả cả khối markup về dưới dạng "chữ" —
**mọi mẫu Word có tab stop đều in ra XML**, lỗi nằm đó từ `0051`, và `setParagraphText` cách đó mười
lăm dòng vốn đã viết đúng; và `setParagraphText` dồn cả đoạn vào `<w:t>` đầu, nên **một đoạn văn chỉ
mang được MỘT vị trí chữ** — khối chỗ ký phải là một BẢNG, mỗi cột một ô. Hai `<w:tbl>` liền nhau thì
Word **gộp làm một**. `0134` bắt được lỗ hổng thật ở hai mẫu mới: thiếu `chuc_danh_dai_dien` và
`dien_thoai`, hai trường `chan-moi`. **Đảo một nửa `0150`**: vẫn không TỰ DỰNG thân mẫu bằng mã, chỉ
NẠP ba file `.docx`; và không mọc lại sau khi vô hiệu, vì câu hỏi là *"đã từng nạp chưa"* (tính cả
dòng đã tắt) chứ không phải *"còn mẫu dùng được không"*. Hai lượt phá lại XANH: bỏ chốt "đã nạp chưa"
(vì `uq_template_ten` mới là chốt thật — nhưng `luu()` tải file lên MinIO TRƯỚC khi ghi CSDL, nên mỗi
lượt để lại ba object mồ côi), và **đổi tên một mẫu mặc định** — một lỗ thật, đã thêm ca ghim tên.
**1947/1947 xanh.**

Trước đó **P192** (`0164`): **hộp xem văn bản phóng to gần hết màn hình, ảnh thì vừa cỡ thật**.
Năm câu trong một yêu cầu, và chúng không cùng một việc. Vế *"đè lên thanh bar bên trái"* **đã đúng
sẵn** — `.lop-phu` là `fixed; inset: 0; z-index: 50` còn thanh bên ở 40 — nên lượt này chỉ viết ra
một bất biến chưa ai canh; cái làm hộp TRÔNG nhỏ là trần `--cao-khung` và bề rộng cố định 900px.
Trần chiều cao **bỏ hẳn** (`clamp()` → `max()`, và đó chính là phép kiểm: `max()` chỉ nhận hai đối),
khoản trừ 19rem → **14rem** = 157px khung hộp + 32px lề + 2px viền + 33px biên. Bề rộng lấy **phần
LỚN HƠN** của `cao × tỷ lệ` và sàn 900px: bỏ hẳn sàn là quay về luật `0073`, thứ cho tờ A4 dọc ra
315px trên laptop — đúng cái `0145` vừa chữa. Vế tỷ lệ là mức **tối ưu chứ không phải tối đa**, vì
`#view=FitH` khớp trang theo BỀ RỘNG: rộng hơn `cao × tỷ lệ` là trình xem phóng trang cao hơn khung
rồi sinh thanh cuộn dọc BÊN TRONG khung. Khổ ngang trên 1920×1080 ra 1210px, trên 2560×1440 ra
1720px; khổ dọc sàn thắng, tức không thua bản trước ở đâu. **Ảnh chặn ở cỡ THẬT** —
`min(var(--cao-kha-dung), var(--cao-anh, 99999px))`, và **giá trị lùi LÀ cơ chế**: React không đặt
`--cao-anh` cho PDF nên `min()` không chặn gì; đặt chuỗi rỗng hoặc quên `px` đều làm `--cao-khung`
rỗng và hộp co về bề rộng nội dung. **Ca kiểm của `0130` phải ĐẢO CHIỀU chứ không nới ngưỡng** — nó
đòi hộp *chừa khoảng hở*, mà chính khách hàng vừa đảo câu ấy. Ca xanh lúc phá lại: *"khổ ngang rộng
thêm thật"* dựng lại công thức bằng JavaScript nên nó đo **công thức của chính nó**, không đo CSS;
chữa bằng một dòng neo đòi `.hop-thoai-giay` còn nhắc `--ty-le`. **1934/1934 xanh.**

Trước đó **P191** (`0163`): **bản mềm thôi đóng băng, và thôi là việc của người duyệt**. Ba câu
khách hàng gửi cùng lúc là **một câu**: `0098` đóng băng mẫu vì tin bản mềm là văn bản đi qua luồng
duyệt; khách hàng nói lại nó là **thao tác IN của Sale Admin ở B8**. Khi nó chỉ còn là thao tác của
MỘT người ở MỘT bước thì chỉ người ấy cần nút, chỉ người ấy chọn mẫu, và không còn gì để đóng băng —
ba câu tự suy ra nhau. Cột `mau_ho_so_id` **gỡ hẳn** (`0111`), và `mauCua()` co từ ~106 dòng xuống
một dòng: ba trong bốn nhánh của cây quyết định ấy thôi tồn tại. **Cái mất, khách hàng chấp nhận**:
hồ sơ đã ký in lại hôm nay có thể ra tờ giấy KHÁC, và vô hiệu hết mẫu thì không hồ sơ nào in được.
**`0150` đảo một nửa** — gửi duyệt thôi cần mẫu, nên thiếu mẫu chặn ở B8 chứ không ở B3, tức **hỏng
muộn hơn và khó thấy hơn** (`docs/04-TRIEN-KHAI.md` giữ `nap-danh-muc` là bước bắt buộc, vì lý do mới).
Chỗ tự dính đắt nhất: gán tắt `sale_admin_user_id` ngay trong `draft()` làm **DOC-27 — một ca về ĐỊA
CHỈ KHÁCH HÀNG — đỏ với 403**, vì `0141` chỉ hỏi Sale Admin khi cột còn rỗng, nên gán sẵn là bước ấy
thôi bắn sự kiện dựng `cus.customer_access`: `sa01` giữ quyền đọc HỒ SƠ mà mất quyền sửa KHÁCH HÀNG.
**Một phép gán tắt phải đứng ngoài đường đi thật.** Hai chỗ nữa: một `export` lọt vào giữa khối
`import` (`tsc` **xanh** — import được hoisted), và `nguoi-xu-ly.test.ts` có HAI `describe` giống hệt
nhau — **xanh cả hai lượt**, nên không tín hiệu nào; dấu vết của một lượt sửa file-wide bằng regex,
cùng loại đã ghi ở P182 và P183. Quyền mới **không vào `QUYEN_XEM`** (bảng ấy khớp một-một với
`DIEU_HUONG`) mà là hằng riêng `XEM_BAN_MEM` trong `can.ts`: ranh giới `quyen.test.ts` canh là **tệp**,
không phải bảng. **1928/1928 xanh.**

Trước đó **P190** (`0162`): **hồ sơ pháp lý của khách hàng hiện ngay trên trang hồ sơ CSBH**,
chỉ đọc. **Không một dòng máy chủ nào** — `0148` đã mở quyền đọc, DTO đã mang `customerId` ở cấp trên
cùng (tôi kịp viết một bản vá thêm `id` vào khối `khachHang` rồi mới thấy `tsc` chỉ ra nó có sẵn), và
`grantCustomerAccess` chạy từ lượt gửi duyệt nên không có khe 403. **Dùng lại `HoSoPhapLy`** với
`choPhepGhi={false}`, thêm prop `tieuDe` vì trang ấy đã có hai khối tệp khác. Hai điều đáng nhớ: mang
một khối sang trang thứ hai **làm lộ một mong manh có sẵn** — trả sai hình dạng thì `ds.map` ném lỗi
lúc dựng và React tháo CẢ CÂY, chấp nhận được ở trang khách hàng nhưng không ở trang hồ sơ, nên thêm
một phép kiểm hình dạng (không nuốt lỗi, vẫn vào `BaoLoi`); và ca kiểm *"chỉ đọc"* bản đầu tìm một
nút tên tôi ĐOÁN nên **phá lại vẫn xanh** — `VungTaiLen` dựng chữ *Thêm giấy tờ*. **1941/1941 xanh.**

Trước đó **P188–P189**. **P188** (`0160`): **nút *Bàn giao* xám khi chưa có bản scan**. Nửa đầu
của yêu cầu ĐÃ XONG TỪ LÂU — chốt `SCAN_REQUIRED` (WF-14) trả 409 từ đầu; lượt này bù **nửa còn
thiếu**, đúng nguyên tắc `can.ts` đã viết cho 403. Câu *"có bản scan chưa"* dùng CHUNG một hằng
`SQL_CO_BAN_SCAN` giữa chốt chặn và cờ vẽ nút — hai bản là hai bản sẽ lệch. **Không lọc
`allowed-actions`**: danh sách ấy còn đi vào thân lỗi `INVALID_TRANSITION`, lọc nó là câu trả lời ấy
nói sai; dùng cờ riêng `banGiaoDuoc` như `xuatHopDongDuoc`. **Xám chứ không ẩn**, vì việc phải làm nằm
ngay dưới trên cùng màn hình — và `title` một mình không đủ (trình đọc màn hình không đọc nó trên nút
`disabled`), nên có thêm một dòng chữ thật.

**P189** (`0161`): `waitEntries(d.id, 5)` đợi năm **DÒNG** trong khi số 5 suy từ năm **HÀNH ĐỘNG** —
quên `CREATED`. Ca kiểm đọc bảng trước khi dòng cuối kịp về. **Ba lượt chạy mới đủ kết luận** (đỏ ở
lượt đầy đủ, xanh khi cô lập, xanh lại ở lượt đầy đủ sau); hai lượt đầu đủ để gọi là "chập chờn" và
bỏ qua — đó chính là cách một lỗi thật sống sót. **1937/1937 xanh.**

Trước đó **P187** (`0159`): **dọn nốt hồ sơ và khách hàng** — `0156` mới dọn sản phẩm, và lỗ
hổng hiện ra ở bảng kế tiếp ba chặng sau, theo cách khó chịu nhất: một ca kiểm về **THƯ** hết giờ 30
giây, không chữ nào nhắc tới danh mục hay hiệu năng. **Nợ N-09 vừa cắn thật** — `CLAUDE.md` ghi *"ở
quy mô hiện tại chưa cắn"*, đúng với dữ liệu thật, sai với CSDL bộ kiểm (5469 hồ sơ, **1702 đóng
băng**); dọn xuống 199 thì xanh trong 44 giây. Nợ để nguyên, chặng này chỉ dọn rác. Hai điều đáng
nhớ: **`git stash` rồi chạy trên bản đã commit** là cách rẻ và dứt điểm nhất để trả lời *"tôi có gây
ra không"* — chắc hơn mọi phép đọc mã; và **0 trong 5469 hồ sơ mang tiền tố `ZZ`** vì
`pol.next_policy_code()` sinh mã ở máy chủ, nên bốn tệp kiểm viết `DELETE FROM pol.policy WHERE code
LIKE 'ZZ…%'` đều là **lệnh rỗng, và đã rỗng từ đầu** — không ai thấy, vì `DELETE` xoá 0 dòng không
báo gì. Đường đúng là xoá **qua khách hàng**.

Trước đó **P185–P186**. **P186** (`0158`): *KT duyệt bản mềm* → ***Chờ KT duyệt L1***, ba bảng
nhãn cộng nhãn thẻ Tổng quan. ***KT duyệt bản cứng* GIỮ NGUYÊN** — khách hàng chốt riêng khi được
hỏi, nên hai nhãn thôi cùng lối đặt tên; đừng "sửa cho đồng bộ".

**P185** (`0157`): **Kế toán chỉ thấy hồ sơ ĐÃ TỪNG TỚI BÀN MÌNH**, ở mọi trạng thái. Bản sửa là
**XOÁ một mệnh đề, không thêm cột**: `TBP_SIGN` là đường DUY NHẤT vào `CHO_KT_L1` và cũng là chỗ duy
nhất bật `da_qua_tbp`, nên cột ấy — dù tên nói về TBP — đã trả lời đúng câu *"đã từng nằm trên bàn Kế
toán chưa"*. `0142` gắn thêm vế `status = 'CHO_TBP_DUYET'` thừa, nên TBP trả hồ sơ về là chốt tắt.
`status` rời khỏi cả kiểu tham số `assertPolicyInScope`. Hai điều đáng nhớ: câu khách hàng viết —
*"đã từng được kế toán TÁC ĐỘNG"* — **đọc nghĩa đen thì không dựng được** (Kế toán sẽ không thấy hồ
sơ đang chờ chính mình); và **một fixture vặn thẳng CSDL phải tự dựng ra trạng thái ĐẾN ĐƯỢC** — ca
`0142` cũ khẳng định hành vi cho `CHO_KT_L1` + `da_qua_tbp: false`, một tổ hợp không tồn tại, và nằm
đó xanh suốt hai chặng. Kế toán giờ nhận **403 chứ không 409** trên hồ sơ chưa qua TBP: chốt phạm vi
trả lời trước máy trạng thái, và đó là câu mạnh hơn.

Trước đó **P184** (`0156`): **bộ kiểm thôi tự đầu độc CSDL của nó**. `cat.product` không có
đường xoá qua API (`0121`), nên chín trong mười hai tệp kiểm tạo sản phẩm mà không gỡ được — đo được
**~690 dòng mỗi lượt chạy**, tức **bảy lượt là chạm trần 5000** của lượt nhập Excel và bốn ca danh mục
đỏ ở chỗ vô can. Chẩn đoán khớp đến từng tiền tố: bảy tiền tố còn rác đúng bằng bảy tệp không có bước
dọn. Bước dọn nằm ở **`globalSetup`** (`tests/don-rac-truoc-luot.ts`), dọn ĐẦU lượt chứ không cuối —
lượt hỏng giữa chừng vẫn để lại dữ liệu cho người gỡ lỗi soi.

> **BÀI HỌC ĐẮT NHẤT của chặng, và tôi đặt sai lần đầu:** bản đầu để bước dọn trong `withAdminDb` gác
> bằng một cờ mô-đun, với lý lẽ *"chạy tuần tự trong một tiến trình nên một lần mỗi tiến trình là một
> lần mỗi lượt"*. **Đo ra: chạy TÁM lần, một lần mỗi tệp** — vitest cấp lại đồ thị mô-đun cho từng
> tệp. Tệ hơn, giữa lượt nó xoá sản phẩm của tệp chạy TRƯỚC trong CÙNG lượt. **`fileParallelism: false`
> nói về THỨ TỰ, không nói về việc dùng chung mô-đun** — tôi suy từ vế đầu ra vế sau và không kiểm,
> trong khi một dòng `console.log` trả lời ngay ở lượt chạy đầu.

Phản đối ban đầu với `globalSetup` — *"chạy cả cho `tests/web` vốn không có Postgres, nên phải bọc
`try/catch` im lặng, và một bước dọn im lặng bỏ qua sẽ có ngày im lặng không chạy"* — tự tan: nó
được bịt bằng chính ca kiểm **ĐẾM** số dòng còn lại. **Một chốt chặn ồn ào làm cho một bước im lặng
trở nên an toàn**; không cần cả hai đều ồn. Ngưỡng đếm đặt ở **nửa trần**, vì đặt sát trần thì nó chỉ
đỏ cùng lúc với chính lỗi nó sinh ra để tránh.

> **BẪY TỰ DÍNH:** chạy `vitest` một tệp trong lúc `make test` đang chạy nền là hai lượt dùng chung
> một Postgres — junit ghi 6 đỏ trong khi `make test` thoát mã 0. Đúng cái `CLAUDE.md` cảnh báo cho
> cặp demo/test, chỉ khác là hai lượt TEST với nhau.

Trước đó **P183** (`0155`): **bỏ hẳn trạng thái `TU_CHOI`**, và bỏ luôn nút — TBP chỉ còn *Ký*
hoặc *Trả lại*. Đường kết thúc không mất mà **đổi tay**: TBP trả lại, TDV tự xoá → `DA_XOA`, khớp
luật `0099` *chỉ TDV xoá hồ sơ của mình*. Cái mất: TBP không tự kết thúc được hồ sơ, và
`YEU_CAU_CHINH_SUA` **không có SLA** nên hồ sơ nằm đó vô thời hạn. Bỏ một giá trị enum là **dựng lại
cả kiểu** (công thức `0048`). Hai cột `rejected_at`/`rejected_by` và nhãn `NHAN_HANH_DONG.TBP_REJECT`
**GIỮ LẠI** — nhật ký kể chuyện đã xảy ra. Chỗ suýt hỏng lặng lẽ nhất: bốn lát còn lại của biểu đồ cơ
cấu kết cục lọc `rejected_at IS NULL` để không trùng lát; bỏ lát `tu_choi` mà giữ phép lọc ấy thì hồ
sơ cũ **rơi khỏi MỌI lát** và tổng ngắn đi mà không gì đỏ. Ba chỗ tự dính: **backtick trong template
literal lần thứ HAI trong hai chặng**; thay `TU_CHOI` bằng `YEU_CAU_CHINH_SUA` ở ba ca về trạng thái
KẾT THÚC (nó không phải trạng thái kết thúc); và phải kiểm `createsNewVersion` trước khi đổi
`TBP_REJECT` → `TBP_RETURN`. **1926/1926 xanh.**

> **NGOÀI CHẶNG, đã đo:** CSDL kiểm **tự đầu độc mình** — 5159 sản phẩm `ZZ*` tích qua nhiều lượt
> chạy, vượt trần 5000 dòng của lượt nhập Excel, làm bốn ca danh mục đỏ ở chỗ chẳng liên quan. Sản
> phẩm không xoá được qua API và bước dọn không quét chúng. Dọn tay thì xanh, nhưng khoảng ba mươi
> lượt `make test` nữa là đỏ lại. **Chưa sửa.**

Trước đó **P182** (`0154`): **một khách hàng có nhiều địa chỉ** — bảng `cus.customer_address`
là nguồn, hai cột cũ thành **bản gộp do trigger dựng**, ngăn bằng `\n`. Điểm quan trọng nhất là hai
yêu cầu của khách **khoá vào nhau**: `0006` cho trùng MST có chủ ý với đúng lý do *"một chủ hộ nhiều
điểm bán"*, nên nhiều-địa-chỉ phải đi TRƯỚC cấm-trùng-MST (`0155`), nếu không là bịt đường đi mà chưa
mở đường thay thế. Giữ tên hai cột cũ khiến `policy`/`document`/`reporting` **không sửa dòng nào**
(khuôn `0138`), và `setParagraphText` **đã** đổi `\n` → `<w:br/>` từ trước — chú thích của nó viết
đúng chữ *"địa chỉ nhiều dòng"*. Ràng buộc **cấm `\n` trong một địa chỉ** là thứ khiến cột gộp tách
ngược ra được, nên đọc mảng không cần truy vấn thêm. Ba chỗ tự dính: **backtick trong chú thích giữa
template literal** (`CLAUDE.md` đã ghi, vẫn dính); **bỏ trống `$4`/`$5` để khỏi đánh số lại** — kèm cả
một chú thích biện minh, mà Postgres đếm theo tham số cao nhất nên mọi `PATCH` trả 500; và
`registered_address` `NOT NULL` **không có mặc định** nên thiếu `SET DEFAULT ''` là mọi lượt lập khách
đều hỏng. Lộ thêm một khoảng hở có sẵn: `trong()` không biết mảng nên `[]` và `['']` lọt thành *"đã
điền"*. Phá lại `DROP TRIGGER` cho **10 đỏ, gồm một ca TÌM KIẾM có sẵn từ trước** — chứng minh cột gộp
đúng là thứ chỉ mục GIN đang dùng. **1930/1930 xanh.**

Trước đó **P181** (`0153`): **khối thông tin khách hàng** → *Mã số thuế · Người đại diện · Số
điện thoại · Công nợ · Loại khách hàng*, và **địa chỉ ra khỏi khối**. Điểm cả chặng: *"bỏ phần địa
chỉ"* là bỏ khỏi **CHỖ BÀY**, không phải khỏi hệ thống — địa chỉ hiện ở HAI chỗ trên trang này, và
**thẻ danh sách phải giữ** (hai khách trùng tên chỉ phân biệt được bằng nó, và ô tìm kiếm ngay trên
đó khai *"tìm theo tên, địa chỉ hoặc mã số thuế"*). Có một ca kiểm canh đúng cách hiểu sai ấy. Khối
`dl.the-so` **chưa từng có ca kiểm nào** dù ba tệp dựng `ChiTietKhachHang` thật — lần thứ hai liên
tiếp một yêu cầu về TRÌNH BÀY chạm vào vùng không ai canh (`0152` là thứ tự thanh bên), nên đáng rà
xem còn danh sách hiển thị nào cùng loại đang trống. Ca mới **dựng DOM thật**: quét chuỗi chỉ đúng
với thứ tự CHỮ trong tệp, tách khỏi thứ tự người dùng THẤY ngay khi một ô bị bọc vào nhánh điều kiện.
**1918/1918 xanh.**

Trước đó **P180** (`0152`): **thứ tự mục trên thanh bên** → Tổng quan · Khách hàng · Hồ sơ
CSBH · Sản phẩm · Chiết khấu · Thống kê (theo trình tự công việc, không theo tần suất). Việc nhỏ,
điều đáng ghi là **thứ tự chưa từng được canh**: mọi ca cũ dùng `toContain`/`find` — hỏi *"có mặt
không"* chứ không hỏi *"đứng thứ mấy"* — nên đảo hai mục vẫn xanh cả bộ. Ca mới khẳng định **cả dãy**
bằng `toEqual` (kiểm từng cặp lân cận thì chèn một mục vào giữa vẫn lọt), kèm **chiều đối chiếu qua
bảng ĐÃ LỌC**: ca đọc mảng gốc sẽ xanh khi một mục quản trị bị chuyển lên chen vào giữa. Đo được lúc
phá lại: đảo *Khách hàng* ↔ *Hồ sơ* chỉ 2 đỏ chứ không 3 — ca Quản trị xanh vì `0133` đã gỡ *Hồ sơ*
khỏi họ. **1915/1915 xanh.**

Trước đó **P179** (`0151`): **tên công ty đổi pháp nhân** → *Công ty TNHH Dược phẩm Nutricare*
(địa chỉ và MST giữ nguyên). Nghe như một lượt tìm-và-thay, thực ra tên cũ nằm ở **sáu chỗ trong mã
cộng bốn tệp `.docx` nhị phân** — mà tệp nhị phân thì không công cụ tìm kiếm văn bản nào thấy, và
chính chúng mới là thứ đi lên tờ giấy. Hằng `COMPANY` **đã là mã chết từ `0150`**: `ensureDefault`
bị gỡ nhưng dòng `import` ở lại, và **một import không ai dùng không làm `tsc` đỏ** — nên hệ thống có
một hằng mang tên công ty mà không ai đọc, trong khi tên thật gõ tay ở năm chỗ. Giờ nó là nguồn sự
thật; còn đúng một bản chép tay là màn hình đăng nhập (giao diện là gói riêng, `FE-38` chặn 250KB),
canh bằng ca kiểm hai chiều. Ca đáng giá nhất **đọc vào trong tệp zip** (`documentXml`) — phá lại
bằng cách giữ hằng mới mà hoàn tác một `.docx` cho **1 đỏ nêu đúng tên tệp**. Ba bẫy đã ghi: **chuẩn
hoá NFC trước khi so nội dung** (bẫy `CLAUDE.md` ghi cho tên tệp, đúng y hệt cho nội dung); tên cũ
trong ca kiểm phải **dựng từ hai mảnh** vì phép quét đọc cả tệp chính nó; và **phạm vi quét là mã
nguồn, không phải cả repo** — nhật ký phải giữ được tên cũ. Cái giá trên hệ đang chạy: mẫu đã nằm
trong CSDL **không đổi theo** (đúng — hồ sơ đã ký giữ tên lúc ký), phải tải tay bốn mẫu mới, và vì
`0150` cấm trùng tên nên **bản mới phải mang tên khác**. **1912/1912 xanh.**

Trước đó **P171** (`0143`): **bịt ba lỗ hổng của chính P169–P170**. Đáng nhớ nhất:
`0142` khai hai trường của luật Kế toán là **tuỳ chọn** ("chọn phía nới"), và `attach`/`detach` liệt
kê từng cột trong `SELECT` nên chốt chặn **không bao giờ nổ ở hai đường ấy** — đúng bẫy `0128` đã
ghi, lặp lại ở chính người viết ra dòng ấy. Chữa bằng cách khai **BẮT BUỘC** rồi để `tsc` chỉ chỗ (nó
chỉ ra ba, một ngoài dự đoán). Bài học: **một ca kiểm quét mã nguồn không bao giờ mạnh bằng một kiểu
dữ liệu bắt buộc** — ca quét bị một cách viết mới lách qua, kiểu bắt buộc thì không dịch được. Hai
chỗ nữa: ba ca của `0142` mô tả CÁCH VIẾT (đổi `=== false` thành `!` là đỏ, đổi `&&` thành `||` vẫn
xanh) — thay bằng năm ca **gọi thẳng hàm**, trong đó ca **chiều dương** là ca `0142` thiếu hẳn; và
docstring của `nguoi-xu-ly.test.ts` hứa có ca đối chiếu hai bảng phân công **suốt từ `0031` mà ca ấy
chưa bao giờ tồn tại** — giờ có thật, quét 11 hành động × 2 trạng thái.

Trước đó **P169–P170**, hai luật về PHẠM VI hồ sơ (chốt 27/08):

**P170** (`0142`) **Kế toán chưa thấy hồ sơ ở lượt chờ TBP ĐẦU TIÊN**; bị trả lại từ các bước sau
thì vẫn thấy. Điều kiện là *"đã từng qua TBP"* — và **không cột nào có sẵn trả lời được**:
`tbp_signed_at` bị xoá mỗi lượt trả về, `kt_l1_received_at` còn NULL khi Kế toán trả ở L1,
`so_lan_tbp_tra_lai` đếm lượt TRẢ chứ không đếm lượt KÝ. Nên thêm **`da_qua_tbp`, cột KHÔNG BAO GIỜ
bị xoá** — nó đứng cạnh ba cột chữ ký nhưng hỏi ngược lại về thời gian (*"đã từng ký chưa"* thay vì
*"bây giờ có chữ ký không"*); gom nó vào nhánh xoá chữ ký là lấy lại quyền đọc của Kế toán mà không
ca kiểm nào đỏ. Chặn ở **hai** đường: `thuocPhamVi` (danh sách) và `assertPolicyInScope` (mở một hồ
sơ), cả hai mặc định phía NỚI. **Vế `reporting` CHƯA làm** — cột đã có trong migration và bộ đồng bộ
đã ghi, nhưng mệnh đề lọc chưa nối, nên thẻ *Sắp quá hạn* của Kế toán còn đếm cả hồ sơ vừa bị giấu.

**P169** (`0141`) **chọn người MỘT LẦN**: gửi lại sau khi sửa thôi chọn lại TBP/Kế toán, và tiếp
nhận L1 chỉ hỏi Sale Admin ở lượt đầu. `0031` cho chọn lại và bỏ sót cái giá: lượt ghi là
`coalesce($2, tbp_user_id)` tức GHI ĐÈ, nên **người vừa trả hồ sơ về mất quyền đọc chính hồ sơ ấy** —
trong khi vẫn nhận thư (`daTacDong` đọc từ nhật ký, không từ bốn cột). Bảng tra `PHAN_CONG` thành hàm
`phanCongCua(action, before)`; giao diện nhận một **CỜ** `daChonSaleAdmin`, không nhận id.

Trước đó **P168** (`0140`): **gửi duyệt tách làm hai bước** — bước một chọn TBP · Kế toán ·
văn bản mẫu, bước hai là một hộp RIÊNG **cỡ hộp xem bản mềm** và nút gửi thật nằm ở đó. Cỡ ấy đặt
bằng **`tyLe`, KHÔNG bằng `co`**: `tyLe` bật `.hop-thoai-xem` (bề rộng suy từ `--cao-khung × tỷ lệ
tờ giấy`, `0073`) và `.khung-xem` đọc lại chính hai biến ấy — nhờ vậy hộp với khung luôn cùng hình,
và khung cao hết màn hình thay vì bị kẹp ở `min(52dvh, 560px)`. Kéo theo: ca kiểm `0129` phải viết
lại, vì `--ty-le` chuyển từ **khung** sang **hộp thoại**. Bẫy nguy hiểm nhất: nút bước một đổi việc
nó làm — đấu nhầm vào `gui` thì **hồ sơ đi ngay lúc người dùng tưởng mình bấm để XEM**, không lùi
được; có một ca kiểm chỉ canh chuyện ấy. `chuaXem` gỡ hẳn: hai điều kiện tách ra hai nút.
Bẫy ca kiểm: `getByRole('button', {name:'Gửi duyệt'})` khớp **hai** phần tử — nút dải thao tác phía
sau và nút bước hai; phải tìm trong `role="dialog"`.

Trước đó **P164–P167**, một lượt phản hồi 27/08 làm thành bốn chặng:

**P167** (`0139`) ba loại khách hàng có **tên thật** — giữ chữ *Loại n* ở đầu vì con số là thứ quy
định chiết khấu khai theo. Chú thích cũ ở `nhanLoaiKhach` đã đoán trước đúng lượt này.

**P166** (`0138`) — lớn nhất: **công nợ là một ĐIỀU KHOẢN, không phải số tiền**. Hai cột
(`debt_term` + `debt_note`), cột `debt bigint` **gỡ hẳn** và số tiền mất theo (không có phép chuyển
đổi nào đúng; mọi khách nhận phương án 1 — thận trọng nhất vì nó KHÔNG cho nợ). **`customer` dựng
sẵn CÂU CHỮ** và trả qua trường `debt`, nên `policy` với `document` chỉ thấy một chuỗi và không phải
sửa dòng logic nào. **Ảnh chụp chụp CÂU CHỮ, không chụp mã** — sửa câu chữ về sau không được đổi nội
dung tờ đã ký. Luật *Khác thì bắt buộc gõ, hai phương án kia thì cấm* là luật **hai chiều**, nên nó
rời khỏi service về `dieu-khoan.ts` thành hàm thuần — ca kiểm thuần mới với tới được. Ba chỗ suýt
quên: `internal.controller` liệt kê từng cột (bẫy `0128`), mẫu văn bản in `{{ho_so.cong_no}} đồng`,
và `debt_note` không được dùng `coalesce`.

**P165** (`0137`) mẫu A4 rút gọn ra khỏi `make demo-mau` lẫn `nap-danh-muc`; file ở lại `templates/`.
Cái mất: đó là mẫu DUY NHẤT khai `cotBang`, nên demo hết chỗ bày tính năng chọn tập cột.

**P164** (`0136`) nút hộp lỗi *Đã hiểu* → ***Đóng***, và **`str(10, 10)` không phải một phép kiểm
ngày**: năm chỗ, ba service. `khong-phai` đúng mười ký tự nên nó ĐI QUA rồi Postgres ném `22007` →
**HTTP 500**; câu lỗi thì nói *"phải có tối thiểu 10 ký tự"* với người đang nhập một cái ngày. Thêm
`ngayIso()` vào `http-kit`. `new Date('2026-02-31')` KHÔNG ném lỗi — nó trôi sang 03/03, nên phải
dựng ngày rồi in ngược ra so lại, và phải dùng `Date.UTC` (họ bẫy `current_date`/`toISOString`).

> **HAI BẪY CỦA CHÍNH LƯỢT NÀY, đọc trước khi phá lại:**
> **Chú thích trong template literal không được dùng backtick** — cả khối SQL nằm trong một template
> literal, và một backtick cắt đứt chuỗi (triệu chứng: bảy lỗi cú pháp ở dòng chẳng liên quan).
> **Đã dính năm lần** (`0154`, `0155`, `0186`, `0200`, `0204`), lần gần nhất ở một chú thích vừa gõ
> trong chính chặng ấy. Họ hàng của nó: **`*/` trong một khối docstring** — gõ `*Tỉnh*/*Thành phố*`
> thì dấu sao đứng trước dấu gạch chéo **đóng luôn khối chú thích**, và `tsc` báo mười lăm lỗi ở
> những dòng chẳng liên quan (`0205`, lần thứ hai ở cùng một tệp).
> **Phá lại thì sao lưu TỪNG TỆP, không sao lưu cả thư mục** — `impl/services/*/node_modules` là
> liên kết do root tạo nên `rm -rf` một thư mục service không bao giờ chạy trọn, và `set -e` dừng
> giữa chừng để lại cây làm việc mất `apps/web/src`.

**703/705 ca chạy được ngoại tuyến xanh; `make test` đầy đủ CHƯA chạy — chồng demo vẫn bật.**

Trước đó **P163** (`0135`): **bề rộng cột bảng sản phẩm** và **phông Times New Roman**. Đo
trước khi sửa (docx → Gotenberg → PDF, đọc vị trí đường kẻ dọc) và con số nói hết: **mười một cột,
mỗi cột đúng 43,8pt — bằng nhau tăm tắp**. Bộ `trongSo` của `0055` **chưa bao giờ có tác dụng**, vì
`table()` phát `<w:tblGrid>` chia ĐỀU trong khi ô mang `w:tcW` theo tỷ lệ — và ở `tblLayout=fixed`
LibreOffice nghe theo LƯỚI (chú thích tại chỗ nói `tblGrid` "chỉ là gợi ý" — đúng với `autofit`, sai
với `fixed`). Sửa: lưới mang cùng tỷ lệ. Tên sản phẩm 9,1% → **25,6%** (2,82×). Kèm **lề trong ô**
0,19cm → 0,1cm: mười một cột thì lề ăn mất **4,2cm**, một phần tư bề ngang A4 dọc. Phông: gói `.docx`
**không có `word/styles.xml`** nào — đo được qua tên phông nhúng trong PDF (`Carlito` = thay thế của
Calibri → `LiberationSerif` = thay thế của Times New Roman). Ảnh Gotenberg **không có TNR thật** (phông
bản quyền), nên bản in máy chủ dùng Liberation Serif — cùng số đo, khác nét. Phải khai `hAnsi` (tiếng
Việt có dấu rơi vào đó) và khai styles ở **cả** `Content_Types` lẫn `document.xml.rels`, thiếu một chỗ
thì **Word không mở được file** còn LibreOffice vẫn mở.
`templates/*.docx` là **ĐẦU RA** của `scripts/tao-mau-ho-so.ts` — `0134` vá thẳng vào file, và lượt
sinh lại này suýt nuốt mất bản vá ấy.

> **SỰ CỐ, lần thứ hai:** chồng demo bật thì **không gõ BẤT KỲ lệnh `compose … -f compose.test.yml`
> nào** — không riêng `vitest`. Hai tệp compose dùng CÙNG tên project `csbh`, nên `compose run` đưa
> project về tập service của bản test: nó **hạ mười service ứng dụng của demo** và chạy `pg-init` +
> `migrate` trên chính CSDL ấy. Cần chạy gì thì `docker run` một ảnh rời gắn repo vào, `--network
> none` (hoặc `--network csbh_internal` nếu cần Gotenberg). Lần trước (`0134`) đã xoá sạch bảng mẫu
> văn bản của demo — 177/177 hồ sơ mất mẫu đã đóng băng.

Trước đó **P162** (`0134`): **mẫu văn bản in được số điện thoại**, và tài liệu triển khai theo
kịp. `0128` thêm một trường **chặn gửi duyệt** rồi thêm khoá ánh xạ, nhưng **không mẫu nào kèm theo
phần mềm in nó** — bản chạy thử bắt điền một trường không xuất hiện trên tờ giấy nào. Không ca kiểm
nào bắt được vì **hai vế ở hai thế giới**: bảng phân loại trong TypeScript, và bốn file zip nhị phân.
Ca kiểm mới đọc danh sách `.docx` **từ chính `nap-danh-muc.ts`** rồi đòi in đủ mọi trường `chan-moi`.
Còn một chỗ cùng loại CHƯA sửa: `ensureDefault` dựng mẫu mặc định **bằng mã** và cũng không in ba
trường ấy — trên production không ai chạy `nap-danh-muc` thì đó là mẫu DUY NHẤT.
`impl/templates/` là **`root:root`**, sửa phải qua một container `-u 0`.

> **SỰ CỐ, đọc trước khi chạy test:** chồng demo bật thì `make test` dừng ở `check-demo-down`. Né
> chốt ấy bằng cách gọi thẳng `vitest run tests/http/…` đã **xoá sạch bảng mẫu văn bản của bản
> demo** — 177/177 hồ sơ mất mẫu đã đóng băng, không mở được bản mềm nữa. **Demo bật thì CHỈ chạy
> `tests/web`** (jsdom, chặn `fetch`, không nối Postgres). Gọi vitest thẳng không phải cách chạy
> "nhẹ hơn", nó là cách bỏ qua chốt duy nhất canh chuyện này.

Trước đó **P161** (`0133`): nốt **bốn bảng thao tác còn lại** (đủ bảy), và **Hồ sơ CSBH ra
khỏi Quản trị hệ thống**. Nửa sau nghe như đổi luật, thực ra **luật đã có sẵn**: YCNV muc 2.1 viết
*"Quản trị đứng ngoài luồng duyệt, không có phạm vi hồ sơ nào"*, và máy chủ làm đúng thế từ đầu
(`scope_user_ids` rỗng → `403 OUT_OF_SCOPE`) — chỉ mục menu là chưa ai gỡ. **Không một dòng máy chủ
nào.** Ba bẫy: **Tổng quan đi nhờ khoá `hoSo`** (mục `/` khai `muc: 'hoSo'` từ P22) nên gỡ là mất
luôn màn hình đầu tiên sau đăng nhập — tách khoá `tongQuan`; **Khách hàng phải GIỮ** vì
`doiTdvPhuTrach` chỉ của Quản trị (`0031`) và nút nằm ở đó, nên hai khối CSBH trên trang ấy nói
*"không khả dụng"* — **gác bằng chính cờ `xem(role,'hoSo')`, KHÔNG gọi API rồi bắt 403**; và ca kiểm
`0132` **liệt kê ba tên tệp** nên bốn bảng kia lọt — giờ có thêm một ca **quét toàn bộ**. Bài học ca
kiểm: bản đầu hỏi *"tệp này có ô nào mang lớp không"* → gỡ lớp khỏi **một trong ba** ô của bảng Người
dùng vẫn xanh; phải **đếm từng ô**.
**650/650 ca giao diện xanh; `make test` đầy đủ chưa chạy — chồng demo đang bật.**

Trước đó **P160** (`0132`): **thao tác trong danh mục hiện khi rê chuột**, và cột *Thao tác*
thôi có tên nhìn thấy được — ba bảng danh mục (sản phẩm · nhóm · chiết khấu), bốn bảng còn lại giữ
nguyên. **BA điều kiện chứ không một**: `tr:hover` · `tr:focus-within` · `@media (hover: none)` —
thiếu vế hai thì bàn phím mất hẳn thao tác, thiếu vế ba thì cảm ứng mất, và **cả hai đều không lộ ra
khi thử bằng chuột trên máy để bàn**. Bẫy im lặng nhất: **`visibility: hidden` không nhận được tiêu
điểm**, nên nó tự khoá mất `:focus-within` của chính nó — luật vẫn còn nguyên trong CSS mà đã thành
mã chết; dùng `opacity` (`display: none` thì cột co ra co vào, bảng nhảy ngang). Cột không tên vẫn
phải có tên: `.chi-doc-man-hinh`, `<th>` rỗng thì trình đọc màn hình đọc là "cột trống".
**641/641 ca giao diện xanh; `make test` đầy đủ CHƯA chạy — chồng demo đang bật, xem nhật ký P160.**

Trước đó **P159** (`0131`): **hai khoảng hở ở *Lịch sử giá*** — tiêu đề dính bảng, nhãn *Đang
áp dụng* dính ngày. Hai bẫy đáng nhớ: **`h3 { margin: 0 }` là chủ ý** (mỗi chỗ dùng tự khai khoảng
hở nó cần, như `.tieu-de-nhom-xem-truoc`), nên chữa ở `h3` là dịch mọi tiêu đề cấp ba trong ứng dụng
mà không ca nào đỏ; và **`display: flex` KHÔNG được đặt thẳng lên `<td>`** — ô ấy thôi là ô bảng,
trình duyệt bọc nó trong một ô ẩn và bề rộng của nó thôi tham gia phép chia cột. Lớp nằm trên một
`<span>` bọc trong ô, ca kiểm canh cả chiều cấm. Ghi thêm hai điều: JSX **nuốt khoảng trắng** giữa
hai biểu thức xuống dòng nên ngày và nhãn dính liền — chữa bằng `gap`, không bằng dấu cách gõ tay;
và `LichSuGia` không nằm trong `exports` của `apps/web/package.json`, tức **màn hình danh mục sản
phẩm chưa có ca kiểm nào dựng DOM thật** — một chỗ trống, không phải một quyết định.
**1782/1782 xanh.**

Trước đó **P158** (`0130`): **kéo lại cỡ hộp thoại** sau khi khách hàng xem bản `0129` —
ba bậc hạ một phần ba (**700 · 1000 · 1200px**), hộp xem bản mềm hạ chiều cao (`--cao-khung`: trừ
15rem → **19rem**, trần → 1400px), và **hộp gửi duyệt về bậc thường**. Ba thứ đáng nhớ: bậc `rong`
phải hạ theo dù khách hàng không nêu tên nó, nếu không nó **rộng hơn cả bậc `to`** và cái thang gãy
lặng lẽ; *"giảm chiều cao một chút"* có ngưỡng đọc ra được — khoản trừ phải > **189px** (khung hộp
157 + lề lớp phủ 32) mới không cắt hộp, và > ~289px mới còn thấy trang phía sau; và **bề rộng hộp
không quyết định tờ CSBH to hay nhỏ** (`.khung-pdf` chặn bằng chiều cao), nên `0129` xếp hộp gửi
duyệt vào bậc `to` là một suy luận nghe hợp lý mà sai. Bài học về ca kiểm: `0129` viết
`expect(thuong).toBe(520 * 2)` — canh CON SỐ nên lượt này nó đỏ ở chỗ chẳng có gì sai trong khi cái
thang gãy thì lọt; canh **quan hệ** (`thuong < rong < to`, sàn < thuong) mới bắt được.
**1780/1780 xanh.**

Trước đó **P157** (`0129`): **nới bề rộng hộp thoại**, ba bậc chọn theo VIỆC (`co` của
`HopThoai`, con số ở `tokens.css`). Chỗ dễ sửa nhầm: hộp **xem bản mềm/hợp đồng KHÔNG nhận bề
rộng** — từ `0073` nó tính rộng TỪ `--cao-khung × tỷ lệ tờ giấy`, nên "gần full màn hình" nằm ở
**trần `--cao-khung`**, không ở một dòng `width`. Kèm hai thứ lộ ra vì hộp rộng thêm: `.khung-pdf`
là `width: 100%` nên tờ A4 dọc có hàng trăm pixel xám mỗi bên — giờ chặn rộng bằng `cao × --ty-le`
như `.khung-xem`, `--ty-le` lấy từ khổ giấy của mẫu đang chọn; và **sàn hộp xem cắt khỏi bề rộng hộp
thường** (`--san-hop-thoai` riêng) vì hai con số trả lời hai câu hỏi khác nhau.

Trước đó **P156** (`0128`): **số điện thoại khách hàng**, kèm một khoá mới trong bảng ánh xạ
văn bản mẫu. Chạm bốn tầng, và hai chặng cũ đã dựng sẵn câu hỏi cho nó: `0101` (cột rời chứ không
jsonb → **buộc** trả lời *"đóng băng hay đọc sống"* → **đóng băng**, thêm `kh_dien_thoai_snap`) và
`0104` (`NHOM_TRUONG` → nhóm **`chan-moi`**, tức **khách cũ chưa khai số thì hồ sơ mới không gửi
duyệt được**). Bẫy mất 14 ca kiểm: **`internal.controller` của `customer` liệt kê từng cột** trong
`SELECT` và không biết `phone` — `policy` với `document` đều đọc qua đó, nhận `undefined`, TypeScript
im vì trường khai `?`, và triệu chứng lộ ra ở chỗ khác hẳn (hồ sơ không rời được *Nháp*). **Thêm một
trường vào khách hàng thì phải rà cả `internal.controller`, không chỉ `customers.service`.**
Lượt chạy này còn bắt được một lỗi **không liên quan**: `current_date` của Postgres theo giờ Việt
Nam, còn `new Date().toISOString()` theo UTC — **từ 00:00 tới 07:00 giờ VN hai bên lệch một ngày**,
nên lỗi từ `0123` ngủ yên tới giờ. Ba chỗ hỏng; nặng nhất là `products.service` **dựng lại ngày ở
tầng Node** cho sự kiện `catalog.price_changed` trong khi dòng giá ghi bằng `current_date` — chữa
bằng `RETURNING` ngày vừa ghi. Bài học: **đừng dựng lại ở tầng Node một giá trị mà CSDL vừa sinh
ra.** P155 (`0127`) chỉ gỡ một đoạn chú thích ở hộp thoại thêm dòng sản phẩm. **1771/1771 xanh.**

Trước đó **P154** (`0126`): **lịch sử giá giữ đủ mọi lần sửa**, kể cả nhiều lần trong một
ngày — gỡ `UNIQUE (product_id, price_type, effective_from)`, bỏ hai chỗ `ON CONFLICT DO UPDATE`, và
thêm cột **`stt bigserial`** làm khoá phân xử (`id` là uuid ngẫu nhiên; `created_at` là `now()`, tức
giờ MỞ transaction). Bốn chỗ tự viết `ORDER BY effective_from DESC LIMIT 1` gom thành hằng
`THU_TU_GIA_MOI_NHAT`. Lịch sử đổi sang **mới nhất trước** (thứ tự cũ sắp theo `price_type` trước —
lộ ra ở sản phẩm còn dòng `GIA_BAN_BUON`), kèm cột *Ghi lúc*; khung tự cuộn dọc. Bẫy đã ghi: ca kiểm
tie-break **không bắt được việc bỏ `stt` khỏi `ORDER BY`** vì chỉ mục `ix_price_lookup` đã mang sẵn
thứ tự ấy — ca bắt được là ca đọc CẢ danh sách, không có `LIMIT 1`. **1769/1769 xanh.**

Trước đó **P153** (`0125`): khách hàng báo *"mở Sửa là lịch sử tự hiện giá hiện tại dù chưa
Lưu"*. **Đo trên Postgres thật: KHÔNG có lượt ghi nào** — dòng ấy do lượt TẠO sinh ra (`0123`) và nó
đúng. Nhưng đo xong lộ hai chỗ sai thật: **`seed-demo` để lại một dòng giá thừa ngày hôm nay** (hồi
quy của `0123` — nó tạo kèm `price` rồi đặt thêm mốc 2024, thành hai dòng cùng số tiền), và **bảng
lịch sử không nói dòng nào đang có hiệu lực**. Thêm `donGiaTao()` xoá **có điều kiện** (`EXISTS` một
mốc khác — xoá trần theo ngày sẽ cuốn cả `nap-danh-muc`), và nhãn *Đang áp dụng* / *Chưa hiệu lực*.
Bẫy đã ghi: ba ca mới **đếm số dòng** nên `ON CONFLICT DO UPDATE` qua mặt được — ca bắt được là ca
đếm SỰ KIỆN của `0123`. **1766/1766 xanh.**

Trước đó **P152** (`0124`): **giá bán Công ty hiện ngay TRÊN ô giá bán buôn** trong hộp thoại
thêm dòng, và **Sửa · Xoá cùng một hàng**. Việc đầu không cần một dòng mã máy chủ nào — `0123` đã đưa
`price` vào chính API mà ô chọn đang gọi. **Vị trí là một phần của yêu cầu**: đọc con số ấy sau khi
đã gõ xong giá bán buôn thì quá muộn, nên ca kiểm đo bằng `compareDocumentPosition`. Nút xếp chồng là
do `.nhom-nut-gon` có `flex-wrap: wrap` — **không nới lớp ấy** (danh sách thẻ trên điện thoại cần
wrap), thêm `.nhom-nut-hang` riêng cho ô bảng. Bẫy: một ca quét mã nguồn **xanh nhờ chính dòng chú
thích của nó** — phải khớp thuộc tính `className="…"`, không khớp chuỗi trần. **1759/1759 xanh.**

Trước đó **P151** (`0123`): **giá là một phần của sản phẩm, không phải một bước sau**. Tạo sản
phẩm BẮT BUỘC có giá (cùng transaction), cột giá trong Excel hết được để trống, nút *Giá* bỏ hẳn —
sửa giá ngay ở hộp thoại *Sửa*, và **mọi lượt sửa đòi gõ lại mã** (tiền đề của `0036` mất: màn hình
này giờ đổi được giá). **Ngày áp dụng luôn là hôm nay**, ô chọn ngày bỏ khỏi giao diện — `effectiveFrom`
ở lại API cho `seed-demo`. Bảng sản phẩm của **cả sáu vai trò** có cột giá, và nhãn trạng thái có màu
(dùng lại hai khoá của nhãn hồ sơ). Rà soát tìm ra: consumer xử lý `price_changed` đúng, nhưng **giá
đặt cho ngày TƯƠNG LAI thì lượt rà chạy lúc nó chưa hiệu lực và không có gì chạy lại** — bỏ ô chọn
ngày là bịt lỗ ấy khỏi tay người dùng, không phải sửa nó. Bẫy đã dính: dòng giá của lượt tạo mang
ngày hôm nay nên **thắng mọi mốc quá khứ** — 12 ca kiểm đỏ, chữa ở fixture. **1753/1753 xanh.**

Trước đó **P150** (`0122`): **ngừng bán hàng loạt qua file Excel**. Cột 5 thôi chỉ-để-xem, nó
là **ô chọn** `Đang bán`/`Ngừng bán` (`dataValidation` kiểu `list` — dạng checkbox DUY NHẤT dựng
được và đọc lại được; Form/ActiveX là đối tượng nổi không thuộc ô nào). **Hai đường ngừng bán**: đổi
ô, hoặc **bỏ dòng khỏi file** — đảo lại quyết định chặn của `0121`. Bảng xem trước **tách hai khối
theo `lyDo`** (`O_CHON` / `VANG_MAT`) và liệt kê đủ, vì sự vắng mặt không mang ý định. **Ô trống là
LỖI** chứ không phải ngừng bán: dòng sản phẩm mới gõ thêm luôn trống ô ấy. Cái mất, đã ghi: chốt gõ
lại mã vật tư không còn phủ đường này. Đo được: **`allowBlank: false` đọc lại ra `undefined`** vì nó
là mặc định của OOXML. **1744/1744 xanh.**

Trước đó **P149** (`0121`): **nhập danh mục từ Excel là GHI ĐÈ, và phải xem trước**. File 5 cột
(mã · tên · mã nhóm · giá · *đang có hiệu lực*), phải chứa **đủ mọi mã đang có**, kiểm bảy bước rồi
hiện **bảng thay đổi**, gõ lại `GHI DE` mới ghi. Bốn thứ KHÔNG làm được qua đường nhập: xoá sản
phẩm (kể cả bằng cách bỏ dòng), ngừng bán (cột 5 chỉ để xem), xoá giá (ô trống = giữ nguyên), đổi
ngày áp dụng (luôn là hôm nay). `excel.ts` chỉ đọc · `nhap.ts` là **hàm thuần** chạy HAI lần — một
lần xem trước, một lần **trong transaction ghi**. **Trùng tên chỉ chặn phần MỚI phát sinh**: danh
mục không cấm trùng tên (đo được 19 sản phẩm cùng tên), mà file phải đủ — chặn cứng thì danh mục ấy
không bao giờ nhập lại được. Giá dùng `ON CONFLICT DO UPDATE`, **giữ** unique index; màn hình *Đặt
giá* bỏ `PRICE_ALREADY_SET_FOR_DATE` theo. **Chỉ phát sự kiện cho dòng thật sự đổi** (nợ N-09).
**1736/1736 xanh.**

Trước đó **P148** (`0120`): file Excel mẫu mang **toàn bộ danh mục hiện tại** (kể cả hàng đã
vô hiệu hoá), và *Tải file mẫu* thành một **nút** thật — lớp `.lien-trong-dong` của `0119` gỡ hẳn vì
hết chỗ dùng. Hệ quả phải nhớ: **file này KHÔNG tải lên lại nguyên trạng được** — trùng mã chặn cả
lô nên nó hỏng ở dòng 2; cách dùng là xoá dòng cũ rồi điền dòng mới, và **có một ca kiểm canh chính
hệ quả ấy** để câu hướng dẫn ở hộp thoại không nói sai. Dòng dữ liệu ghi theo `HEADERS` chứ không
viết thẳng ba tên trường: lệch cột thì file vẫn nhập được và nạp tên sản phẩm vào ô mã nhóm.
**1722/1722 xanh.**

Trước đó **P147** (`0119`): **file Excel mẫu** tải từ hộp thoại *Nhập từ Excel*. `dungFileMau`
nằm cạnh `parseProductSheet` trong `products/excel.ts` và dựng tiêu đề **TỪ chính mảng `HEADERS`** mà
bộ đọc đối chiếu — hai bên trôi khỏi nhau là dựng ra đúng thứ hỏng mà file mẫu sinh ra để chống.
**Không có dòng ví dụ** (một dòng sót lại thành sản phẩm ma); chú thích cột nằm ở ghi chú ô tiêu đề
vì một hàng chú thích thật sẽ bị đọc thành sản phẩm. **Trang thứ hai liệt kê mã nhóm đang có** —
`parseProductSheet` chỉ lấy `worksheets[0]` nên nó không vào dữ liệu. Ca kiểm chính là **vòng tròn**:
tải mẫu → điền vào chính nó → nhập lại phải xong. **1720/1720 xanh.**

Trước đó **P146** (`0118`): **số phiên bản hiện ở chân thanh bên**, và **thẻ ảnh bỏ git sha**.
Chân thanh bên ghi cứng `Phiên bản demo` — hiện y hệt trên production thật — trong khi **VER-05 đã
có trong danh mục ca kiểm** và P7d đã dựng sẵn `apps/web/src/lib/phien-ban.ts` (`PHIEN_BAN`, Vite
nhúng từ tệp `VERSION`). Hằng ấy **chưa từng có ai import**. Dùng số NHÚNG LÚC BUILD chứ không phải
header `x-app-version`: ô này trả lời *"trình duyệt đang chạy bản nào"*, và hai số lệch nhau đúng lúc
tab mở từ sáng gặp máy chủ nâng cấp lúc trưa (so hai số để mời tải lại là VER-07, chưa làm). Thẻ ảnh
`1.0.0-a1b2c3d` → **`1.0.0`**; cái giá nằm NGOÀI mã: **mỗi lần giao phải là một số mới trong
`VERSION`**, dựng lại cùng số thì thẻ trên registry bị ghi đè và máy chủ không phát hiện được.
**1715/1715 xanh.**

Trước đó **P145** (`0117`): **email ngoài `MAIL_ALLOWLIST` thì không tạo được tài khoản**.
Tìm ra khi gỡ lỗi chồng production thật — ba tài khoản mở bằng `@nutricare.com.vn` trong khi danh
sách khai `nutricare.vn` (**`com.vn` KHÔNG phải miền con của `vn`**). Tài khoản vẫn được tạo, chỉ lá
thư mời hỏng ở chỗ cố tình nuốt lỗi, để lại **một tài khoản có thật, chiếm mất tên đăng nhập và địa
chỉ, không bao giờ đăng nhập được**. Chốt nằm ở `UsersService.create` — email đặt được đúng một lần
nên đó là chỗ duy nhất phải canh. Kéo theo hai việc: `identity/mailer.ts` vẫn so bằng
`endsWith` — **đúng phép so mà `0105` đã bỏ ở `notification`**, lệch suốt mười một chặng, giờ cả hai
gọi chung `thuocMienThu`; và `bootstrap-admin` cũng từ chối, kèm **một dòng `MAIL_ALLOWLIST` trong
khối `ops` của `compose.prod.yml`** vì khối ấy không kế thừa `&node-env`. **1710/1710 xanh.**

## Trạng thái trước đó (24/08/2026)

Chặng gần nhất **P133–P134** (`0106`, `0107`). `0106` sửa **ba lỗi của lượt cài thật đầu tiên**:
mật khẩu Postgres/MinIO nằm ở hai chỗ (giờ đọc thẳng từ `secrets/*.txt` bằng biến `*_FILE`); chồng
production dùng chung volume với demo (`COMPOSE_PROJECT_NAME=csbh-prod`) — **Postgres đặt mật khẩu
CHỈ ở lần khởi tạo đầu tiên**; và ba ảnh phải chung MỘT repo phân biệt bằng thẻ vì registry chỉ có
hai cấp. `0107` thêm **đường hầm Cloudflare** để chạy thử qua Internet, ở một tệp compose riêng —
kèm việc bịt một lỗ hổng của chính SEC-10: nó quét `ports:`, mà `cloudflared` không mở cổng nào.
`0108` sửa **bẫy gộp map lần thứ ba**: khai `*_FILE` mà không đặt biến trực tiếp về rỗng thì Postgres
DỪNG, còn MinIO **âm thầm dùng mật khẩu mặc định** trong khi mười service đọc từ file. Đã chạy thử
đầu-cuối qua đường hầm Cloudflare với Gmail SMTP thật. `0109` thêm `nap-danh-muc` — bộ nạp danh mục
cho bản chạy thử (3 nhóm · 9 sản phẩm · 3 quy định chiết khấu · 3 văn bản mẫu), và là script nạp dữ
liệu **duy nhất không có chốt `NODE_ENV`**: nó không đụng tới tài khoản, và có năm ca kiểm quét
chính mã nguồn của nó để ranh giới ấy không trôi. `0110`: lệnh mồi bắt mã `42P01` và nói ra việc
phải làm thay vì ném vết ngăn xếp `pg`; `0111`: `pg_isready` KHÔNG kiểm được mật khẩu, nên migrate
thêm một lượt `SELECT 1` và nói ra nguyên nhân; `0112`: lời nhắc của `cai-dat.sh` in ra stdout nên
nó LỌT VÀO chính câu trả lời — `$( )` bắt toàn bộ stdout; `0113`: `cai-dat.sh` chặn tổ hợp "bí mật
mới + volume cũ", tức chặn ở chỗ hỏng SINH RA thay vì ba chỗ nó lộ ra; `0114`: lệnh mồi KHÔNG gửi
thư (ngoại lệ duy nhất của luật "thư mời là đường duy nhất") và giờ nói ra điều đó.
**1698/1698 xanh**, cây làm việc sạch.

Trước đó **P132** (`0105`): **đóng gói bản giao**. Ba ảnh —
`csbh-service` · `csbh-web` · `csbh-ops` — đẩy lên registry riêng, cộng **một tệp nén** chép lên
máy chủ khách (compose + `.env.mau` + `cai-dat.sh` + `csbh` + cron + bốn tài liệu; **không chứa
ảnh**). Bốn việc chặn cứng đã xong: lệnh mồi tài khoản quản trị chạy được ở `production`, SMTP có
xác thực và TLS, `compose.prod.yml` không có `build:` nào, cron sao lưu. Tên miền nhận thư khai lúc
chạy, **nhiều miền**, và **bắt buộc ở production**. Đã dựng thử toàn chồng production đầu-cuối.
**1679/1679 xanh**, cây làm việc sạch.

Trước đó **P131** (`0104`): **đủ trường mới gửi duyệt được**. Đọc yêu cầu theo nghĩa đen thì
nó chặn MỌI lượt gửi — bảy trong hai mươi ba trường của bảng ánh xạ do chính các bước B3…B10 sinh
ra. Nên sản phẩm chính là **bảng phân loại `NHOM_TRUONG`** (`document/contracts/sources.ts`), và
`policy` chỉ chặn 3 trường: MST · chức danh người đại diện · thời gian áp dụng. Bảy trường *điền
sau* **ở lại** danh mục — chúng là khối phê duyệt của tờ CSBH. Kèm: ngày áp dụng mặc định hôm nay
**ở máy chủ**, và màn hình soạn mẫu thôi im lặng về mục bắt buộc. **1661/1661 xanh**, cây làm việc
sạch.

Trước đó **P130** (`0103`): **gỡ bản lưu ký số**. `POST /policies/:id/sign-file` sinh hai
object PDF nối qua `signed_from_id`, có DOC-04/DOC-05 canh, và **chưa ai gọi bao giờ** — 197 hồ sơ
đã ký, 3 file `BAN_DA_KY`, cả ba của bộ test. Khách hàng chốt 24/08: **dữ liệu đóng băng `0101` là
đủ**. Bỏ BẢN LƯU, **không** bỏ KÝ. Kéo theo `render/sheet.ts` biến mất (đường dựng văn bản thứ hai),
còn lại dời sang `contracts/dinh-dang.ts`.

Trước đó **P129** (`0102`): **mẫu bản mềm thôi bị ép có *trạng thái* và *thời gian duyệt***.
Hai mục ấy còn ĐANG ĐỔI lúc dựng văn bản, nên ép có mặt là ép in một câu sai ở mọi hồ sơ chưa tới
B10. Gốc rễ: mười ba mục của muc 11.1 là yêu cầu của **bảng XEM** — màn hình chi tiết hồ sơ —
`0067` đem áp sang **mẫu do Quản trị vẽ**. Bỏ ÉP chứ không bỏ TRƯỜNG — hai khoá vẫn
trong `SCALAR`. Phép kiểm lúc lưu mẫu còn **9/13**. Kèm **DOC-36**, ca kiểm chưa từng có.
**1647/1647 xanh**, cây làm việc sạch.

Trước đó **P128** (`0101`): **thông tin khách hàng và hai cái tên đóng băng vào hồ sơ** lúc
gửi duyệt — tám trường khách hàng (kể cả công nợ) cộng *người đề nghị*; *TBP đã ký* chụp lúc ký.
Ảnh chụp làm mới ở mỗi lượt gửi, nên hồ sơ bị trả lại vẫn sửa được. Trên đường lộ ra một lỗ hổng
`P0`: **hồ sơ bị trả về SAU khi TBP ký thì không ký lại được** (`ALREADY_SIGNED`) và chết ở *Chờ TBP
duyệt* — `tbp_signed_at` chưa bao giờ được xoá.

Trước đó **P127** (`0100`): tách `POLICY_TEMPLATE_PENDING` khỏi `POLICY_TEMPLATE_NOT_SET` —
`0098` gộp hai chuyện vào một câu, nên Ban lãnh đạo mở hồ sơ *Nháp* của người khác bị báo rằng hồ sơ
lập trước `0098` và nên lập lại cái mới. Phân biệt bằng **trạng thái**: còn `SUA_DUOC` mà cột mẫu
rỗng là bình thường; ngoài `SUA_DUOC` mới là dữ liệu cũ. **1634/1634 xanh**, cây làm việc sạch.

Trước đó **P126** (`0099`), lượt rà toàn hệ thống: bịt một **lỗ phân quyền** đã mở từ P26 —
`DELETE /policies/:id/lines/:lineId` mất `@Roles('TDV')`, nên Ban lãnh đạo xoá được dòng sản phẩm
khỏi hồ sơ *Nháp* của người khác, còn Kế toán và Trưởng bộ phận xoá được khỏi hồ sơ họ vừa trả về.
Kèm theo: viết **SEC-13**, ca kiểm `P0` trong danh mục kiến trúc chưa từng được viết — quét mọi
đường ghi của mười service và gọi thật bằng `bld01`. **1632/1632 xanh**, cây làm việc sạch.

Trước đó **P125** (`0098`): **mẫu bản mềm đóng băng vào hồ sơ** lúc TDV gửi duyệt — chỉ TDV chọn,
các vai trò sau chỉ xem; và **mẫu thôi xoá được, chỉ vô hiệu hoá**.

## Nợ đã HOÃN có chủ ý

Chốt 24/08 — **không đụng tới trước khi bản dùng thử tới tay khách hàng**:

| Món | Vì sao hoãn được |
|---|---|
| **N-09** rà danh mục O(n) — đổi một quy định chiết khấu quét mọi hồ sơ đã đóng băng × mọi dòng, kèm gọi REST sang `customer` và `catalog` | có chia lô `SONG_SONG`; ở quy mô DỮ LIỆU THẬT chưa cắn |
| **N-10** không có unique index `(customer_id, version_no)` — số lấy bằng `active.version_no + 1` | chỉ va khi hai lượt lập song song cho CÙNG khách, mà một khách chỉ có một TDV |

Cả hai **có thật và đã đo**, không phải nghi ngờ. Đừng gỡ chúng khỏi danh sách nợ, và đừng lặng lẽ
sửa nửa vời — N-10 sửa đúng là một migration thêm unique index cộng đường xử lý va chạm.

> **N-09 ĐÃ CẮN MỘT LẦN, trên CSDL của bộ kiểm** (`0159`): 5469 hồ sơ với 1702 bản đóng băng làm một
> ca kiểm **về THƯ** hết giờ 30 giây — không chữ nào trong câu lỗi nhắc tới danh mục hay hiệu năng.
> Dọn rác xuống 199 hồ sơ thì xanh trong 44 giây. Nợ để nguyên; thứ đổi là câu *"ở quy mô hiện tại"*
> — nó đúng với dữ liệu thật và **sai với CSDL của bộ kiểm**, nơi rác tích qua từng lượt chạy.

> **N-10 vẫn mở, nhưng `0197` đã thu hẹp khe**: chỉ mục `uq_policy_nhap_moi_khach` chặn hai bản
> *Nháp* song song cho cùng một khách, tức bịt đúng đường mà hai lượt lập song song đi qua. Nó
> **không** thay N-10 — số phiên bản vẫn lấy bằng `active.version_no + 1`, và hai lượt lập cho hai
> hồ sơ đã rời khỏi `NHAP` vẫn va được.

### Lỗi nhỏ của *Xoá vĩnh viễn* để sửa sau (ghi 24/11, từ lượt soát cuối P365)

Người dùng chốt **lưu lại để sửa sau**. Cả sáu tìm ra bằng **đọc mã, chưa dựng lại** — dựng lại (ca đỏ) trước khi sửa.
Mã máy chủ: `policy/src/policies/xoa-vinh-vien.service.ts`, `customer/src/customers/xoa-vinh-vien.service.ts`.

| Mã | Lỗi | Hậu quả |
|---|---|---|
| **XVV-1** (I-2) | Kích hoạt / đính tệp / nhắc hạn đúng lúc hồ sơ bị xoá: khoá ngoại `23503` không bắt | 500 thay vì 404; mọi thứ lăn ngược, không hỏng dữ liệu |
| **XVV-2** (M-1) | `khopGoLai` (`http-kit/xac-nhan.ts`) và `khopGoLaiPhanBiet` (`web/lib/xoa-vinh-vien.ts`) không chuẩn hoá NFC | mã có dấu gõ dạng NFD bị báo sai; sửa CẢ HAI bản cùng lượt |
| **XVV-3** (M-2) | Tệp tải lên trong khe giữa lúc dọn tệp và lúc xoá dòng | tệp mồ côi trên MinIO |
| **XVV-4** (M-3) | Xoá khách đúng lúc có hồ sơ mới vừa lập cho khách ấy: `23503` ở `DELETE cus.customer` | 500; bấm lại thì xong |
| **XVV-5** (M-5) | Sự kiện tới `notification` SAU `*.purged` | thông báo thừa trỏ tới hồ sơ đã mất |
| **XVV-6** (M-6) | Hộp xoá không nói *"chưa xong, bấm lại"* khi hỏng giữa chừng (`components/XoaVinhVien.tsx`) | Quản trị không biết bấm lại là an toàn |

## Quyết định nghiệp vụ định hình lược đồ dữ liệu

Trái trực giác, dễ làm sai nếu không nhớ:

- **Mỗi khách hàng chỉ có đúng một CSBH còn hiệu lực**, và mọi CSBH đều **vô thời hạn** — không có
  trường ngày hết hiệu lực. Chỉ hết hiệu lực khi CSBH mới của cùng khách hàng được duyệt.
- **MÃ HỒ SƠ do TDV đặt, DUY NHẤT toàn bảng** (`0198`) — `code text UNIQUE` có từ `0001_init.sql`, tên
  ràng buộc **`policy_code_key`** (Postgres tự đặt; hằng `UQ_MA`, có ca kiểm hỏi `pg_constraint`).
  `GET /policies/ma-de-xuat` đề xuất và **ĐỐT một số** của `pol.policy_code_seq`; `POST /policies`
  nhận `code` tuỳ chọn; `PATCH /policies/:id/ma` sửa, **chỉ ở `NHAP`** (`YEU_CAU_CHINH_SUA` sửa được
  nội dung nhưng KHÔNG sửa mã — mã ấy đã đi vào thư đã gửi và tên tệp bản mềm). Hình dạng kiểm ở hàm
  thuần `policies/ma-ho-so.ts`: tự do, chỉ chặn rỗng · quá 50 ký tự · ký tự phá tên tệp
  (`" \ / : * ? < > |`) và ký tự điều khiển — **mã đi thẳng vào tên tệp và vào
  `Content-Disposition`**, nên đây là phép chặn an toàn chứ không phải thẩm mỹ. Nửa còn lại của cùng
  bản sửa là **`tenTepTaiVe`** (`http-kit`), dùng chung cho CẢ BA đường tải của `document`. Mã giữ chỗ
  **vĩnh viễn**, TRỪ bản `NHAP` bị xoá — nó xoá hẳn dòng (`0035`) nên mã dùng lại được.
- **MỖI KHÁCH HÀNG CHỈ MỘT HỒ SƠ ĐANG XỬ LÝ** (`0220`, nới `0197` từ riêng bản Nháp) — sáu trạng
  thái của `CHUA_DUYET_XONG` (`SUA_DUOC` + bốn bàn chờ); **không tính** `DANG_CO_HIEU_LUC`,
  `HET_HIEU_LUC`, `DA_XOA` và `QUA_HAN_DUYET` (chốt khi được hỏi — trạng thái kết thúc). Chỉ mục phần
  `uq_policy_dang_do_moi_khach` (thay `uq_policy_nhap_moi_khach`; vị từ gõ lại sáu chuỗi, có ca đối
  chiếu qua `pg_indexes`) cộng phép kiểm ở `create`: bản Nháp → `409 DRAFT_EXISTS` + `draftPolicyId`
  như cũ, còn lại → `409 POLICY_IN_PROGRESS` + `policyId`/`policyCode`/`status`. **Hai mã vì hai việc
  làm được**: soạn tiếp, hay mở ra chờ. `phienBanSau` (trang hồ sơ hiệu lực) hỏi **theo khách hàng
  bằng chính câu SQL của chốt chặn**, nên hộp *Lập phiên bản mới* biết trước; cảnh báo *"bản mới đang
  dở"* của `0191` đã gỡ. **Bộ nạp demo** chọn khách qua `khachTrong()`/`dangDo` — vòng xoay chỉ số cũ
  đặt 4–6 hồ sơ dở lên mỗi khách; tdv01 có 32 khách, và số khách là TRẦN của số hồ sơ đang dở.
- **Phiên bản mới phải chứa lại toàn bộ sản phẩm cũ.** Hiệu lực quản lý ở cấp hồ sơ, không phải cấp
  dòng khách hàng × sản phẩm.
- **NGÀY ÁP DỤNG THUỘC VỀ TỪNG DÒNG SẢN PHẨM** (`0180`, gỡ `pol.policy.applied_date`). Cột
  `pol.policy_line.ngay_ap_dung` `NOT NULL`, mặc định *hôm nay theo giờ Việt Nam* đặt ở MÁY CHỦ
  (`ngayVN()` của `@csbh/http-kit` — một hàm, ba đường ghi cộng bộ kiểm). Nó **quyết định bảng giá và
  ngưỡng chụp cho chính dòng ấy**, nên `create` gom dòng theo NGÀY và tra một lô cho mỗi ngày; `PATCH
  .../lines/:lineId` thiếu `ngayApDung` là **GIỮ NGUYÊN** (ngược với `note`, nơi vắng mặt là xoá — cột
  này `NOT NULL`, không có trạng thái rỗng để xoá về). Kéo theo: `PATCH /policies/:id` **gỡ hẳn**, ô
  *Thời gian áp dụng* rời khỏi năm mẫu `.docx` và khỏi `SCALAR` (mục bắt buộc còn **6/13**), phép chặn
  gửi duyệt còn **một** trường, `rpt.policy_row.applied_date` = **MIN của các dòng** dựng ở
  `internal.controller` chứ không lưu thành cột.
- **ĐỐI CHIẾU và SỬA DÒNG tra danh mục ở `max(ngày áp dụng, hôm nay)`** (`0201`, `0203` —
  `ngayTraDanhMuc`). `0180` bảo tra theo ngày của DÒNG, `0123` bảo mọi lượt đổi giá hiệu lực TỪ HÔM
  NAY; **hai luật đúng cộng lại thành một CÂU LỆNH RỖNG** — bảng giá của một ngày đã qua không đổi
  nữa, nên so ảnh chụp của ngày X với bảng giá của ngày X không bao giờ tìm ra được gì. Nó không dừng
  ở một cảnh báo mất tích: `lamMoiDong` đọc cùng bộ số, nên nút *Tự động cập nhật* trả `conLai: 0`,
  gửi duyệt chụp lại đúng số cũ, `STALE_LINE` không có gì để chặn — **hồ sơ đi hết mười bước rồi được
  ký với giá lỗi thời**. **KHÔNG phải "luôn hôm nay"**: vế ấy hỏng theo chiều ngược, dòng đề ngày
  tháng sau bị ghi đè bằng giá hôm nay. **Đường `create` giữ nguyên `0029`** (ngày áp dụng thắng, kể
  cả ngày quá khứ) — nên hệ thống có HAI câu trả lời cho *"dòng này lấy bảng giá ngày nào"*, chấp nhận
  được vì người dùng không có đường nào đi qua cái thứ hai (cả hai màn hình đều gửi `lines: []` rồi
  thêm từng dòng), và **điều đó có ca kiểm quét mã nguồn giao diện canh**.
- **TRẠNG THÁI DÒNG và TỶ LỆ CK CŨ là DẪN XUẤT** (`0180`) — `SQL_TRANG_THAI_DONG` +
  `SQL_NOI_BAN_TRUOC` ở `policies.service.ts`, dùng CHUNG cho đường đọc giao diện và
  `internal.controller`. So với bản bị thay thế (`supersedes_id` + `product_id`) trên **BỐN TRƯỜNG**:
  **Giá bán Công ty** (`0202`) · giá bán buôn · CPBH · ngày áp dụng. **`note` ĐÃ RA KHỎI phép so ở
  `0215`** (khách hàng chốt 21/09: *"ghi chú không phải là trường để đánh giá sản phẩm có bị chỉnh sửa
  không"*) — ranh giới là *bốn trường kia đều đi ra tờ giấy khách hàng ký*. **`discount_rate` KHÔNG
  thêm và thêm là thừa** (hàm thuần của ba trường đầu); **`threshold_snap` VẪN đứng ngoài**, có ca
  kiểm ghim. `IS DISTINCT FROM` chứ không `<>`: `NULL <> 'x'` trả NULL, nên một ô vừa được điền vào
  chỗ trống sẽ lọt qua thành *Đang áp dụng*.
  **`0202` đảo lập luận loại `company_price_snap` của `0180`** — lý do cũ (*"`lamMoiDong` chụp lại ở
  MỖI LƯỢT ĐỌC"*) chết từ `0194` mà chú thích vẫn nằm nguyên sáu chặng; giữ NGUYÊN VĂN nó rồi viết ra
  nó chết ở đâu. **Hệ quả là điểm của yêu cầu chứ không phải cái giá**: nhãn *Chỉnh sửa* mọc ra được
  mà không ai gõ gì — câu hỏi là *"dòng này có khác bản trước không"*, không phải *"TDV có gõ gì
  không"*.
  **THỨ TỰ NHÁNH `CASE` là thứ duy nhất giữ hai luật khỏi cãi nhau**: `da_xoa` thắng tất cả, rồi hồ sơ
  `DANG_CO_HIEU_LUC` kéo **MỌI dòng về *Đang áp dụng*** (`0200` — bản trước đã vô hiệu toàn bộ, giữ
  nhãn cũ là bày ra một phép so với một văn bản đã chết, và cột *Tỷ lệ CK cũ* phải tắt theo), rồi mới
  tới ba nhánh của `0180`. `discountRateTruoc` **chỉ trả về cho dòng *Chỉnh sửa***, và luật ấy nằm ở
  MÁY CHỦ — hai bảng (màn hình, tờ giấy) không được tự suy lại. Phiên bản đầu tiên: không có
  `supersedes_id` nên **mọi dòng là *Bổ sung***.
- **DẤU TAM GIÁC cạnh giá trị đã đổi** (`0215`, `0216`) — thay hàng *bản trước* của `0204`/`0213`/
  `0214`. Máy chủ trả **cả dòng ở bản trước cộng danh sách khoá đã đổi** (`SQL_BAN_TRUOC_TRA_VE`,
  `TRUONG_BAY_BAN_TRUOC` — tám khoá, rộng hơn tập quyết định nhãn vì thêm ba con số dẫn xuất); giao
  diện chỉ tự quyết **CHIỀU**. Ranh giới ấy là chốt chặn: *"có đổi không"* so trên `numeric` ở máy chủ
  (`615000` và `615000.00` là MỘT), còn chiều là phép xếp thứ tự hai con số đã biết là khác nhau. Ô
  không so được lớn bé (khoản CPBH vừa có từ chỗ trống, ngưỡng vừa xuất hiện) mang **dấu tròn hổ
  phách**, không phải tam giác. Dấu là `<button>` — `title` chỉ hiện khi có chuột (`0027`) — và đóng
  bằng `onBlur` **cộng** một listener `pointerdown` cấp tài liệu, vì iOS Safari không phải lúc nào
  cũng trao tiêu điểm cho `<button>` khi chạm. `O_BAN_TRUOC` (giao diện, ở `lib/ban-truoc.ts` để
  `tests/http/` import được) phải **khớp từng khoá và đúng thứ tự** với `TRUONG_BAY_BAN_TRUOC`.
- **`COT_MAC_DINH` là *đủ mọi cột*, `COT_MAU_MAC_DINH` là tập của BA MẪU phần mềm tự nạp** (`0180`).
  Thêm một cột vào `COT_BANG` là âm thầm thêm nó vào ba tờ giấy ấy, trừ khi nó nằm trong
  `COT_NGUOI_DUYET`. Quyết định ở hàm thuần `cotBangMauMacDinh(kind)` — **không** ở trong vòng lặp
  nạp, vì ở đó chỉ bảng mẫu trong CSDL kiểm được nó, mà bộ nạp idempotent nên bảng ấy chỉ ghi ở lượt
  chạy đầu tiên.
- **Giá và ngưỡng đóng băng vào dòng hồ sơ lúc gửi duyệt**, không bao giờ ghi đè. Danh mục đổi về
  sau thì báo qua khối *Yêu cầu cập nhật* và email, chứ không sửa hồ sơ đang chờ chữ ký.
- **HỒ SƠ SỬA ĐƯỢC KHÔNG TỰ ĐỔI SỐ NỮA** (`0194`, đảo phép làm mới ở đường ĐỌC của `0029`).
  `lamMoiDong` giờ chỉ chạy ở HAI chỗ: nút *Tự động cập nhật* và lượt **gửi duyệt** — nên bản nháp
  vẫn không bao giờ vào luồng với số cũ (`STALE_LINE` giữ nguyên), và đó là lý do phép đảo này an
  toàn. Chênh lệch của hồ sơ sửa được **TÍNH tại chỗ** (`soSanhDong`) — và từ `0200`
  `pol.policy_impact` có **HAI VAI TRÒ**: ở hộp *Yêu cầu cập nhật* nó là một **CHỈ MỤC** (*"hồ sơ nào
  đáng mở ra xem"*, đi sau một nhịp thì chấp nhận được), còn màn hình hồ sơ vẫn tính tại chỗ và **đó
  mới là câu trả lời có thẩm quyền** — một con số sai trên tờ giấy sắp ký thì không chấp nhận được.
  Nửa còn lại của chỉ mục: dấu vết phải bị **QUÊN** khi chính dòng được ghi lại tay (`addLine`,
  `updateLine`, `removeLine`), nếu không nó nói dối ngay lượt sửa đầu tiên.
  **`soSanhLech` ở `policies/lech.ts` là bản DUY NHẤT của phép so** — consumer và đường đọc cùng gọi;
  chép nó sang chỗ thứ hai là dựng hai câu trả lời cho *"dòng này có lệch không"*. Nút chỉ của **TDV
  đang phụ trách** + hồ sơ **sửa được** (`mustEdit`), **không đụng giá bán buôn và CPBH**, và dòng
  `hong` thì **không ném lỗi** — khác lượt gửi duyệt, nơi nó là lý do chặn. **Rút mặt hàng vô hiệu hoá
  là một CỜ, không phải hành vi mặc định** (`0200`): lượt GỬI DUYỆT cũng gọi `lamMoiDong`, bật mặc
  định là hồ sơ âm thầm mất một mặt hàng ngay lúc rời tay người lập. **Lấy ảnh chụp thì đi
  `clients.productSnapshotsChiuLoi`** (`0199`) — lời gọi lô trần là *một id hỏng thì cả lô 404*, hợp
  đồng ĐÚNG cho đường LẬP hồ sơ và SAI cho đường ĐỐI CHIẾU, nơi một sản phẩm biến mất là thông tin
  cần báo. Ranh giới: chịu được *vắng mặt* thì đúng, chịu được *tra hụt* thì sai theo hướng PHÁ DỮ
  LIỆU. **Làm mới xong thì XOÁ
  dấu vết `policy_impact`** của những dòng đã ghi lại được: thiếu bước này thì chuỗi *lệch → trả về →
  làm mới → gửi lại* bày ra một khối cảnh báo nói về chênh lệch đã sửa xong (lỗi có từ `0029`).
- **Sáu vai trò**: Kế toán L1 và L2 là một người (hai màn hình); TDV và QL là một vai trò.
- **Không có cây phân quyền** (bỏ hẳn `16/08`) — người dùng không quản lý lẫn nhau; mỗi bước, người
  đang cầm hồ sơ tự chọn người xử lý bước sau. Đổi *TDV phụ trách* là quyền của Quản trị hệ thống.
- **MÃ SỐ THUẾ duy nhất, và ĐỊA CHỈ ĐĂNG KÝ chỉ có một** (`0175`, đảo `0006`). Duy nhất **giữa khách
  ĐANG hợp tác** — chỉ mục phần `uq_customer_id_number`, và `findByIdNumber` phải lọc CÙNG điều kiện,
  nếu không thì một bên nói "lập được" rồi bên kia trả `23505` (mà khối `catch` đọc mọi `23505` là
  trùng MÃ KHÁCH). Địa chỉ đăng ký là hai cột `province`/`street_ward` trên `cus.customer`;
  `registered_address` **vẫn dẫn xuất** nhưng nguồn là hai cột ấy, dựng bởi trigger
  `tr_dung_dia_chi_dang_ky` (`BEFORE`, gán vào `NEW`). `cus.customer_address` **chỉ còn `NHAN_HANG`**
  — có ràng buộc `chi_noi_nhan_hang` chặn, và đó là chỗ "nhiều điểm bán" chuyển sang. **Nâng cấp một
  hệ đang chạy có thể DỪNG** ở migration nếu dữ liệu còn trùng MST; `docs/04-TRIEN-KHAI.md` có mục
  riêng. Mọi lượt lập khách hàng trong bộ kiểm phải dùng `mstDuyNhat()` của `tests/http/app.ts`.
- **TỈNH/THÀNH PHỐ là danh sách ĐÓNG 63 đơn vị** (`0205`), lối viết **NGẮN** (`Hà Nội`). Chốt ở
  **TẦNG ỨNG DỤNG**, không `CHECK` ở CSDL, không migration quy đổi — cột vẫn là `text` trơn.
  `chuanTinhThanh` **TRẢ VỀ bản của BẢNG chứ không gật đầu**: tiếng Việt viết được bằng hai dạng
  Unicode (NFC/NFD) trông giống hệt nhau, nên một hàm boolean sẽ xanh rồi service ghi nguyên chuỗi NFD
  xuống CSDL. Giá trị cũ ngoài danh sách **bày ra và `disabled`** — không bao giờ để dữ liệu cũ hiện
  thành ô trống, vì lượt Lưu tiếp theo sẽ âm thầm ghi đè địa chỉ pháp nhân; cái giá đã nêu với khách
  hàng: **lượt sửa tiếp theo của khách ấy bị chặn** tới khi chọn lại.
- **Đổi tay khách hàng thì mọi hồ sơ của khách ấy sang tay theo** (`0085`, trừ `DA_XOA`) — cả đường
  bàn giao lúc vô hiệu hoá tài khoản lẫn đường sửa một khách.
- **Hợp đồng do Kế toán hoặc Sale Admin xuất** (bước B7), không phải Trưởng bộ phận. TBP ký xong là
  không tham gia bước nào nữa.
- Không có nghiệp vụ thu hồi. *Từ chối* và *Đã xoá* là trạng thái kết thúc, **không ai xoá được**,
  kể cả Quản trị hệ thống.
- Tỷ lệ chiết khấu = `1 − Giá thu về / Giá bán Công ty`, phần trăm làm tròn hai chữ số; so ngưỡng
  **sau khi** làm tròn để con số hiển thị và con số dùng so sánh là một.
- SLA 14 ngày cho mọi trạng thái chờ, tính cả cuối tuần. *Quá hạn duyệt* là **trạng thái kết thúc**
  (`18/08`) — không ai thao tác được nữa, sau 3 ngày tự chuyển *Đã xoá*.
- **Thông báo trên web = người nhận thư, không hơn không kém** (`0096`). Dòng thông báo ghi ngay
  trong `notify.service.handle()`, dùng chính mảng `targets` mà `mailer.send` sắp lấy địa chỉ ra —
  không có bảng tra hành động nào, nên không lá thư nào lỡ thiếu thông báo. Liên kết dựng bằng
  `templates.duongDan()`, một hàm cho cả thư lẫn chuông. Hai lá thư của `identity` (kích hoạt, đặt
  lại mật khẩu) **không** sinh thông báo: chúng mang token thô, mà `ONB-15` cấm token thô nằm trong
  CSDL. Ghi thông báo **trước** khi gửi thư — SMTP chết là lúc cái chuông thành đường duy nhất.
- **BẬC của một thông báo là DẪN XUẤT, với TỪNG người đọc** (`0192`) —
  `vaiTroNguoiDoc === CHU_BUOC[toStatus]` là VIỆC, còn lại là TIN. **MỘT boolean cấp cho BA chỗ**:
  CÂU CHỮ của tiêu đề (`0195` — mệnh lệnh / lời kể; nhãn *Cần bạn xử lý* · *Để bạn biết* đã GỠ),
  `duongDan` (`/ho-so/:id` hay `.../nhat-ky`), và **kẻ dọc xanh** ở mép trái dòng chuông (`0196` —
  KHÔNG tô nền) — không chỗ nào tự suy lại được. **Bậc KHÔNG còn viết ra thành chữ ở tiêu đề**
  (`0195`): trên màn hình đọc bằng MÀU, trong hộp
  thư đọc bằng ngữ pháp cộng đoạn *"chỉ để bạn biết"* của thân thư bậc TIN — **hộp thư không có dải
  màu nào**, nên đoạn ấy thôi là phần thừa, đừng gỡ kèm một lượt dọn câu chữ. Bất biến thay chỗ cho
  nhãn: **hai bậc phải cho HAI tiêu đề khác nhau** ở mọi hành động CÓ CHỦ BƯỚC (trạng thái không có
  chủ bước thì không ai ở bậc VIỆC, nên ở đó câu hỏi không có nghĩa). `MailEvent.chiDeBiet` **gỡ hẳn**: nó mang đúng
  nghĩa ấy nhưng là trường tuỳ chọn, nên quên đặt là lặng lẽ nói với người không có việc rằng họ có
  việc; bậc giờ là tham số BẮT BUỘC của cả ba hàm dựng chữ (`0143`). **`CHINH` = bậc VIỆC** — nghĩa
  của `kind` không đổi, chỉ tập người đủ tư cách đổi, nên không cần cột mới và dòng lịch sử vẫn đọc
  được. Bốn trạng thái không có chủ bước (`DANG_CO_HIEU_LUC`, `HET_HIEU_LUC`, `DA_XOA`,
  `QUA_HAN_DUYET`) làm sáu hành động **tự rơi về TIN** — đừng viết một nhánh `TERMINAL`, phép so đã
  cho sẵn kết quả ấy. Cái giá: **một bước sinh HAI lá thư** khi người nhận trải trên hai bậc (5→8 lá
  một vòng duyệt), nhưng số thư MỖI NGƯỜI không đổi — mọi ca kiểm đếm LÁ phải đếm lại, ca kiểm đếm
  NGƯỜI thì không.
- **`CHU_BUOC` là bảng chung, KHÁC `WAITING` đúng một dòng** (`0192`, ở `domain-policy`) —
  `YEU_CAU_CHINH_SUA → TDV` có việc mà **không có SLA** (`0155`). *Có việc* và *có hạn* là hai câu hỏi
  khác nhau, nên hai bảng khác nhau; `sla-worker` tra bảng này bằng `status` của hàng lấy từ `WAITING`
  nên khoá mới không bao giờ bị tra tới — và có ca kiểm nói thẳng ra điều đó thay vì tin là đúng.
- **Khách hàng và hai cái tên đóng băng lúc gửi duyệt** (`0101`, `0177`) — mười cột `kh_*_snap` cộng
  `nguoi_de_nghi_snap` trên `pol.policy`; `tbp_ky_ten_snap` chụp lúc KÝ. `0177` thêm
  `kh_so_nha_snap`/`kh_tinh_thanh_snap` **bên cạnh** `kh_dia_chi_dang_ky_snap` chứ không thay nó:
  `0175` biến `registered_address` thành cột DẪN XUẤT, nên từ đó `0101` đóng băng CÁI BÓNG mà không
  đóng băng CÁI NGUỒN. Cột gộp GIỮ — `document` in thẳng nó ra giấy; **đừng tách ngược nó** ở dấu phẩy
  cuối, phép ấy chạy được hôm nay và hỏng NGẦM ngày `tr_dung_dia_chi_dang_ky` đổi dấu ngăn. Hồ sơ gửi
  trước `0177` có hai cột mới NULL — **KHÔNG backfill và KHÔNG rơi về đọc sống** (địa chỉ hôm nay
  không phải địa chỉ lúc gửi); màn hình bày MỘT ô *Địa chỉ đăng ký* thay hai ô, và hình dạng ấy tự hết
  vì ảnh chụp làm mới ở mỗi lượt gửi. `kh_noi_nhan_hang_snap` **tách ngược ĐƯỢC** thành danh sách nhờ
  ràng buộc cấm `\n` của `0154` — hai cột gộp trông giống nhau mà chỉ một cái đảo ngược được. Cột rời
  chứ không jsonb, để
  thêm một trường về sau **buộc** phải viết migration, tức buộc phải trả lời "đóng băng hay đọc
  sống?". Vế đọc ở `khachHangCua`/`nguoiCua` (`render.service.ts`), quyết định theo **ảnh chụp có
  mặt hay không**, không theo trạng thái. *Kế toán* và *Sale Admin* KHÔNG đóng băng — câu chúng trả
  lời là "ai đang giữ hồ sơ". **Quay về `YEU_CAU_CHINH_SUA` thì xoá cả mười một cột `kh_*_snap`**
  (`0224`, danh sách `ANH_CHUP_KHACH`) — hồ sơ ở tay TDV đọc SỐNG, gửi lại thì chụp lại; `nguoi_de_nghi_snap`
  giữ. **Và xoá cả ba cột chữ ký** — sửa luôn
  một lỗ hổng `P0` mở từ P5: `tbp_signed_at` không bao giờ được xoá nên hồ sơ bị trả về sau khi ký
  thì `ALREADY_SIGNED` chặn lượt ký lại, và hồ sơ chết ở *Chờ TBP duyệt*.
- **HAI khối tệp trên trang hồ sơ, và BỀ RỘNG CỘT đo từ nội dung** (`0172`). Khối *Giấy tờ hồ sơ*
  (`kind: 'HO_SO'`) bỏ khỏi giao diện — đường máy chủ giữ nguyên, tệp cũ còn nguyên, nhưng **không
  màn hình nào đính hay bày nó nữa**. Bảng sản phẩm: nhãn cột của `apps/web/src/lib/bang-cot.ts` và
  của `document/contracts/bang-san-pham.ts` phải **khớp từng chữ**, canh bằng `tests/http/tieu-de-cot.test.ts`
  (có cả chiều ngược: cột mới ở một bên mà quên bên kia là đỏ). Bề rộng cột **không còn hằng số nào**
  — đo từ ô dài nhất, tiêu đề tính theo TỪ dài nhất, hai cột chữ có `tran`; nên hai hồ sơ khác nhau
  in ra hai lưới cột khác nhau, và đó là điều khách hàng yêu cầu.
- **BẢN MỀM ĐÃ LƯU là một tệp của hồ sơ** (`0167`) — `pol.attachment_kind` thêm `BAN_MEM` (`0113`),
  `doc.file_purpose` dùng `BAN_CSBH` vốn có sẵn từ `0011`. Khác `0098` ở chỗ căn bản: đóng băng
  **byte PDF**, không phải id của mẫu — nên mẫu đổi hay bị vô hiệu đều không chạm tới nó. Chỉ Sale
  Admin tạo/gỡ; chỉ nhận **mẫu ĐẦY ĐỦ**; **không tải lên từ máy được** (`purpose=BAN_CSBH` đứng ngoài
  `oneOf` của `POST /files`). Lưu đi HAI BƯỚC như bản scan — `document` dựng+ghi tệp, `policy` gắn —
  để `attach` vẫn là chỗ duy nhất quyết định một tệp có vào hồ sơ hay không. `SA_HANDOVER` đòi cả
  `SCAN_REQUIRED` lẫn `BAN_MEM_REQUIRED`, **hai mã riêng** vì màn hình xử hai ca khác hẳn nhau.
- **BA loại văn bản mẫu** (`0165`): `HO_SO` (đầy đủ) · `HO_SO_RUT_GON` · `HOP_DONG`. Hai loại hồ sơ
  khác nhau **đúng một chuyện — tập cột bảng sản phẩm** — và tập ấy **suy từ loại** (`COT_RUT_GON`,
  sáu cột), không do người soạn khai. Ba thẻ của Quản trị là ba danh sách rời; **ô chọn của Sale
  Admin trộn chung hai loại hồ sơ**, nên mọi đường tra một mẫu hồ sơ nhận `LOAI_HO_SO` chứ không
  `'HO_SO'` — `tsc` không bắt được chỗ sót ấy. **Ba mẫu MẶC ĐỊNH nạp lúc khởi động** từ
  `templates/default/`, idempotent theo `(kind, name)` **tính cả dòng đã vô hiệu hoá**; tên mẫu bị
  ghim bằng ca kiểm, vì đổi tên là nạp thêm một bản thứ hai trên mọi hệ đang chạy. `nap-danh-muc` và
  `seed-demo` **thôi tạo mẫu nào**.
- **Một đoạn văn của mẫu chỉ mang được MỘT vị trí chữ** (`0165`). `setParagraphText` dồn toàn bộ chữ
  vào `<w:t>` ĐẦU TIÊN rồi làm rỗng các `<w:t>` còn lại, nên nhiều ô trống trong một đoạn — dù cách
  nhau bằng tab — trộn xong đều về một chỗ. Muốn nhiều cột thì dùng **bảng**, mỗi cột một ô. Kèm hai
  bẫy đo được: hai `<w:tbl>` liền nhau thì Word **gộp làm một bảng**, và thứ tự trong `<w:tcPr>` là
  `xsd:sequence` (`tcW` → `shd` → `vAlign`) — sai thứ tự thì **Word không mở được file còn
  LibreOffice vẫn mở**, nên bản PDF máy chủ dựng không lộ ra gì.
- **Mẫu bản mềm KHÔNG đóng băng, và bản mềm CHỈ của Sale Admin** (`0163`, đảo `0098`). Cột
  `pol.policy.mau_ho_so_id` **gỡ hẳn** (`0111`). Bản mềm không phải văn bản đi qua luồng duyệt — nó
  là **thao tác IN của Sale Admin ở B8**; cái được duyệt là dữ liệu hồ sơ, và dữ liệu ấy vẫn đóng
  băng nguyên vẹn (`0022`, `0101`). Nên `mauId` **bắt buộc** ở `render.controller`, `READERS` thu về
  `['SALE_ADMIN']`, và `NGUOI_XEM_HO_SO` của `contracts.controller` phải khớp — bất biến là *ai dựng
  được bản mềm thì thấy được danh sách mẫu*, có ca đối chiếu ở `document.test.ts` **cộng** một ca gọi
  thật bằng bốn tài khoản (nới một hằng chỉ làm đỏ ca đối chiếu, và người sửa vội sẽ nới nốt hằng
  kia). Giao diện gác bằng `xemBanMemDuoc()` trong `can.ts`, **không** bằng một khoá `QUYEN_XEM` —
  bảng ấy khớp một-một với `DIEU_HUONG`. **Mẫu vẫn không xoá được, chỉ vô hiệu hoá**, nhưng vì lý do
  MỚI và rộng hơn: xoá một mẫu là lấy đi một cách in của MỌI hồ sơ, không riêng hồ sơ đã gắn nó.
  **Gửi duyệt thôi cần mẫu** — đảo một nửa `0150`, nên thiếu mẫu chặn ở B8 chứ không ở B3.
- **Bảng CSBH XEM và MẪU bản mềm là hai thứ khác nhau** (`0102`). Mười ba mục tối thiểu của muc 11.1
  là yêu cầu của **màn hình chi tiết hồ sơ** (`ChiTietHoSo.tsx`) — DOC-03 đọc chúng ra từ PDF dựng
  bằng `mau-ho-so-a4-doc.docx`, không từ một đường dựng nào của hệ thống (`0103` sửa lại câu này:
  bản `0102` chỉ sai chỗ `render/sheet.ts`, thứ chỉ phục vụ bản lưu ký số). Mẫu do Quản trị vẽ chỉ
  bị ép **7/13** (`0171`, trước là 9/13): *thông tin công ty* cố định, *CPBH* do người soạn quyết,
  *trạng thái* và *thời gian duyệt* **còn đang đổi** lúc dựng văn bản, còn *tên khách hàng* với *file
  đính kèm* thì **khách hàng đã bỏ khỏi tờ giấy của họ**. Bỏ ÉP không phải bỏ TRƯỜNG — mọi khoá vẫn
  trong `SCALAR`, và gỡ nhầm chúng ở đó thì ba mẫu bàn giao trả `400 SOURCE_UNKNOWN` lúc lưu.
- **Trường nào CHẶN gửi duyệt thì phải IN RA ở đâu đó** (`0134`, `0171`). Hai vế đi cùng nhau: `0128`
  thêm một trường chặn mà không mẫu nào in nó, và `0171` bỏ hai trường khỏi tờ giấy nên phải bỏ luôn
  phép chặn. Còn **hai** trường chặn — *Mã số thuế* và *Thời gian áp dụng*. `NHOM_TRUONG` vì thế có
  nhóm thứ NĂM `de-trong` (*rỗng lúc gửi là chấp nhận được, không ai chặn*): nhét chúng vào `dien-sau`
  là ghi vào bảng phân loại một câu sai sự thật — không bước nào sau này điền chúng.
- **"Chưa biết lúc gửi" và "không được phép in" là HAI câu hỏi** (`0104`). `NHOM_TRUONG` chỉ trả lời
  câu thứ nhất: bảy trường `dien-sau` rỗng lúc gửi duyệt là đúng, nhưng chúng **vẫn ở lại** danh mục
  ánh xạ vì chúng là khối phê duyệt của tờ CSBH. Gỡ khỏi `SCALAR` thì ba mẫu bàn giao trả
  `400 SOURCE_UNKNOWN`, `ho_so.ke_toan` biến khỏi 13 mục của muc 11.1, và bản đã duyệt không còn chỗ
  nào nói ai duyệt. Chốt chặn ở `policy`, bảng phân loại ở `document`, một ca đối chiếu hai chiều.
- **Chốt chặn gửi duyệt KHÔNG hỏi `document`** (`0104`). Luật là *"đủ trường"*, không phải *"đủ
  trường mà mẫu vừa chọn có in"* — nên nó không phụ thuộc mẫu. Giữ nguyên quyết định `0098`: buộc
  service nặng nhất vào đường gửi duyệt là nó chết thì không ai gửi được hồ sơ nào, và còn dựng ra
  vòng đồng bộ `policy → document → policy` giữa transaction.
- **MÁY CHỦ CHẠY THẺ `-latest`** (`0270`, đảo `0218`) — ảnh tự mang số phiên bản, chỉ `cap-nhat` và lần cài đầu được kéo ảnh. Đoạn dưới là luật CŨ của `0218`, giữ làm lịch sử: **THẺ `latest` CÓ trên registry, KHÔNG BAO GIỜ trong `.env`** (`0218`). `make day-anh` đẩy thẻ
  số TRƯỚC rồi mới `latest` (ngược lại thì `latest` có thể trỏ tới một bản mà thẻ số của nó không
  tồn tại). Cả ba ảnh mang nhãn OCI `org.opencontainers.image.version`, và `./csbh upgrade` đọc nhãn
  ấy để ghim CON SỐ vào `CSBH_TAG` — vì ảnh `service`/`ops` không tự biết mình là bản nào, ghi
  `latest` vào `.env` là mười service tự báo phiên bản là `latest`. **`upgrade` là lệnh của BẢN CHẠY
  THỬ**: nó xoá sạch CSDL và kho tệp; hệ thật dùng `nang-cap <thẻ>`. **`csbh-ops lam-sach` là lối có ý
  thức DUY NHẤT tới `reset-db.sh` trên chồng production** — nó đòi `XAC_NHAN_XOA_SACH=XOA-SACH` và gọi
  chính `reset-db.sh`; đừng thêm lối thứ hai, và đừng chép `-e NODE_ENV=` sang `./csbh`.
- **Mười service chạy từ MỘT ảnh** (`0105`). `ARG SERVICE`/`ENV SERVICE` là hai lớp cuối của
  `Dockerfile`, còn `CMD` đọc `${SERVICE}` bằng shell lúc chạy — nên compose chọn service bằng biến
  môi trường. Đo được: `csbh-audit` và `csbh-policy` trùng hoàn toàn từng lớp. `csbh-ops` dựng TỪ
  `csbh-service` (chỉ +10MB); dựng lại từ `node:alpine` là tạo bản sao thứ hai của cùng những tệp,
  và hai bản sẽ lệch nhau.
- **Compose GỘP `volumes` và `environment`, không thay thế** (`0105`, `0106`, `0108` — ba lần dính).
  Không có cách nào GỠ một mục bằng lớp phủ: bind mount thì phải tắt service bằng `profiles` rồi đặt
  service tên khác; biến môi trường thì phải **đặt rỗng** (`POSTGRES_PASSWORD: ""`), và cả Postgres
  lẫn MinIO đều coi chuỗi rỗng là chưa đặt. Postgres dừng hẳn khi lệch; **MinIO thì không** — nó
  lặng lẽ dùng mật khẩu mặc định và chỉ lộ ra ở một lỗi chữ ký S3.
- **Một thay đổi ở tệp compose KHÔNG được bộ test kiểm.** `0106` sửa cấu hình rồi chạy 1682 ca xanh;
  lỗi chỉ lộ ở lượt `docker compose up` thật đầu tiên, hai chặng sau đó. Đụng `deploy/*.yml` thì phải
  dựng thật.
- **Đường dẫn tương đối trong compose tính theo thư mục của TỆP COMPOSE**, không theo nơi gõ lệnh
  (`0105`). Hai tệp compose ở `deploy/`, bộ cài ở thư mục cha — nên `../secrets`, không phải
  `./secrets`. Và compose **gộp** danh sách `volumes` chứ không thay thế: ghi đè một service để bỏ
  bind mount là không làm được, phải tắt nó bằng `profiles` rồi đặt service tên khác.
- **Câu báo lỗi khai ở một chỗ** (`0088`): `impl/apps/web/src/lib/loi.ts`. Lỗi của một THAO TÁC ra
  hộp thoại hoặc thanh nổi; lỗi của một Ô nằm dưới ô ấy; lỗi TẢI màn hình ở lại trên trang. Không
  câu nào được lộ tên trường trong mã, mã trạng thái, hay chữ tiếng Việt không dấu.
- **`make demo-mau` dựng ba năm lịch sử** (`0095`) — chuỗi phiên bản THẬT qua API rồi vặn đồng hồ về
  quá khứ. Hệ quả phải nhớ khi sửa bộ nạp: giá và quy định chiết khấu hiệu lực từ `2024-01-01`; hồ
  sơ lập cho khách đã có CSBH hiệu lực phải khai *bổ sung* hay *chỉnh sửa*; `cpbh_total`,
  `net_price`, `over_threshold` là **cột sinh**, chỉ ghi được `cpbh` và `discount_rate`.
- **Thống kê là BIỂU ĐỒ, không phải bảng số** (`0094`). Sáu dạng hình, mỗi dạng một câu hỏi; không
  có biểu đồ tròn. Phép toán vẽ tách ở `apps/web/src/components/bieu-do/ve.ts` — đó là chỗ duy nhất
  sai được im lặng. Ban lãnh đạo và Trưởng bộ phận soi được **từng TDV**; phạm vi "TDV của tôi" đọc
  từ chính phạm vi dữ liệu (*phương án A*, chốt 23/08) vì hệ thống không có cây tổ chức. Danh sách
  người lấy theo **cả cửa sổ** để người ngừng gửi hẳn vẫn hiện với số 0.
- **Hai màn hình số liệu, hai loại con số** (`0093`). *Tổng quan* nói **tồn tại thời điểm** (đang
  chờ, quá hạn, đang hiệu lực) — không cộng theo kỳ được. *Thống kê* nói **dòng chảy trong kỳ**, gom
  theo tuần/tháng/quý/năm. Mỗi chỉ số neo vào đúng một cột mốc (bảng `NEO`), kỳ cắt theo giờ Việt
  Nam, và kỳ đang chạy chỉ so với **cùng số ngày** của kỳ trước. Phép cắt kỳ dùng chung
  `packages/http-kit/src/ky.ts` cho cả `reporting` lẫn `audit`.
- **404 là câu trả lời, mọi lỗi khác thì không** (`0089`). Vài đường đọc coi 404 là dữ liệu ("khách
  chưa có CSBH nào"); `catch` bắt tất thì mất mạng cũng thành cùng câu ấy — dùng `la404()`. Thêm
  một chỗ nuốt lỗi thì phải khai ở `NUOT_CO_LY_DO` trong `tests/web/nuot-loi.test.tsx`.

## Bẫy kỹ thuật

**`\b` của JavaScript KHÔNG dùng được cho tiếng Việt — kể cả dưới cờ `u`.** Nó định nghĩa theo `\w`,
tức `[A-Za-z0-9_]`, nên giữa `ố` và một dấu cách **không có ranh giới từ nào**. `0205` viết
`/^(Tỉnh|Thành phố|TP)\b/u` để cấm tiền tố và nó **xanh với `Thành phố Cần Thơ`**. Một phép kiểm
tiếng Việt viết bằng `\b` là một phép kiểm luôn xanh, và nó trông đúng hơn bản đúng (`[\s.]`). Chỉ
lượt phá lại tìm ra được, vì dữ liệu thật không có ví dụ nào để nó đỏ.

**Tiếng Việt có dấu viết được bằng HAI dạng Unicode.** `Hà` là một ký tự dựng sẵn (NFC) hoặc `H` + `a`
+ dấu huyền tổ hợp (NFD); hai chuỗi hiện ra **giống hệt nhau** trên mọi màn hình trong khi `===` nói
chúng khác. Bàn phím tiếng Việt, macOS, một lượt chép dán từ PDF đều sinh ra dạng sau. Bẫy này đã cắn
ở **tên tệp** (`0151`), ở **nội dung `.docx`** (`0151`), và ở một **ô nhập** (`0205`) — nên hàm kiểm
phải **TRẢ VỀ bản chuẩn của bảng tra**, không trả `true`.

**Một phép so ĐÚNG cộng một phép so ĐÚNG có thể thành một câu lệnh RỖNG.** `0201`: `0180` bảo tra danh
mục theo ngày áp dụng của DÒNG, `0123` bảo mọi lượt đổi giá hiệu lực TỪ HÔM NAY — cộng lại thì so ảnh
chụp của ngày X với bảng giá của ngày X **không bao giờ tìm ra được gì**. Cùng hình dạng với `NOT
EXISTS` của `0186`, thứ đã thành câu lệnh rỗng ngay khi xoá mềm ra đời. Không nhánh nào viết sai, và
không gì đỏ.

**Một chú thích giải thích *vì sao KHÔNG làm X* không có gì đỏ khi tiền đề của nó mất.** `0180` loại
`company_price_snap` khỏi phép so với một lý do viết rõ; `0194` gỡ đúng mệnh đề mà lý do ấy đứng lên,
và cái chú thích nằm nguyên qua sáu chặng, tiếp tục thuyết phục người đọc sau (`0202`). Cùng lớp với
`CHO_VAO_BOX` của `0200`. Khi tiền đề chết thì **giữ nguyên văn lập luận cũ rồi viết ra nó chết ở
đâu** — xoá đi là mời người sau đề xuất lại đúng quyết định ấy với đúng lý lẽ ấy.

**Một chú thích cảnh báo không đi theo được người gọi mới; chỉ có HÀM mới đi theo.** `0199`:
`traAnhChup` có nhánh lùi kèm chú thích nói đúng cái bẫy *"lời gọi lô trần là một id hỏng thì cả lô
404"* — hiểu biết ấy CÓ trong repo, viết rõ, đúng một chỗ; `0194` thêm người gọi thứ hai cần chính nó
và không thừa kế được gì. Phần thân phải dời thành một hàm dùng chung.

**`vitest -t "…"` cắt mất phần dựng dữ liệu của những ca bị bỏ qua.** `0208`: chạy một tệp với bộ lọc
cho một ca đỏ; chạy cả tệp thì 105/105 xanh. **Một ca đỏ dưới bộ lọc chưa chắc là một ca hỏng.**

**`tsc` không bắt được một import bị gỡ, nếu tên ấy trùng một kiểu toàn cục.** `0103` gỡ
`import { Storage }` khỏi `render.service.ts` nhưng để nguyên `private readonly storage: Storage`
trong constructor. Typecheck **xanh** — `Storage` là interface của `lib.dom` — và chỉ DI của Nest bắt
được lúc chạy. `Response`, `Request`, `Event`, `File` là bẫy cùng loại.

**Một bảng luật tra bằng thứ KHÔNG phải khoá của nó thì đúng cho tới dòng thứ hai.** `RULES` của máy
trạng thái tra bằng `(from, to, by)` suốt mười ba luật — đúng chỉ vì mỗi cặp `(from, to)` tình cờ có
đúng MỘT hành động. `0185` thêm luật thứ mười bốn và ở `CHO_KT_L1` có hai hành động cùng về
`YEU_CAU_CHINH_SUA`: TBP thực hiện được hành động của Kế toán, và giao diện bày ra đúng nút ấy. Mã
tra luật không đổi một chữ; chỉ bảng dữ liệu dày thêm một dòng. Chốt chặn là **trường `action` bắt
buộc trên `Rule`** cộng ca đối chiếu `RULES` ↔ `ACTION_OF` hai chiều — hai bảng ấy mô tả cùng một máy
trạng thái nên chúng trôi khỏi nhau được.

**Chèn một phương thức vào giữa khối decorator là cướp decorator của phương thức bên dưới.** P26
thêm `suaDong` ngay dưới `@Roles('TDV')` của `removeLine`; decorator sang tay phương thức mới, ghi
đè lặng lẽ cái `@Roles` mà phương thức mới vừa khai, và đường xoá dòng còn lại không chốt chặn nào —
mở suốt tới `0099`. **SEC-13** ở `tests/http/security.test.ts` canh cả lớp lỗi này: `@Roles` khai
hai lần trong một khối là đỏ, đường ghi không khai vai trò là đỏ, và `bld01` nhận gì khác 403 cũng
đỏ. Thêm một đường ghi công khai có lý do thì khai vào `KHONG_PHAI_GHI_NGHIEP_VU` kèm lý do.

**Ca kiểm bất đồng bộ xanh ở lượt đầu chưa nói lên gì.** Bộ test chạy tuần tự trong một tiến trình
và dùng chung Postgres/RabbitMQ, nên một tệp có thể xanh nhờ hạ tầng tệp khác để lại. `OUTBOX_AUTO_PUMP=0`
trong `deploy/compose.test.yml` — **không relay nào tự chạy trong bộ test**, phải `pumpOnce()` tay —
và tệp nào đợi một dòng nhật ký thì phải tự dựng `createAuditApp()`. Ca nhật ký của `0098` thiếu cả
hai và vẫn xanh một lượt (`0099` bắt được nó đỏ).

**Tên file tiếng Việt không truyền được qua bash.** Ba `.docx` trong `tai-lieu-goc/` có dấu trong
tên; truyền tên đó làm tham số cho lệnh bash luôn báo `FileNotFoundError` dù `ls` vẫn thấy file
(khác biệt chuẩn hoá Unicode NFC/NFD). Cách vòng qua: để Python tự tìm bằng `glob`, đừng gõ tên file.

**`.gitignore` loại `*.docx`, trừ `impl/templates/*.docx`.** Ba mẫu hồ sơ ở đó là **đầu vào** của
`make demo-mau` và là thứ Quản trị tải về sửa — không commit thì bản demo không có mẫu nào để nạp.

**Bí mật và `workspace/` không bao giờ vào git.** `impl/deploy/secrets/` chỉ giữ `.gitkeep`.

## Publish lại artifact

Hai bản web đã publish — gọi `Artifact` kèm `url` cũ, thiếu `url` sẽ tạo link mới:

| File | URL |
|---|---|
| `artifacts/ra-soat-csbh.html` | `https://claude.ai/code/artifact/0daad399-bd08-4cc6-a281-27b751124ca0` |
| `artifacts/kien-truc-csbh.html` | `https://claude.ai/code/artifact/d9e72525-6df5-475d-8b76-52f8a3202aea` |
| `artifacts/binh-luan-mockup.html` | `https://claude.ai/artifact/M9CzyKU338eAmjFuVpMip9` |

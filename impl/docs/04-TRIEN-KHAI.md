# Triển khai Chính sách bán hàng lên máy chủ

> **Cài trên một VPS: đọc [06-CAI-DAT-VPS.md](06-CAI-DAT-VPS.md) trước** `sửa 08/11` (`0270`).
> Từ `0270` cả việc cài là MỘT lệnh — `sudo ./cai-dat.sh` — đọc MỘT tệp cấu hình
> `/etc/csbh/csbh.env`: nó tự cài Docker, kiểm DNS, đăng nhập registry, sinh bí mật, dựng hệ, tạo
> tài khoản Quản trị đầu tiên, cài cron và tác tử. Tài liệu này giữ phần CHIỀU SÂU mà hướng dẫn ngắn
> không chứa: chuẩn bị (§1), thư (§4), dữ liệu ban đầu (§5), nghiệm thu (§6), nâng cấp từ bản cũ (§8).

| Xong rồi thì đọc tiếp | |
| --- | --- |
| [05-VAN-HANH.md](05-VAN-HANH.md) | sao lưu, phục hồi, sự cố, cập nhật |
| [03-HUONG-DAN-SU-DUNG.md](03-HUONG-DAN-SU-DUNG.md) | dành cho người dùng cuối |
| [RPO-RTO.md](../deploy/RPO-RTO.md) | cam kết mất bao nhiêu dữ liệu, bao lâu chạy lại |

---

## Trình tự — bốn bước `sửa 08/11`

Tới `0269` là mười ba bước tay. Từ `0270`:

| # | Bước | Lệnh | Vì sao phải theo thứ tự |
| --- | --- | --- | --- |
| 1 | Chốt sáu thứ ở [mục 1](#1-chuẩn-bị) và **trỏ DNS** về IP máy chủ | — | bộ cài kiểm DNS trước khi Caddy xin chứng chỉ; Let's Encrypt khoá theo tuần nếu hỏng nhiều lần |
| 2 | Giải nén bộ cài, chạy lần đầu, **điền** tệp cấu hình | `sudo ./cai-dat.sh` · `sudo nano /etc/csbh/csbh.env` | lần đầu bộ cài chỉ tạo tệp từ mẫu rồi dừng |
| 3 | Chạy lại bộ cài | `sudo ./cai-dat.sh` | mười bốn bước, mỗi bước in `▶`/`✔`; bước 10 **kiểm nghiệm đủ chức năng trên một chồng kiểm riêng với dữ liệu giả rồi xoá sạch** — đỏ thì dừng trước khi dựng hệ thật |
| 4 | Đăng nhập, **đổi mật khẩu**, tạo một tài khoản thật và kiểm thư mời tới | *(trên màn hình)* | cho tới khi đổi mật khẩu, mọi đường API trả 403; thư đầu-cuối là bước hay hỏng nhất |

Sau đó: khai danh mục (§5) và nghiệm thu (§6).

---

## 1. Chuẩn bị

### Sáu thứ phải có trước

| Cần | Thiếu thì sao |
| --- | --- |
| **Tên miền**, DNS đã trỏ về IP máy chủ | Caddy không xin được chứng chỉ; không có HTTPS |
| **Máy chủ SMTP**: địa chỉ, cổng, tài khoản, mật khẩu | **Không ai đăng nhập được** ngoài tài khoản quản trị đầu tiên — thư mời kích hoạt là đường duy nhất để một tài khoản có mật khẩu |
| Tên miền gửi thư có **SPF · DKIM · DMARC** | Thư mời rơi vào spam, và triệu chứng giống hệt "hệ thống hỏng" |
| **Tên miền được phép nhận thư** | Hệ thống không khởi động — xem mục 4 |
| Ai là **Quản trị hệ thống đầu tiên** | Không tạo được tài khoản nào |
| Tài khoản đăng nhập **registry** | Không kéo được ảnh |

### Nếu tên miền nằm trên Cloudflare

Cloudflare có hai chế độ cho mỗi bản ghi DNS, và chúng khác nhau hẳn về hệ quả.

| | Đám mây **xám** (DNS only) | Đám mây **cam** (Proxied) |
| --- | --- | --- |
| Cloudflare làm gì | chỉ trả lời DNS | đứng chắn trước máy chủ, kết thúc TLS |
| Chứng chỉ | Caddy tự xin Let's Encrypt, chạy như tài liệu | hai lớp TLS, phải khai thêm ở Cloudflare |
| IP người dùng | máy chủ thấy **IP thật** | máy chủ thấy IP của Cloudflare |
| Giới hạn đăng nhập theo IP | đúng | **hỏng** — xem dưới |
| Bản này hỗ trợ | **có, và đã chạy thử** | chưa |

**Khuyến nghị: để đám mây XÁM (DNS only).** Khai một bản ghi và không gì khác:

| Type | Name | Content | Proxy status |
| --- | --- | --- | --- |
| A | `csbh` | IP máy chủ | **DNS only** |

Mọi thứ còn lại trong tài liệu này đúng nguyên văn. Caddy xin chứng chỉ trực tiếp
từ Let's Encrypt, thấy IP thật của người dùng, và không có lớp nào ở giữa để đi
tìm khi có sự cố.

#### Bật đám mây cam thì ba thứ đổi

Ghi ra để ai cần thì biết mình đang chọn gì. **Bản này chưa chạy thử chế độ ấy.**

1. **`SSL/TLS mode` phải là `Full (strict)`.** `Flexible` nghĩa là Cloudflare nói
   HTTPS với người dùng rồi nói **HTTP trần** với máy chủ — mật khẩu và token đi
   qua Internet dạng rõ ở chặng ấy.
2. **Cổng 80 phải tới được từ Cloudflare**, nếu không Caddy không xin và không
   gia hạn được chứng chỉ (thử thách HTTP-01 đi vào cổng 80).
3. **Giới hạn đăng nhập theo IP hỏng.** Mọi request tới từ dải IP của Cloudflare,
   nên hai mươi lượt đăng nhập mỗi phút bị gom theo IP biên chứ không theo người
   dùng thật. IP thật nằm ở header `CF-Connecting-IP`, nhưng bản này **chưa đọc
   header ấy** — cần sửa Caddyfile (`trusted_proxies` + `client_ip`) và chặn
   tường lửa chỉ cho dải Cloudflare vào, nếu không header ấy giả mạo được và chốt
   chặn còn tệ hơn hiện tại.

Khoá tài khoản sau 5 lần sai trong 15 phút **không đổi** — nó đếm theo tài khoản,
không theo IP, nên lớp chống dò mật khẩu vẫn nguyên ở cả hai chế độ.

Hai giới hạn nữa của lớp proxy, cả hai đều **không cắn** ở quy mô hiện tại: tệp
tải lên tối đa 20 MB (Cloudflare cho 100 MB), và một request quá 100 giây thì
Cloudflare trả `524` — dựng bản mềm của một hồ sơ rất dài dưới tải nặng là chỗ
duy nhất có thể chạm tới.

### Máy chủ

- Linux 64-bit · Docker Engine 24+ · Docker Compose v2
- **4 CPU · 8 GB RAM** trở lên — Chromium trong Gotenberg ngốn nhất
- **50 GB đĩa** trở lên. Có đĩa thứ hai thì để bản sao lưu ở đó: sao lưu nằm cùng
  đĩa với dữ liệu gốc thì hỏng đĩa là mất cả hai
- Tường lửa **chỉ mở 80 và 443**. Không mở 5432 · 6379 · 9000 · 5672 — mọi thành
  phần hạ tầng nằm trong mạng nội bộ Docker và không có đường vào từ ngoài
- `timedatectl set-timezone Asia/Ho_Chi_Minh` — kỳ thống kê và ngày áp dụng của
  hồ sơ cắt theo giờ Việt Nam
- Đồng bộ giờ qua NTP. Giờ lệch làm chữ ký JWT và mốc SLA sai

### Bản giao gồm gì

Một tệp nén `csbh-<phiên bản>.tar.gz`, khoảng 80 KB. Nó **không chứa ảnh Docker**
— máy chủ kéo ảnh từ registry. Chỉ cần cho LẦN CÀI ĐẦU: từ `0270` chương trình (compose,
`csbh`, tài liệu) đi kèm ảnh `ops` và được bung lại ở mỗi lượt `csbh cap-nhat`.

```text
csbh-1.4.0/
  README.md            Điểm bắt đầu, một trang
  cai-dat.sh           Cài / áp lại cấu hình:  sudo ./cai-dat.sh
  csbh.env.mau         Mẫu tệp cấu hình DUY NHẤT (bộ cài chép thành /etc/csbh/csbh.env)
  csbh · lib-buoc.sh   Lệnh vận hành (bộ cài đặt nó ở /usr/local/bin/csbh)
  deploy/              Tệp compose, cấu hình Postgres, mẫu cron và unit tác tử. KHÔNG sửa.
  mau-van-ban/         Ba mẫu .docx để tải lên nếu muốn
  tai-lieu/            06-CAI-DAT-VPS · 04-TRIEN-KHAI · 05-VAN-HANH · 03-HDSD · RPO-RTO
```

Ba ảnh nằm chung **một repo**, phân biệt bằng **thẻ** — registry chỉ có hai cấp
`<tài khoản>/<repo>` nên không lồng thêm tên được:

| Thẻ | Là gì | Tải về thực tế |
| --- | --- | --- |
| `service-<phiên bản>` | Mười service Node. **Một ảnh cho cả mười** — service nào chạy do biến `SERVICE` quyết định lúc chạy | ~530 MB |
| `web-<phiên bản>` | Giao diện đã dựng + Caddy + cấu hình biên mạng | ~50 MB |
| `ops-<phiên bản>` | Migration, sao lưu, phục hồi, mồi tài khoản. Dựng **từ** ảnh service nên dùng lại toàn bộ lớp của nó | **+10 MB** |

Tổng khoảng **590 MB**, không phải tổng ba con số trên.

**Mỗi ảnh có HAI thẻ trên registry**: `service-1.3.0` và `service-latest` trỏ tới
cùng một ảnh. **Máy chủ chạy `-latest`** `sửa 08/11` (`0270`) — `.env` không ghi số
phiên bản nào. Mỗi ảnh mang sẵn số phiên bản của nó (nhãn OCI và biến `APP_VERSION`
nướng lúc dựng), nên `./csbh phien-ban` trả lời được *"đang chạy bản nào"*. Thẻ số
vẫn ở lại registry làm đường về một bản cụ thể. Ảnh MinIO nhân bản cũng chạy
`minio-latest`.

---

## 2. Cài đặt `sửa 08/11`

Xem [06-CAI-DAT-VPS.md](06-CAI-DAT-VPS.md) §2 — các bước, bảng khoá của tệp cấu hình, và cách xử
từng bước hỏng. Những điều dưới đây là LÝ DO của thiết kế, giữ lại cho người sau:

> **Bí mật nội bộ sinh tại chỗ, không đi kèm bản giao** (`0105`). Một bộ bí mật đóng gói sẵn là bộ
> bí mật mọi bản cài dùng chung.
>
> **Tệp cấu hình CÓ mật khẩu người dùng khai** (SMTP, Google, Quản trị đầu, token registry — `0270`),
> nhưng **không compose nào nhắc tới các khoá ấy**, nên chúng không vào container và không hiện ở
> `docker inspect` (lý do `0106`). `csbh` ghi chúng thành tệp trong `<workspace>/secrets/` ở mỗi lượt
> `len`/`cap-nhat`; tệp cấu hình là NGUỒN, tệp trong `secrets/` là bản dẫn xuất.
>
> **`COMPOSE_PROJECT_NAME=csbh-prod`** quyết định tên volume. Trùng tên với chồng khác là dùng chung
> volume `pgdata`, mà **Postgres đặt mật khẩu chỉ ở lần khởi tạo đầu tiên** — bộ cài từ chối tên `csbh`.
>
> **Bí mật mới + dữ liệu cũ = hỏng chắc chắn** (`0113`): bộ cài dừng khi thấy `data/postgres` có dữ
> liệu mà `secrets/` trống.

---

## 3. Tài khoản Quản trị đầu tiên `sửa 08/11`

Bộ cài tạo từ bốn khoá `ADMIN_*` của tệp cấu hình, **chỉ khi CSDL chưa có tài khoản nào**, rồi xoá
trắng `ADMIN_MAT_KHAU`. Mật khẩu đi tới `bootstrap-admin` qua một tệp tạm trong `secrets/` (xoá ngay
sau), không qua dòng lệnh. Bốn chốt của `bootstrap-admin` giữ nguyên: không giá trị mặc định · đúng
luật mật khẩu (≥ 10 ký tự, có chữ và số) · từ chối khi đã có tài khoản · **bắt đổi mật khẩu ở lần
đăng nhập đầu**. Tài khoản này **không nhận thư mời** — đường thư được kiểm khi bạn tạo tài khoản thứ
hai. Lệnh tay `csbh mo-tai-khoan` vẫn còn cho trường hợp đặc biệt.

> Cho tới khi đổi mật khẩu lần đầu, **mọi đường API trả 403** — kể cả danh mục.

---

## 4. Cấu hình thư — phần dễ hỏng nhất

Hệ thống có **ba chốt chặn lúc khởi động**: cấu hình sai thì service **không
chạy**, thay vì chạy êm rồi gửi thư vào hư vô.

| Biến | Bắt buộc | Nghĩa |
| --- | --- | --- |
| `MAIL_HOST` | có | Máy chủ SMTP. Không được là `mailpit`/`localhost` |
| `MAIL_PORT` | | Mặc định 587 |
| `MAIL_FROM` | có | Địa chỉ ở ô *From*. Tên miền này phải có SPF/DKIM/DMARC |
| `MAIL_ALLOWLIST` | **có** | Tên miền được phép **nhận** thư |
| `MAIL_USER` | | Tài khoản SMTP. Bỏ trống nếu relay không đòi xác thực |
| `MAIL_PASSWORD_FILE` | | Đường dẫn file chứa mật khẩu SMTP |
| `MAIL_SECURE` | | `1` = TLS ngay từ đầu (cổng 465) |
| `MAIL_STARTTLS` | | `false` = tắt STARTTLS, chỉ cho relay nội bộ không hỗ trợ TLS |

Mật khẩu SMTP để trong **file**, không để trong `.env`: giá trị trong `.env` hiện
ra ở `docker inspect` của mọi container dùng nó.

```sh
printf '%s' 'mat-khau' > secrets/mail_password.txt && chmod 600 secrets/mail_password.txt
```

### Tên miền nhận thư — nhiều miền

```
MAIL_ALLOWLIST=nutricare.vn,nutricare.com.vn
```

- Ngăn bằng **dấu phẩy**. Dấu `@` đứng đầu và khoảng trắng thừa đều được bỏ qua
- **Miền con tự động được chấp nhận**: khai `nutricare.vn` thì
  `tdv@hn.nutricare.vn` cũng nhận được thư
- Một mục gõ sai chính tả làm **service không khởi động**, kèm câu chỉ đúng mục sai

Địa chỉ ngoài mọi miền đã khai **bị loại khỏi danh sách người nhận**. Đây là thứ
chặn một địa chỉ cá nhân gõ nhầm vào hồ sơ tài khoản rồi nhận toàn bộ thông báo
nghiệp vụ — công nợ, giá thu về, tên khách hàng.

Danh sách này còn quyết định **tài khoản nào mở được**: Quản trị hệ thống nhập
một email ngoài danh sách thì màn hình từ chối ngay, và `bootstrap-admin` cũng
từ chối một `ADMIN_EMAIL` ngoài danh sách. Lý do là cùng một chuyện — thư mời là
đường duy nhất để một tài khoản có mật khẩu, nên một địa chỉ không nhận được thư
là một tài khoản không dùng được. Mở tài khoản cho người ngoài công ty thì phải
khai thêm tên miền của họ vào đây trước.

Đổi danh sách về sau: sửa `.env` rồi `./csbh len`. Không cần dựng lại ảnh.

### TLS: mặc định nghiêng về an toàn

STARTTLS **bật sẵn** với mọi máy chủ SMTP thật, không cần ai nhớ đặt biến. Gửi
mật khẩu SMTP qua kết nối chưa mã hoá là chuyện không nên xảy ra chỉ vì quên một
dòng cấu hình. Relay nội bộ không hỗ trợ TLS thì tắt **tường minh** bằng
`MAIL_STARTTLS=false`.

### Dùng Gmail thì có ba ràng buộc riêng

- `MAIL_USER` phải là **địa chỉ đầy đủ** (`ten@gmail.com`), không phải phần trước dấu `@`
- `MAIL_FROM` phải **trùng** tài khoản đã xác thực, trừ khi bí danh đã được xác minh
- Mật khẩu phải là **App Password 16 ký tự**, và tài khoản phải bật xác thực hai
  bước. Dán liền, bỏ hết khoảng trắng Google chèn vào

### Kiểm thư ngay sau khi cài

Bước hay bị bỏ nhất và hỏng nhiều nhất:

1. Vào phần mềm bằng tài khoản quản trị, tạo một tài khoản thật cho đồng nghiệp
2. Hỏi họ có nhận được thư mời không — **kiểm cả hộp thư rác**
3. Bấm liên kết trong thư và đặt mật khẩu

Không có thư nào tới thì xem [05-VAN-HANH.md](05-VAN-HANH.md), mục *Thư không tới*.

---

### Đăng nhập bằng Google — **tuỳ chọn** `mới 04/11`

Bỏ trống `GOOGLE_CLIENT_ID` là **tắt**: màn hình đăng nhập không bày nút Google, mọi
thứ khác chạy như cũ. Muốn bật, làm ở [Google Cloud Console](https://console.cloud.google.com/)
bằng tài khoản quản trị Google Workspace của Công ty:

1. *APIs & Services → OAuth consent screen*: loại **Internal** (chỉ người trong
   Workspace thấy được màn hình xin quyền), phạm vi `openid`, `email`, `profile`.
2. *Credentials → Create credentials → OAuth client ID*, loại **Web application**.
   **Authorized redirect URIs** khai **đúng nguyên văn**:
   ```
   https://<SITE_URL>/api/auth/google/callback
   ```
   Lệch một ký tự (thiếu `/api`, `http` thay `https`, dư dấu `/` cuối) thì Google
   từ chối với `redirect_uri_mismatch` trước khi người dùng kịp chọn tài khoản.
3. Chép client secret vào **file**, client id vào `.env`:
   ```sh
   printf '%s' '<client secret>' > secrets/google_client_secret.txt && chmod 600 secrets/google_client_secret.txt
   ```
   ```
   GOOGLE_CLIENT_ID=<…>.apps.googleusercontent.com
   GOOGLE_HOSTED_DOMAIN=nutricare.vn
   GOOGLE_CLIENT_SECRET_FILE=/run/secrets/google_client_secret.txt
   ```
4. `./csbh len` (hoặc khởi động lại `identity`) để nạp biến mới.

| Biến | Nghĩa |
| --- | --- |
| `GOOGLE_CLIENT_ID` | Bật tính năng. Khai mà thiếu secret thì `identity` **không khởi động** |
| `GOOGLE_HOSTED_DOMAIN` | Miền Workspace — tài khoản Google ngoài miền này bị **từ chối**. Bỏ trống là nhận mọi tài khoản Google, vẫn phải trùng email đã cấp |
| `GOOGLE_CLIENT_SECRET_FILE` | File chứa client secret |

- Chỉ tài khoản Google có **email trùng** một tài khoản Quản trị đã cấp mới vào
  được; phần mềm **không tự tạo tài khoản**.
- Máy chủ phải **ra được Internet** tới `oauth2.googleapis.com` (cổng 443) — lượt
  đổi mã chạy từ `identity`, không từ trình duyệt.
- **Không phải sửa CSP** của Caddy: trình duyệt chỉ *điều hướng* sang Google, không
  tải script nào của Google.

## 5. Nạp dữ liệu ban đầu

Hệ mới cài có **CSDL trống**, chỉ một tài khoản quản trị. Có hai đường, chọn theo
việc đang làm.

### Đường thật — khách hàng tự khai

Thứ tự bắt buộc, vì mỗi bước dựa vào bước trước:

1. **Quản trị** tạo tài khoản cho từng người, đủ sáu vai trò
2. **Quản trị** khai nhóm sản phẩm, rồi sản phẩm — **giá bán Công ty nhập ngay ở
   hộp thoại tạo**, không còn bước đặt giá riêng `sửa 27/08`. Nhiều sản phẩm thì
   dùng *Nhập từ Excel*: tải file mẫu, điền, tải lên, xem trước rồi mới ghi
3. **Quản trị** khai quy định chiết khấu
4. **Trình dược viên** lập khách hàng — **điền đủ ba trường ở khối cảnh báo bên
   dưới**, không thì bước 5 dừng ở lượt gửi duyệt
5. **Trình dược viên** lập hồ sơ CSBH đầu tiên

Đây là thứ đáng nghiệm thu: cả đường onboarding chạy được hay không.

> **BA TRƯỜNG CỦA KHÁCH HÀNG CHẶN LƯỢT GỬI DUYỆT** `sửa 27/08` — mã số thuế,
> chức danh người đại diện, và **số điện thoại**. Thiếu bất kỳ trường nào thì hồ
> sơ lập được, sửa được, nhưng **không rời khỏi *Nháp***; câu báo lỗi kể đúng
> trường nào thiếu và chỉ sang hồ sơ khách hàng.
>
> Đây là chỗ vòng nghiệm thu hay dừng nhất: lập một khách hàng nhanh với mỗi tên
> và địa chỉ thì tới bước gửi duyệt mới biết. Ba trường ấy đều in ra tờ CSBH, nên
> chúng bắt buộc chứ không phải tuỳ chọn.
>
> **Nâng cấp một bản chạy thử đã có dữ liệu**: khách hàng lập trước 27/08 chưa có
> số điện thoại, và **hồ sơ MỚI của họ chưa gửi duyệt được** cho tới khi ai đó bổ
> sung. Hồ sơ đã gửi duyệt từ trước không bị ảnh hưởng — chúng đã đóng băng dữ
> liệu khách hàng tại thời điểm gửi.

### Nạp danh mục mẫu — **tuỳ chọn** `sửa 30/08`

```sh
./csbh nap-danh-muc
```

> **Ba văn bản mẫu đi CÙNG hệ thống, không cần chạy lệnh nào** `sửa 30/08`.
> Service `document` nạp chúng ở lượt khởi động đầu tiên, từ ba file `.docx` nằm
> sẵn trong ảnh (`templates/default/`). Lệnh này vì thế **thôi là bước cài đặt
> bắt buộc** — nó chỉ còn nạp DANH MỤC: nhóm, sản phẩm, giá, quy định chiết khấu.
>
> Đây là lượt đảo thứ hai của cùng một câu, nên ghi rõ cả ba mốc: `28/08` bỏ mẫu
> mặc định (*"hệ thống không bao giờ tự tạo văn bản mẫu"*) và biến lệnh này thành
> bước bắt buộc; `29/08` bỏ việc gửi duyệt kèm mẫu, nên thiếu mẫu chỉ chặn ở B8;
> `30/08` mẫu mặc định quay lại — nhưng nó **NẠP FILE** bàn giao chứ không **DỰNG**
> thân mẫu bằng mã, và **không mọc lại** sau khi Quản trị vô hiệu hoá nó.

| Nạp gì | Bao nhiêu |
| --- | --- |
| Nhóm sản phẩm | 3 |
| Sản phẩm kèm giá bán Công ty | 9 |
| Quy định chiết khấu | 3 |
| Văn bản mẫu | **không nạp** `sửa 30/08` — đã có sẵn từ lượt khởi động |

Ba quy định cố tình bày ra **luật khó nhất** của màn hình ấy: dòng cụ thể hơn
thắng. Khách loại 1 mua sữa bột lấy ngưỡng 18%; khách loại 2 và 3 mua đúng sản
phẩm ấy lấy 15%.

Ba điều kiện: cần tài khoản Quản trị **đã đổi mật khẩu lần đầu**; **từ chối nếu
danh mục đã có sản phẩm**; và nó **không tạo tài khoản nào** — đó là ranh giới
khiến nó được phép chạy ở `production` trong khi các script seed khác thì không.

> **Đây là SỐ MINH HOẠ.** Trước khi hệ đi vào dùng thật, sửa hoặc vô hiệu hoá
> chúng. Một bảng giá minh hoạ để nguyên sẽ thành bảng giá công ty, và không có
> gì trên màn hình nói ra điều đó.

### Về văn bản mẫu `sửa 30/08`

Hệ thống vừa cài xong đã có **bốn mẫu** — mỗi loại một cái, riêng rút gọn có hai khổ giấy `sửa 25/11`:

| Thẻ trên màn hình Quản trị | Tên mẫu | File nguồn trong ảnh |
| --- | --- | --- |
| Hồ sơ mẫu đầy đủ | `Hồ sơ mẫu đầy đủ (bản mặc định 25/11/2026)` | `templates/default/ho-so-day-du.docx` |
| Hồ sơ mẫu rút gọn | `Hồ sơ mẫu rút gọn (bản mặc định 25/11/2026)` | `templates/default/ho-so-rut-gon.docx` |
| Hồ sơ mẫu rút gọn | `Hồ sơ mẫu rút gọn A4 dọc (bản mặc định 25/11/2026)` | `templates/default/ho-so-rut-gon-a4-doc.docx` |
| Mẫu hợp đồng | `Hợp đồng (bản mặc định)` | `templates/default/hop-dong.docx` |

> **Đổi tên 15/11/2026** (`0300`): hai mẫu hồ sơ mang thêm *11/2026* vì nội dung đổi. Migration `0140` vô hiệu
> hoá đúng hai dòng tên cũ do hệ thống nạp; `document` nạp hai bản tên mới ở lượt khởi động kế tiếp.

> **Đổi tên 25/11/2026** (`0319`): ba mẫu hồ sơ mang *25/11/2026* vì mọi chữ về 12pt (trừ tiêu đề). Migration `0144`
> vô hiệu hoá các bản *11/2026* do hệ thống nạp; mẫu Quản trị tự tải giữ nguyên.

Chúng nạp **một lần duy nhất**, ở lượt khởi động đầu tiên nào thấy chưa có mẫu
mang đúng tên ấy. Vô hiệu hoá một mẫu mặc định thì nó **nằm im** — lượt khởi
động sau không dựng lại. Muốn nó về thì bấm *Dùng lại* trên màn hình Quản trị.

Bốn file trong `mau-van-ban/` là **điểm khởi đầu** để Quản trị tải lên rồi sửa
câu chữ trong Word.

**Tên mẫu không được trùng** `mới 28/08`, tính cả mẫu đã vô hiệu hoá. Ô chọn chỉ
hiện đúng một cột — cái tên — nên hai mẫu trùng tên là hai dòng người chọn không
phân biệt được. Hệ quả khi sửa một mẫu: tải bản mới lên phải đặt **tên khác**,
rồi vô hiệu hoá bản cũ; tên cũ không dùng lại được.

### Nâng cấp lên bản ĐĂNG KÝ KINH DOANH `mới 04/12`

Sáu migration: `0146` (thêm loại chủ tệp `DKKD`), `0147` (bảng đăng ký kinh doanh + ảnh; **mỗi khách hàng hiện có thành
MỘT đăng ký kinh doanh riêng**, không gộp gì; giấy *Giấy đăng ký kinh doanh* trong hồ sơ pháp lý chuyển thành ảnh của
đăng ký kinh doanh, cùng tệp trên kho), `0148` (gỡ sáu cột pháp nhân khỏi bảng khách hàng), `0149` (dòng báo cáo đã có
mang tên hiển thị), `0150` (thêm loại chủ tệp `TAM` — ảnh vừa tải lên chưa lưu), `0151` (chỉ mục tìm khách mang lại
Tỉnh/Thành phố). Đi bằng `./csbh cap-nhat`.

**`0147` DỪNG nếu hai khách hàng trùng mã số thuế SAU KHI bỏ dấu cách, dấu chấm, gạch nối** (ví dụ `0108 456 721` và
`0108456721`) — mã số thuế duy nhất ở cấp đăng ký kinh doanh, và hệ thống không gộp hộ hai khách. Câu lỗi in từng nhóm
`mst (mã khách, …)`, khách đã xoá có ghi *— đã xoá*. Kiểm TRƯỚC khi nâng cấp, trên bản đang chạy (chỉ đọc):

```sh
sudo csbh psql -c "SELECT regexp_replace(id_number, '\D', '', 'g') AS mst, string_agg(code, ', ') FROM cus.customer
  WHERE regexp_replace(coalesce(id_number, ''), '\D', '', 'g') <> '' GROUP BY 1 HAVING count(*) > 1;"
```

| | |
| --- | --- |
| Rỗng | Nâng cấp được |
| Có dòng | Sửa mã số thuế của một khách trong mỗi nhóm (gõ nhầm), rồi chạy lại `sudo csbh cap-nhat` |
| Lỡ chạy rồi, `cap-nhat` báo *Migration hỏng* | Dữ liệu khách hàng chưa đổi (`0147` chạy trong một transaction), hệ vẫn chạy bản cũ — nhưng `0146` (tệp riêng) đã áp, nên **`lui-lai` từ chối** và chạy lại `cap-nhat` chỉ báo *"đang là bản mới nhất"* (ảnh mới đã trên máy). Làm đúng như `cap-nhat` in ra, càng sớm càng tốt (dữ liệu ghi sau bản sao lưu sẽ mất): `sudo csbh phuc-hoi <bản sao lưu cap-nhat vừa tạo>` → `sudo csbh lui-lai` → sửa mã số thuế trên màn hình → `sudo csbh cap-nhat` |

| Điều xảy ra | Ai làm gì sau đó |
| --- | --- |
| Mỗi khách một đăng ký kinh doanh; chưa khách nào **dùng chung** | Khi hai khách cũ thật ra là hai điểm bán của cùng một hộ kinh doanh (trước đây phải khai hai mã số thuế khác nhau), Trình dược viên dùng **Đổi đăng ký kinh doanh** để gắn khách thứ hai vào đăng ký của khách thứ nhất |
| Tên khách hàng ở mọi màn hình, thư, file Excel thành **tên hiển thị** *Tên HKD/Công ty (Người phụ trách - Tên cơ sở y tế)* | Báo trước người dùng — tiêu đề thư đổi theo. Tờ CSBH và hợp đồng **không đổi** |
| Hộp *Lập khách hàng* hỏi **mã số thuế trước** | Hướng dẫn sử dụng §5 |
| Hồ sơ pháp lý còn ba loại; giấy ĐKKD cũ nằm ở phần ảnh của khối *Đăng ký kinh doanh* | Không ai làm gì |
| **`lui-lai` không dùng được** (đã có migration mới) | Muốn quay lại thì phục hồi bản sao lưu `cap-nhat` tạo ngay trước khi nâng cấp |

Ca kiểm `tests/db/nang-cap-dkkd.test.ts` dựng CSDL ở lược đồ `0145`, nạp dữ liệu (khách đang hợp tác/đã xoá, MST có/rỗng,
hồ sơ pháp lý đủ bốn loại, hồ sơ có ảnh chụp), chạy migration và đòi bảng kê mọi bảng ngoài phạm vi khớp; cộng ca DỪNG.

---

### Nâng cấp lên bản GỘP KHOẢNG TRẮNG TRONG MÃ `mới 26/11`

Migration `0145` dọn mã khách hàng và mã hồ sơ đã lưu: mọi dãy khoảng trắng giữa mã (dấu cách đôi, NBSP chép
từ Excel, tab) thành một dấu cách. **DỪNG nếu dọn xong hai mã thành trùng nhau** và in ra từng nhóm — hệ thống
không chọn hộ mã nào giữ. Cách gỡ: sửa mã của một khách/hồ sơ trong mỗi nhóm, rồi chạy lại `./csbh cap-nhat`.
Kiểm trước khi nâng cấp (chỉ đọc):

```bash
sudo csbh psql -c "SELECT 'khach' AS bang, code FROM cus.customer WHERE code ~ '\s\s|[\t ]' UNION ALL SELECT 'ho_so', code FROM pol.policy WHERE code ~ '\s\s|[\t ]';"
```

Mã đã in trên tờ CSBH đã gửi duyệt (ảnh chụp) không đổi.

---

### Nâng cấp lên bản THÔNG TIN GIAO HÀNG CÓ DUYỆT `mới 15/11`

Bốn migration chưa có trên máy chạy `1.5.1`: `0137` (bộ lọc tỉnh), `0138` (hai ô khách hàng mới), `0139`
(thông tin giao hàng), `0140` (thay hai mẫu CSBH mặc định). Đi bằng `./csbh cap-nhat` như mọi bản. **Không
có bước dừng** — không migration nào chặn trên dữ liệu cũ.

| Điều xảy ra | Ai làm gì sau đó |
| --- | --- |
| **Mọi địa chỉ giao hàng nhập theo cách cũ bị XOÁ** (chưa từng qua duyệt, không có người nhận) | Trình dược viên khai lại từng thông tin giao hàng ở trang khách hàng và gửi duyệt. Báo trước cho họ |
| Hồ sơ CSBH **đã gửi duyệt** giữ nguyên nơi nhận hàng lúc gửi | Không ai làm gì. Hồ sơ gửi SAU nâng cấp mà khách chưa có thông tin giao hàng đã duyệt thì dòng *Thông tin giao hàng* trên tờ CSBH để trống |
| Khách hàng cũ chưa có *Tên cơ sở y tế* và *Tên người phụ trách* | Trình dược viên điền ở lần sửa kế tiếp; **hồ sơ CSBH của khách ấy không gửi duyệt được** tới khi điền |
| Hai mẫu CSBH mặc định đổi tên (thêm *11/2026*), hai bản tên cũ bị vô hiệu hoá | Không ai làm gì — `document` nạp bản mới khi khởi động. Mẫu Quản trị tự tải lên giữ nguyên, nhưng **không** có dòng *Thông tin giao hàng*: muốn thì tải mẫu mặc định mới về sửa |
| **`lui-lai` không dùng được** sau bản này (đã có migration mới) | Muốn quay lại thì phục hồi bản sao lưu mà `cap-nhat` tạo ngay trước khi nâng cấp |

Ca kiểm `tests/db/nang-cap-giao-hang.test.ts` dựng CSDL ở đúng lược đồ `1.5.1`, nạp dữ liệu, chạy migration và
đòi bảng kê (số dòng + md5 mọi bảng) chỉ đổi ở đúng năm bảng trên.

---

### Nâng cấp lên bản MỘT HỒ SƠ ĐANG XỬ LÝ MỖI KHÁCH HÀNG `mới 26/09`

**Bước migration `0119` DỪNG LẠI nếu còn khách hàng đang có nhiều hơn một hồ sơ
chưa duyệt xong** — ở một trong sáu trạng thái *Nháp*, *Yêu cầu chỉnh sửa*, *Chờ
TBP duyệt*, *Chờ KT duyệt L1*, *Sale Admin đang xử lý*, *Chờ KT duyệt L2*. Mở rộng
luật của mục *Một bản Nháp mỗi khách hàng* bên dưới, và dừng theo cùng một kiểu:
in danh sách, không tự chọn hộ.

Kiểm TRƯỚC khi nâng cấp, trên bản đang chạy:

```sh
./csbh psql -c "SELECT c.code, c.name, string_agg(p.code || ' (' || p.status || ')', ', ')
  FROM pol.policy p JOIN cus.customer c ON c.id = p.customer_id
  WHERE p.status::text IN ('NHAP','YEU_CAU_CHINH_SUA','CHO_TBP_DUYET','CHO_KT_L1','SA_DANG_XU_LY','CHO_KT_L2')
  GROUP BY c.code, c.name HAVING count(*) > 1;"
```

| | |
| --- | --- |
| Rỗng | Nâng cấp được |
| Có dòng | Mỗi khách giữ đúng một hồ sơ đang xử lý: TDV phụ trách xoá bản Nháp/bản bị trả về thừa, hoặc cho một bản đi hết luồng duyệt |
| Lỡ chạy rồi | Không mất gì — migration chạy trong một transaction. Dọn xong thì chạy lại `./csbh cap-nhat` |

---

### Nâng cấp lên bản CHỌN TỈNH/THÀNH TỪ DANH SÁCH `mới 13/09`

**Không chặn nâng cấp, không có migration nào.** Ô *Tỉnh/Thành phố* của khách hàng
đổi từ ô gõ tự do thành **ô chọn 63 đơn vị**; cột trong CSDL vẫn là chữ, và không
có bước quy đổi dữ liệu cũ nào.

Việc tay phát sinh, và nó lộ ra dần chứ không lộ ra một lượt:

| | |
| --- | --- |
| Vì sao có | Tới `13/09` ô ấy là chữ tự do, nên cùng một thành phố nằm trong dữ liệu dưới nhiều lối viết — `Hà Nội` · `TP Hồ Chí Minh` · `Thành phố Hà Nội`. Không bộ lọc nào, không báo cáo nào gom chúng lại được, mà chuỗi ấy đi thẳng ra dòng địa chỉ trên bản CSBH hai bên ký |
| Phần mềm làm gì | Khách hàng đang giữ một tên ngoài danh sách thì ô chọn **vẫn bày tên ấy ra**, ở dạng không chọn lại được — dữ liệu cũ không bao giờ hiện thành ô trống |
| Phải làm | **Lượt sửa tiếp theo của khách hàng đó bị chặn** tới khi người dùng chọn lại một tên trong danh sách. Câu lỗi nói rõ ô nào |
| Vì sao chấp nhận cái giá ấy | Cho qua thì một lượt Lưu bất kỳ — kể cả lượt chỉ sửa số điện thoại — sẽ **âm thầm ghi đè địa chỉ pháp nhân**. Một câu lỗi đọc được thì hơn |

Lối viết chốt là lối **NGẮN**: `Hà Nội`, `Hồ Chí Minh`, `Cần Thơ` — không tiền tố
*Tỉnh* hay *Thành phố*.

---

### Nâng cấp lên bản MỘT BẢN NHÁP MỖI KHÁCH HÀNG `mới 10/09`

**Bước migration của bản này DỪNG LẠI nếu còn khách hàng đang có nhiều hơn một
bản Nháp.** Cùng lẽ với mục ngay dưới: hệ thống không chọn được giữ bản nào — chỉ
Trình dược viên đang soạn mới biết — nên nó in ra danh sách rồi dừng.

```
ERROR: Còn khách hàng có NHIỀU HƠN MỘT bản Nháp, không tạo được ràng buộc duy nhất.
Trình dược viên phụ trách phải xoá bớt, giữ lại đúng một bản, rồi chạy lại:
  KH-0001 — Nhà thuốc Minh Châu: CSBH-2026-000001, CSBH-2026-000075
```

| | |
| --- | --- |
| Vì sao có | Tới `10/09` phần mềm không giới hạn số bản Nháp trên một khách hàng |
| Phải làm | Với mỗi khách trong danh sách: mở từng hồ sơ, **giữ lại đúng một bản**, xoá những bản còn lại. Bản Nháp xoá đi biến mất hẳn, không để lại vết |
| Ai làm được | **Trình dược viên phụ trách** khách hàng đó — chỉ họ xoá được hồ sơ của mình |
| Làm ở đâu | Trên giao diện, trước khi nâng cấp — bản đang chạy vẫn cho xoá bình thường |
| Chạy lại | `docker compose … up -d` lần nữa |

> Muốn **giữ** cả hai bản thì cách hợp lệ là **gửi duyệt** một bản: hồ sơ rời khỏi
> *Nháp* là ràng buộc thôi tính tới nó.

---

### Nâng cấp lên bản CẤM TRÙNG MÃ SỐ THUẾ `mới 05/09`

**Bước migration của bản này DỪNG LẠI nếu dữ liệu đang có còn hai khách hàng
trùng mã số thuế.** Nó không tự sửa gì — hệ thống không chọn được giữ bản nào,
đó là quyết định nghiệp vụ — mà in ra đúng danh sách phải xử lý:

```
ERROR: Còn khách hàng TRÙNG mã số thuế, không tạo được ràng buộc duy nhất.
Sửa hoặc ngừng hợp tác bớt những khách sau rồi chạy lại:
  0101234567 (KH-0012, KH-0031)
```

| | |
| --- | --- |
| Vì sao có | Tới `29/08` phần mềm **cho phép** trùng có chủ ý, để một chủ hộ khai nhiều điểm bán. Đường ấy nay là **nhiều địa chỉ giao hàng trên một khách hàng** |
| Phải làm | Với mỗi nhóm trùng: giữ MỘT khách hàng, chuyển địa chỉ của những bản kia thành *địa chỉ giao hàng* của bản giữ lại, rồi **Ngừng hợp tác** những bản thừa |
| Làm ở đâu | Trên giao diện, trước khi nâng cấp — bản đang chạy vẫn cho sửa bình thường |
| Chạy lại | `docker compose … up -d` lần nữa; migration đã áp dụng dở không để lại trạng thái lỡ dở, nó chạy trong một transaction |

> **Khách đã ngừng hợp tác KHÔNG tính là trùng** — chốt chặn chỉ nhìn khách đang
> hợp tác. Nên "ngừng hợp tác bản thừa" là cách xử lý hợp lệ và đủ.

Hai việc tay nữa, nhỏ hơn, và **không chặn nâng cấp**:

- **Ô *Tỉnh/Thành phố* có thể trống** ở khách hàng cũ. Phần mềm tách địa chỉ cũ
  ra hai ô khi đoạn cuối mở đầu bằng *Thành phố*, *Tỉnh* hay *TP*; không khớp thì
  cả chuỗi vào ô *Số nhà, Phường xã* và ô tỉnh/thành để trống. Ô ấy bắt buộc, nên
  lượt sửa tiếp theo của khách hàng đó là lượt lấp chỗ trống.
- **Khách hàng cũ chưa khai mã số thuế thì vẫn trống.** Chốt bắt buộc chỉ áp cho
  lượt lập mới; biểu mẫu khai ô ấy bắt buộc nên bất kỳ lượt sửa nào cũng lấp nốt.

---

### Nâng cấp lên bản có tên Công ty mới `mới 29/08`

Tên pháp nhân đổi thành **Công ty TNHH Dược phẩm Nutricare**. Với một hệ **vừa
cài**, không phải làm gì: `nap-danh-muc` nạp bốn file đã mang tên mới.

Với hệ **đang chạy** thì có một việc tay, và bỏ qua nó là bản in vẫn ra tên cũ:

| | |
| --- | --- |
| Vì sao | Mẫu nằm trong CSDL và trên kho lưu trữ từ lượt tải lên đầu tiên. Nâng cấp ảnh **không** đụng tới chúng — và không được đụng, vì mẫu đã đóng băng vào những hồ sơ đã ký |
| Phải làm | Quản trị tải bốn file trong `mau-van-ban/` lên lại, rồi **vô hiệu hoá** bản cũ |
| Bẫy | **Tên mẫu không được trùng**, kể cả với bản đã vô hiệu. Bản mới phải mang tên khác — ví dụ thêm hậu tố `(2026)` |

> **Hồ sơ đã duyệt vẫn in tên cũ, và đó là đúng.** Chúng gắn với mẫu có hiệu lực
> lúc chúng được ký. Không có đường nào sửa ngược một tờ đã ký, và cũng không nên
> có — sửa được nghĩa là nội dung tờ giấy người ta đã ký thay đổi sau lưng họ.
>
> Địa chỉ và mã số thuế **không đổi** trong lượt này.

---

### Nâng cấp lên bản có NGÀY ÁP DỤNG THEO TỪNG SẢN PHẨM `mới 07/09`

Ngày áp dụng chuyển từ **hồ sơ** xuống **từng dòng sản phẩm**. Migration
`0116` làm phần lớn việc, và nó **an toàn với dữ liệu đang có**: mọi dòng của
mọi hồ sơ nhận đúng ngày áp dụng mà hồ sơ ấy đang mang — trước lượt này ngày của
hồ sơ ĐÃ LÀ ngày dùng để chụp giá cho mọi dòng, nên đây là chép xuống chứ không
phải đoán.

Ba việc còn lại phải biết:

| | |
| --- | --- |
| **Ba mẫu mặc định tự nạp lại** | Migration **xoá ba dòng mẫu mặc định** (`Hồ sơ mẫu đầy đủ (bản mặc định)`, `… rút gọn …`, `Hợp đồng (bản mặc định)`) để bộ nạp dựng lại từ ba tệp mới lúc `document` khởi động. Không phải làm gì bằng tay — nhưng **phải để `document` khởi động xong** trước khi ai đó in bản mềm |
| **Mẫu do người dùng tải lên KHÔNG tự đổi** | Mẫu nào còn ô `{{ho_so.ngay_ap_dung}}` sẽ in ra **ô rỗng** — nguồn ấy đã gỡ. Bản in không hỏng, không lộ `{{...}}`, chỉ là dòng *Thời gian áp dụng* trống. Chữa bằng cách tải lên một bản mẫu đã bỏ dòng ấy, rồi vô hiệu bản cũ (cùng cách làm với lượt đổi tên Công ty ở trên, kể cả bẫy trùng tên) |
| **Bộ lọc báo cáo đổi nghĩa** | *"CSBH áp dụng từ … đến …"* ở màn hình Thống kê giờ so với **ngày áp dụng sớm nhất trong các dòng** của hồ sơ. Cột cùng nghĩa trên bảng danh sách hồ sơ đổi nhãn thành *Áp dụng từ* |

> **Đường `PATCH /policies/:id` đã gỡ.** Nó chỉ đổi được ngày áp dụng của hồ sơ,
> và trường ấy không còn. Tích hợp nào đang gọi nó sẽ nhận `404`; đường thay thế
> là `PATCH /policies/:id/lines/:lineId` với trường `ngayApDung`.

> **`mode` khi lập phiên bản mới đổi giá trị.** `SUPPLEMENT` và `AMEND` gộp
> thành **`NEW_VERSION`**, và hai mã lỗi `SUPPLEMENT_REQUIRED`/`AMEND_REQUIRED`
> gộp thành `NEW_VERSION_REQUIRED`. Cả hai giá trị cũ chưa bao giờ dẫn tới hai
> hành vi khác nhau ở máy chủ.

---

## 6. Nghiệm thu trước khi giao cho người dùng

```sh
./csbh trang-thai
./csbh psql -c "SELECT archived_count, failed_count FROM pg_stat_archiver"
./csbh dien-tap
```

- [ ] Mở `https://<tên miền>` — có ổ khoá, chứng chỉ hợp lệ
- [ ] Đăng nhập bằng tài khoản quản trị; đổi mật khẩu ở màn hình bắt buộc
      — *(menu của vai trò này **không có mục Hồ sơ CSBH** `sửa 27/08`: họ đứng
      ngoài luồng duyệt nên không hồ sơ nào thuộc phạm vi của họ. Mục **Khách
      hàng** thì vẫn còn, vì đây là chỗ đổi TDV phụ trách.)*
- [ ] Tạo một tài khoản thật, **nhận được thư mời**, kích hoạt được
- [ ] *(Nếu bật Google)* Đăng xuất, bấm **Đăng nhập bằng Google**, chọn tài khoản
      Workspace trùng email vừa tạo — vào thẳng trang Tổng quan
- [ ] Lập một khách hàng **có đủ mã số thuế, chức danh người đại diện và số điện
      thoại** — thiếu một trường thì bước dưới dừng ở lượt gửi duyệt `sửa 27/08`
- [ ] Chạy **hết một vòng mười bước** bằng tài khoản thật: TDV lập hồ sơ → gửi
      duyệt → TBP ký → Kế toán nhận L1 → Sale Admin bàn giao → Kế toán nhận L2
- [ ] Xuất một hợp đồng và mở file ra xem
- [ ] `./csbh sao-luu` chạy xong và bản mới hiện trong `pgbackup` **và**
      `CSBH_BACKUP_MIRROR` — cam kết mất tối đa một chu kỳ sao lưu (`0250`) chỉ đúng
      khi lượt sao lưu thật sự chạy
- [ ] `dien-tap` chạy xong — đo thời gian thật, đừng ước lượng

---

## 7. Lịch tự động và tác tử `sửa 08/11`

Bộ cài ghi `/etc/cron.d/csbh` (sao lưu CSDL và kho tệp theo lịch đặt trên trang *Vận hành* — cron
hỏi mỗi 15 phút; diễn tập phục hồi ngày 8 hằng tháng) và `/etc/systemd/system/csbh-tac-tu.service`
(tác tử vận hành, `0254`) với đường tuyệt đối, rồi bật tác tử. Log cron ở `<workspace>/logs/cron/`.
Chạy lại bộ cài là ghi lại cả hai.

> **Không có cron là bỏ mất một nửa cam kết phục hồi.** Một cam kết RPO phụ thuộc vào việc ai đó nhớ
> gõ lệnh là một cam kết không có thật — nên từ `0270` bước này không còn là việc tay.

---

## 8. Nâng cấp

```sh
./csbh cap-nhat      # lùi: ./csbh lui-lai
```

Hỏi registry (không kéo) → sao lưu → giữ ảnh cũ làm đường lùi → kéo → migration →
dựng lại; mỗi bước in `▶` lúc chạy, `✔` lúc xong. Chi tiết ở `05-VAN-HANH.md` §5.

> **Máy cài TRƯỚC `0270` (còn dòng `CSBH_TAG` trong `.env`)** `mới 08/11`. Lần chuyển
> sang mô hình `-latest`: chép `deploy/compose.prod.yml` và tệp `csbh` mới sang máy,
> xoá dòng `CSBH_TAG` khỏi `.env`, rồi `./csbh cap-nhat`. Các đoạn dưới đây nhắc
> `nang-cap <thẻ>` là ghi chép cho máy chạy bản cũ hơn — lệnh ấy đã thay bằng `cap-nhat`.

> **Từ `1.8.0` lên `1.8.1`** `mới 07/12`. **Thư gom MỘT luồng mỗi khách hàng** (`0332`, gói `P383`): mọi phiên bản
> CSBH của khách chung một luồng, tiêu đề `[CSBH] <mã khách> — <tên hiển thị>` không mang mã hồ sơ (mã hồ sơ ở dòng đầu
> thân thư); thư thông tin giao hàng của khách một luồng riêng, tiêu đề cố định. **Không migration nào**, không tệp nào
> của bộ cài đổi: **`sudo csbh cap-nhat`** (`lui-lai` dùng được). Máy còn ở `1.7.2` thì `cap-nhat` đi thẳng lên `1.8.1` —
> đọc ghi chú `1.8.0` ngay dưới (câu kiểm mã số thuế trùng TRƯỚC khi nâng).
>
> - Báo trước người dùng: thư đầu tiên sau nâng cấp mở **luồng mới** cho từng khách — luồng theo hồ sơ của bản cũ không
>   nối tiếp (một lần). Từ đó mỗi khách một luồng; khách đổi tên giữa chừng thì luồng giữ tiêu đề cũ.
> - Kiểm sau khi xong: `csbh phien-ban` ra `1.8.1`; thư kế tiếp của một khách mang tiêu đề `[CSBH] <mã khách> — …`.

> **Từ `1.7.2` lên `1.8.0`** `mới 04/12`. Bản này gói `P372`–`P381`: **đăng ký kinh doanh** tách khỏi khách hàng —
> nhiều điểm bán dùng chung một đăng ký kinh doanh, mã số thuế duy nhất ở đăng ký kinh doanh, tên hiển thị *Tên HKD/Công
> ty (Người phụ trách - Tên cơ sở y tế)* ở mọi màn hình, thư và file Excel; ảnh giấy đăng ký kinh doanh thêm/gỡ trong hộp
> Sửa (tải lên ngay, bấm Lưu mới gắn); tìm khách theo Tỉnh/Thành phố trở lại; hướng dẫn ĐKKD cho cả sáu vai trò. **Sáu
> migration** (`0146`–`0151`), không tệp nào của bộ cài đổi: **`sudo csbh cap-nhat`**.
>
> - **`0147` DỪNG nếu hai khách trùng mã số thuế sau khi bỏ dấu cách, dấu chấm, gạch nối.** Chạy câu kiểm ở mục *Nâng cấp
>   lên bản ĐĂNG KÝ KINH DOANH* (§5) TRƯỚC — phải ra 0 dòng. Câu ấy bỏ mọi ký tự không phải chữ số, rộng hơn phép chuẩn
>   hoá của `0147`, nên 0 dòng là chắc chắn không dừng.
> - **Lỡ dừng**: khác các bản trước, `lui-lai` KHÔNG dùng được ngay (`0146` đã áp) — làm theo dòng *Lỡ chạy rồi* của mục
>   ấy: `phuc-hoi` bản sao lưu vừa tạo → `lui-lai` → sửa → `cap-nhat`.
> - Qua được `0147` thì không lùi được nữa (đã có migration mới): muốn quay lại là phục hồi bản sao lưu.
> - Báo trước người dùng: tên khách trên màn hình và tiêu đề thư đổi thành tên hiển thị; hộp *Lập khách hàng* hỏi mã số
>   thuế trước. Tờ CSBH và hợp đồng không đổi.
> - Kiểm sau khi xong: `csbh phien-ban` ra `1.8.0`; số đăng ký kinh doanh bằng số khách hàng
>   (`sudo csbh psql -c "SELECT (SELECT count(*) FROM cus.customer), (SELECT count(*) FROM cus.dang_ky_kinh_doanh);"`);
>   mở một khách hàng thấy khối *Đăng ký kinh doanh*.
> - Diễn tập trên bản sao `1.7.2` (P375, tới `0149`): migrate 12 giây, 41 khách → 41 đăng ký kinh doanh, bảng kê mọi
>   bảng ngoài phạm vi khớp. `0150` (`ADD VALUE`) và `0151` (dựng lại một chỉ mục) có ở hai ca nâng cấp của bộ kiểm.

> **Từ `1.7.1` lên `1.7.2`** `mới 26/11`. Mã khách hàng và mã hồ sơ gộp khoảng trắng thừa lúc lưu (hai dấu cách liền
> nhau, NBSP chép từ Excel) — trước đó mã như vậy không gõ lại khớp được ở hộp *Xoá vĩnh viễn*. **Một migration**
> (`0145`, dọn các mã đã lưu), không tệp nào của bộ cài đổi: **`sudo csbh cap-nhat`**.
>
> - **`0145` DỪNG nếu dọn xong hai mã thành trùng nhau.** Kiểm TRƯỚC bằng lệnh ở mục *Nâng cấp lên bản GỘP KHOẢNG TRẮNG
>   TRONG MÃ* (§5); mã nào ra mà gộp xong trùng một mã khác thì sửa trước. Lỡ dừng: `sudo csbh lui-lai` → sửa →
>   `sudo csbh cap-nhat` (như ghi chú `1.7.0`).
> - Kiểm sau khi xong: `csbh phien-ban` ra `1.7.2`; khách `BN 99 - ( test )` xoá vĩnh viễn được bằng đúng mã nhìn thấy.

> **Từ `1.7.0` lên `1.7.1`** `mới 25/11`. Ba mẫu CSBH: mọi chữ 12pt (trừ tiêu đề), cột số không vỡ khi nhiều khoản
> CPBH, khối chữ ký không tách trang. **Một migration** (`0144`, chỉ vô hiệu hoá các mẫu mặc định tên *11/2026*), không
> tệp nào của bộ cài đổi: **`sudo csbh cap-nhat`**. `csbh lui-lai` thôi dùng được một mình (đã có migration mới). Máy còn
> ở `1.6.0` lên thẳng `1.7.1` được — làm theo mục ngay dưới. Kiểm: `csbh phien-ban` ra `1.7.1`, ô chọn mẫu có ba mẫu tên
> *25/11/2026* và không còn *11/2026*.

> **Từ `1.6.0` lên `1.7.0`** `mới 25/11`. Bản này gói `P353`–`P366`: nhập giá theo phần trăm giá bán Công ty; thư của một
> CSBH gom một luồng; xoá được hồ sơ *Quá hạn duyệt*, ô *Xem tất cả* ở danh sách hồ sơ và khách hàng; khôi phục
> khách hàng đã xoá; Quản trị xem toàn bộ và *Xoá vĩnh viễn* dữ liệu thử; mẫu rút gọn A4 dọc (tự nạp). **Có ba
> migration** (`0141`–`0143`), không tệp nào của bộ cài đổi: chỉ cần **`sudo csbh cap-nhat`**. Không xoá dữ liệu nào.
>
> - **`0141` DỪNG nếu còn hai khách trùng mã số thuế, tính cả khách đã xoá.** Kiểm TRƯỚC, phải ra 0 dòng:
>
>   ```sh
>   sudo csbh psql -c "SELECT id_number, string_agg(code || ' (' || status || ')', ', ') FROM cus.customer WHERE id_number IS NOT NULL GROUP BY id_number HAVING count(*) > 1;"
>   ```
>
>   Có dòng thì sửa mã số thuế của một trong hai khách (khi còn ở bản `1.6.0`, TDV phụ trách sửa trên màn hình) rồi mới nâng.
> - **Lỡ dừng ở `0141`** (hệ vẫn chạy bản cũ, dữ liệu chưa đổi): chạy **`sudo csbh lui-lai`** trước, sửa dữ liệu, rồi
>   `sudo csbh cap-nhat`. Bỏ bước `lui-lai` thì `cap-nhat` báo *"đang là bản mới nhất"* và không làm gì, vì ảnh mới đã
>   nằm trên máy. Cũng **đừng chạy `csbh len`** lúc ấy: nó dựng ảnh mới trên lược đồ cũ.
> - **Sau khi nâng xong, `csbh lui-lai` thôi dùng được một mình**: phải `sudo csbh phuc-hoi <bản sao lưu tạo lúc
>   cap-nhat>` rồi `sudo csbh lui-lai`. Dữ liệu nhập sau lúc nâng sẽ mất.
> - Kiểm sau khi xong: `csbh phien-ban` ra `1.7.0`, chân trang web ghi `1.7.0`, thẻ *Hồ sơ mẫu rút gọn* có mẫu A4 dọc.

> **Từ `1.5.1` lên `1.6.0`** `mới 16/11`. Bản này gói `P342`–`P351`: bộ lọc hồ sơ theo tỉnh/thành phố (chọn
> nhiều, bốn nhóm tiêu chí); hai ô bắt buộc mới của khách hàng (*Tên cơ sở y tế*, *Tên người phụ trách*) và
> dòng *Tên khách hàng* mới trên tờ CSBH; **thông tin giao hàng có duyệt** (TBP rồi Kế toán, thông báo, khối riêng ở
> *Việc của tôi*); xuất Excel hai bước (chọn cột, xem trước toàn bộ, cắt ở 20.000 dòng). **Có bốn migration**
> (`0137`–`0140`) — đọc mục *Nâng cấp lên bản THÔNG TIN GIAO HÀNG CÓ DUYỆT* ở trên TRƯỚC khi chạy: **địa chỉ giao hàng
> cũ bị xoá**, báo Trình dược viên khai lại. Không tệp nào của bộ cài đổi: chỉ cần **`sudo csbh cap-nhat`**. **`csbh
> lui-lai` KHÔNG dùng được** sau bản này — muốn quay lại thì phục hồi bản sao lưu `cap-nhat` tạo ngay trước khi nâng.
> Kiểm sau khi xong: `./csbh phien-ban` ra `1.6.0`, chân trang web ghi `1.6.0`.

> **Từ `1.5.0` lên `1.5.1`** `mới 12/11`. Bản vá nhỏ gói `P338`–`P340`: ô tìm quy định theo mã, nút *Xem*
> chỉ đọc cho người không phải Quản trị, và bấm tên sản phẩm / số QĐCK ở bảng sản phẩm của hồ sơ để xem thông
> tin. **Không có migration**, không tệp nào của bộ cài đổi: chỉ cần **`sudo csbh cap-nhat`**, và `csbh lui-lai`
> vẫn dùng được. Kiểm sau khi xong: `./csbh phien-ban` ra `1.5.1`, chân trang web ghi `1.5.1`.

> **Từ `1.4.x` lên `1.5.0`** `mới 11/11`. Bản này gói `P332`–`P336`: quy định chiết khấu đổi mã được, vô hiệu
> hoá thay xoá và có lịch sử; dòng hồ sơ ghi khoá quy định nên đổi tên không còn là "lệch"; nút ở cột thao
> tác của các bảng đổi sang biểu tượng (chạm vào hiện chú thích); cột Id đậm và hai nhãn địa chỉ đỏ. **Có hai
> migration (`0135`, `0136`)**, không tệp nào của bộ cài đổi, nên máy đang chạy `1.3.1` trở lên chỉ cần
> **`sudo csbh cap-nhat`**. Ba điều cần biết trước khi chạy:
>
> - **Hai migration chỉ THÊM** (cột `id` và `is_active` cho quy định, bảng lịch sử, cột `rule_id_snap` trên dòng
>   hồ sơ) nên không mất dữ liệu; mỗi quy định có sẵn được nạp một dòng lịch sử "Tạo quy định", và dòng hồ sơ cũ
>   được gán khoá theo mã. Nhưng **`csbh lui-lai` từ chối** sau khi chúng chạy (đã có migration mới) — đường
>   lùi duy nhất là phục hồi từ bản sao lưu `-truoc-cap-nhat` mà `cap-nhat` vừa tạo.
> - **Quy định chiết khấu KHÔNG còn nút Xoá, cũng không còn đường xoá ở API** — chỉ *Vô hiệu hoá* / *Mở lại*.
>   Báo trước cho Quản trị.
> - **Có một khoảng ngắn** giữa lúc migration chạy xong và lúc service dựng lại, trong đó `catalog`/`policy`
>   cũ còn chạy trên lược đồ mới (đường quy định chiết khấu và lập hồ sơ có thể báo lỗi). Không mất dữ liệu;
>   nên cập nhật lúc ít người dùng.
>
> Kiểm sau khi xong: `./csbh phien-ban` ra `1.5.0`, chân trang web ghi `1.5.0`, trang *Chiết khấu* có ô lọc
> *Trạng thái* và nút biểu tượng ở mỗi dòng, hộp *Sửa* quy định có ô mã và bảng *Lịch sử thay đổi*.

> **Từ `1.3.2` lên `1.4.0`** `mới 12/11`. Bản này gói `P319`–`P326`: ô chọn có gõ để tìm, quy định
> chiết khấu nhiều loại khách, lọc theo khoảng chiết khấu và bản xem trước khi xuất Excel. **Có hai
> migration (`0133`, `0134`)**. Máy đang chạy `1.3.1` trở lên chỉ cần **`sudo csbh cap-nhat`** — lệnh
> tự sao lưu, kéo ảnh mới, kiểm nghiệm trên chồng riêng rồi mới migration; không phải chép tệp nào.
> Ba điều cần biết trước khi chạy:
>
> - **`0133` không lùi được** (`customer_type` thành `customer_types`, cột cũ bị bỏ). Sau khi nó chạy,
>   `csbh lui-lai` từ chối; đường lùi duy nhất là phục hồi từ bản sao lưu mà `cap-nhat` vừa tạo.
> - **Có một khoảng ngắn** giữa lúc migration chạy xong và lúc service dựng lại, trong đó `catalog` cũ
>   còn chạy trên lược đồ mới nên các đường quy định chiết khấu (và tra ngưỡng khi thêm dòng vào hồ sơ)
>   báo lỗi. Không mất dữ liệu; nên cập nhật lúc ít người dùng.
> - **Quy định đã có tự chuyển**: loại khách cũ thành tập một phần tử, "mọi loại" giữ nguyên. Không cần
>   làm gì với dữ liệu.
>
> Kiểm sau khi xong: `./csbh phien-ban` ra `1.4.0`, chân trang web ghi `1.4.0`, hộp *Thêm quy định* ở trang
> *Chiết khấu* có ba ô tích loại khách, và nút *Xuất Excel* mở hộp xem trước. Máy đang chạy `1.3.0` trở
> xuống chưa có lệnh `cap-nhat` — làm theo đoạn *"Từ `1.1.0` lên `1.3.0`"* ngay dưới trước, rồi mới lên `1.4.0`.

> **Từ `1.1.0` lên `1.3.0`** `mới 08/11`. Bản này gói `P277`–`P305`: chuyển máy, trang
> *Vận hành*, giao diện mới, bình luận trên hồ sơ, nội dung từng khoản CPBH. **Có chín
> migration (`0124`–`0132`)** — `nang-cap` tự chạy chúng sau lượt sao lưu, không có
> migration nào dừng vì dữ liệu cũ. Nhưng **`nang-cap` chỉ đổi ảnh**, nên phải chép tay từ
> bộ cài `1.3.0` (giữ nguyên `.env` và `secrets/` của máy):
>
> - **`deploy/compose.yml`, `deploy/compose.prod.yml`, `deploy/postgres/postgresql.conf` và
>   tệp `csbh`** — thiếu tệp compose mới thì service thứ 11 **`van-hanh` không chạy** (trang
>   *Vận hành* lỗi), không có tệp log riêng từng service (`0249`), và Postgres vẫn bật WAL.
>   Đọc thêm hai đoạn `0250`, `0251` ngay dưới — cùng một lượt chép.
> - **Thêm `CSBH_LOG_DIR=../logs` vào `.env`** (mẫu ở `.env.mau`); bỏ trống thì compose
>   dùng đúng giá trị ấy.
> - **Cài lại cron** (§7) và **cài tác tử vận hành** (`deploy/systemd/csbh-tac-tu.service`,
>   cách cài ở `05-VAN-HANH.md` §2) — thiếu tác tử thì nút *Sao lưu ngay*, trạng thái
>   container và cỡ ổ trên trang *Vận hành* không có số liệu.
>
> Rồi chạy `./csbh nang-cap 1.3.0`. Kiểm sau khi xong: `./csbh phien-ban` ra `1.3.0`, chân
> trang web ghi `1.3.0`, trang *Vận hành* của Quản trị mở được.

> **Bản có `0251` (lịch sao lưu cấu hình được)** `mới 06/11`. Migration `0124` tạo schema
> `ops` với lịch mặc định (CSDL 01:15, kho tệp 02:00, giữ 7 bản). **Phải cài lại cron**:
> `sudo cp deploy/cron.mau /etc/cron.d/csbh` (rồi sửa đường dẫn như §cron) — tệp cũ gọi
> `sao-luu` lúc 01:15 cố định, gọi `luu-audit` (đã gỡ, sẽ báo lỗi), và không chụp kho tệp.
> Chép cả **tệp `csbh` mới** (`--neu-den-han`). Thư mục `logarchive/audit/` của máy cũ để
> nguyên, không lệnh nào còn ghi vào đó.
>
> **Bản có `0250` (bỏ bản nền + WAL)** `mới 06/11`. Phải chép **`deploy/compose.yml`,
> `deploy/compose.prod.yml`, `deploy/postgres/postgresql.conf` và tệp `csbh` mới** —
> `nang-cap` chỉ đổi ảnh. Tệp compose mới gỡ volume `pgarchive` khỏi Postgres, nên lượt
> `len`/`nang-cap` kế tiếp **dựng lại container Postgres** và nó đọc `archive_mode = off`
> (giá trị này chỉ có hiệu lực sau khởi động lại). Kiểm: `./csbh psql -c 'SHOW archive_mode'`
> phải ra `off`. Sau lượt `sao-luu` mới đầu tiên thành công, xoá tay phần cũ: volume
> `<dự án>_pgarchive`, `pgbackup/base`, `CSBH_BACKUP_MIRROR/base` và `/wal` — `sao-luu` in ra
> đúng các đường dẫn còn sót.
>
> **Từ `1.0.x` lên `1.1.0`** `mới 05/11`. **Không có migration nào**, nên lượt nâng chỉ là
> đổi ảnh: `./csbh nang-cap 1.1.0`. Bản này mang đăng nhập bằng Google, chân trang, che kín
> màn hình khi hết phiên, và các bản sửa sao lưu/phục hồi của `0240` (nằm trong ảnh `ops`).
>
> - **Đăng nhập Google tắt sẵn** — `.env` cũ không có `GOOGLE_CLIENT_ID` thì nút không hiện,
>   không gì hỏng. Muốn bật thì **chép `deploy/compose.prod.yml` và `.env.mau` từ bộ cài
>   `1.1.0`** sang máy (giữ nguyên `.env` và `secrets/` của máy), rồi làm theo mục
>   *Đăng nhập bằng Google* ở §4. `nang-cap` chỉ đổi ảnh, KHÔNG thay tệp compose: tệp cũ
>   không chuyển biến `GOOGLE_*` vào `identity`, nên khai vào `.env` mà không chép tệp mới
>   là bật không lên.
> - Chép luôn **tệp `csbh` mới** — nó có đường vòng khi ảnh MinIO không kéo được (`0235`),
>   và các lệnh `sao-luu-tep` · `phuc-hoi-tep` · `xuat-chuyen-may` · `nhap-chuyen-may` (`0246`).
>   Phần chạy trong ảnh của chúng đi theo ảnh `ops` mới; KHÔNG phải sửa `compose.prod.yml`.
> - Từ `1.0.3`/`1.0.4` thì vẫn theo đoạn ngay dưới: đổi thẻ TRƯỚC rồi mới `nang-cap`.
> - **Ảnh bên ngoài đã GHIM** (`0248`): chép cả `deploy/compose.yml` lẫn `deploy/compose.prod.yml` mới
>   thì Postgres, Redis, RabbitMQ, Gotenberg chạy ĐÚNG bản đã qua bộ kiểm thay vì bản mà thẻ trôi
>   đang trỏ tới hôm cài. Máy cài từ lâu có thể đang chạy một bản 16.x khác của Postgres — lượt
>   `len` đầu tiên sau khi chép sẽ thay container Postgres bằng bản ghim (cùng major 16, dữ liệu
>   giữ nguyên); sao lưu trước như mọi lần nâng.

> **Từ `1.0.3` hoặc `1.0.4` lên bản mới: đổi thẻ TRƯỚC, rồi mới `nang-cap`** `mới 29/09`.
> Bước sao lưu chạy bằng ảnh `ops` của thẻ đang ghi trong `.env`, và ảnh `ops` tới
> `1.0.4` thiếu `pg_archivecleanup` — lượt sao lưu chết ở dòng
> `pg_archivecleanup: not found` và `nang-cap` dừng ngay đó (hệ chưa bị đụng gì).
> Đi vòng bằng cách để chính ảnh MỚI làm lượt sao lưu:
>
> ```sh
> ./csbh phien-ban                                  # ghi lại thẻ cũ để lùi nếu cần
> sed -i 's/^CSBH_TAG=.*/CSBH_TAG=1.0.5/' .env
> ./csbh nang-cap 1.0.5
> ```
>
> Dòng *"Lùi lại: …"* in ra lúc xong sẽ ghi `1.0.5` — thẻ cũ là thẻ bạn vừa ghi lại.
>
> **Hệ đã chạy cron sao lưu hằng đêm cũng dính cùng lỗi**: mỗi đêm `pg_dump` và bản
> nền vẫn ghi xong, nhưng hai bước sau không bao giờ chạy — **WAL lưu trữ không
> được dọn** (thư mục ấy lớn dần), và **bản sao ra `BACKUP_MIRROR_DIR` không bao giờ
> được chép**. Xem `/var/log/csbh-sao-luu.log`. Lên `1.0.5` là đêm sau hai bước ấy
> chạy lại; kiểm `BACKUP_MIRROR_DIR` có bản sao lưu mới.

> **`pull access denied for minio/minio`** `mới 29/09`. Kho `minio/minio` đã biến khỏi
> Docker Hub, kể cả thẻ ghim của ta. Máy chủ đang chạy vẫn giữ ảnh ấy, nên:
>
> - Đang dở một lượt `nang-cap` chết ở lỗi này (thẻ trong `.env` đã đổi, sao lưu đã
>   xong, hệ vẫn chạy bản cũ): chạy **`./csbh len`** — kéo hỏng mà đủ ảnh trên máy thì
>   nó đi tiếp: migration rồi dựng lại.
> - Tệp `csbh` từ bản đóng gói sau `29/09` thì `nang-cap` tự làm đúng thế; thiếu ảnh
>   thật thì nó dừng và trả `CSBH_TAG` về thẻ cũ.
> - Từ bộ cài sau `05/11` (`0247`), `compose.prod.yml` kéo MinIO từ **kho của ta**
>   (`<CSBH_IMAGE>:minio-RELEASE.2024-09-22T00-33-43Z`), nên lỗi này không còn. Máy đang
>   chạy muốn dùng nó thì chép `deploy/compose.prod.yml` mới sang (giữ `.env`).

> **Ảnh bên ngoài ghim bằng THẺ PHIÊN BẢN + DIGEST** `mới 05/11` (`0248`) — Postgres 16.15, Redis
> 7.4.10, RabbitMQ 3.13.7, Gotenberg 8.34.0, Caddy 2.8.4, Node 22.9.0, cloudflared 2026.8.2, cộng
> MinIO nhân bản. Docker kéo theo DIGEST (bỏ qua thẻ), nên mọi máy cài vào bất kỳ ngày nào chạy
> đúng một bản, từng byte. **Nâng một ảnh ngoài là việc có chủ ý**: đổi thẻ + digest ở MỌI chỗ
> dùng nó (ca `ghim-anh.test.ts` đòi mọi chỗ trùng nhau), `make test`, dựng thật, rồi giao bản mới.
> Cái giá: không còn bản vá bảo mật nào tự tới — phải chủ động rà và nâng.

> **Thẻ `-latest` mà không tự đổi bản** `sửa 08/11`. Tới `0269` dòng này viết *"thẻ
> ảnh không bao giờ là `latest`"* — vì một lượt kéo vài tháng sau đổi thứ đang chạy
> mà không ai chủ ý, và không có cách nào nói máy đang chạy bản nào. Cả hai vẫn được
> giữ: CHỈ `cap-nhat` (và lần cài đầu) kéo ảnh, và ảnh tự mang số phiên bản.
>
> **Migration không lùi được.** Lùi ảnh về bản cũ trong khi CSDL đã đi tới lược đồ
> mới là một trạng thái không được kiểm thử. Nâng cấp hỏng ở phần CSDL thì đường
> đúng là **phục hồi từ bản sao lưu ngay trước đó** — chính vì vậy `nang-cap` sao
> lưu trước khi đụng vào bất cứ thứ gì.

---

## 9. Cho người khác xem thử khi chưa có tên miền

```sh
./csbh mo-thu-nghiem      # in ra một địa chỉ công khai dùng ngay được
./csbh dong-thu-nghiem
```

Mở một đường hầm Cloudflare: không cần mở cổng tường lửa, không cần tên miền,
không cần chứng chỉ. **Không phải đường triển khai** — ba điều phải biết trước khi
mở nằm ở [05-VAN-HANH.md](05-VAN-HANH.md), mục *Chạy thử qua Internet*.

---

## 10. Giới hạn của bản này — nói rõ với khách hàng

**Đây là bản một máy.** RPO ≤ một chu kỳ sao lưu (mặc định 24 giờ), RTO ≤ 60 phút; xem
[RPO-RTO.md](../deploy/RPO-RTO.md). Máy chết là hệ thống dừng cho tới khi dựng
lại từ bản sao lưu. Không có máy dự phòng, không có tự chuyển đổi.

**MinIO chạy từ ảnh NHÂN BẢN trong kho của ta** `sửa 05/11`. MinIO ngừng phát hành ảnh
Community từ 10/2025 và xoá hẳn kho `minio/minio` khỏi Docker Hub khoảng 11–14/09/2026,
kể cả thẻ ghim `RELEASE.2024-09-22T00-33-43Z`. Từ `0247` ta giữ đúng ảnh ấy — chép nguyên
từng lớp, chỉ đổi tên — ở `<CSBH_IMAGE>:minio-RELEASE.2024-09-22T00-33-43Z`, nên cài mới
và chuyển máy kéo được như mọi ảnh khác. Cái giá: **bản MinIO đứng yên**, không có bản vá
bảo mật mới nào tới nữa; về lâu dài phải chọn tự dựng từ mã nguồn hoặc chuyển sang một kho
tương thích S3 khác. MinIO là AGPLv3 — mã nguồn đúng bản đang phân phối:
https://github.com/minio/minio/tree/RELEASE.2024-09-22T00-33-43Z

**Không có nghiệp vụ thu hồi.** *Từ chối*, *Đã xoá* và *Quá hạn duyệt* là trạng
thái kết thúc — không ai sửa được, kể cả Quản trị hệ thống. Người dùng thử nên
biết trước, vì trong lúc thử người ta hay bấm nhầm rồi đi tìm nút hoàn tác.

**Mẫu văn bản chỉ bị ép 9 trên 13 mục** của yêu cầu hiển thị. *Thông tin công ty*
do người soạn gõ thẳng vào Word; *CPBH* do người soạn quyết; *trạng thái* và
*thời gian duyệt* còn đang đổi lúc dựng văn bản nên không ép được. Một bảo đảm
9/13 mà tưởng là 13/13 thì tệ hơn hẳn một bảo đảm 9/13 đã biết.

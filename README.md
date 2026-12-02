# pipsandpartners.github.io — trang hợp tác MIB/IB cùng TMGM

Trang tĩnh ba ngôn ngữ (English mặc định, Tiếng Việt, 繁體中文), chạy thẳng trên GitHub Pages, không cần build hay cài gì.

| Trang | Địa chỉ | Nội dung |
|---|---|---|
| Pitch hợp tác | `/` | 16 slide: pháp lý, IB/MIB là gì (sơ đồ dòng tiền), năm dòng thu nhập, tài khoản, ECN Q4, lịch tiền về, KM, ví dụ, so sánh, ưu đãi, liên hệ, quốc gia không hỗ trợ |
| Ưu đãi | `/promotions/` | Mỗi ưu đãi một slide: cách tham gia, điều kiện chính, link và QR chương trình |

## Chạy thử trên máy

```bash
python -m http.server 8765 --bind 127.0.0.1
```

rồi mở http://127.0.0.1:8765 (trang ưu đãi: http://127.0.0.1:8765/promotions/). Mở thẳng `index.html` cũng được, nhưng mở khóa bằng mã cần `http://` hoặc `https://` (Web Crypto không chạy trên `file://` ở một số trình duyệt).

## Test

```bash
node --test "tests/*.test.js"
```

Chỉ cần Node (không cài thêm gì). Máy có thư mục `private/` thì chạy thêm bộ test dùng số KM thật:

```bash
node --test "tests/*.test.js" "private/tests/*.test.js"
```

Bộ công khai (`tests/`) kiểm tra: chức danh và WhatsApp (`bd`), slide IB/MIB là gì (`how`), mã hóa và khóa (`lock`, `lock-build`, `lock-ui`), che mờ bằng mã xem (`peek`), không lộ nội dung đã khóa và không còn file cấu hình của nơi lưu trữ cũ (`leak`), slide Ưu đãi khác (`slide13`), slide Không hỗ trợ (`khong-ho-tro`), trang ưu đãi (`promotions`), hàm tính IB mới và add-on trong `calc.js` (`calc-ib`), QR (`qr`), ngày làm việc (`dates`), form liên hệ (`contact`), link đăng ký (`register`).

## Điều khiển

| Việc | Cách |
|---|---|
| Chuyển slide | Nút "All slides" trên header, hoặc thanh cuộn |
| Đổi ngôn ngữ EN / VI / 中文 | Nút trên header, phím `L`, hoặc `?lang=vi` / `?lang=zh` |
| Đối tượng MIB / IB | Trong danh sách slide (hàng "Audience"), hoặc `?a=ib` |
| Đăng ký | Header: "Register now ▾" chọn **Global** hoặc **Việt Nam**; bìa, slide cuối, footer có 2 nút tương ứng |
| Trình bày | Nút ▶, phím `P`, hoặc `?present`; `→` `←` chuyển, `N` lời thoại, `F` toàn màn hình, `B` màn đen, `Esc` thoát |
| In ra PDF | Ctrl+P (A4 ngang, mỗi section một trang) |

## Khóa bằng mã truy cập

Ba slide **KM (09)**, **Ví dụ (11)**, **So sánh (12)** chỉ hiện khung nhập mã cùng nút liên hệ (WhatsApp, Telegram, email). Nhập đúng mã một lần là mở cả ba, trình duyệt nhớ lại; menu có nút **Khóa lại**. Một số ưu đãi chỉ chia sẻ riêng (vé concert, Premier League…) ở slide 13 và trang ưu đãi cũng chỉ hiện sau khi nhập mã.

Trang là file tĩnh nên nội dung khóa được **mã hóa thật** (AES-256-GCM; mỗi mã là một ô bọc khóa nội dung qua PBKDF2) chứ không chỉ ẩn bằng JavaScript. Số liệu thật nằm trong `private/` (không đẩy lên GitHub); chỉ `locked.js` (đã mã hóa) được đẩy lên.

```bash
node scripts/lock.mjs                       # tạo lại locked.js; tạo mã cho mục chưa có mã
node scripts/lock.mjs --add "Tên đối tác"   # thêm một mã mới
node scripts/lock.mjs --revoke "Tên"        # thu hồi một mã (đổi khóa nội dung; người khác phải nhập lại)
node scripts/lock.mjs --rotate              # đổi khóa nội dung, giữ mọi mã
```

| File | Vai trò |
|---|---|
| `private/locked-source.json` | Số thật và chữ của phần khóa (bậc KM, so sánh sàn, slide KM/Ví dụ/So sánh, ưu đãi riêng). Sửa file này rồi chạy `lock.mjs` |
| `private/codes.json` | Tên đối tác ↔ mã (đổi `name` cho đúng người; mã giữ nguyên khi chạy lại) |
| `private/lock-state.json` | Khóa nội dung hiện tại (đừng làm mất; mất thì chạy `--rotate`, mọi người nhập lại mã) |
| `private/img/` | Ảnh chỉ dành cho người có mã (dùng trong `locked-source.json` dạng `@private/img/x.png`, được nhúng vào phần mã hóa) |
| `locked.js` | Gói đã mã hóa — **file duy nhất được đẩy lên** |
| `lock.js` | Mã hóa/giải mã dùng chung cho hai trang |

Mỗi lần sửa số thì chạy lại `lock.mjs` rồi đẩy `locked.js`. Lưu ý: mọi thứ từng đẩy lên GitHub trước đây vẫn nằm trong lịch sử repo; khóa chỉ bảo vệ từ lần đẩy kế tiếp.

## Che mờ bằng mã xem (slide 5 và slide 9)

Hai phần hiện mờ kèm khung **Liên hệ BDM** (WhatsApp có sẵn lời nhắn, Telegram) và ô nhập mã xem:

- Slide 05 Tài khoản: rebate FX và vàng của **STD05** (ô trong bảng, thanh biểu đồ; đoạn ghi chú chi phí và lời thoại đổi sang bản không nhắc số STD05). Chi phí khách vẫn hiện.
- Slide 09 KM: mở sẵn tab **KM tháng IB** (đứng trước, không che); tab **KM đặc biệt MIB** đứng sau và bị che (tiêu đề thành "tới ••• USD", biểu đồ bậc giả làm mờ, ẩn nút Tùy chỉnh bậc). Đối tượng IB chỉ thấy KM tháng IB.

Nhập đúng mã thì mở cả hai, trình duyệt nhớ lại; menu có nút **Ẩn lại**. Người đã mở khóa bằng mã PP-… (khi không ở chế độ mở) thấy luôn. Tài khoản nào cần che: đặt `peek: true` trong `accounts` của `content.js`.

```bash
node scripts/peek-code.mjs 123456   # đổi mã xem (ai đã nhập mã cũ phải nhập lại)
```

`content.js` chỉ giữ SHA-256 của mã (`meta.peekCode`); mã gốc ghi ở `private/peek-code.txt`. Đây là lớp che trên giao diện, **không phải mã hóa**: khi còn che, HTML chỉ có số giả, nhưng số thật vẫn nằm trong `content.js` / `locked.js`, và slide Ví dụ, So sánh vẫn tính bằng số thật (thưởng KM MIB, chọn được STD05).

## Slide 11: Ví dụ MIB

Một tháng của MIB có Sub-IB (chia rebate cho Sub-IB, thưởng KM MIB), có add-on ECN Q4 (chỉ Edge) và hoàn swap, mặc định tắt. Mô hình *IB mới* (công tắc **Mô hình**) đã bỏ khỏi slide từ 27/11/2026; các hàm tính `calc.ibMonth` / `calc.promoAddon` và trường `calc` của ưu đãi vẫn giữ trong code, giao diện cũ xem `git show 20959f0:app.js`.

## Slide 16: Quốc gia không hỗ trợ

Danh sách 29 quốc gia và vùng lãnh thổ TMGM chưa nhận khách, chia theo khu vực, có ô **Kiểm tra quốc gia của khách** (gõ tiếng Anh, tiếng Việt có/không dấu hoặc tiếng Trung). Thêm/bớt nước: sửa `sections["khong-ho-tro"].regions` trong `content.js` (tên 3 ngôn ngữ + `alias` là tên gọi khác); số trên tiêu đề tự đếm. Sửa xong chạy test `khong-ho-tro` (nó so với danh sách gốc, nên cập nhật `LIST` trong test cùng lúc).

## Slide 12 → trang So sánh chi tiết (`/so-sanh/`)

- Nút lớn **More Detail** ở slide So sánh mở `so-sanh/#lang=<ngôn ngữ>` trong tab mới, vào thẳng tab mặc định `data.bidding.defaultTab` trong phần khóa (link có `#vs=overview` thì mở Tổng quan). Trang có nút quay về slide So sánh.
- Trang so TMGM với từng sàn, mỗi sàn một tab (EN / VI / 中文): KM, Trading Competition, rebate theo loại tài khoản, thu nhập, đi đường dài, khách. Khối nào TMGM không hơn thì ẩn.
- Số các sàn đối thủ và bậc KM MIB/IB nằm trong phần khóa: `private/locked-source.json` → `data.bidding.brokers` (cùng `data.mibTiers`, `data.ibTiers`). Sửa xong chạy `node scripts/lock.mjs --open` (đang ở chế độ mở; bỏ `--open` để khóa lại). Chế độ khóa: trang dùng khóa trang chính đã nhớ (`pp-key`); chưa có thì hiện thẻ "Trang này cần mã truy cập".
- Số KM MIB và rebate STD05 bị che như slide 5 và 9: thanh của TMGM vẫn dài nhất, số hiện mờ. Nhập mã xem (cùng mã, nhớ ở `pp-peek`) thì hiện số.
- File: `so-sanh/data.js` (câu chữ, số công khai của TMGM), `app.js`, `model.js`, `charts.js`, `calc.js` (bản riêng), `style.css`, `icons.js`. Test: `tests/so-sanh.test.js`.
- Đổi CSS/JS trong `so-sanh/`: tăng `?v=` trong `so-sanh/index.html`.
- Giao diện (v4): font Be Vietnam Pro, màu navy / xanh / lime như trang chính; header có logo TMGM. Chỉ mục lục (KM · Cuộc thi · Rebate…) dính khi cuộn, mục đang xem sáng lên; nút ↑ lên đầu; cuối tab sàn có nút sàn trước / sau; đổi tab giữ nguyên phần đang xem. Dải mỏng đầu trang: Q4 còn bao nhiêu ngày và nút "Số ẩn · Nhập mã" (bấm mới mở ô nhập mã).
- Điện thoại: bảng KM và bảng cặp tài khoản đổi thành thẻ chọn từng sàn (`CH.heatPick`); thanh kéo nằm sau "Đổi số liệu"; "Đường dài" và "Khách" chỉ hiện sau nút "Xem biểu đồ"; ô bấm tối thiểu 44px (mục lục 44px). In / PDF mở sẵn mọi phần đang gập.
- Mỗi khối trong `app.js` có `key` (cùng phần ở mọi tab) và `toc` (nhãn trong mục lục, khóa chữ nằm ở `data.js`); thêm khối mới thì thêm cả hai.

## Trang ưu đãi (`/promotions/`)

- Dữ liệu ở `promotions/promos-data.js` (biến `window.PROMOS`). `from`/`until` là ngày bắt đầu và hết hạn: hết hạn thì tự ẩn. `hidden: true` để ẩn tay. Ưu đãi đã đóng đăng ký nhưng còn hoàn tất dùng nhóm `followup` kèm `regUntil`.
- Slide 14 của trang pitch lấy cùng dữ liệu này (một nguồn), mỗi thẻ dẫn tới đúng ưu đãi: `/promotions/?lang=vi#halloween`.
- **Sửa nội dung**: mở `/promotions/?edit` để thử chỉnh và xem trước (nút Sửa slide, Thêm slide, Xóa slide, ngăn "Dữ liệu…"). Bản sửa chỉ lưu trong trình duyệt của bạn; muốn đưa lên web thì tải bản sao lưu JSON ở "Dữ liệu…" rồi cập nhật `promos-data.js` và đẩy lên GitHub.
- Ảnh bảng của TMGM: `pics: [{ src: "img/xxx.png", alt }]`; chép ảnh vào `promotions/img/`.

## Liên hệ và chức danh

Tên, chức danh (Business Development), Telegram, WhatsApp ở `presenter` trong `content.js` và `contact` trong `promotions/promos-data.js`. Mã QR WhatsApp được vẽ từ số (`qr.js`), đổi số là QR đổi theo. Email nhận form liên hệ: `meta.contactEmail` (form mở bản nháp email, trang tĩnh không tự gửi được). Link đăng ký: `meta.register` (Global và Việt Nam).

## File

| File | Nội dung |
|---|---|
| `content.js` | Chữ (VI/EN/中文) và số công khai của trang pitch; các slide khóa chỉ còn nhãn |
| `calc.js` | Tính toán: máy tính MIB (và hàm IB mới, hiện không dùng trên slide), add-on ECN/swap, ưu đãi khác, bậc tùy chỉnh, so sánh |
| `dates.js` | Ngày làm việc, lịch nhận tiền, trạng thái ưu đãi theo ngày |
| `contact.js` | Kiểm tra form và dựng email nháp |
| `qr.js` | Mã QR vẽ offline (không thư viện) |
| `lock.js`, `locked.js` | Mở khóa bằng mã (xem trên) |
| `app.js`, `style.css`, `index.html` | Giao diện trang pitch |
| `promotions/` | Trang ưu đãi (`promos.js`, `promos-data.js`, `promos.css`, `promo-art.js`, `icons.js`, `edits*.js` chỉ nạp khi `?edit`) |
| `scripts/lock.mjs` | Tạo `locked.js` |
| `scripts/peek-code.mjs` | Đổi mã xem phần che mờ (slide 5, slide 9) |
| `tests/` | Bộ test công khai |

## Đưa lên GitHub Pages

Repo `PipsAndPartners/pipsandpartners.github.io` (nhánh `main`), Pages phục vụ thẳng từ gốc repo — không có bước build. Trước khi đẩy:

1. `node scripts/lock.mjs` nếu đã sửa `private/locked-source.json`.
2. `node --test "tests/*.test.js"` phải xanh (có cả bài kiểm tra không lộ nội dung đã khóa).
3. `git status`: không được thấy `private/`, `PLAN_*.md`, `.claude/`.

## Ảnh (`img/`)

Thiếu file thì trang hiện khung placeholder ghi tên file cần thêm (huy hiệu giải thưởng thì tự ẩn, chân dung hiện chữ cái đầu). Chỉ dùng ảnh và logo trong phạm vi TMGM cho phép đối tác sử dụng; nguồn từng ảnh xem `private/README-chi-tiet-cu.md`.

# 🎄 Cây Lời Chúc

Tạo cây thông Giáng Sinh ảo, gửi link cho bạn bè, họ viết thư và treo một món trang trí lên cây.
Thư mặc định **riêng tư**: chỉ chủ cây đọc được, từ 00:00 ngày 25/12 (giờ Việt Nam). Người viết có thể chọn cho mọi người đọc.

Next.js 16 + Postgres. Chủ cây đăng nhập bằng Google (Firebase Auth) để tạo cây và mở cây trên máy nào cũng được;
bạn bè viết lời chúc không cần đăng nhập. Server tự kiểm tra ID token của Firebase rồi cấp cookie phiên httpOnly có ký (`lib/session.js`).

## Trang

| Đường dẫn | Nội dung |
| --- | --- |
| `/` | Trang giới thiệu |
| `/create` | Đăng nhập Google, rồi tạo cây 4 bước: tên → kiểu cây → đỉnh cây → phông nền |
| `/me` | Cây của tôi, đăng xuất |
| `/t/<id>` | Cây: 3D (kéo để xoay) / 2D (12 món mỗi trang), bấm món để đọc thư |
| `/t/<id>/wish` | Viết lời chúc 3 bước: thư → chọn món → xem trước, ẩn tên / công khai |

## Chạy local

```
npm install
cp .env.example .env.local   # DATABASE_URL, SESSION_SECRET, cấu hình web Firebase
npm run db:init              # tạo bảng
npm run dev
npm test                     # kiểm tra quy tắc quyền đọc thư
```

## Deploy miễn phí: Vercel (Hobby) + Neon (Free)

1. Push repo lên GitHub.
2. vercel.com → **Add New Project** → import repo → Deploy.
3. Project trên Vercel → **Storage** → **Create Database** → **Neon** → Connect. Vercel tự thêm `DATABASE_URL`.
4. Firebase: tạo project, bật **Authentication → Google**, thêm tên miền của site vào **Authorized domains**, đăng ký Web app.
5. Vercel → **Settings → Environment Variables**: `SESSION_SECRET` (chuỗi ngẫu nhiên ≥ 32 ký tự) và 4 biến `NEXT_PUBLIC_FIREBASE_*`.
6. **Deployments** → **Redeploy**. Bảng được tạo lúc build (`vercel-build` chạy `scripts/schema.sql`, chạy lại nhiều lần vẫn an toàn).

## Icon

Các icon emoji còn lại dùng [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) bản 3D (giấy phép MIT,
xem `public/icons/LICENSE`). File đặt tên theo mã Unicode của emoji, ví dụ ⛄ → `public/icons/26c4.png`.

Mô hình người tuyết 3D: ["Snowman - Low Poly"](https://sketchfab.com/3d-models/snowman-low-poly-1390c6cae6b34933a06a88502e284236)
của Bharad, giấy phép [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (lấy từ repo ntsd/threejs-merry-christmas,
xem `public/models/snowman/CREDITS.txt`).

Chế độ 3D của cây thông (`app/components/Tree3D.js`) là cây three.js tự sinh bằng code: ~90.000 hạt lá (points có ánh sáng), dải lấp lánh vàng xoắn ốc, đèn nhấp nháy.
three.js chỉ được tải khi xem cây ở chế độ 3D.

Món trang trí SVG (43 món, có hiệu ứng động): [GitHub Christmas Kit](https://github.com/kangchainx/github-christmas-kit)
của Chris Kang, giấy phép MIT (xem `public/ornaments/LICENSE`). Lưu trong DB dạng `svg:<tên file>`, ví dụ `svg:snowman`.

Cây 2D (`public/trees/tree-<kiểu>.webp`, khung 3:4, ngọn ở 10%, chân tán ở 87.5%, rộng 90% để khớp vị trí đồ trang trí),
nền nỉ xanh của các trang (`public/bg/`), phông nền (`public/scenes/`, mỗi cảnh một ảnh dọc cho điện thoại và một ảnh ngang cho máy tính) và 11 đỉnh cây
(`public/toppers/`) là ảnh tạo riêng cho dự án bằng ChatGPT. Đỉnh cây vẫn lưu trong DB dạng emoji;
bảng `TOPPER_ART` trong `app/catalog.js` đổi emoji sang file ảnh.

Nhạc nền (`public/music/o-holy-night.m4a`): "O Holy Night", Peder B. Helland. Phát sau lần chạm đầu tiên, nút loa để bật/tắt (`app/components/Music.js`).

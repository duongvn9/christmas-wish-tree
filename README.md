# 🎄 Cây Thông Lời Chúc

Tạo cây thông, gửi link cho bạn bè, họ treo lời chúc (kèm món trang trí) lên cây. Next.js + Postgres.

## Chạy local

```
npm install
cp .env.example .env.local   # sửa DATABASE_URL
npm run db:init              # tạo bảng
npm run dev
```

## Deploy lên Vercel

1. Push repo lên GitHub.
2. Vercel → **Add New Project** → import repo này → Deploy.
3. Trong project trên Vercel → **Storage** → **Create Database** → **Neon (Postgres)** → Connect vào project. Vercel tự thêm biến `DATABASE_URL`.
4. Tạo bảng: mở Neon console (nút **Open in Neon**) → **SQL Editor** → dán nội dung `scripts/schema.sql` → Run.
5. Vercel → **Deployments** → **Redeploy** để nhận biến môi trường.

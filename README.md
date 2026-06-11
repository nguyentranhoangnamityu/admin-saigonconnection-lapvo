# English Center Management System

MVP web app quản lý trung tâm tiếng Anh nội bộ.

## Stack

- React + TypeScript + Vite
- React Router
- TanStack Query
- React Hook Form + Zod
- TailwindCSS, UI components theo phong cách Shadcn/UI
- Node/Vercel API backend
- libSQL/Turso hoặc local SQLite-compatible database
- Vercel hosting

## Features

- Đăng nhập và route protection
- Dashboard thống kê
- CRUD học viên
- CRUD giáo viên
- CRUD khóa học
- CRUD lớp học vận hành
- Đăng ký học
- Thu học phí nhiều lần
- Tính công nợ tự động
- Điểm danh theo lớp dạng bảng tháng
- Quản lý lương giáo viên

## Run

```bash
npm install
npm run db:seed
npm run dev:api
npm run dev
```

Mặc định app vẫn có mock localStorage nếu chưa có `VITE_API_URL`, nhưng luồng khuyến nghị là chạy backend local ở `http://localhost:4000/api`.

```text
admin / admin123
```

## Environment

Copy `.env.example` thành `.env`:

```bash
VITE_API_URL=http://localhost:4000/api
DATABASE_URL=file:./data/local.db
```

## Docs

- Deploy backend mới với Turso/libSQL: `docs/deploy-backend.md`
- Mock data CSV: `mock-data/`
- Google Sheet legacy schema/API: `docs/google-sheet-schema.md`, `docs/deploy.md`, `apps-script/Code.gs`

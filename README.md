# English Center Management System

MVP web app quản lý trung tâm tiếng Anh nội bộ.

## Stack

- React + TypeScript + Vite
- React Router
- TanStack Query
- React Hook Form + Zod
- TailwindCSS, UI components theo phong cách Shadcn/UI
- Google Apps Script API
- Google Sheet database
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
npm run dev
```

Mặc định app chạy mock localStorage nếu chưa có `VITE_APPS_SCRIPT_URL`.

```text
admin / admin123
```

## Environment

Copy `.env.example` thành `.env` khi có Apps Script Web App URL:

```bash
VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/xxx/exec
```

## Docs

- Google Sheet schema: `docs/google-sheet-schema.md`
- Deploy Apps Script và Vercel: `docs/deploy.md`
- Apps Script API: `apps-script/Code.gs`
- Mock data CSV và seeder: `mock-data/`, `apps-script/MockData.gs`

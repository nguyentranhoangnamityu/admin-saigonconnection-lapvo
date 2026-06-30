# Deploy Backend + Database

Mô hình mới:

```text
React app
  -> Vercel API function /api
  -> Turso/libSQL database
```

Local vẫn chạy được bằng file SQLite-compatible:

```text
DATABASE_URL=file:./data/local.db
```

## Local Development

1. Cài dependencies:

```bash
npm install
```

2. Tạo database local và seed mock data:

```bash
npm run db:seed
```

3. Chạy backend:

```bash
npm run dev:api
```

Backend chạy tại:

```text
http://localhost:4000/api
```

4. Chạy frontend:

```bash
npm run dev
```

`.env` local:

```text
VITE_API_URL=http://localhost:4000/api
DATABASE_URL=file:./data/local.db
```

## Deploy Khuyến Nghị: Vercel + Turso

Turso là database SQLite-compatible dùng libSQL, phù hợp app nhỏ và nhanh hơn Google Sheet nhiều. Vercel host được cả frontend Vite và API function trong thư mục `api/`.

### 1. Tạo Turso Database

Cài Turso CLI theo hướng dẫn chính thức, sau đó:

```bash
turso auth signup
turso db create admin-saigonconnection-lapvo
turso db show admin-saigonconnection-lapvo
turso db tokens create admin-saigonconnection-lapvo
```

Lấy:

```text
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
```

### 2. Seed Dữ Liệu Lên Turso

Chạy local với env Turso:

```bash
TURSO_DATABASE_URL=libsql://... TURSO_AUTH_TOKEN=... npm run db:seed
```

Lệnh này tạo schema và import dữ liệu từ `mock-data/*.csv`.

### 3. Deploy Vercel

Vercel settings:

```text
Framework Preset: Vite
Build Command: npm run build
Output Directory: dist
```

Environment Variables:

```text
VITE_API_URL=/api
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
```

Không cần set `DATABASE_URL` trên Vercel nếu đã dùng Turso.

File `vercel.json` ở thư mục gốc cấu hình fallback các route SPA về
`index.html`. Vercel vẫn ưu tiên Vercel Function `/api`, nên rewrite này không
ảnh hưởng backend.

### 4. Lưu Ý Hiệu Năng

- Chạy `npm run db:seed` vào Turso trước khi deploy. Runtime API không tự chạy migrate trên từng request để tránh latency.
- Chọn region Vercel gần region Turso nhất có thể. Nếu database ở Singapore/Mumbai mà Vercel function ở US, mỗi request sẽ mất thêm round-trip mạng.
- Các màn hình nhiều lookup đã dùng batch API:
  - `GET_LOOKUPS`
  - `GET_PAYMENTS_DATA`
  - `GET_ATTENDANCE_DATA`
  - `GET_SALARIES_DATA`
- Backend cache session token trong process để giảm một query DB cho mỗi request sau login.

Sau deploy, API health check:

```text
https://your-domain.vercel.app/api
```

POST body:

```json
{
  "action": "GET_HEALTH",
  "payload": {}
}
```

Kết quả đúng:

```json
{
  "success": true,
  "data": {
    "version": "node-libsql-v1"
  }
}
```

## Vì Sao Nhanh Hơn Google Sheet

- Không còn Apps Script cold start cho từng request.
- Không đọc/ghi qua Google Sheet API.
- libSQL có index cho các bảng vận hành như `Attendance`, `Payments`, `Enrollments`.
- Frontend giữ nguyên action contract, nên ít thay đổi UI.

## Ghi Chú Bảo Mật MVP

- Không commit `.env`.
- Không expose `TURSO_AUTH_TOKEN` ra frontend.
- `VITE_API_URL` là public, nhưng token DB chỉ nằm ở Vercel server env.
- Auth hiện vẫn là MVP username/password plain text để giữ phạm vi nhỏ. Khi production nên hash password.

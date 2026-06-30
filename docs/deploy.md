# Deploy Guide

## Local Development

```bash
npm install
npm run dev
```

Khi chưa cấu hình `VITE_APPS_SCRIPT_URL`, frontend dùng mock localStorage để kiểm thử MVP. Đăng nhập bằng:

```text
admin / admin123
```

## Deploy Google Apps Script

1. Tạo Google Sheet mới.
2. Mở `Extensions > Apps Script`.
3. Copy nội dung `apps-script/Code.gs` vào file `Code.gs`.
4. Copy Spreadsheet ID từ URL Google Sheet và thay vào:

```js
const SPREADSHEET_ID = "PASTE_GOOGLE_SHEET_ID_HERE";
```

5. Chạy hàm `setupDatabase()` một lần và cấp quyền.

Nếu bạn đã chạy schema MVP cũ trước khi tách `Khóa học` và `Lớp học`, nên tạo Google Sheet mới hoặc cập nhật header theo `docs/google-sheet-schema.md`. Schema mới có sheet `Classes`, còn `Enrollments`, `Payments`, `Attendance` dùng `classId`.
6. Vào `Deploy > New deployment`.
7. Chọn type `Web app`.
8. Execute as: `Me`.
9. Who has access: chọn theo nhu cầu nội bộ. Nếu Vercel cần gọi trực tiếp, chọn `Anyone` hoặc cấu hình phù hợp tài khoản Google Workspace.
10. Deploy và copy Web App URL.

## Deploy Vercel

1. Push source lên GitHub/GitLab.
2. Import project vào Vercel.
3. Framework Preset: `Vite`.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Thêm Environment Variable:

```text
VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/xxx/exec
```

7. Deploy.

File `vercel.json` ở thư mục gốc cấu hình fallback các URL của React Router về
`index.html`. Nhờ đó, truy cập trực tiếp hoặc nhấn F5 tại các trang như
`/payments`, `/students` không còn trả về 404.

## API Contract

Frontend gọi một endpoint Apps Script bằng `POST`:

```json
{
  "action": "GET_STUDENTS",
  "token": "session-token",
  "payload": {}
}
```

Response:

```json
{
  "success": true,
  "data": []
}
```

Actions chính:

`AUTH_LOGIN`, `GET_DASHBOARD`, `GET_STUDENTS`, `CREATE_STUDENT`, `UPDATE_STUDENT`, `DELETE_STUDENT`, `GET_TEACHERS`, `CREATE_TEACHER`, `UPDATE_TEACHER`, `DELETE_TEACHER`, `GET_COURSES`, `CREATE_COURSE`, `UPDATE_COURSE`, `DELETE_COURSE`, `GET_CLASSES`, `CREATE_CLASS`, `UPDATE_CLASS`, `DELETE_CLASS`, `GET_ENROLLMENTS`, `CREATE_ENROLLMENT`, `UPDATE_ENROLLMENT`, `DELETE_ENROLLMENT`, `GET_PAYMENTS`, `CREATE_PAYMENT`, `GET_DEBTS`, `GET_ATTENDANCE`, `CREATE_ATTENDANCE`, `UPDATE_ATTENDANCE`, `UPSERT_ATTENDANCE`, `GET_SALARIES`, `CREATE_SALARY`, `UPDATE_SALARY`.

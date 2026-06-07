# Mock Data

Các file CSV trong thư mục này khớp header Google Sheet hiện tại.

Nguồn khóa học: nội dung "Các Chặng Bay" trên website Saigon Connection Lấp Vò: https://saigonconnection-lapvo.vercel.app/

## Cách dùng nhanh

1. Tạo sheet bằng `setupDatabase()` trong Apps Script.
2. Import từng CSV vào sheet tương ứng:
   - `Users.csv` -> `Users`
   - `Students.csv` -> `Students`
   - `Teachers.csv` -> `Teachers`
   - `Courses.csv` -> `Courses`
   - `Classes.csv` -> `Classes`
   - `Enrollments.csv` -> `Enrollments`
   - `Payments.csv` -> `Payments`
   - `Attendance.csv` -> `Attendance`
   - `TeacherSalaries.csv` -> `TeacherSalaries`
   - `DanhMuc.csv` -> `DanhMuc`

Hoặc copy thêm `apps-script/MockData.gs` vào Apps Script và chạy `seedMockData()`.

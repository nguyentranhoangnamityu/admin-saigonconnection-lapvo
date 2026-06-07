# Google Sheet Schema

Tạo một Google Sheet, sau đó vào Apps Script và chạy hàm `setupDatabase()` một lần. Hàm này sẽ tạo các sheet và header bên dưới.

## Users

`id`, `username`, `password`, `fullName`, `status`

Tài khoản mẫu khi setup: `admin` / `admin123`.

## Students

`id`, `studentCode`, `fullName`, `gender`, `dateOfBirth`, `phone`, `parentName`, `parentPhone`, `address`, `status`, `note`, `createdAt`, `updatedAt`

Status: `ACTIVE`, `ON_HOLD`, `DROPPED`

`studentCode` được API tự sinh theo dạng `HV001`, `HV002`, ... khi tạo học viên mới. Frontend không cần nhập trường này.

## Teachers

`id`, `teacherCode`, `fullName`, `phone`, `email`, `monthlySalary`, `status`, `note`, `createdAt`, `updatedAt`

Status: `ACTIVE`, `INACTIVE`

## Courses

`id`, `courseCode`, `courseName`, `description`, `defaultTuitionFee`, `totalSessions`, `level`, `status`, `note`, `createdAt`, `updatedAt`

Status: `ACTIVE`, `FINISHED`, `PAUSED`

Sheet này lưu chương trình/khóa học làm tiền đề công bố học phí, bài học, nội dung đào tạo và lịch khai giảng.

## Classes

`id`, `classCode`, `className`, `courseId`, `teacherId`, `tuitionFee`, `startDate`, `endDate`, `schedule`, `status`, `note`, `createdAt`, `updatedAt`

Status: `ACTIVE`, `FINISHED`, `PAUSED`

Sheet này lưu lớp vận hành thực tế. Mỗi lớp thuộc một khóa học, có giáo viên phụ trách, lịch học và danh sách học viên thông qua `Enrollments`.

## Enrollments

`id`, `studentId`, `classId`, `tuitionFee`, `discount`, `finalAmount`, `enrollmentDate`, `status`, `note`, `createdAt`, `updatedAt`

`finalAmount = tuitionFee - discount`

## Payments

`id`, `enrollmentId`, `studentId`, `classId`, `paymentDate`, `amount`, `paymentMethod`, `collector`, `note`, `createdAt`, `updatedAt`

Payment method: `CASH`, `BANK_TRANSFER`

## Attendance

`id`, `studentId`, `classId`, `classDate`, `attendanceStatus`, `note`, `createdAt`, `updatedAt`

Attendance status: `PRESENT`, `ABSENT`, `LATE`, `EXCUSED`

## TeacherSalaries

`id`, `teacherId`, `month`, `baseSalary`, `allowance`, `deduction`, `totalSalary`, `paymentStatus`, `paymentDate`, `note`, `createdAt`, `updatedAt`

`totalSalary = baseSalary + allowance - deduction`

## Calculated Modules

`Debts` không cần lưu sheet riêng trong MVP. API `GET_DEBTS` tính từ `Enrollments` và `Payments` theo từng lớp:

`paidAmount = SUM(Payments.amount by enrollmentId)`

`debtAmount = finalAmount - paidAmount`

`debtStatus = UNPAID | PARTIAL | PAID`

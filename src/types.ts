export type Status = "ACTIVE" | "ON_HOLD" | "DROPPED";
export type CourseStatus = "ACTIVE" | "FINISHED" | "PAUSED";
export type TeacherStatus = "ACTIVE" | "INACTIVE";
export type EnrollmentStatus = "ACTIVE" | "ON_HOLD" | "DROPPED" | "COMPLETED";
export type PaymentMethod = "CASH" | "BANK_TRANSFER";
export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
export type PaymentStatus = "UNPAID" | "PAID";
export type DebtStatus = "UNPAID" | "PARTIAL" | "PAID";

export type User = {
  id: string;
  username: string;
  fullName: string;
  token: string;
};

export type Student = {
  id: string;
  studentCode: string;
  fullName: string;
  gender: string;
  dateOfBirth: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  address: string;
  status: Status;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Teacher = {
  id: string;
  teacherCode: string;
  fullName: string;
  phone: string;
  email: string;
  monthlySalary: number;
  status: TeacherStatus;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Course = {
  id: string;
  courseCode: string;
  courseName: string;
  description: string;
  defaultTuitionFee: number;
  totalSessions: number;
  level: string;
  status: CourseStatus;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Class = {
  id: string;
  classCode: string;
  className: string;
  courseId: string;
  teacherId: string;
  tuitionFee: number;
  startDate: string;
  endDate: string;
  schedule: string;
  status: CourseStatus;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Enrollment = {
  id: string;
  studentId: string;
  classId: string;
  tuitionFee: number;
  discount: number;
  finalAmount: number;
  enrollmentDate: string;
  status: EnrollmentStatus;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Payment = {
  id: string;
  enrollmentId: string;
  studentId: string;
  classId: string;
  paymentDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  note?: string;
  collector?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Debt = {
  enrollmentId: string;
  studentId: string;
  classId: string;
  studentName: string;
  className: string;
  finalAmount: number;
  paidAmount: number;
  debtAmount: number;
  debtStatus: DebtStatus;
};

export type Attendance = {
  id: string;
  studentId: string;
  classId: string;
  classDate: string;
  attendanceStatus: AttendanceStatus;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type TeacherSalary = {
  id: string;
  teacherId: string;
  month: string;
  baseSalary: number;
  allowance: number;
  deduction: number;
  totalSalary: number;
  paymentStatus: PaymentStatus;
  paymentDate?: string;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Dashboard = {
  totalActiveStudents: number;
  currentMonthRevenue: number;
  tuitionDebt: number;
  teacherSalaryThisMonth: number;
  activeClasses: number;
  studentsOnHold: number;
  studentsDropped: number;
};

export type LookupsData = {
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  classes: Class[];
  enrollments: Enrollment[];
};

export type PaymentsData = {
  students: Student[];
  classes: Class[];
  enrollments: Enrollment[];
  payments: Payment[];
};

export type AttendanceData = {
  students: Student[];
  classes: Class[];
  enrollments: Enrollment[];
  attendance: Attendance[];
};

export type SalariesData = {
  teachers: Teacher[];
  salaries: TeacherSalary[];
};

export type PaginationParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  filters?: Record<string, string>;
};

export type PaginatedResult<T> = {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type EntityMap = {
  students: Student;
  teachers: Teacher;
  courses: Course;
  classes: Class;
  enrollments: Enrollment;
  payments: Payment;
  attendance: Attendance;
  salaries: TeacherSalary;
};

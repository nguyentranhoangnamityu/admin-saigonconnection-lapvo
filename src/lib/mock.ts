import dayjs from "dayjs";
import type {
  Attendance,
  Class,
  Course,
  Dashboard,
  Debt,
  Enrollment,
  Payment,
  Student,
  Teacher,
  TeacherSalary,
  User,
} from "../types";
import { currentMonth, today } from "./utils";

type Store = {
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  classes: Class[];
  enrollments: Enrollment[];
  payments: Payment[];
  attendance: Attendance[];
  salaries: TeacherSalary[];
};

const KEY = "ecms_mock_store";

const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();

const seed: Store = {
  students: [
    {
      id: "stu-1",
      studentCode: "HV001",
      fullName: "Nguyễn Minh Anh",
      gender: "Nữ",
      dateOfBirth: "2014-05-12",
      phone: "0901000001",
      parentName: "Nguyễn Văn A",
      parentPhone: "0902000001",
      address: "Lấp Vò, Đồng Tháp",
      status: "ACTIVE",
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "stu-2",
      studentCode: "HV002",
      fullName: "Trần Quốc Bảo",
      gender: "Nam",
      dateOfBirth: "2013-09-20",
      phone: "0901000002",
      parentName: "Trần Thị B",
      parentPhone: "0902000002",
      address: "Sa Đéc, Đồng Tháp",
      status: "ON_HOLD",
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  teachers: [
    {
      id: "tea-1",
      teacherCode: "GV001",
      fullName: "Lê Thanh Tâm",
      phone: "0911000001",
      email: "tam.le@example.com",
      monthlySalary: 12000000,
      status: "ACTIVE",
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  courses: [
    {
      id: "cou-1",
      courseCode: "K001",
      courseName: "Starter A1",
      description: "Chương trình tiếng Anh căn bản cho học viên mới bắt đầu.",
      defaultTuitionFee: 3200000,
      totalSessions: 24,
      level: "A1",
      status: "ACTIVE",
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  classes: [
    {
      id: "cls-1",
      classCode: "LH001",
      className: "Starter A1 - T2/T4 18:00",
      courseId: "cou-1",
      teacherId: "tea-1",
      tuitionFee: 3200000,
      startDate: "2026-06-01",
      endDate: "2026-09-01",
      schedule: "T2-T4 18:00",
      status: "ACTIVE",
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  enrollments: [
    {
      id: "enr-1",
      studentId: "stu-1",
      classId: "cls-1",
      tuitionFee: 3200000,
      discount: 200000,
      finalAmount: 3000000,
      enrollmentDate: "2026-06-01",
      status: "ACTIVE",
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  payments: [
    {
      id: "pay-1",
      enrollmentId: "enr-1",
      studentId: "stu-1",
      classId: "cls-1",
      paymentDate: today(),
      amount: 1500000,
      paymentMethod: "CASH",
      collector: "Admin",
      note: "Đợt 1",
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  attendance: [],
  salaries: [
    {
      id: "sal-1",
      teacherId: "tea-1",
      month: currentMonth(),
      baseSalary: 12000000,
      allowance: 0,
      deduction: 0,
      totalSalary: 12000000,
      paymentStatus: "UNPAID",
      createdAt: now(),
      updatedAt: now(),
    },
  ],
};

function read(): Store {
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    localStorage.setItem(KEY, JSON.stringify(seed));
    return seed;
  }
  const store = JSON.parse(raw) as Store;
  return migrate(store);
}

function write(store: Store) {
  localStorage.setItem(KEY, JSON.stringify(store));
}

function list<K extends keyof Store>(key: K): Store[K] {
  return read()[key];
}

function listPage<K extends keyof Store>(key: K, payload: Record<string, unknown>) {
  const page = Math.max(Number(payload.page || 1), 1);
  const pageSize = Math.min(Math.max(Number(payload.pageSize || 20), 1), 100);
  const search = String(payload.search || "").toLowerCase();
  const filters = (payload.filters || {}) as Record<string, string>;
  const source = (read()[key] as Store[K][number][]).filter((row) => {
    const matchesSearch = !search || JSON.stringify(row).toLowerCase().includes(search);
    const matchesFilter = Object.entries(filters).every(([filterKey, value]) => !value || String(row[filterKey as keyof typeof row]) === value);
    return matchesSearch && matchesFilter;
  });
  const offset = (page - 1) * pageSize;
  return {
    rows: source.slice(offset, offset + pageSize),
    total: source.length,
    page,
    pageSize,
    totalPages: Math.max(Math.ceil(source.length / pageSize), 1),
  };
}

function create<K extends keyof Store>(key: K, payload: Omit<Store[K][number], "id">) {
  const store = read();
  const nextPayload =
    key === "students" && !(payload as Partial<Student>).studentCode
      ? { ...payload, studentCode: generateStudentCode(store.students) }
      : payload;
  const record = { ...nextPayload, id: id(), createdAt: now(), updatedAt: now() } as Store[K][number];
  (store[key] as Store[K][number][]).push(record);
  write(store);
  return record;
}

function migrate(store: Store) {
  if (!store.classes) {
    store.classes = (store.courses || []).map((course) => {
      const legacy = course as Course & Partial<Class>;
      return {
        id: legacy.id,
        classCode: legacy.courseCode || "LH001",
        className: legacy.courseName || "Lớp học",
        courseId: legacy.id,
        teacherId: legacy.teacherId || "",
        tuitionFee: legacy.tuitionFee || legacy.defaultTuitionFee || 0,
        startDate: legacy.startDate || today(),
        endDate: legacy.endDate || today(),
        schedule: legacy.schedule || "",
        status: legacy.status || "ACTIVE",
        note: legacy.note || "",
        createdAt: legacy.createdAt,
        updatedAt: legacy.updatedAt,
      };
    });
    store.courses = (store.courses || []).map((course) => {
      const legacy = course as Course & Partial<Class>;
      return {
        id: legacy.id,
        courseCode: legacy.courseCode,
        courseName: legacy.courseName,
        description: legacy.description || "",
        defaultTuitionFee: legacy.defaultTuitionFee || legacy.tuitionFee || 0,
        totalSessions: legacy.totalSessions || 0,
        level: legacy.level || "",
        status: legacy.status || "ACTIVE",
        note: legacy.note || "",
        createdAt: legacy.createdAt,
        updatedAt: legacy.updatedAt,
      };
    });
    store.enrollments = (store.enrollments || []).map((enrollment) => ({
      ...enrollment,
      classId: enrollment.classId || (enrollment as Enrollment & { courseId?: string }).courseId || "",
    }));
    store.payments = (store.payments || []).map((payment) => ({
      ...payment,
      classId: payment.classId || (payment as Payment & { courseId?: string }).courseId || "",
    }));
    store.attendance = (store.attendance || []).map((item) => ({
      ...item,
      classId: item.classId || (item as Attendance & { courseId?: string }).courseId || "",
    }));
    write(store);
  }
  return store;
}

function generateStudentCode(students: Student[]) {
  const max = students.reduce((currentMax, student) => {
    const match = String(student.studentCode || "").match(/^HV(\d+)$/);
    return match ? Math.max(currentMax, Number(match[1])) : currentMax;
  }, 0);
  return `HV${String(max + 1).padStart(3, "0")}`;
}

function update<K extends keyof Store>(key: K, payload: Store[K][number] & { id: string }) {
  const store = read();
  const rows = store[key] as Store[K][number][];
  const index = rows.findIndex((row) => row.id === payload.id);
  if (index === -1) throw new Error("Không tìm thấy dữ liệu");
  rows[index] = { ...rows[index], ...payload, updatedAt: now() };
  write(store);
  return rows[index];
}

function remove<K extends keyof Store>(key: K, payload: { id: string }) {
  const store = read();
  store[key] = (store[key] as Store[K][number][]).filter((row) => row.id !== payload.id) as Store[K];
  write(store);
  return true;
}

function debts(): Debt[] {
  const store = read();
  return store.enrollments.map((enrollment) => {
    const student = store.students.find((item) => item.id === enrollment.studentId);
    const classItem = store.classes.find((item) => item.id === enrollment.classId);
    const paidAmount = store.payments
      .filter((payment) => payment.enrollmentId === enrollment.id)
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const debtAmount = Math.max(Number(enrollment.finalAmount || 0) - paidAmount, 0);
    return {
      enrollmentId: enrollment.id,
      studentId: enrollment.studentId,
      classId: enrollment.classId,
      studentName: student?.fullName || "",
      className: classItem?.className || "",
      finalAmount: Number(enrollment.finalAmount || 0),
      paidAmount,
      debtAmount,
      debtStatus: paidAmount === 0 ? "UNPAID" : debtAmount > 0 ? "PARTIAL" : "PAID",
    };
  });
}

function dashboard(): Dashboard {
  const store = read();
  const month = currentMonth();
  const monthRevenue = store.payments
    .filter((payment) => dayjs(payment.paymentDate).format("YYYY-MM") === month)
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const monthSalary = store.salaries
    .filter((salary) => salary.month === month)
    .reduce((sum, salary) => sum + Number(salary.totalSalary || 0), 0);
  return {
    totalActiveStudents: store.students.filter((student) => student.status === "ACTIVE").length,
    currentMonthRevenue: monthRevenue,
    tuitionDebt: debts().reduce((sum, debt) => sum + debt.debtAmount, 0),
    teacherSalaryThisMonth: monthSalary,
    activeClasses: store.classes.filter((classItem) => classItem.status === "ACTIVE").length,
    studentsOnHold: store.students.filter((student) => student.status === "ON_HOLD").length,
    studentsDropped: store.students.filter((student) => student.status === "DROPPED").length,
  };
}

export async function mockRequest<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  await new Promise((resolve) => window.setTimeout(resolve, 150));
  const actions: Record<string, () => unknown> = {
    AUTH_LOGIN: () => {
      if (payload.username === "admin" && payload.password === "admin123") {
        return { id: "admin", username: "admin", fullName: "Administrator", token: "mock-token" } satisfies User;
      }
      throw new Error("Sai username hoặc password");
    },
    GET_LOOKUPS: () => {
      const store = read();
      return {
        students: store.students,
        teachers: store.teachers,
        courses: store.courses,
        classes: store.classes,
        enrollments: store.enrollments,
      };
    },
    GET_PAYMENTS_DATA: () => {
      const store = read();
      return {
        students: store.students,
        classes: store.classes,
        enrollments: store.enrollments,
        payments: store.payments,
      };
    },
    GET_ATTENDANCE_DATA: () => {
      const store = read();
      return {
        students: store.students,
        classes: store.classes,
        enrollments: store.enrollments,
        attendance: listAttendance(payload),
      };
    },
    GET_SALARIES_DATA: () => {
      const store = read();
      return {
        teachers: store.teachers,
        salaries: store.salaries,
      };
    },
    GET_DASHBOARD: dashboard,
    GET_STUDENTS: () => listPage("students", payload),
    CREATE_STUDENT: () => create("students", payload as never),
    UPDATE_STUDENT: () => update("students", payload as never),
    DELETE_STUDENT: () => remove("students", payload as never),
    GET_TEACHERS: () => listPage("teachers", payload),
    CREATE_TEACHER: () => create("teachers", payload as never),
    UPDATE_TEACHER: () => update("teachers", payload as never),
    DELETE_TEACHER: () => remove("teachers", payload as never),
    GET_COURSES: () => listPage("courses", payload),
    CREATE_COURSE: () => create("courses", payload as never),
    UPDATE_COURSE: () => update("courses", payload as never),
    DELETE_COURSE: () => remove("courses", payload as never),
    GET_CLASSES: () => listPage("classes", payload),
    CREATE_CLASS: () => create("classes", payload as never),
    UPDATE_CLASS: () => update("classes", payload as never),
    DELETE_CLASS: () => remove("classes", payload as never),
    GET_ENROLLMENTS: () => listPage("enrollments", payload),
    CREATE_ENROLLMENT: () => create("enrollments", payload as never),
    UPDATE_ENROLLMENT: () => update("enrollments", payload as never),
    DELETE_ENROLLMENT: () => remove("enrollments", payload as never),
    GET_PAYMENTS: () => listPage("payments", payload),
    CREATE_PAYMENT: () => create("payments", payload as never),
    DELETE_PAYMENT: () => remove("payments", payload as never),
    GET_DEBTS: () => {
      const rows = debts();
      const page = Math.max(Number(payload.page || 1), 1);
      const pageSize = Math.min(Math.max(Number(payload.pageSize || 20), 1), 100);
      const search = String(payload.search || "").toLowerCase();
      const filters = (payload.filters || {}) as Record<string, string>;
      const filteredRows = rows.filter((row) => {
        const matchesSearch = !search || JSON.stringify(row).toLowerCase().includes(search);
        const matchesFilter = Object.entries(filters).every(([filterKey, value]) => !value || String(row[filterKey as keyof typeof row]) === value);
        return matchesSearch && matchesFilter;
      });
      const offset = (page - 1) * pageSize;
      return {
        rows: filteredRows.slice(offset, offset + pageSize),
        total: filteredRows.length,
        page,
        pageSize,
        totalPages: Math.max(Math.ceil(filteredRows.length / pageSize), 1),
      };
    },
    GET_ATTENDANCE: () => listAttendance(payload),
    CREATE_ATTENDANCE: () => create("attendance", payload as never),
    UPDATE_ATTENDANCE: () => update("attendance", payload as never),
    UPSERT_ATTENDANCE: () => upsertAttendance(payload),
    GET_SALARIES: () => listPage("salaries", payload),
    CREATE_SALARY: () => create("salaries", payload as never),
    UPDATE_SALARY: () => update("salaries", payload as never),
  };
  const handler = actions[action];
  if (!handler) throw new Error(`Action chưa hỗ trợ: ${action}`);
  return handler() as T;
}

function upsertAttendance(payload: Record<string, unknown>) {
  const store = read();
  const studentId = String(payload.studentId || "");
  const classId = String(payload.classId || "");
  const classDate = String(payload.classDate || "");
  const attendanceStatus = String(payload.attendanceStatus || "");
  const rows = store.attendance;
  const index = rows.findIndex((item) => item.studentId === studentId && item.classId === classId && item.classDate === classDate);
  if (!attendanceStatus) {
    if (index >= 0) {
      rows.splice(index, 1);
      write(store);
    }
    return null;
  }
  if (index >= 0) {
    rows[index] = { ...rows[index], ...payload, updatedAt: now() } as Attendance;
    write(store);
    return rows[index];
  }
  const record = { ...payload, id: id(), createdAt: now(), updatedAt: now() } as Attendance;
  rows.push(record);
  write(store);
  return record;
}

function listAttendance(payload: Record<string, unknown>) {
  const classId = String(payload.classId || "");
  const month = String(payload.month || "");
  return read().attendance.filter((item) => {
    const matchClass = !classId || item.classId === classId;
    const matchMonth = !month || item.classDate.startsWith(month);
    return matchClass && matchMonth;
  });
}

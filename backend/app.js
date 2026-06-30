import cors from "cors";
import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import {
  createRow,
  deleteRow,
  getDb,
  listPageRows,
  listRows,
  updateRow,
} from "./db.js";

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12;
const PUBLIC_ACTIONS = new Set(["AUTH_LOGIN", "GET_HEALTH"]);
const sessionCache = new Map();

export const app = express();

app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.text({ limit: "1mb", type: "text/plain" }));

app.get("/health", async (_req, res) => {
  res.json({ success: true, data: health() });
});

app.post(["/", "/api"], async (req, res) => {
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { action, token } = body;
    const payload = body.payload || {};
    if (!action) throw new Error("Missing action");
    if (!PUBLIC_ACTIONS.has(action)) {
      await verifyToken(token);
    }
    const data = await dispatch(action, payload);
    res.json({ success: true, data });
  } catch (err) {
    res.status(200).json({ success: false, error: err instanceof Error ? err.message : String(err) });
  }
});

async function dispatch(action, payload) {
  const map = {
    GET_HEALTH: async () => health(),
    AUTH_LOGIN: () => login(payload),
    GET_LOOKUPS: getLookups,
    GET_PAYMENTS_DATA: getPaymentsData,
    GET_ATTENDANCE_DATA: () => getAttendanceData(payload),
    GET_SALARIES_DATA: getSalariesData,
    GET_DASHBOARD: getDashboard,
    GET_STUDENTS: () => listPageRows("Students", payload),
    CREATE_STUDENT: () => createStudent(payload),
    UPDATE_STUDENT: () => updateRow("Students", payload),
    DELETE_STUDENT: () => deleteRow("Students", payload.id),
    GET_TEACHERS: () => listPageRows("Teachers", payload),
    CREATE_TEACHER: () => createRow("Teachers", payload),
    UPDATE_TEACHER: () => updateRow("Teachers", payload),
    DELETE_TEACHER: () => deleteRow("Teachers", payload.id),
    GET_COURSES: () => listPageRows("Courses", payload),
    CREATE_COURSE: () => createRow("Courses", payload),
    UPDATE_COURSE: () => updateRow("Courses", payload),
    DELETE_COURSE: () => deleteRow("Courses", payload.id),
    GET_CLASSES: () => listPageRows("Classes", payload),
    CREATE_CLASS: () => createRow("Classes", payload),
    UPDATE_CLASS: () => updateRow("Classes", payload),
    DELETE_CLASS: () => deleteRow("Classes", payload.id),
    GET_ENROLLMENTS: () => listPageRows("Enrollments", payload),
    CREATE_ENROLLMENT: () => createEnrollment(payload),
    UPDATE_ENROLLMENT: () => updateEnrollment(payload),
    DELETE_ENROLLMENT: () => deleteRow("Enrollments", payload.id),
    GET_PAYMENTS: () => listPageRows("Payments", payload),
    CREATE_PAYMENT: () => createRow("Payments", payload),
    DELETE_PAYMENT: () => deleteRow("Payments", payload.id),
    GET_DEBTS: () => getDebts(payload),
    GET_ATTENDANCE: () => listRows("Attendance", { classId: payload.classId, month: payload.month }),
    CREATE_ATTENDANCE: () => createRow("Attendance", payload),
    UPDATE_ATTENDANCE: () => updateRow("Attendance", payload),
    UPSERT_ATTENDANCE: () => upsertAttendance(payload),
    GET_SALARIES: () => listPageRows("TeacherSalaries", payload),
    CREATE_SALARY: () => createSalary(payload),
    UPDATE_SALARY: () => updateSalary(payload),
  };
  if (!map[action]) throw new Error(`Unsupported action: ${action}`);
  return map[action]();
}

function health() {
  const dbUrl = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || "";
  return {
    version: "node-libsql-v1",
    database: dbUrl.startsWith("file:") || !dbUrl ? "libsql-local" : "libsql-remote",
    actions: [
      "AUTH_LOGIN",
      "GET_LOOKUPS",
      "GET_PAYMENTS_DATA",
      "GET_ATTENDANCE_DATA",
      "GET_SALARIES_DATA",
      "GET_DASHBOARD",
      "GET_STUDENTS",
      "GET_TEACHERS",
      "GET_COURSES",
      "GET_CLASSES",
      "GET_ENROLLMENTS",
      "GET_PAYMENTS",
      "DELETE_PAYMENT",
      "GET_DEBTS",
      "GET_ATTENDANCE",
      "UPSERT_ATTENDANCE",
      "GET_SALARIES",
    ],
  };
}

async function login(payload) {
  const users = await listRows("Users");
  const user = users.find((item) => item.username === payload.username && item.password === payload.password && item.status === "ACTIVE");
  if (!user) throw new Error("Invalid username or password");
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString();
  await getDb().execute({
    sql: "INSERT INTO Sessions (token, userId, expiresAt) VALUES (?, ?, ?)",
    args: [token, user.id, expiresAt],
  });
  sessionCache.set(token, { userId: user.id, expiresAt });
  return { id: user.id, username: user.username, fullName: user.fullName, token };
}

async function verifyToken(token) {
  if (!token) throw new Error("Unauthorized");
  const cached = sessionCache.get(token);
  if (cached) {
    if (new Date(String(cached.expiresAt)).getTime() >= Date.now()) return cached;
    sessionCache.delete(token);
  }
  const result = await getDb().execute({
    sql: "SELECT * FROM Sessions WHERE token = ? LIMIT 1",
    args: [token],
  });
  const session = result.rows[0];
  if (!session || new Date(String(session.expiresAt)).getTime() < Date.now()) {
    throw new Error("Session expired");
  }
  sessionCache.set(token, { userId: session.userId, expiresAt: session.expiresAt });
  return session;
}

async function getLookups() {
  const [students, teachers, courses, classes, enrollments] = await Promise.all([
    listRows("Students"),
    listRows("Teachers"),
    listRows("Courses"),
    listRows("Classes"),
    listRows("Enrollments"),
  ]);
  return { students, teachers, courses, classes, enrollments };
}

async function getPaymentsData() {
  const [students, classes, enrollments, payments] = await Promise.all([
    listRows("Students"),
    listRows("Classes"),
    listRows("Enrollments"),
    listRows("Payments"),
  ]);
  return { students, classes, enrollments, payments };
}

async function getAttendanceData(payload) {
  const [students, classes, enrollments, attendance] = await Promise.all([
    listRows("Students"),
    listRows("Classes"),
    listRows("Enrollments"),
    listRows("Attendance", { classId: payload.classId, month: payload.month }),
  ]);
  return { students, classes, enrollments, attendance };
}

async function getSalariesData() {
  const [teachers, salaries] = await Promise.all([
    listRows("Teachers"),
    listRows("TeacherSalaries"),
  ]);
  return { teachers, salaries };
}

async function createStudent(payload) {
  const studentCode = payload.studentCode || (await generateStudentCode());
  return createRow("Students", { ...payload, studentCode });
}

async function generateStudentCode() {
  const students = await listRows("Students");
  const max = students.reduce((currentMax, student) => {
    const match = String(student.studentCode || "").match(/^HV(\d+)$/);
    return match ? Math.max(currentMax, Number(match[1])) : currentMax;
  }, 0);
  return `HV${String(max + 1).padStart(3, "0")}`;
}

function withEnrollmentAmounts(payload) {
  const tuitionFee = Number(payload.tuitionFee || 0);
  const discount = Number(payload.discount || 0);
  return { ...payload, tuitionFee, discount, finalAmount: tuitionFee - discount };
}

function createEnrollment(payload) {
  return createRow("Enrollments", withEnrollmentAmounts(payload));
}

function updateEnrollment(payload) {
  return updateRow("Enrollments", withEnrollmentAmounts(payload));
}

function withSalaryTotal(payload) {
  const baseSalary = Number(payload.baseSalary || 0);
  const allowance = Number(payload.allowance || 0);
  const deduction = Number(payload.deduction || 0);
  return { ...payload, baseSalary, allowance, deduction, totalSalary: baseSalary + allowance - deduction };
}

function createSalary(payload) {
  return createRow("TeacherSalaries", withSalaryTotal(payload));
}

function updateSalary(payload) {
  return updateRow("TeacherSalaries", withSalaryTotal(payload));
}

async function upsertAttendance(payload) {
  const studentId = String(payload.studentId || "");
  const classId = String(payload.classId || "");
  const classDate = String(payload.classDate || "");
  const attendanceStatus = String(payload.attendanceStatus || "");
  if (!studentId || !classId || !classDate) throw new Error("Missing attendance key");
  const rows = await listRows("Attendance", { classId, month: classDate.slice(0, 7) });
  const existing = rows.find((row) => row.studentId === studentId && row.classId === classId && row.classDate === classDate);
  if (!attendanceStatus) {
    if (existing) await deleteRow("Attendance", existing.id);
    return null;
  }
  if (existing) return updateRow("Attendance", { ...existing, ...payload });
  return createRow("Attendance", payload);
}

async function getDebts(payload = {}) {
  const [students, classes, enrollments, payments] = await Promise.all([
    listRows("Students"),
    listRows("Classes"),
    listRows("Enrollments"),
    listRows("Payments"),
  ]);
  const rows = buildDebts({ students, classes, enrollments, payments });
  if (!payload.page && !payload.pageSize && !payload.search && !payload.filters) return rows;
  return paginateMemoryRows(rows, payload);
}

function buildDebts({ students, classes, enrollments, payments }) {
  return enrollments.map((enrollment) => {
    const paidAmount = payments
      .filter((payment) => payment.enrollmentId === enrollment.id)
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const finalAmount = Number(enrollment.finalAmount || 0);
    const debtAmount = Math.max(finalAmount - paidAmount, 0);
    const student = students.find((item) => item.id === enrollment.studentId);
    const classItem = classes.find((item) => item.id === enrollment.classId);
    return {
      enrollmentId: enrollment.id,
      studentId: enrollment.studentId,
      classId: enrollment.classId,
      studentName: student?.fullName || "",
      className: classItem?.className || "",
      finalAmount,
      paidAmount,
      debtAmount,
      debtStatus: paidAmount === 0 ? "UNPAID" : debtAmount > 0 ? "PARTIAL" : "PAID",
    };
  });
}

function paginateMemoryRows(rows, { page = 1, pageSize = 20, search = "", filters = {} } = {}) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safePageSize = Math.min(Math.max(Number(pageSize) || 20, 1), 100);
  const keyword = String(search || "").toLowerCase();
  const filteredRows = rows.filter((row) => {
    const matchesSearch = !keyword || JSON.stringify(row).toLowerCase().includes(keyword);
    const matchesFilter = Object.entries(filters || {}).every(([key, value]) => !value || String(row[key] || "") === String(value));
    return matchesSearch && matchesFilter;
  });
  const offset = (safePage - 1) * safePageSize;
  return {
    rows: filteredRows.slice(offset, offset + safePageSize),
    total: filteredRows.length,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(Math.ceil(filteredRows.length / safePageSize), 1),
  };
}

async function getDashboard() {
  const [students, classes, enrollments, payments, salaries] = await Promise.all([
    listRows("Students"),
    listRows("Classes"),
    listRows("Enrollments"),
    listRows("Payments"),
    listRows("TeacherSalaries"),
  ]);
  const debts = buildDebts({ students, classes, enrollments, payments });
  const month = new Date().toISOString().slice(0, 7);
  return {
    totalActiveStudents: students.filter((item) => item.status === "ACTIVE").length,
    currentMonthRevenue: payments
      .filter((item) => String(item.paymentDate).slice(0, 7) === month)
      .reduce((sum, item) => sum + Number(item.amount || 0), 0),
    tuitionDebt: debts.reduce((sum, item) => sum + Number(item.debtAmount || 0), 0),
    teacherSalaryThisMonth: salaries
      .filter((item) => String(item.month).slice(0, 7) === month)
      .reduce((sum, item) => sum + Number(item.totalSalary || 0), 0),
    activeClasses: classes.filter((item) => item.status === "ACTIVE").length,
    studentsOnHold: students.filter((item) => item.status === "ON_HOLD").length,
    studentsDropped: students.filter((item) => item.status === "DROPPED").length,
  };
}

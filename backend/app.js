import cors from "cors";
import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import {
  createRow,
  deleteRow,
  ensureSchema,
  getDb,
  listRows,
  updateRow,
} from "./db.js";

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12;
const PUBLIC_ACTIONS = new Set(["AUTH_LOGIN", "GET_HEALTH"]);

export const app = express();

app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.text({ limit: "1mb", type: "text/plain" }));

app.get("/health", async (_req, res) => {
  await ensureSchema();
  res.json({ success: true, data: health() });
});

app.post(["/", "/api"], async (req, res) => {
  try {
    await ensureSchema();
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
    GET_DASHBOARD: getDashboard,
    GET_STUDENTS: () => listRows("Students"),
    CREATE_STUDENT: () => createStudent(payload),
    UPDATE_STUDENT: () => updateRow("Students", payload),
    DELETE_STUDENT: () => deleteRow("Students", payload.id),
    GET_TEACHERS: () => listRows("Teachers"),
    CREATE_TEACHER: () => createRow("Teachers", payload),
    UPDATE_TEACHER: () => updateRow("Teachers", payload),
    DELETE_TEACHER: () => deleteRow("Teachers", payload.id),
    GET_COURSES: () => listRows("Courses"),
    CREATE_COURSE: () => createRow("Courses", payload),
    UPDATE_COURSE: () => updateRow("Courses", payload),
    DELETE_COURSE: () => deleteRow("Courses", payload.id),
    GET_CLASSES: () => listRows("Classes"),
    CREATE_CLASS: () => createRow("Classes", payload),
    UPDATE_CLASS: () => updateRow("Classes", payload),
    DELETE_CLASS: () => deleteRow("Classes", payload.id),
    GET_ENROLLMENTS: () => listRows("Enrollments"),
    CREATE_ENROLLMENT: () => createEnrollment(payload),
    UPDATE_ENROLLMENT: () => updateEnrollment(payload),
    DELETE_ENROLLMENT: () => deleteRow("Enrollments", payload.id),
    GET_PAYMENTS: () => listRows("Payments"),
    CREATE_PAYMENT: () => createRow("Payments", payload),
    GET_DEBTS: getDebts,
    GET_ATTENDANCE: () => listRows("Attendance", { classId: payload.classId, month: payload.month }),
    CREATE_ATTENDANCE: () => createRow("Attendance", payload),
    UPDATE_ATTENDANCE: () => updateRow("Attendance", payload),
    UPSERT_ATTENDANCE: () => upsertAttendance(payload),
    GET_SALARIES: () => listRows("TeacherSalaries"),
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
      "GET_DASHBOARD",
      "GET_STUDENTS",
      "GET_TEACHERS",
      "GET_COURSES",
      "GET_CLASSES",
      "GET_ENROLLMENTS",
      "GET_PAYMENTS",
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
  return { id: user.id, username: user.username, fullName: user.fullName, token };
}

async function verifyToken(token) {
  if (!token) throw new Error("Unauthorized");
  const result = await getDb().execute({
    sql: "SELECT * FROM Sessions WHERE token = ? LIMIT 1",
    args: [token],
  });
  const session = result.rows[0];
  if (!session || new Date(String(session.expiresAt)).getTime() < Date.now()) {
    throw new Error("Session expired");
  }
  return session;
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

async function getDebts() {
  const [students, classes, enrollments, payments] = await Promise.all([
    listRows("Students"),
    listRows("Classes"),
    listRows("Enrollments"),
    listRows("Payments"),
  ]);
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

async function getDashboard() {
  const [students, classes, payments, salaries, debts] = await Promise.all([
    listRows("Students"),
    listRows("Classes"),
    listRows("Payments"),
    listRows("TeacherSalaries"),
    getDebts(),
  ]);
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

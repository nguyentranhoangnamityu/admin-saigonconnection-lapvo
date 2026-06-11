import { createClient } from "@libsql/client";
import crypto from "node:crypto";

const LOCAL_DB_URL = "file:./data/local.db";

export const TABLES = {
  Users: ["id", "username", "password", "fullName", "status"],
  Students: ["id", "studentCode", "fullName", "gender", "dateOfBirth", "phone", "parentName", "parentPhone", "address", "status", "note", "createdAt", "updatedAt"],
  Teachers: ["id", "teacherCode", "fullName", "phone", "email", "monthlySalary", "status", "note", "createdAt", "updatedAt"],
  Courses: ["id", "courseCode", "courseName", "description", "defaultTuitionFee", "totalSessions", "level", "status", "note", "createdAt", "updatedAt"],
  Classes: ["id", "classCode", "className", "courseId", "teacherId", "tuitionFee", "startDate", "endDate", "schedule", "status", "note", "createdAt", "updatedAt"],
  Enrollments: ["id", "studentId", "classId", "tuitionFee", "discount", "finalAmount", "enrollmentDate", "status", "note", "createdAt", "updatedAt"],
  Payments: ["id", "enrollmentId", "studentId", "classId", "paymentDate", "amount", "paymentMethod", "collector", "note", "createdAt", "updatedAt"],
  Attendance: ["id", "studentId", "classId", "classDate", "attendanceStatus", "note", "createdAt", "updatedAt"],
  TeacherSalaries: ["id", "teacherId", "month", "baseSalary", "allowance", "deduction", "totalSalary", "paymentStatus", "paymentDate", "note", "createdAt", "updatedAt"],
  DanhMuc: ["type", "value", "description", "status"],
};

const NUMERIC_COLUMNS = new Set([
  "monthlySalary",
  "defaultTuitionFee",
  "totalSessions",
  "tuitionFee",
  "discount",
  "finalAmount",
  "amount",
  "baseSalary",
  "allowance",
  "deduction",
  "totalSalary",
]);

let dbClient;
let schemaReady;

export function getDb() {
  if (!dbClient) {
    dbClient = createClient({
      url: process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || LOCAL_DB_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }
  return dbClient;
}

export async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = createSchema();
  }
  return schemaReady;
}

async function createSchema() {
  const db = getDb();
  for (const [table, columns] of Object.entries(TABLES)) {
    const columnSql = columns
      .map((column) => {
        if (column === "id") return "id TEXT PRIMARY KEY";
        if (NUMERIC_COLUMNS.has(column)) return `${column} REAL`;
        return `${column} TEXT`;
      })
      .join(", ");
    await db.execute(`CREATE TABLE IF NOT EXISTS ${table} (${columnSql})`);
  }
  await db.execute("CREATE TABLE IF NOT EXISTS Sessions (token TEXT PRIMARY KEY, userId TEXT, expiresAt TEXT)");
  await db.execute("CREATE INDEX IF NOT EXISTS idx_enrollments_class ON Enrollments(classId)");
  await db.execute("CREATE INDEX IF NOT EXISTS idx_payments_enrollment ON Payments(enrollmentId)");
  await db.execute("CREATE INDEX IF NOT EXISTS idx_attendance_class_month ON Attendance(classId, classDate)");

  const userCount = await db.execute("SELECT COUNT(*) as count FROM Users");
  if (Number(userCount.rows[0]?.count || 0) === 0) {
    await db.execute({
      sql: "INSERT INTO Users (id, username, password, fullName, status) VALUES (?, ?, ?, ?, ?)",
      args: ["usr-admin", "admin", "admin123", "Administrator", "ACTIVE"],
    });
  }
}

export function newId(prefix) {
  return `${prefix}-${crypto.randomUUID()}`;
}

export async function listRows(table, filters = {}) {
  const { where, args } = buildWhere(table, filters);
  const result = await getDb().execute({ sql: `SELECT * FROM ${table}${where}`, args });
  return result.rows.map(normalizeRow);
}

export async function listPageRows(table, { page = 1, pageSize = 20, search = "", filters = {} } = {}) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safePageSize = Math.min(Math.max(Number(pageSize) || 20, 1), 100);
  const { where, args } = buildWhere(table, filters, search);
  const offset = (safePage - 1) * safePageSize;
  const [countResult, rowsResult] = await Promise.all([
    getDb().execute({ sql: `SELECT COUNT(*) as count FROM ${table}${where}`, args }),
    getDb().execute({
      sql: `SELECT * FROM ${table}${where} ORDER BY COALESCE(updatedAt, createdAt, id) DESC LIMIT ? OFFSET ?`,
      args: [...args, safePageSize, offset],
    }),
  ]);
  const total = Number(countResult.rows[0]?.count || 0);
  return {
    rows: rowsResult.rows.map(normalizeRow),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(Math.ceil(total / safePageSize), 1),
  };
}

function buildWhere(table, filters = {}, search = "") {
  const columns = TABLES[table];
  const clauses = [];
  const args = [];
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === "") continue;
    if (key === "month" && table === "Attendance") {
      clauses.push("substr(classDate, 1, 7) = ?");
      args.push(value);
    } else if (columns.includes(key)) {
      clauses.push(`${key} = ?`);
      args.push(value);
    }
  }
  const keyword = String(search || "").trim();
  if (keyword) {
    clauses.push(`(${columns.map((column) => `${column} LIKE ?`).join(" OR ")})`);
    args.push(...columns.map(() => `%${keyword}%`));
  }
  return {
    where: clauses.length ? ` WHERE ${clauses.join(" AND ")}` : "",
    args,
  };
}

export async function findRow(table, id) {
  const result = await getDb().execute({ sql: `SELECT * FROM ${table} WHERE id = ? LIMIT 1`, args: [id] });
  return result.rows[0] ? normalizeRow(result.rows[0]) : null;
}

export async function createRow(table, payload) {
  const columns = TABLES[table];
  const now = new Date().toISOString();
  const row = {
    ...payload,
    id: payload.id || newId(table.toLowerCase()),
    createdAt: payload.createdAt || now,
    updatedAt: now,
  };
  const insertColumns = columns.filter((column) => row[column] !== undefined);
  const placeholders = insertColumns.map(() => "?").join(", ");
  await getDb().execute({
    sql: `INSERT INTO ${table} (${insertColumns.join(", ")}) VALUES (${placeholders})`,
    args: insertColumns.map((column) => row[column]),
  });
  return normalizeRow(row);
}

export async function updateRow(table, payload) {
  if (!payload.id) throw new Error("Missing id");
  const existing = await findRow(table, payload.id);
  if (!existing) throw new Error("Record not found");
  const columns = TABLES[table].filter((column) => column !== "id" && payload[column] !== undefined);
  const next = { ...existing, ...payload, updatedAt: new Date().toISOString() };
  const setColumns = [...new Set([...columns, "updatedAt"])];
  await getDb().execute({
    sql: `UPDATE ${table} SET ${setColumns.map((column) => `${column} = ?`).join(", ")} WHERE id = ?`,
    args: [...setColumns.map((column) => next[column]), payload.id],
  });
  return normalizeRow(next);
}

export async function deleteRow(table, id) {
  await getDb().execute({ sql: `DELETE FROM ${table} WHERE id = ?`, args: [id] });
  return true;
}

export async function replaceRows(table, rows) {
  await ensureSchema();
  const db = getDb();
  await db.execute(`DELETE FROM ${table}`);
  const columns = TABLES[table];
  for (const row of rows) {
    const payload = {};
    columns.forEach((column, index) => {
      payload[column] = row[index] ?? "";
    });
    await createRow(table, payload);
  }
}

function normalizeRow(row) {
  const out = {};
  Object.entries(row).forEach(([key, value]) => {
    out[key] = NUMERIC_COLUMNS.has(key) ? Number(value || 0) : value ?? "";
  });
  return out;
}

const SPREADSHEET_ID = "PASTE_GOOGLE_SHEET_ID_HERE";
const TOKEN_TTL_SECONDS = 60 * 60 * 12;
const API_VERSION = "2026-06-07-attendance-fast-v3";

const TABLES = {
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

const PUBLIC_ACTIONS = ["AUTH_LOGIN", "GET_HEALTH"];

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const action = body.action;
    const payload = body.payload || {};

    if (!PUBLIC_ACTIONS.includes(action)) {
      verifyToken(body.token);
    }

    const data = dispatch(action, payload);
    return json({ success: true, data });
  } catch (err) {
    return json({ success: false, error: err.message || String(err) });
  }
}

function doGet() {
  return json({ success: true, data: "ECMS Apps Script API is running. Use POST with action." });
}

function dispatch(action, payload) {
  const map = {
    GET_HEALTH: () => ({
      version: API_VERSION,
      actions: [
        "AUTH_LOGIN",
        "GET_DASHBOARD",
        "GET_STUDENTS",
        "CREATE_STUDENT",
        "UPDATE_STUDENT",
        "DELETE_STUDENT",
        "GET_TEACHERS",
        "CREATE_TEACHER",
        "UPDATE_TEACHER",
        "DELETE_TEACHER",
        "GET_COURSES",
        "CREATE_COURSE",
        "UPDATE_COURSE",
        "DELETE_COURSE",
        "GET_CLASSES",
        "CREATE_CLASS",
        "UPDATE_CLASS",
        "DELETE_CLASS",
        "GET_ENROLLMENTS",
        "CREATE_ENROLLMENT",
        "UPDATE_ENROLLMENT",
        "DELETE_ENROLLMENT",
        "GET_PAYMENTS",
        "CREATE_PAYMENT",
        "DELETE_PAYMENT",
        "GET_DEBTS",
        "GET_ATTENDANCE",
        "CREATE_ATTENDANCE",
        "UPDATE_ATTENDANCE",
        "UPSERT_ATTENDANCE",
        "GET_SALARIES",
        "CREATE_SALARY",
        "UPDATE_SALARY",
      ],
    }),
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
    DELETE_PAYMENT: () => deleteRow("Payments", payload.id),
    GET_DEBTS: getDebts,
    GET_ATTENDANCE: () => listAttendance(payload),
    CREATE_ATTENDANCE: () => createRow("Attendance", payload),
    UPDATE_ATTENDANCE: () => updateRow("Attendance", payload),
    UPSERT_ATTENDANCE: () => upsertAttendance(payload),
    GET_SALARIES: () => listRows("TeacherSalaries"),
    CREATE_SALARY: () => createSalary(payload),
    UPDATE_SALARY: () => updateSalary(payload),
  };
  if (!map[action]) throw new Error("Unsupported action: " + action);
  return map[action]();
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function ss() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function setupDatabase() {
  const book = ss();
  Object.keys(TABLES).forEach((name) => {
    let sheet = book.getSheetByName(name);
    if (!sheet) sheet = book.insertSheet(name);
    const headers = TABLES[name];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  });

  const users = listRows("Users");
  if (users.length === 0) {
    createRow("Users", {
      username: "admin",
      password: "admin123",
      fullName: "Administrator",
      status: "ACTIVE",
    });
  }
}

function sheetOf(name) {
  const sheet = ss().getSheetByName(name);
  if (!sheet) throw new Error("Missing sheet: " + name);
  return sheet;
}

function headersOf(name) {
  const sheet = sheetOf(name);
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
}

function listRows(name) {
  const sheet = sheetOf(name);
  const headers = headersOf(name);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return values
    .filter((row) => row.some((cell) => cell !== ""))
    .map((row) => {
      const obj = {};
      headers.forEach((header, index) => {
        obj[header] = row[index];
      });
      return normalizeRow(obj);
    });
}

function normalizeRow(row) {
  const out = {};
  Object.keys(row).forEach((key) => {
    const value = row[key];
    if (value instanceof Date) {
      out[key] = Utilities.formatDate(value, Session.getScriptTimeZone(), key === "month" ? "yyyy-MM" : "yyyy-MM-dd");
    } else {
      out[key] = value;
    }
  });
  return out;
}

function createRow(name, payload) {
  const sheet = sheetOf(name);
  const headers = headersOf(name);
  const now = new Date().toISOString();
  const row = Object.assign({}, payload, {
    id: payload.id || Utilities.getUuid(),
    createdAt: payload.createdAt || now,
    updatedAt: now,
  });
  sheet.appendRow(headers.map((header) => row[header] !== undefined ? row[header] : ""));
  return row;
}

function createStudent(payload) {
  const row = Object.assign({}, payload);
  if (!row.studentCode) {
    row.studentCode = generateStudentCode();
  }
  return createRow("Students", row);
}

function generateStudentCode() {
  const students = listRows("Students");
  const max = students.reduce((currentMax, student) => {
    const match = String(student.studentCode || "").match(/^HV(\d+)$/);
    return match ? Math.max(currentMax, Number(match[1])) : currentMax;
  }, 0);
  return "HV" + String(max + 1).padStart(3, "0");
}

function updateRow(name, payload) {
  if (!payload.id) throw new Error("Missing id");
  const sheet = sheetOf(name);
  const headers = headersOf(name);
  const data = listRows(name);
  const index = data.findIndex((row) => row.id === payload.id);
  if (index === -1) throw new Error("Record not found");
  const row = Object.assign({}, data[index], payload, { updatedAt: new Date().toISOString() });
  sheet.getRange(index + 2, 1, 1, headers.length).setValues([headers.map((header) => row[header] !== undefined ? row[header] : "")]);
  return row;
}

function deleteRow(name, id) {
  if (!id) throw new Error("Missing id");
  const rows = listRows(name);
  const index = rows.findIndex((row) => row.id === id);
  if (index === -1) throw new Error("Record not found");
  sheetOf(name).deleteRow(index + 2);
  return true;
}

function login(payload) {
  const users = listRows("Users");
  const user = users.find((item) => item.username === payload.username && item.password === payload.password && item.status === "ACTIVE");
  if (!user) throw new Error("Invalid username or password");
  const token = Utilities.getUuid();
  CacheService.getScriptCache().put("token:" + token, JSON.stringify({ id: user.id, username: user.username, fullName: user.fullName }), TOKEN_TTL_SECONDS);
  return { id: user.id, username: user.username, fullName: user.fullName, token };
}

function verifyToken(token) {
  if (!token) throw new Error("Unauthorized");
  const cached = CacheService.getScriptCache().get("token:" + token);
  if (!cached) throw new Error("Session expired");
  return JSON.parse(cached);
}

function createEnrollment(payload) {
  const tuitionFee = Number(payload.tuitionFee || 0);
  const discount = Number(payload.discount || 0);
  return createRow("Enrollments", Object.assign({}, payload, { tuitionFee, discount, finalAmount: tuitionFee - discount }));
}

function updateEnrollment(payload) {
  const tuitionFee = Number(payload.tuitionFee || 0);
  const discount = Number(payload.discount || 0);
  return updateRow("Enrollments", Object.assign({}, payload, { tuitionFee, discount, finalAmount: tuitionFee - discount }));
}

function createSalary(payload) {
  const baseSalary = Number(payload.baseSalary || 0);
  const allowance = Number(payload.allowance || 0);
  const deduction = Number(payload.deduction || 0);
  return createRow("TeacherSalaries", Object.assign({}, payload, { baseSalary, allowance, deduction, totalSalary: baseSalary + allowance - deduction }));
}

function updateSalary(payload) {
  const baseSalary = Number(payload.baseSalary || 0);
  const allowance = Number(payload.allowance || 0);
  const deduction = Number(payload.deduction || 0);
  return updateRow("TeacherSalaries", Object.assign({}, payload, { baseSalary, allowance, deduction, totalSalary: baseSalary + allowance - deduction }));
}

function upsertAttendance(payload) {
  const studentId = String(payload.studentId || "");
  const classId = String(payload.classId || "");
  const classDate = String(payload.classDate || "");
  const attendanceStatus = String(payload.attendanceStatus || "");
  if (!studentId || !classId || !classDate) throw new Error("Missing attendance key");
  const rows = listRows("Attendance");
  const existing = rows.find((row) => row.studentId === studentId && row.classId === classId && row.classDate === classDate);
  if (!attendanceStatus) {
    if (existing) deleteRow("Attendance", existing.id);
    return null;
  }
  if (existing) {
    return updateRow("Attendance", Object.assign({}, existing, payload));
  }
  return createRow("Attendance", payload);
}

function listAttendance(payload) {
  const classId = String(payload.classId || "");
  const month = String(payload.month || "");
  return listRows("Attendance").filter((item) => {
    const matchClass = !classId || item.classId === classId;
    const matchMonth = !month || String(item.classDate).slice(0, 7) === month;
    return matchClass && matchMonth;
  });
}

function getDebts() {
  const students = listRows("Students");
  const classes = listRows("Classes");
  const enrollments = listRows("Enrollments");
  const payments = listRows("Payments");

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
      studentName: student ? student.fullName : "",
      className: classItem ? classItem.className : "",
      finalAmount,
      paidAmount,
      debtAmount,
      debtStatus: paidAmount === 0 ? "UNPAID" : debtAmount > 0 ? "PARTIAL" : "PAID",
    };
  });
}

function getDashboard() {
  const students = listRows("Students");
  const classes = listRows("Classes");
  const payments = listRows("Payments");
  const salaries = listRows("TeacherSalaries");
  const month = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM");
  return {
    totalActiveStudents: students.filter((item) => item.status === "ACTIVE").length,
    currentMonthRevenue: payments
      .filter((item) => String(item.paymentDate).slice(0, 7) === month)
      .reduce((sum, item) => sum + Number(item.amount || 0), 0),
    tuitionDebt: getDebts().reduce((sum, item) => sum + Number(item.debtAmount || 0), 0),
    teacherSalaryThisMonth: salaries
      .filter((item) => String(item.month).slice(0, 7) === month)
      .reduce((sum, item) => sum + Number(item.totalSalary || 0), 0),
    activeClasses: classes.filter((item) => item.status === "ACTIVE").length,
    studentsOnHold: students.filter((item) => item.status === "ON_HOLD").length,
    studentsDropped: students.filter((item) => item.status === "DROPPED").length,
  };
}

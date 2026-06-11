import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { TABLES, ensureSchema, replaceRows } from "./db.js";

const CSV_FILES = {
  Users: "Users.csv",
  Students: "Students.csv",
  Teachers: "Teachers.csv",
  Courses: "Courses.csv",
  Classes: "Classes.csv",
  Enrollments: "Enrollments.csv",
  Payments: "Payments.csv",
  Attendance: "Attendance.csv",
  TeacherSalaries: "TeacherSalaries.csv",
  DanhMuc: "DanhMuc.csv",
};

await ensureSchema();

for (const [table, fileName] of Object.entries(CSV_FILES)) {
  const filePath = path.join(process.cwd(), "mock-data", fileName);
  const csv = await fs.readFile(filePath, "utf8");
  const rows = parseCsv(csv);
  const headers = rows.shift();
  const expected = TABLES[table];
  if (headers.join(",") !== expected.join(",")) {
    throw new Error(`Header mismatch for ${table}: ${headers.join(",")}`);
  }
  await replaceRows(table, rows);
  console.log(`Seeded ${table}: ${rows.length} rows`);
}

function parseCsv(csv) {
  return csv
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => line.split(",").map((cell) => cell.trim()));
}

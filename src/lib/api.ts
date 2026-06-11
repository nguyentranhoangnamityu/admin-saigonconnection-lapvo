import axios from "axios";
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
import { mockRequest } from "./mock";

const API_URL = (import.meta.env.VITE_API_URL || import.meta.env.VITE_APPS_SCRIPT_URL) as string | undefined;
const TOKEN_KEY = "ecms_token";
const USER_KEY = "ecms_user";

type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

export const auth = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  getUser: () => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  },
  setUser: (user: User) => {
    localStorage.setItem(TOKEN_KEY, user.token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

async function request<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  if (!API_URL) return mockRequest<T>(action, payload);

  const response = await axios.post<ApiResponse<T>>(
    API_URL,
    JSON.stringify({
      action,
      token: auth.getToken(),
      payload,
    }),
    {
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
    },
  );

  if (!response.data.success) {
    throw new Error(response.data.error || "API request failed");
  }

  return response.data.data as T;
}

export const api = {
  login: (username: string, password: string) => request<User>("AUTH_LOGIN", { username, password }),
  dashboard: () => request<Dashboard>("GET_DASHBOARD"),
  students: {
    list: () => request<Student[]>("GET_STUDENTS"),
    create: (payload: Partial<Student>) => request<Student>("CREATE_STUDENT", payload),
    update: (payload: Partial<Student> & { id: string }) => request<Student>("UPDATE_STUDENT", payload),
    remove: (id: string) => request<boolean>("DELETE_STUDENT", { id }),
  },
  teachers: {
    list: () => request<Teacher[]>("GET_TEACHERS"),
    create: (payload: Partial<Teacher>) => request<Teacher>("CREATE_TEACHER", payload),
    update: (payload: Partial<Teacher> & { id: string }) => request<Teacher>("UPDATE_TEACHER", payload),
    remove: (id: string) => request<boolean>("DELETE_TEACHER", { id }),
  },
  courses: {
    list: () => request<Course[]>("GET_COURSES"),
    create: (payload: Partial<Course>) => request<Course>("CREATE_COURSE", payload),
    update: (payload: Partial<Course> & { id: string }) => request<Course>("UPDATE_COURSE", payload),
    remove: (id: string) => request<boolean>("DELETE_COURSE", { id }),
  },
  classes: {
    list: () => request<Class[]>("GET_CLASSES"),
    create: (payload: Partial<Class>) => request<Class>("CREATE_CLASS", payload),
    update: (payload: Partial<Class> & { id: string }) => request<Class>("UPDATE_CLASS", payload),
    remove: (id: string) => request<boolean>("DELETE_CLASS", { id }),
  },
  enrollments: {
    list: () => request<Enrollment[]>("GET_ENROLLMENTS"),
    create: (payload: Partial<Enrollment>) => request<Enrollment>("CREATE_ENROLLMENT", payload),
    update: (payload: Partial<Enrollment> & { id: string }) => request<Enrollment>("UPDATE_ENROLLMENT", payload),
    remove: (id: string) => request<boolean>("DELETE_ENROLLMENT", { id }),
  },
  payments: {
    list: () => request<Payment[]>("GET_PAYMENTS"),
    create: (payload: Partial<Payment>) => request<Payment>("CREATE_PAYMENT", payload),
  },
  debts: () => request<Debt[]>("GET_DEBTS"),
  attendance: {
    list: (payload: { classId?: string; month?: string } = {}) => request<Attendance[]>("GET_ATTENDANCE", payload),
    create: (payload: Partial<Attendance>) => request<Attendance>("CREATE_ATTENDANCE", payload),
    update: (payload: Partial<Attendance> & { id: string }) => request<Attendance>("UPDATE_ATTENDANCE", payload),
    upsert: (payload: Partial<Attendance>) => request<Attendance | null>("UPSERT_ATTENDANCE", payload),
  },
  salaries: {
    list: () => request<TeacherSalary[]>("GET_SALARIES"),
    create: (payload: Partial<TeacherSalary>) => request<TeacherSalary>("CREATE_SALARY", payload),
    update: (payload: Partial<TeacherSalary> & { id: string }) => request<TeacherSalary>("UPDATE_SALARY", payload),
  },
};

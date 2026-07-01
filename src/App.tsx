import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  BookOpen,
  CalendarCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Printer,
  ReceiptText,
  Search,
  School,
  Trash2,
  UserRound,
  UsersRound,
  WalletCards,
} from "lucide-react";
import dayjs from "dayjs";
import { type ReactElement, type ReactNode, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, NavLink, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { Badge, Button, Card, Field, GhostButton, Input, Select, StateBox, FeedbackProvider, useFeedback, FullScreenLoading } from "./components/ui";
import { api, auth } from "./lib/api";
import { cn, currentMonth, formatDate, formatVnd, isValidDate, normalize, toApiDate, today } from "./lib/utils";
import brandLogo from "./assets/logo.svg";
import planeIcon from "./assets/plane.svg";
import type {
  Attendance,
  AttendanceData,
  AttendanceStatus,
  Class,
  Course,
  Dashboard,
  Debt,
  Enrollment,
  PaginatedResult,
  PaginationParams,
  Payment,
  Student,
  Teacher,
  TeacherSalary,
} from "./types";

type Option = { label: string; value: string };
type FieldConfig = {
  name: string;
  label: string;
  type?: "text" | "date" | "number" | "email" | "select" | "month";
  options?: Option[];
  hidden?: boolean;
};
type Column<T> = {
  key: keyof T | string;
  label: string;
  render?: (row: T) => ReactNode;
};

const studentStatus: Option[] = [
  { value: "ACTIVE", label: "Đang học" },
  { value: "ON_HOLD", label: "Bảo lưu" },
  { value: "DROPPED", label: "Nghỉ học" },
];
const teacherStatus: Option[] = [
  { value: "ACTIVE", label: "Đang dạy" },
  { value: "INACTIVE", label: "Nghỉ" },
];
const courseStatus: Option[] = [
  { value: "ACTIVE", label: "Đang hoạt động" },
  { value: "FINISHED", label: "Kết thúc" },
  { value: "PAUSED", label: "Tạm dừng" },
];
const enrollmentStatus: Option[] = [
  { value: "ACTIVE", label: "Đang học" },
  { value: "ON_HOLD", label: "Bảo lưu" },
  { value: "DROPPED", label: "Nghỉ học" },
  { value: "COMPLETED", label: "Hoàn thành" },
];
const paymentMethods: Option[] = [
  { value: "CASH", label: "Tiền mặt" },
  { value: "BANK_TRANSFER", label: "Chuyển khoản" },
];
const attendanceStatus: Option[] = [
  { value: "PRESENT", label: "Có mặt" },
  { value: "ABSENT", label: "Vắng" },
  { value: "LATE", label: "Đi trễ" },
  { value: "EXCUSED", label: "Có phép" },
];
const paymentStatus: Option[] = [
  { value: "UNPAID", label: "Chưa thanh toán" },
  { value: "PAID", label: "Đã thanh toán" },
];

const labelOf = (options: Option[], value?: string) => options.find((item) => item.value === value)?.label || value || "";
const statusTone = (value?: string) => {
  if (["ACTIVE", "PRESENT", "PAID"].includes(value || "")) return "green";
  if (["ON_HOLD", "PAUSED", "PARTIAL", "LATE", "EXCUSED"].includes(value || "")) return "amber";
  if (["DROPPED", "FINISHED", "UNPAID", "ABSENT", "INACTIVE"].includes(value || "")) return "red";
  return "slate";
};
const attendanceMarks: Record<string, string> = {
  PRESENT: "✓",
  ABSENT: "V",
  LATE: "T",
  EXCUSED: "P",
};
const attendanceCellClass: Record<string, string> = {
  PRESENT: "bg-emerald-50 text-emerald-700",
  ABSENT: "bg-rose-50 text-rose-700",
  LATE: "bg-amber-50 text-amber-800",
  EXCUSED: "bg-sky-50 text-sky-700",
};
const attendancePickerOptions: Array<{ value: AttendanceStatus | ""; label: string }> = [
  { value: "PRESENT", label: "Có mặt" },
  { value: "ABSENT", label: "Vắng" },
  { value: "LATE", label: "Đi trễ" },
  { value: "EXCUSED", label: "Có phép" },
  { value: "", label: "Xóa" },
];
const DATA_STALE_TIME = 60_000;

function LoginPage() {
  const navigate = useNavigate();
  const { showToast } = useFeedback();
  const [error, setError] = useState("");
  const form = useForm({
    resolver: zodResolver(
      z.object({
        username: z.string().min(1, "Nhập username"),
        password: z.string().min(1, "Nhập password"),
      }),
    ),
    defaultValues: { username: "admin", password: "admin123" },
  });
  const mutation = useMutation({
    mutationFn: (values: { username: string; password: string }) => api.login(values.username, values.password),
    onSuccess: (user) => {
      auth.setUser(user);
      navigate("/");
      showToast("Đăng nhập Crew thành công!", "success");
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Đăng nhập thất bại");
      showToast(err instanceof Error ? err.message : "Đăng nhập thất bại", "error");
    },
  });

  return (
    <main className="relative grid min-h-screen place-items-center bg-[#fdfbf7] p-4 overflow-hidden">
      <FullScreenLoading show={mutation.isPending} />
      {/* Decorative Background Shapes */}
      <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#e8e6e1_1px,transparent_1px)] [background-size:24px_24px]" />
      <div className="absolute -top-40 -right-40 h-[400px] w-[400px] rounded-full bg-brand-gold/5 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 h-[500px] w-[500px] rounded-full bg-brand-red/5 blur-3xl pointer-events-none" />
      
      {/* Floating Plane Decoration */}
      <div className="absolute top-[10%] left-[10%] w-16 h-16 opacity-10 animate-[bounce_6s_infinite] pointer-events-none">
        <img src={planeIcon} alt="Plane Icon" className="w-full h-full object-contain" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Boarding Pass Mockup Wrapper */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden border-l-8 border-brand-red">
          {/* Header Ticket Section */}
          <div className="p-6 border-b border-dashed border-slate-200 bg-slate-50/50">
            <div className="flex justify-between items-start mb-4">
              <img src={brandLogo} alt="Saigon Connection Lấp Vò" className="h-12 w-auto" />
              <div className="text-right">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-maroon bg-brand-gold/20 px-2 py-0.5 rounded-full">
                  Flight Deck
                </span>
                <div className="text-[10px] font-bold text-slate-400 mt-1">SGC-LVO-2026</div>
              </div>
            </div>
            <div className="mt-6 flex justify-between items-center text-sm border-t border-slate-100 pt-4">
              <div>
                <span className="block text-[10px] font-extrabold text-slate-400 uppercase">Khởi hành (Origin)</span>
                <span className="font-extrabold text-slate-800 text-base">LVO (Lấp Vò)</span>
              </div>
              <div className="text-brand-red animate-pulse text-lg">✈️</div>
              <div className="text-right">
                <span className="block text-[10px] font-extrabold text-slate-400 uppercase">Điểm đến (Destination)</span>
                <span className="font-extrabold text-slate-800 text-base">GLO (Global)</span>
              </div>
            </div>
          </div>

          {/* Form Content Ticket Section */}
          <div className="p-6 bg-white space-y-6">
            <div className="text-center">
              <h1 className="text-lg font-black uppercase tracking-wider text-slate-800">
                Làm thủ tục lên tàu bay
              </h1>
              <p className="text-xs font-bold text-slate-400 mt-1">
                Vui lòng điền tài khoản Crew để truy cập Control Tower
              </p>
            </div>

            <form className="space-y-4" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
              <Field label="Tài khoản (Username)" error={form.formState.errors.username?.message}>
                <Input {...form.register("username")} autoComplete="username" placeholder="Nhập username" />
              </Field>
              <Field label="Mật khẩu (Password)" error={form.formState.errors.password?.message}>
                <Input {...form.register("password")} type="password" autoComplete="current-password" placeholder="Nhập password" />
              </Field>
              {error ? <div className="rounded-xl border border-red-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</div> : null}
              
              <Button className="w-full h-11 text-sm tracking-wider uppercase" disabled={mutation.isPending}>
                {mutation.isPending ? "Đang xử lý..." : "Cất cánh (Login)"}
              </Button>
            </form>
          </div>

          {/* Ticket Footer / Stub Decoration */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-bold">
            <div className="font-mono">
              ||||| | |||| || ||||| | ||| |||| |
            </div>
            <div>
              Mock account: admin / admin123
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function Protected({ children }: { children: ReactElement }) {
  return auth.getToken() ? children : <Navigate to="/login" replace />;
}

function AppLayout() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menu = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard },
    { to: "/students", label: "Học viên", icon: GraduationCap },
    { to: "/courses", label: "Khóa học", icon: BookOpen },
    { to: "/classes", label: "Lớp học", icon: School },
    { to: "/enrollments", label: "Đăng ký học", icon: ReceiptText },
    { to: "/payments", label: "Thu học phí", icon: Banknote },
    { to: "/debts", label: "Công nợ", icon: WalletCards },
    { to: "/attendance", label: "Điểm danh", icon: CalendarCheck },
    { to: "/teachers", label: "Giáo viên", icon: UserRound },
    { to: "/salaries", label: "Lương giáo viên", icon: UsersRound },
  ];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[288px_1fr]">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 w-72 border-r border-slate-200 bg-white p-5 transition lg:static lg:translate-x-0 flex flex-col justify-between shadow-[4px_0_24px_rgba(0,0,0,0.02)]",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div>
          <div className="mb-8 flex items-center justify-between border-b border-slate-100 pb-5 px-1">
            <img src={brandLogo} alt="Saigon Connection" className="h-10 w-auto" />
          </div>
          <nav className="space-y-1.5">
            {menu.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-bold text-slate-600 transition-all duration-200 hover:bg-slate-50 hover:text-brand-red",
                    isActive && "bg-gradient-to-r from-brand-red to-brand-maroon text-white hover:bg-none hover:text-white shadow-md shadow-brand-red/10",
                  )
                }
              >
                <item.icon size={18} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <button
          className="mt-8 flex items-center gap-3 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition-all duration-200 hover:bg-rose-50 hover:text-brand-red hover:border-brand-red"
          onClick={() => {
            auth.logout();
            navigate("/login");
          }}
        >
          <LogOut size={18} />
          Đăng xuất Crew
        </button>
      </aside>
      <div className="min-w-0 bg-[#fdfbf7]">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button className="rounded-md border border-slate-200 p-2 text-slate-600 hover:text-brand-red hover:border-brand-red" onClick={() => setOpen(true)}>
            <Menu size={18} />
          </button>
          <img src={brandLogo} alt="Saigon Connection" className="h-8 w-auto" />
        </header>
        <main className="mx-auto max-w-7xl p-4 lg:p-8">
          <Routes>
            <Route index element={<DashboardPage />} />
            <Route path="students" element={<StudentsPage />} />
            <Route path="teachers" element={<TeachersPage />} />
            <Route path="courses" element={<CoursesPage />} />
            <Route path="courses/:courseId" element={<CourseDetailPage />} />
            <Route path="classes" element={<ClassesPage />} />
            <Route path="classes/:classId" element={<ClassDetailPage />} />
            <Route path="enrollments" element={<EnrollmentsPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="debts" element={<DebtsPage />} />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="salaries" element={<SalariesPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function PageTitle({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6 relative pb-2 border-b border-slate-200/60">
      <h1 className="text-2xl font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
        <span className="inline-block w-1.5 h-6 bg-brand-red rounded-full" />
        {title}
      </h1>
      <p className="mt-1 text-xs font-bold text-slate-400 tracking-wide pl-3.5">{description}</p>
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="text-base font-black text-slate-800">{title}</div>
          <GhostButton className="h-8 w-8 rounded-full p-0" type="button" onClick={onClose} title="Đóng">
            ×
          </GhostButton>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function DashboardPage() {
  const query = useQuery({ queryKey: ["dashboard"], queryFn: api.dashboard });
  const cards = (data?: Dashboard) => [
    { label: "Học viên đang học", value: data?.totalActiveStudents || 0 },
    { label: "Doanh thu tháng", value: <Money value={data?.currentMonthRevenue || 0} tone="income" /> },
    { label: "Công nợ học phí", value: <Money value={data?.tuitionDebt || 0} tone="debt" /> },
    { label: "Lương giáo viên tháng", value: <Money value={data?.teacherSalaryThisMonth || 0} /> },
    { label: "Lớp đang hoạt động", value: data?.activeClasses || 0 },
    { label: "Học viên bảo lưu", value: data?.studentsOnHold || 0 },
    { label: "Học viên nghỉ học", value: data?.studentsDropped || 0 },
  ];
  return (
    <>
      <FullScreenLoading show={query.isLoading} />
      <PageTitle title="Dashboard" description="Tổng quan vận hành trung tâm trong tháng hiện tại." />
      {query.error ? <StateBox>Không tải được dashboard</StateBox> : null}
      {query.data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards(query.data).map((card, idx) => {
            const borderColors = [
              "border-t-brand-red",
              "border-t-brand-gold",
              "border-t-brand-sky",
              "border-t-brand-maroon",
              "border-t-emerald-500",
              "border-t-amber-500",
              "border-t-rose-500",
            ];
            const borderClass = borderColors[idx % borderColors.length];
            return (
              <Card key={card.label} className={cn("p-5 border-t-4 bg-white transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5", borderClass)}>
                <div className="text-xs font-extrabold uppercase tracking-widest text-slate-400">{card.label}</div>
                <div className="mt-3 text-2xl font-black text-slate-800">{card.value}</div>
              </Card>
            );
          })}
        </div>
      ) : null}
    </>
  );
}

function EntityForm({
  title,
  fields,
  schema,
  initialValues,
  onCancel,
  onSubmit,
  submitting,
}: {
  title: string;
  fields: FieldConfig[];
  schema: z.ZodType;
  initialValues: Record<string, unknown>;
  onCancel: () => void;
  onSubmit: (values: Record<string, unknown>) => void;
  submitting: boolean;
}) {
  const form = useForm<Record<string, unknown>>({
    resolver: zodResolver(schema as never) as never,
    defaultValues: Object.fromEntries(
      Object.entries(initialValues).map(([key, value]) => [
        key,
        fields.some((field) => field.name === key && field.type === "date")
          ? formatDate(String(value || ""))
          : value,
      ]),
    ),
  });
  const submit = (values: Record<string, unknown>) => {
    const dateFields = fields.filter((field) => field.type === "date");
    const invalidField = dateFields.find((field) => !isValidDate(values[field.name]));
    if (invalidField) {
      form.setError(invalidField.name, { message: "Ngày phải đúng định dạng dd/mm/yyyy" });
      return;
    }
    onSubmit({
      ...values,
      ...Object.fromEntries(dateFields.map((field) => [field.name, toApiDate(values[field.name])])),
    });
  };
  return (
    <div>
      <form className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" onSubmit={form.handleSubmit(submit)}>
        {fields
          .filter((field) => !field.hidden)
          .map((field) => (
            <Field key={field.name} label={field.label} error={form.formState.errors[field.name]?.message as string}>
              {field.type === "select" ? (
                <SearchableSelect
                  value={String(form.watch(field.name) || "")}
                  options={field.options || []}
                  placeholder="Chọn"
                  onChange={(value) => form.setValue(field.name, value, { shouldDirty: true, shouldValidate: true })}
                />
              ) : (
                <Input
                  type={field.type === "date" ? "text" : field.type || "text"}
                  inputMode={field.type === "date" ? "numeric" : undefined}
                  placeholder={field.type === "date" ? "dd/mm/yyyy" : undefined}
                  maxLength={field.type === "date" ? 10 : undefined}
                  {...form.register(field.name)}
                />
              )}
            </Field>
          ))}
        <div className="flex items-end gap-2 md:col-span-2 xl:col-span-3">
          <Button disabled={submitting}>{submitting ? "Đang lưu..." : "Lưu"}</Button>
          <GhostButton type="button" onClick={onCancel}>
            Hủy
          </GhostButton>
        </div>
      </form>
    </div>
  );
}

function SearchableSelect({
  value,
  options,
  placeholder,
  onChange,
}: {
  value: string;
  options: Option[];
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  const selectedLabel = options.find((option) => option.value === value)?.label || "";
  const [query, setQuery] = useState(selectedLabel);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) setQuery(selectedLabel);
  }, [selectedLabel, open]);
  const normalizedQuery = normalize(query);
  const filteredOptions = options.filter((option) => normalize(`${option.label} ${option.value}`).includes(normalizedQuery));
  return (
    <div className="relative">
      <Input
        value={query}
        placeholder={placeholder || "Chọn"}
        onFocus={() => {
          setOpen(true);
          setQuery(selectedLabel);
        }}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        autoComplete="off"
      />
      {open ? (
        <div className="absolute left-0 right-0 top-10 z-50 max-h-56 overflow-y-auto rounded-md border border-slate-200 bg-white p-1 shadow-lg">
          <button
            type="button"
            className={cn("flex w-full rounded px-3 py-2 text-left text-sm font-semibold text-slate-500 hover:bg-slate-50", !value && "bg-slate-50 text-brand-red")}
            onMouseDown={(event) => {
              event.preventDefault();
              onChange("");
              setQuery("");
              setOpen(false);
            }}
          >
            {placeholder || "Chọn"}
          </button>
          {filteredOptions.length ? (
            filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={cn("flex w-full rounded px-3 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50", option.value === value && "bg-slate-50 text-brand-red")}
                onMouseDown={(event) => {
                  event.preventDefault();
                  onChange(option.value);
                  setQuery(option.label);
                  setOpen(false);
                }}
              >
                {option.label}
              </button>
            ))
          ) : (
            <div className="px-3 py-2 text-sm font-semibold text-slate-400">Không có kết quả</div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function DataTable<T extends { id?: string }>({
  rows,
  columns,
  onEdit,
  onDelete,
}: {
  rows: T[];
  columns: Column<T>[];
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
}) {
  if (!rows.length) return <StateBox>Chưa có dữ liệu phù hợp</StateBox>;
  return (
    <Card className="overflow-hidden border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-sm">
          <thead className="bg-[#fdfbf7] border-b border-slate-200 text-left text-[11px] uppercase tracking-wider text-slate-500 font-extrabold">
            <tr>
              {columns.map((column) => (
                <th key={String(column.key)} className="px-4 py-3.5 font-extrabold">
                  {column.label}
                </th>
              ))}
              {(onEdit || onDelete) && <th className="w-28 px-4 py-3.5 text-right font-extrabold">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.map((row, index) => (
              <tr key={row.id || index} className="hover:bg-[#fdfbf7]/50 transition-colors duration-200">
                {columns.map((column) => (
                  <td key={String(column.key)} className="px-4 py-3 align-middle font-medium text-slate-700">
                    {column.render ? column.render(row) : String(row[column.key as keyof T] ?? "")}
                  </td>
                ))}
                {(onEdit || onDelete) && (
                  <td className="px-4 py-3 align-middle text-right">
                    <div className="flex justify-end gap-1.5">
                      {onEdit && (
                        <GhostButton className="h-8 w-8 p-0 rounded-full border-slate-200" onClick={() => onEdit(row)} title="Sửa">
                          <Pencil size={14} />
                        </GhostButton>
                      )}
                      {onDelete && (
                        <GhostButton className="h-8 w-8 p-0 rounded-full border-slate-200 text-rose-600 hover:text-white hover:bg-rose-500 hover:border-rose-500" onClick={() => onDelete(row)} title="Xóa">
                          <Trash2 size={14} />
                        </GhostButton>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function PaginationBar({
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return (
    <div className="mt-3 flex flex-col gap-3 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
      <div>
        Hiển thị {start}-{end} / {total}
      </div>
      <div className="flex items-center gap-2">
        <Select
          className="h-9 w-24"
          value={String(pageSize)}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          {[10, 20, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size} dòng
            </option>
          ))}
        </Select>
        <GhostButton className="h-9 px-3" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Trước
        </GhostButton>
        <span className="min-w-20 text-center font-semibold text-slate-700">
          {page}/{totalPages}
        </span>
        <GhostButton className="h-9 px-3" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Sau
        </GhostButton>
      </div>
    </div>
  );
}

function CrudPage<T extends { id: string }>({
  title,
  description,
  queryKey,
  listFn,
  createFn,
  updateFn,
  deleteFn,
  fields,
  schema,
  defaults,
  columns,
  filterOptions,
  filterKey,
}: {
  title: string;
  description: string;
  queryKey: string;
  listFn: (payload: PaginationParams) => Promise<PaginatedResult<T>>;
  createFn: (payload: Record<string, unknown>) => Promise<T>;
  updateFn: (payload: Record<string, unknown> & { id: string }) => Promise<T>;
  deleteFn?: (id: string) => Promise<boolean>;
  fields: FieldConfig[];
  schema: z.ZodType;
  defaults: Record<string, unknown>;
  columns: Column<T>[];
  filterOptions?: Option[];
  filterKey?: keyof T;
}) {
  const queryClient = useQueryClient();
  const { showToast, confirm } = useFeedback();
  const [editing, setEditing] = useState<T | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const filters = filter && filterKey ? { [String(filterKey)]: filter } : {};
  const query = useQuery({
    queryKey: [queryKey, page, pageSize, search, filter],
    queryFn: () => listFn({ page, pageSize, search, filters }),
    placeholderData: (previous) => previous,
  });
  useEffect(() => {
    setPage(1);
  }, [search, filter, pageSize]);
  const save = useMutation({
    mutationFn: (values: Record<string, unknown>) =>
      editing ? updateFn({ ...values, id: editing.id }) : createFn(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      queryClient.invalidateQueries({ queryKey: ["lookups"] });
      queryClient.invalidateQueries({ queryKey: ["payments-data"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-data"] });
      queryClient.invalidateQueries({ queryKey: ["salaries-data"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["debts"] });
      setShowForm(false);
      setEditing(null);
      showToast(editing ? "Cập nhật dữ liệu thành công!" : "Thêm dữ liệu thành công!", "success");
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : "Thao tác thất bại", "error");
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => (deleteFn ? deleteFn(id) : Promise.resolve(false)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      queryClient.invalidateQueries({ queryKey: ["lookups"] });
      queryClient.invalidateQueries({ queryKey: ["payments-data"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-data"] });
      queryClient.invalidateQueries({ queryKey: ["salaries-data"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      showToast("Xóa dữ liệu thành công!", "success");
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : "Xóa dữ liệu thất bại", "error");
    },
  });
  const rows = query.data?.rows || [];

  return (
    <>
      <FullScreenLoading show={query.isLoading || save.isPending || remove.isPending} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageTitle title={title} description={description} />
        <Button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
        >
          <Plus size={16} />
          Thêm
        </Button>
      </div>
      {showForm ? (
        <Modal
          title={editing ? "Cập nhật dữ liệu" : "Thêm dữ liệu"}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
        >
          <EntityForm
            title={editing ? "Cập nhật dữ liệu" : "Thêm dữ liệu"}
            fields={fields}
            schema={schema}
            initialValues={{ ...defaults, ...(editing || {}) }}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
            onSubmit={(values) => save.mutate(values)}
            submitting={save.isPending}
          />
        </Modal>
      ) : null}
      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
          <Input className="pl-9" placeholder="Tìm kiếm..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {filterOptions ? (
          <Select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {filterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        ) : null}
      </div>
      {query.error ? <StateBox>Không tải được dữ liệu</StateBox> : null}
      {query.data ? (
        <>
          <DataTable
            rows={rows}
            columns={columns}
            onEdit={(row) => {
              setEditing(row);
              setShowForm(true);
            }}
            onDelete={
              deleteFn
                ? (row) => {
                    const itemLabel = title.toLowerCase();
                    confirm({
                      title: `Xác nhận xóa ${itemLabel}`,
                      message: `Bạn có chắc chắn muốn xóa ${itemLabel} này không? Thao tác này không thể hoàn tác.`,
                      confirmLabel: "Xóa",
                      cancelLabel: "Hủy",
                      onConfirm: () => remove.mutate(row.id),
                    });
                  }
                : undefined
            }
          />
          <PaginationBar
            page={query.data.page}
            pageSize={query.data.pageSize}
            total={query.data.total}
            totalPages={query.data.totalPages}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </>
      ) : null}
    </>
  );
}

const text = z.string().min(1, "Bắt buộc");
const optionalText = z.string().optional();
const money = z.coerce.number().min(0, "Không âm");

function StatGrid({ items }: { items: Array<{ label: string; value: ReactNode }> }) {
  return (
    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="border-t-4 border-t-brand-red p-4">
          <div className="text-xs font-extrabold uppercase tracking-widest text-slate-400">{item.label}</div>
          <div className="mt-2 text-xl font-black text-slate-800">{item.value}</div>
        </Card>
      ))}
    </div>
  );
}

function Money({ value, tone = "neutral" }: { value: number; tone?: "neutral" | "income" | "debt" }) {
  const tones = {
    neutral: "border-amber-200 bg-amber-50 text-amber-800",
    income: "border-emerald-200 bg-emerald-50 text-emerald-700",
    debt: "border-rose-200 bg-rose-50 text-rose-700",
  };
  return (
    <span className={cn("inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-sm font-black", tones[tone])}>
      {formatVnd(value)}
    </span>
  );
}

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function paidByEnrollment(payments: Payment[], enrollmentId: string) {
  return payments
    .filter((payment) => payment.enrollmentId === enrollmentId)
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
}

function CoursesOverviewHint() {
  const lookups = useQuery({ queryKey: ["lookups"], queryFn: api.lookups, staleTime: DATA_STALE_TIME });
  const courses = lookups.data?.courses || [];
  const classes = lookups.data?.classes || [];
  const enrollments = lookups.data?.enrollments || [];
  return (
    <StatGrid
      items={[
        { label: "Tổng khóa học", value: courses.length },
        { label: "Lớp đang mở", value: classes.filter((item) => item.status === "ACTIVE").length },
        { label: "Học viên đang học", value: enrollments.filter((item) => item.status === "ACTIVE").length },
        { label: "Khóa có lớp", value: courses.filter((course) => classes.some((item) => item.courseId === course.id)).length },
      ]}
    />
  );
}

function CourseDetailPage() {
  const { courseId = "" } = useParams();
  const lookups = useQuery({ queryKey: ["lookups"], queryFn: api.lookups, staleTime: DATA_STALE_TIME });
  const paymentsData = useQuery({ queryKey: ["payments-data"], queryFn: api.paymentsData, staleTime: DATA_STALE_TIME });
  const course = lookups.data?.courses.find((item) => item.id === courseId);
  const classes = (lookups.data?.classes || []).filter((item) => item.courseId === courseId);
  const teachers = lookups.data?.teachers || [];
  const enrollments = lookups.data?.enrollments || [];
  const payments = paymentsData.data?.payments || [];
  const classRows = classes.map((classItem) => {
    const classEnrollments = enrollments.filter((item) => item.classId === classItem.id && item.status === "ACTIVE");
    const expectedAmount = classEnrollments.reduce((sum, item) => sum + Number(item.finalAmount || 0), 0);
    const paidAmount = classEnrollments.reduce((sum, item) => sum + paidByEnrollment(payments, item.id), 0);
    return { ...classItem, studentCount: classEnrollments.length, paidAmount, debtAmount: Math.max(expectedAmount - paidAmount, 0) };
  });
  const activeClassCount = classRows.filter((item) => item.status === "ACTIVE").length;
  const studentCount = classRows.reduce((sum, item) => sum + item.studentCount, 0);
  const paidAmount = classRows.reduce((sum, item) => sum + item.paidAmount, 0);
  const debtAmount = classRows.reduce((sum, item) => sum + item.debtAmount, 0);
  const teacherName = (id: string) => teachers.find((teacher) => teacher.id === id)?.fullName || id;

  return (
    <>
      <FullScreenLoading show={lookups.isLoading || paymentsData.isLoading} />
      <div className="mb-4">
        <Link className="text-sm font-bold text-brand-red hover:underline" to="/courses">← Khóa học</Link>
      </div>
      {course ? (
        <>
          <PageTitle title={course.courseName} description={`${course.courseCode} • ${course.level || "Chưa có cấp độ"} • ${course.totalSessions} buổi`} />
          <StatGrid
            items={[
              { label: "Lớp đang mở", value: activeClassCount },
              { label: "Học viên đang học", value: studentCount },
              { label: "Đã thu", value: <Money value={paidAmount} tone="income" /> },
              { label: "Công nợ", value: <Money value={debtAmount} tone="debt" /> },
            ]}
          />
          <DataTable
            rows={classRows}
            columns={[
              { key: "className", label: "Lớp", render: (row) => <Link className="font-black text-brand-red hover:underline" to={`/classes/${row.id}`}>{row.className}</Link> },
              { key: "teacherId", label: "Giáo viên", render: (row) => teacherName(row.teacherId) },
              { key: "schedule", label: "Lịch học" },
              { key: "studentCount", label: "Học viên" },
              { key: "tuitionFee", label: "Học phí", render: (row) => <Money value={row.tuitionFee} /> },
              { key: "paidAmount", label: "Đã thu", render: (row) => <Money value={row.paidAmount} tone="income" /> },
              { key: "debtAmount", label: "Còn nợ", render: (row) => <Money value={row.debtAmount} tone="debt" /> },
              { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(courseStatus, row.status)}</Badge> },
            ]}
          />
        </>
      ) : (
        <StateBox>Không tìm thấy khóa học</StateBox>
      )}
    </>
  );
}

function ClassDetailPage() {
  const { classId = "" } = useParams();
  const lookups = useQuery({ queryKey: ["lookups"], queryFn: api.lookups, staleTime: DATA_STALE_TIME });
  const paymentsData = useQuery({ queryKey: ["payments-data"], queryFn: api.paymentsData, staleTime: DATA_STALE_TIME });
  const attendance = useQuery({
    queryKey: ["class-attendance", classId],
    queryFn: () => api.attendance.list({ classId }),
    enabled: Boolean(classId),
    staleTime: DATA_STALE_TIME,
  });
  const classItem = lookups.data?.classes.find((item) => item.id === classId);
  const course = lookups.data?.courses.find((item) => item.id === classItem?.courseId);
  const teacher = lookups.data?.teachers.find((item) => item.id === classItem?.teacherId);
  const students = lookups.data?.students || [];
  const enrollments = (lookups.data?.enrollments || []).filter((item) => item.classId === classId);
  const payments = paymentsData.data?.payments || [];
  const heldSessions = new Set((attendance.data || []).map((item) => item.classDate)).size;
  const rows = enrollments.map((enrollment) => {
    const student = students.find((item) => item.id === enrollment.studentId);
    const paidAmount = paidByEnrollment(payments, enrollment.id);
    const finalAmount = Number(enrollment.finalAmount || 0);
    return {
      ...enrollment,
      studentName: student?.fullName || enrollment.studentId,
      studentCode: student?.studentCode || "",
      phone: student?.phone || "",
      paidAmount,
      debtAmount: Math.max(finalAmount - paidAmount, 0),
    };
  });
  const activeStudents = rows.filter((item) => item.status === "ACTIVE").length;
  const paidAmount = rows.reduce((sum, item) => sum + item.paidAmount, 0);

  return (
    <>
      <FullScreenLoading show={lookups.isLoading || paymentsData.isLoading || attendance.isLoading} />
      <div className="mb-4 flex flex-wrap gap-3">
        <Link className="text-sm font-bold text-brand-red hover:underline" to={course ? `/courses/${course.id}` : "/classes"}>← {course?.courseName || "Lớp học"}</Link>
        <Link className="text-sm font-bold text-slate-500 hover:text-brand-red" to="/classes">Danh sách lớp</Link>
      </div>
      {classItem ? (
        <>
          <PageTitle title={classItem.className} description={`${course?.courseName || "Chưa gắn khóa học"} • ${teacher?.fullName || "Chưa gắn giáo viên"} • ${classItem.schedule}`} />
          <StatGrid
            items={[
              { label: "Học viên đang học", value: activeStudents },
              { label: "Số buổi khóa học", value: course?.totalSessions || 0 },
              { label: "Buổi đã điểm danh", value: heldSessions },
              { label: "Đã thu", value: <Money value={paidAmount} tone="income" /> },
            ]}
          />
          <Card className="mb-5 p-4">
            <div className="grid gap-3 text-sm text-slate-700 md:grid-cols-4">
              <div><span className="font-black text-slate-500">Giáo viên:</span> {teacher?.fullName || "-"}</div>
              <div><span className="font-black text-slate-500">Khai giảng:</span> {formatDate(classItem.startDate)}</div>
              <div><span className="font-black text-slate-500">Kết thúc:</span> {formatDate(classItem.endDate)}</div>
              <div className="flex items-center gap-2"><span className="font-black text-slate-500">Học phí:</span> <Money value={classItem.tuitionFee} /></div>
            </div>
          </Card>
          <DataTable
            rows={rows}
            columns={[
              { key: "studentCode", label: "Mã HV" },
              { key: "studentName", label: "Học viên" },
              { key: "phone", label: "Điện thoại" },
              { key: "finalAmount", label: "Phải đóng", render: (row) => <Money value={row.finalAmount} /> },
              { key: "paidAmount", label: "Đã đóng", render: (row) => <Money value={row.paidAmount} tone="income" /> },
              { key: "debtAmount", label: "Còn nợ", render: (row) => <Money value={row.debtAmount} tone="debt" /> },
              { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(enrollmentStatus, row.status)}</Badge> },
            ]}
          />
        </>
      ) : (
        <StateBox>Không tìm thấy lớp học</StateBox>
      )}
    </>
  );
}

function StudentsPage() {
  return (
    <CrudPage<Student>
      title="Học viên"
      description="Quản lý hồ sơ học viên, phụ huynh và trạng thái học."
      queryKey="students"
      listFn={api.students.list}
      createFn={api.students.create}
      updateFn={api.students.update}
      deleteFn={api.students.remove}
      filterOptions={studentStatus}
      filterKey="status"
      defaults={{ fullName: "", gender: "Nam", dateOfBirth: today(), phone: "", parentName: "", parentPhone: "", address: "", status: "ACTIVE", note: "" }}
      schema={z.object({
        fullName: text,
        gender: text,
        dateOfBirth: text,
        phone: text,
        parentName: optionalText,
        parentPhone: optionalText,
        address: optionalText,
        status: z.enum(["ACTIVE", "ON_HOLD", "DROPPED"]),
        note: optionalText,
      })}
      fields={[
        { name: "fullName", label: "Họ tên" },
        { name: "gender", label: "Giới tính", type: "select", options: [{ value: "Nam", label: "Nam" }, { value: "Nu", label: "Nữ" }] },
        { name: "dateOfBirth", label: "Ngày sinh", type: "date" },
        { name: "phone", label: "Số điện thoại" },
        { name: "parentName", label: "Phụ huynh" },
        { name: "parentPhone", label: "SĐT phụ huynh" },
        { name: "address", label: "Địa chỉ" },
        { name: "status", label: "Trạng thái", type: "select", options: studentStatus },
        { name: "note", label: "Ghi chú" },
      ]}
      columns={[
        { key: "studentCode", label: "Mã" },
        { key: "fullName", label: "Họ tên" },
        { key: "phone", label: "Điện thoại" },
        { key: "parentName", label: "Phụ huynh" },
        { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(studentStatus, row.status)}</Badge> },
        { key: "dateOfBirth", label: "Ngày sinh", render: (row) => formatDate(row.dateOfBirth) },
      ]}
    />
  );
}

function TeachersPage() {
  return (
    <CrudPage<Teacher>
      title="Giáo viên"
      description="Quản lý thông tin giáo viên và lương cố định tháng."
      queryKey="teachers"
      listFn={api.teachers.list}
      createFn={api.teachers.create}
      updateFn={api.teachers.update}
      deleteFn={api.teachers.remove}
      filterOptions={teacherStatus}
      filterKey="status"
      defaults={{ teacherCode: "", fullName: "", phone: "", email: "", monthlySalary: 0, status: "ACTIVE", note: "" }}
      schema={z.object({
        teacherCode: text,
        fullName: text,
        phone: text,
        email: z.string().email("Email không hợp lệ").or(z.literal("")),
        monthlySalary: money,
        status: z.enum(["ACTIVE", "INACTIVE"]),
        note: optionalText,
      })}
      fields={[
        { name: "teacherCode", label: "Mã giáo viên" },
        { name: "fullName", label: "Họ tên" },
        { name: "phone", label: "Số điện thoại" },
        { name: "email", label: "Email", type: "email" },
        { name: "monthlySalary", label: "Lương cố định", type: "number" },
        { name: "status", label: "Trạng thái", type: "select", options: teacherStatus },
        { name: "note", label: "Ghi chú" },
      ]}
      columns={[
        { key: "teacherCode", label: "Mã" },
        { key: "fullName", label: "Họ tên" },
        { key: "phone", label: "Điện thoại" },
        { key: "email", label: "Email" },
        { key: "monthlySalary", label: "Lương", render: (row) => <Money value={row.monthlySalary} /> },
        { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(teacherStatus, row.status)}</Badge> },
      ]}
    />
  );
}

function CoursesPage() {
  return (
    <>
      <CoursesOverviewHint />
      <CrudPage<Course>
        title="Khóa học"
        description="Quản lý chương trình đào tạo, học phí chuẩn và thông tin dùng để công bố."
        queryKey="courses"
        listFn={api.courses.list}
        createFn={api.courses.create}
        updateFn={api.courses.update}
        deleteFn={api.courses.remove}
        filterOptions={courseStatus}
        filterKey="status"
        defaults={{ courseCode: "", courseName: "", description: "", defaultTuitionFee: 0, totalSessions: 0, level: "", status: "ACTIVE", note: "" }}
        schema={z.object({
          courseCode: text,
          courseName: text,
          description: optionalText,
          defaultTuitionFee: money,
          totalSessions: z.coerce.number().min(0, "Không âm"),
          level: optionalText,
          status: z.enum(["ACTIVE", "FINISHED", "PAUSED"]),
          note: optionalText,
        })}
        fields={[
          { name: "courseCode", label: "Mã khóa học" },
          { name: "courseName", label: "Tên khóa học" },
          { name: "description", label: "Mô tả" },
          { name: "defaultTuitionFee", label: "Học phí chuẩn", type: "number" },
          { name: "totalSessions", label: "Số buổi", type: "number" },
          { name: "level", label: "Cấp độ" },
          { name: "status", label: "Trạng thái", type: "select", options: courseStatus },
          { name: "note", label: "Ghi chú" },
        ]}
        columns={[
          { key: "courseCode", label: "Mã" },
          { key: "courseName", label: "Tên khóa học", render: (row) => <Link className="font-black text-brand-red hover:underline" to={`/courses/${row.id}`}>{row.courseName}</Link> },
          { key: "level", label: "Cấp độ" },
          { key: "totalSessions", label: "Số buổi" },
          { key: "defaultTuitionFee", label: "Học phí chuẩn", render: (row) => <Money value={row.defaultTuitionFee} /> },
          { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(courseStatus, row.status)}</Badge> },
        ]}
      />
    </>
  );
}

function ClassesPage() {
  const lookups = useQuery({ queryKey: ["lookups"], queryFn: api.lookups, staleTime: DATA_STALE_TIME });
  const courseOptions = (lookups.data?.courses || []).map((course) => ({ value: course.id, label: course.courseName }));
  const teacherOptions = (lookups.data?.teachers || []).map((teacher) => ({ value: teacher.id, label: teacher.fullName }));
  const courseName = (id: string) => lookups.data?.courses.find((course) => course.id === id)?.courseName || id;
  const teacherName = (id: string) => lookups.data?.teachers.find((teacher) => teacher.id === id)?.fullName || id;
  return (
    <CrudPage<Class>
      title="Lớp học"
      description="Quản lý lớp vận hành thực tế: khóa học nền, giáo viên phụ trách, lịch học và học phí áp dụng."
      queryKey="classes"
      listFn={api.classes.list}
      createFn={api.classes.create}
      updateFn={api.classes.update}
      deleteFn={api.classes.remove}
      filterOptions={courseStatus}
      filterKey="status"
      defaults={{ classCode: "", className: "", courseId: "", teacherId: "", tuitionFee: 0, startDate: today(), endDate: today(), schedule: "", status: "ACTIVE", note: "" }}
      schema={z.object({
        classCode: text,
        className: text,
        courseId: text,
        teacherId: text,
        tuitionFee: money,
        startDate: text,
        endDate: text,
        schedule: text,
        status: z.enum(["ACTIVE", "FINISHED", "PAUSED"]),
        note: optionalText,
      })}
      fields={[
        { name: "classCode", label: "Mã lớp" },
        { name: "className", label: "Tên lớp" },
        { name: "courseId", label: "Khóa học", type: "select", options: courseOptions },
        { name: "teacherId", label: "Giáo viên phụ trách", type: "select", options: teacherOptions },
        { name: "tuitionFee", label: "Học phí áp dụng", type: "number" },
        { name: "startDate", label: "Khai giảng", type: "date" },
        { name: "endDate", label: "Kết thúc", type: "date" },
        { name: "schedule", label: "Lịch học" },
        { name: "status", label: "Trạng thái", type: "select", options: courseStatus },
        { name: "note", label: "Ghi chú" },
      ]}
      columns={[
        { key: "classCode", label: "Mã" },
        { key: "className", label: "Tên lớp", render: (row) => <Link className="font-black text-brand-red hover:underline" to={`/classes/${row.id}`}>{row.className}</Link> },
        { key: "courseId", label: "Khóa học", render: (row) => courseName(row.courseId) },
        { key: "teacherId", label: "Giáo viên", render: (row) => teacherName(row.teacherId) },
        { key: "tuitionFee", label: "Học phí", render: (row) => <Money value={row.tuitionFee} /> },
        { key: "schedule", label: "Lịch học" },
        { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(courseStatus, row.status)}</Badge> },
      ]}
    />
  );
}

function EnrollmentsPage() {
  const lookups = useQuery({ queryKey: ["lookups"], queryFn: api.lookups, staleTime: DATA_STALE_TIME });
  const studentOptions = (lookups.data?.students || []).map((item) => ({ value: item.id, label: item.fullName }));
  const classOptions = (lookups.data?.classes || []).map((item) => ({ value: item.id, label: item.className }));
  const studentName = (id: string) => lookups.data?.students.find((item) => item.id === id)?.fullName || id;
  const classById = (id: string) => lookups.data?.classes.find((item) => item.id === id);
  const className = (id: string) => classById(id)?.className || id;
  const courseName = (classId: string) => {
    const courseId = classById(classId)?.courseId;
    return lookups.data?.courses.find((item) => item.id === courseId)?.courseName || courseId || "";
  };
  const admissionDate = (classId: string) => classById(classId)?.startDate;
  return (
    <CrudPage<Enrollment>
      title="Đăng ký học"
      description="Gán học viên vào lớp, quản lý học phí phải đóng và giảm giá."
      queryKey="enrollments"
      listFn={api.enrollments.list}
      createFn={(payload) => api.enrollments.create({ ...payload, finalAmount: Number(payload.tuitionFee || 0) - Number(payload.discount || 0) })}
      updateFn={(payload) => api.enrollments.update({ ...payload, finalAmount: Number(payload.tuitionFee || 0) - Number(payload.discount || 0), id: payload.id })}
      deleteFn={api.enrollments.remove}
      filterOptions={enrollmentStatus}
      filterKey="status"
      defaults={{ studentId: "", classId: "", tuitionFee: 0, discount: 0, enrollmentDate: today(), status: "ACTIVE", note: "" }}
      schema={z.object({
        studentId: text,
        classId: text,
        tuitionFee: money,
        discount: money,
        enrollmentDate: text,
        status: z.enum(["ACTIVE", "ON_HOLD", "DROPPED", "COMPLETED"]),
        note: optionalText,
      })}
      fields={[
        { name: "studentId", label: "Học viên", type: "select", options: studentOptions },
        { name: "classId", label: "Lớp", type: "select", options: classOptions },
        { name: "tuitionFee", label: "Học phí phải đóng", type: "number" },
        { name: "discount", label: "Giảm giá", type: "number" },
        { name: "enrollmentDate", label: "Ngày đăng ký", type: "date" },
        { name: "status", label: "Trạng thái", type: "select", options: enrollmentStatus },
        { name: "note", label: "Ghi chú" },
      ]}
      columns={[
        { key: "studentId", label: "Học viên", render: (row) => studentName(row.studentId) },
        { key: "courseId", label: "Khóa học", render: (row) => courseName(row.classId) },
        { key: "classId", label: "Lớp", render: (row) => className(row.classId) },
        { key: "enrollmentDate", label: "Ngày đăng ký", render: (row) => formatDate(row.enrollmentDate) },
        { key: "admissionDate", label: "Ngày nhập học", render: (row) => formatDate(admissionDate(row.classId)) },
        { key: "tuitionFee", label: "Học phí", render: (row) => <Money value={row.tuitionFee} /> },
        { key: "discount", label: "Giảm giá", render: (row) => <Money value={row.discount} tone="debt" /> },
        { key: "finalAmount", label: "Sau giảm", render: (row) => <Money value={row.finalAmount} /> },
        { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(enrollmentStatus, row.status)}</Badge> },
      ]}
    />
  );
}

function PaymentsPage() {
  const queryClient = useQueryClient();
  const { showToast, confirm } = useFeedback();
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const lookups = useQuery({ queryKey: ["lookups"], queryFn: api.lookups, staleTime: DATA_STALE_TIME });
  const payments = useQuery({
    queryKey: ["payments", page, pageSize, search],
    queryFn: () => api.payments.list({ page, pageSize, search }),
    placeholderData: (previous) => previous,
  });
  const enrollments = lookups.data?.enrollments || [];
  const students = lookups.data?.students || [];
  const classes = lookups.data?.classes || [];
  useEffect(() => {
    setPage(1);
  }, [search, pageSize]);
  const form = useForm<Record<string, unknown>>({
    resolver: zodResolver(
      z.object({
        enrollmentId: text,
        paymentDate: text,
        amount: money,
        paymentMethod: z.enum(["CASH", "BANK_TRANSFER"]),
        collector: optionalText,
        note: optionalText,
      }),
    ) as never,
    defaultValues: { enrollmentId: "", paymentDate: formatDate(today()), amount: 0, paymentMethod: "CASH", collector: "Admin", note: "" },
  });
  const create = useMutation({
    mutationFn: (values: Record<string, unknown>) => {
      const enrollment = enrollments.find((item) => item.id === values.enrollmentId);
      if (!enrollment) throw new Error("Chọn đăng ký học");
      if (!isValidDate(values.paymentDate)) throw new Error("Ngày thu phải đúng định dạng dd/mm/yyyy");
      return api.payments.create({ ...values, paymentDate: toApiDate(values.paymentDate), studentId: enrollment.studentId, classId: enrollment.classId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["debts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      form.reset({ enrollmentId: "", paymentDate: formatDate(today()), amount: 0, paymentMethod: "CASH", collector: "Admin", note: "" });
      setShowForm(false);
      showToast("Lưu phiếu thu thành công!", "success");
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : "Lưu phiếu thu thất bại", "error");
    },
  });
  const remove = useMutation({
    mutationFn: api.payments.remove,
    onSuccess: () => {
      if (page > 1 && payments.data?.rows.length === 1) {
        setPage((currentPage) => Math.max(currentPage - 1, 1));
      }
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["payments-data"] });
      queryClient.invalidateQueries({ queryKey: ["debts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      showToast("Xóa phiếu thu thành công!", "success");
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : "Xóa phiếu thu thất bại", "error");
    },
  });
  const nameOf = (items: { id: string; fullName?: string; className?: string }[], id: string) => items.find((item) => item.id === id)?.fullName || items.find((item) => item.id === id)?.className || id;
  const printReceipt = (payment: Payment) => {
    const enrollment = enrollments.find((item) => item.id === payment.enrollmentId);
    const studentName = nameOf(students, payment.studentId);
    const className = nameOf(classes, payment.classId);
    const finalAmount = Number(enrollment?.finalAmount || 0);
    const receiptHtml = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Phiếu thu học phí</title>
          <style>
            * { box-sizing: border-box; }
            body { margin: 0; background: #f8fafc; color: #0f172a; font-family: Arial, sans-serif; }
            .page { width: 760px; margin: 24px auto; background: white; padding: 32px; border: 1px solid #e2e8f0; }
            .header { display: flex; justify-content: space-between; gap: 24px; border-bottom: 3px solid #9f1239; padding-bottom: 16px; }
            .brand { font-weight: 900; font-size: 22px; color: #9f1239; text-transform: uppercase; }
            .meta { text-align: right; font-size: 13px; color: #475569; line-height: 1.6; }
            h1 { margin: 28px 0 8px; text-align: center; font-size: 26px; text-transform: uppercase; }
            .sub { text-align: center; color: #64748b; margin-bottom: 28px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; margin-bottom: 24px; }
            .field { border-bottom: 1px dashed #cbd5e1; padding: 8px 0; }
            .label { display: block; color: #64748b; font-size: 12px; font-weight: 700; text-transform: uppercase; margin-bottom: 4px; }
            .value { font-size: 16px; font-weight: 700; }
            .amount { margin: 24px 0; padding: 18px; border: 2px solid #bbf7d0; background: #f0fdf4; border-radius: 10px; text-align: center; color: #047857; font-size: 28px; font-weight: 900; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 14px; }
            th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
            th { background: #f8fafc; color: #475569; text-transform: uppercase; font-size: 12px; }
            .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; margin-top: 44px; text-align: center; }
            .sign-title { font-weight: 800; margin-bottom: 64px; }
            .print-note { margin-top: 24px; color: #64748b; font-size: 12px; }
            @media print {
              body { background: white; }
              .page { width: 100%; margin: 0; border: 0; }
            }
          </style>
        </head>
        <body>
          <main class="page">
            <div class="header">
              <div>
                <div class="brand">Saigon Connection Lấp Vò</div>
                <div>Trung tâm tiếng Anh</div>
              </div>
              <div class="meta">
                <div>Mã phiếu: ${escapeHtml(payment.id)}</div>
                <div>Ngày in: ${escapeHtml(formatDate(today()))}</div>
              </div>
            </div>
            <h1>Phiếu thu học phí</h1>
            <div class="sub">Biên nhận thanh toán học phí</div>
            <div class="grid">
              <div class="field"><span class="label">Học viên</span><span class="value">${escapeHtml(studentName)}</span></div>
              <div class="field"><span class="label">Lớp học</span><span class="value">${escapeHtml(className)}</span></div>
              <div class="field"><span class="label">Ngày thu</span><span class="value">${escapeHtml(formatDate(payment.paymentDate))}</span></div>
              <div class="field"><span class="label">Hình thức</span><span class="value">${escapeHtml(labelOf(paymentMethods, payment.paymentMethod))}</span></div>
              <div class="field"><span class="label">Người thu</span><span class="value">${escapeHtml(payment.collector || "Admin")}</span></div>
              <div class="field"><span class="label">Ghi chú</span><span class="value">${escapeHtml(payment.note || "-")}</span></div>
            </div>
            <div class="amount">${escapeHtml(formatVnd(payment.amount))}</div>
            <table>
              <thead>
                <tr>
                  <th>Nội dung</th>
                  <th>Số tiền</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Học phí phải đóng</td>
                  <td>${escapeHtml(formatVnd(finalAmount))}</td>
                </tr>
                <tr>
                  <td>Số tiền thu lần này</td>
                  <td>${escapeHtml(formatVnd(payment.amount))}</td>
                </tr>
              </tbody>
            </table>
            <div class="signatures">
              <div>
                <div class="sign-title">Người nộp tiền</div>
                <div>${escapeHtml(studentName)}</div>
              </div>
              <div>
                <div class="sign-title">Người thu tiền</div>
                <div>${escapeHtml(payment.collector || "Admin")}</div>
              </div>
            </div>
            <div class="print-note">Phiếu thu được in từ hệ thống quản lý Saigon Connection Lấp Vò.</div>
          </main>
          <script>
            window.addEventListener("load", () => {
              window.print();
            });
          </script>
        </body>
      </html>
    `;
    const printWindow = window.open("", "_blank", "width=900,height=1100");
    if (!printWindow) {
      showToast("Trình duyệt đang chặn cửa sổ in", "error");
      return;
    }
    printWindow.document.open();
    printWindow.document.write(receiptHtml);
    printWindow.document.close();
  };
  return (
    <>
      <FullScreenLoading show={lookups.isLoading || payments.isLoading || create.isPending || remove.isPending} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageTitle title="Thu học phí" description="Ghi nhận nhiều lần đóng tiền và tự động cập nhật công nợ." />
        <Button onClick={() => setShowForm(true)}>
          <Plus size={16} />
          Thêm phiếu thu
        </Button>
      </div>
      {showForm ? (
        <Modal title="Phiếu thu" onClose={() => setShowForm(false)}>
        <form className="grid gap-4 md:grid-cols-3" onSubmit={form.handleSubmit((values) => create.mutate(values))}>
          <Field label="Đăng ký học" error={form.formState.errors.enrollmentId?.message as string}>
            <SearchableSelect
              value={String(form.watch("enrollmentId") || "")}
              options={enrollments.map((item) => ({
                value: item.id,
                label: `${nameOf(students, item.studentId)} - ${nameOf(classes, item.classId)}`,
              }))}
              placeholder="Chọn học viên - lớp"
              onChange={(value) => form.setValue("enrollmentId", value, { shouldDirty: true, shouldValidate: true })}
            />
          </Field>
          <Field label="Ngày thu" error={form.formState.errors.paymentDate?.message as string}>
            <Input inputMode="numeric" placeholder="dd/mm/yyyy" maxLength={10} {...form.register("paymentDate")} />
          </Field>
          <Field label="Số tiền" error={form.formState.errors.amount?.message as string}>
            <Input type="number" {...form.register("amount")} />
          </Field>
          <Field label="Hình thức">
            <SearchableSelect
              value={String(form.watch("paymentMethod") || "")}
              options={paymentMethods}
              placeholder="Chọn hình thức"
              onChange={(value) => form.setValue("paymentMethod", value, { shouldDirty: true, shouldValidate: true })}
            />
          </Field>
          <Field label="Người thu">
            <Input {...form.register("collector")} />
          </Field>
          <Field label="Ghi chú">
            <Input {...form.register("note")} />
          </Field>
          <div className="md:col-span-3">
            <Button disabled={create.isPending}>Lưu phiếu thu</Button>
          </div>
        </form>
        </Modal>
      ) : null}
      <div className="mb-4 max-w-xl">
        <Input placeholder="Tìm lịch sử thu..." value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      {payments.data ? (
        <>
          <DataTable<Payment>
            rows={payments.data.rows}
            onDelete={(row) => {
              confirm({
                title: "Xác nhận xóa phiếu thu",
                message: `Bạn có chắc chắn muốn xóa phiếu thu ${formatVnd(row.amount)} của ${nameOf(students, row.studentId)} không? Thao tác này không thể hoàn tác.`,
                confirmLabel: "Xóa",
                cancelLabel: "Hủy",
                onConfirm: () => remove.mutate(row.id),
              });
            }}
            columns={[
              { key: "studentId", label: "Học viên", render: (row) => nameOf(students, row.studentId) },
              { key: "classId", label: "Lớp", render: (row) => nameOf(classes, row.classId) },
              { key: "paymentDate", label: "Ngày thu", render: (row) => formatDate(row.paymentDate) },
              { key: "amount", label: "Số tiền", render: (row) => <Money value={row.amount} tone="income" /> },
              { key: "paymentMethod", label: "Hình thức", render: (row) => labelOf(paymentMethods, row.paymentMethod) },
              { key: "note", label: "Ghi chú" },
              {
                key: "print",
                label: "In",
                render: (row) => (
                  <GhostButton className="h-8 w-8 rounded-full p-0" type="button" title="In phiếu thu" onClick={() => printReceipt(row)}>
                    <Printer size={14} />
                  </GhostButton>
                ),
              },
            ]}
          />
          <PaginationBar page={payments.data.page} pageSize={payments.data.pageSize} total={payments.data.total} totalPages={payments.data.totalPages} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      ) : null}
    </>
  );
}

function DebtsPage() {
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const query = useQuery({
    queryKey: ["debts", page, pageSize, search, filter],
    queryFn: () => api.debts({ page, pageSize, search, filters: filter ? { debtStatus: filter } : {} }),
    placeholderData: (previous) => previous,
  });
  useEffect(() => {
    setPage(1);
  }, [search, filter, pageSize]);
  const rows = (query.data?.rows || []).map((row) => {
    return { ...row, id: row.enrollmentId };
  });
  const debtOptions = [
    { value: "UNPAID", label: "Chưa đóng" },
    { value: "PARTIAL", label: "Đóng một phần" },
    { value: "PAID", label: "Đã đóng đủ" },
  ];
  return (
    <>
      <FullScreenLoading show={query.isLoading} />
      <PageTitle title="Công nợ" description="Tính tự động từ đăng ký học và các phiếu thu học phí." />
      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_220px]">
        <Input placeholder="Tìm học viên hoặc lớp..." value={search} onChange={(event) => setSearch(event.target.value)} />
        <Select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {debtOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </Select>
      </div>
      {query.error ? <StateBox>Không tải được công nợ</StateBox> : null}
      {query.data ? (
        <>
          <DataTable<Debt & { id: string }>
            rows={rows}
            columns={[
              { key: "studentName", label: "Học viên" },
              { key: "className", label: "Lớp" },
              { key: "finalAmount", label: "Phải đóng", render: (row) => <Money value={row.finalAmount} /> },
              { key: "paidAmount", label: "Đã đóng", render: (row) => <Money value={row.paidAmount} tone="income" /> },
              { key: "debtAmount", label: "Còn nợ", render: (row) => <Money value={row.debtAmount} tone="debt" /> },
              { key: "debtStatus", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.debtStatus)}>{labelOf(debtOptions, row.debtStatus)}</Badge> },
            ]}
          />
          <PaginationBar page={query.data.page} pageSize={query.data.pageSize} total={query.data.total} totalPages={query.data.totalPages} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      ) : null}
    </>
  );
}

function AttendancePage() {
  const queryClient = useQueryClient();
  const { showToast } = useFeedback();
  const [selectedClassId, setSelectedClassId] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [activeCell, setActiveCell] = useState<{ studentId: string; classDate: string } | null>(null);
  const [savingCell, setSavingCell] = useState("");
  const attendanceQueryKey = ["attendance-data", selectedClassId, month] as const;
  const attendanceData = useQuery({
    queryKey: attendanceQueryKey,
    queryFn: () => api.attendanceData({ classId: selectedClassId, month }),
    staleTime: 30_000,
  });
  const students = attendanceData.data?.students || [];
  const classes = attendanceData.data?.classes || [];
  const enrollments = attendanceData.data?.enrollments || [];
  const attendanceRows = attendanceData.data?.attendance || [];
  const selectedClass = classes.find((item) => item.id === selectedClassId);
  const classEnrollments = enrollments.filter((item) => item.classId === selectedClassId && item.status === "ACTIVE");
  const classStudents = classEnrollments
    .map((enrollment) => students.find((student) => student.id === enrollment.studentId))
    .filter(Boolean) as Student[];
  const days = useMemo(() => {
    const start = dayjs(`${month}-01`);
    const count = start.daysInMonth();
    return Array.from({ length: count }, (_, index) => {
      const date = start.date(index + 1);
      return {
        day: index + 1,
        date: date.format("YYYY-MM-DD"),
        weekday: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][date.day()],
      };
    });
  }, [month]);
  const attendanceMap = useMemo(() => {
    const map = new Map<string, Attendance>();
    attendanceRows
      .filter((item) => item.classId === selectedClassId && item.classDate.startsWith(month))
      .forEach((item) => map.set(`${item.studentId}|${item.classDate}`, item));
    return map;
  }, [attendanceRows, selectedClassId, month]);
  const upsert = useMutation({
    mutationFn: (payload: Partial<Attendance>) => api.attendance.upsert(payload),
    onSuccess: (saved, variables) => {
      queryClient.setQueryData<AttendanceData>(attendanceQueryKey, (current) => {
        if (!current) return current;
        const otherRows = current.attendance.filter((item) => !(item.studentId === variables.studentId && item.classId === variables.classId && item.classDate === variables.classDate));
        return { ...current, attendance: saved ? [...otherRows, saved] : otherRows };
      });
      setSavingCell("");
    },
    onError: (err) => {
      queryClient.invalidateQueries({ queryKey: attendanceQueryKey });
      setSavingCell("");
      showToast(err instanceof Error ? err.message : "Không lưu được điểm danh", "error");
    },
  });
  const setAttendanceStatus = (studentId: string, classDate: string, attendanceStatus: AttendanceStatus | "") => {
    if (!selectedClassId) return;
    const key = `${studentId}|${classDate}`;
    const existing = attendanceMap.get(key);
    const optimisticRecord: Attendance = {
      id: existing?.id || `temp-${studentId}-${classDate}`,
      studentId,
      classId: selectedClassId,
      classDate,
      attendanceStatus: attendanceStatus || "PRESENT",
      note: existing?.note || "",
      createdAt: existing?.createdAt,
      updatedAt: new Date().toISOString(),
    };
    queryClient.setQueryData<AttendanceData>(attendanceQueryKey, (current) => {
      if (!current) return current;
      const otherRows = current.attendance.filter((item) => !(item.studentId === studentId && item.classId === selectedClassId && item.classDate === classDate));
      return { ...current, attendance: attendanceStatus ? [...otherRows, optimisticRecord] : otherRows };
    });
    setActiveCell(null);
    setSavingCell(key);
    upsert.mutate({
      studentId,
      classId: selectedClassId,
      classDate,
      attendanceStatus: attendanceStatus || undefined,
    });
  };

  return (
    <>
      <FullScreenLoading show={attendanceData.isLoading || upsert.isPending} />
      <PageTitle title="Điểm danh" description="Điểm danh theo lớp và theo tháng bằng bảng vận hành dạng Excel." />
      <Card className="mb-3 p-3">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <Field label="Lớp học">
            <Select
              value={selectedClassId}
              onChange={(event) => {
                setSelectedClassId(event.target.value);
                setActiveCell(null);
              }}
            >
              <option value="">Chọn lớp</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.className}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tháng">
            <Input
              type="month"
              value={month}
              onChange={(event) => {
                setMonth(event.target.value);
                setActiveCell(null);
              }}
            />
          </Field>
        </div>
        {selectedClass ? (
          <>
            <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-600">
              <Badge tone="slate">{selectedClass.schedule}</Badge>
              {attendanceStatus.map((item) => (
                <span key={item.value} className="inline-flex items-center gap-1 rounded border border-border px-2 py-1">
                  <span className={cn("grid h-5 w-5 place-items-center rounded text-xs font-semibold", attendanceCellClass[item.value])}>{attendanceMarks[item.value]}</span>
                  {item.label}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">Click vào một ô để chọn trạng thái. Dữ liệu đổi ngay trên bảng và tự lưu vào Google Sheet.</p>
          </>
        ) : null}
      </Card>
      {!selectedClassId ? <StateBox>Chọn một lớp học để điểm danh</StateBox> : null}
      {selectedClassId && classStudents.length === 0 ? <StateBox>Lớp chưa có học viên đang học</StateBox> : null}
      {selectedClassId && classStudents.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="min-h-[calc(100vh-300px)] overflow-x-auto overflow-y-visible">
            <table className="min-w-max border-collapse text-sm">
              <thead>
                <tr>
                  <th className="sticky left-0 z-20 w-14 border border-slate-200 bg-brand-maroon px-2 py-2.5 text-center font-extrabold text-white">STT</th>
                  <th className="sticky left-14 z-20 w-64 border border-slate-200 bg-brand-maroon px-3 py-2.5 text-left font-extrabold text-white">Họ và tên học viên</th>
                  {days.map((day) => (
                    <th key={day.date} className="w-11 border border-slate-200 bg-brand-maroon px-2 py-1.5 text-center font-bold text-white">
                      {day.day}
                    </th>
                  ))}
                  <th className="w-24 border border-slate-200 bg-brand-maroon px-2 py-2.5 text-center font-extrabold text-white">Tổng buổi</th>
                </tr>
                <tr>
                  <th className="sticky left-0 z-20 border border-slate-200 bg-[#fdfbf7]" />
                  <th className="sticky left-14 z-20 border border-slate-200 bg-[#fdfbf7]" />
                  {days.map((day) => (
                    <th key={day.date} className="w-11 border border-slate-200 bg-brand-gold px-2 py-1.5 text-center text-xs font-black text-slate-800">
                      {day.weekday}
                    </th>
                  ))}
                  <th className="border border-slate-200 bg-[#fdfbf7]" />
                </tr>
              </thead>
              <tbody>
                {classStudents.map((student, index) => {
                  const presentCount = days.filter((day) => {
                    const status = attendanceMap.get(`${student.id}|${day.date}`)?.attendanceStatus;
                    return status === "PRESENT" || status === "LATE";
                  }).length;
                  return (
                    <tr key={student.id}>
                      <td className="sticky left-0 z-10 border border-slate-200 bg-white px-2 py-2 text-center">{index + 1}</td>
                      <td className="sticky left-14 z-10 border border-slate-200 bg-white px-3 py-2 font-medium">{student.fullName}</td>
                      {days.map((day) => {
                        const status = attendanceMap.get(`${student.id}|${day.date}`)?.attendanceStatus || "";
                        const key = `${student.id}|${day.date}`;
                        const isActive = activeCell?.studentId === student.id && activeCell.classDate === day.date;
                        const isSaving = savingCell === key;
                        return (
                          <td key={day.date} className="relative border border-slate-200 p-0 text-center">
                            <button
                              type="button"
                              className={cn(
                                "grid h-8 w-11 place-items-center text-sm font-semibold ring-inset hover:bg-[#fdfbf7]/50 focus:outline-none focus:ring-2 focus:ring-brand-red/30",
                                status && attendanceCellClass[status],
                                isSaving && "animate-pulse opacity-70",
                              )}
                              onClick={() => setActiveCell(isActive ? null : { studentId: student.id, classDate: day.date })}
                              aria-label={`Điểm danh ${student.fullName} ngày ${formatDate(day.date)}`}
                            >
                              {isSaving ? "..." : attendanceMarks[status] || ""}
                            </button>
                            {isActive ? (
                              <div className="absolute left-1 top-9 z-30 w-36 rounded-md border border-slate-200 bg-white p-1 text-left shadow-lg">
                                <div className="border-b border-slate-100 px-2 py-1 text-xs font-semibold text-slate-500">{formatDate(day.date)}</div>
                                {attendancePickerOptions.map((option) => (
                                  <button
                                    key={option.value || "clear"}
                                    type="button"
                                    className={cn(
                                      "flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50",
                                      option.value === status && "bg-slate-50 font-bold text-brand-red",
                                    )}
                                    onClick={() => setAttendanceStatus(student.id, day.date, option.value)}
                                  >
                                    <span className={cn("grid h-5 w-5 place-items-center rounded text-xs font-semibold", option.value ? attendanceCellClass[option.value] : "bg-slate-100 text-slate-500")}>
                                      {option.value ? attendanceMarks[option.value] : "×"}
                                    </span>
                                    {option.label}
                                  </button>
                                ))}
                              </div>
                            ) : null}
                          </td>
                        );
                      })}
                      <td className="border border-slate-200 px-2 py-2 text-center font-semibold">{presentCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </>
  );
}

function SalariesPage() {
  const queryClient = useQueryClient();
  const { showToast, confirm } = useFeedback();
  const [month, setMonth] = useState(currentMonth());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const lookups = useQuery({ queryKey: ["lookups"], queryFn: api.lookups, staleTime: DATA_STALE_TIME });
  const salaries = useQuery({
    queryKey: ["salaries", month, page, pageSize],
    queryFn: () => api.salaries.list({ page, pageSize, filters: { month } }),
    placeholderData: (previous) => previous,
  });
  const teachers = lookups.data?.teachers || [];
  useEffect(() => {
    setPage(1);
  }, [month, pageSize]);
  const create = useMutation({
    mutationFn: async () => {
      const activeTeachers = teachers.filter((teacher) => teacher.status === "ACTIVE");
      await Promise.all(
        activeTeachers
          .filter((teacher) => !(salaries.data?.rows || []).some((salary) => salary.teacherId === teacher.id && salary.month === month))
          .map((teacher) =>
            api.salaries.create({
              teacherId: teacher.id,
              month,
              baseSalary: teacher.monthlySalary,
              allowance: 0,
              deduction: 0,
              totalSalary: teacher.monthlySalary,
              paymentStatus: "UNPAID",
            }),
          ),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["salaries"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      showToast("Tạo bảng lương tháng thành công!", "success");
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : "Tạo bảng lương thất bại", "error");
    },
  });
  const update = useMutation({
    mutationFn: (salary: TeacherSalary) => api.salaries.update(salary),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["salaries"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      showToast("Cập nhật lương thành công!", "success");
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : "Cập nhật lương thất bại", "error");
    },
  });
  const teacherName = (id: string) => teachers.find((teacher) => teacher.id === id)?.fullName || id;
  return (
    <>
      <FullScreenLoading show={lookups.isLoading || salaries.isLoading || create.isPending || update.isPending} />
      <PageTitle title="Lương giáo viên" description="Tạo bảng lương tháng, cộng phụ cấp, trừ khấu trừ và đánh dấu thanh toán." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Input className="sm:w-56" type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
        <Button
          onClick={() =>
            confirm({
              title: "Tạo bảng lương tháng",
              message: `Tạo bảng lương cho tháng ${month} cho tất cả giáo viên đang hoạt động chưa có bảng lương?`,
              confirmLabel: "Tạo",
              onConfirm: () => create.mutate(),
            })
          }
          disabled={create.isPending}
        >
          Tạo bảng lương tháng
        </Button>
      </div>
      {salaries.data ? (
        <>
      <DataTable<TeacherSalary>
        rows={salaries.data.rows}
        columns={[
          { key: "teacherId", label: "Giáo viên", render: (row) => teacherName(row.teacherId) },
          { key: "month", label: "Tháng" },
          { key: "baseSalary", label: "Lương cố định", render: (row) => <Money value={row.baseSalary} /> },
          { key: "allowance", label: "Phụ cấp", render: (row) => <Money value={row.allowance} tone="income" /> },
          { key: "deduction", label: "Khấu trừ", render: (row) => <Money value={row.deduction} tone="debt" /> },
          { key: "totalSalary", label: "Tổng lương", render: (row) => <Money value={row.totalSalary} /> },
          { key: "paymentStatus", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.paymentStatus)}>{labelOf(paymentStatus, row.paymentStatus)}</Badge> },
        ]}
        onEdit={(row) => {
          const allowance = Number(window.prompt("Phụ cấp", String(row.allowance)) || row.allowance);
          const deduction = Number(window.prompt("Khấu trừ", String(row.deduction)) || row.deduction);
          update.mutate({ ...row, allowance, deduction, totalSalary: Number(row.baseSalary) + allowance - deduction });
        }}
        onDelete={(row) => {
          const markingPaid = row.paymentStatus !== "PAID";
          confirm({
            title: markingPaid ? "Xác nhận thanh toán" : "Hủy đánh dấu thanh toán",
            message: markingPaid
              ? `Đánh dấu đã thanh toán lương cho ${teacherName(row.teacherId)} tháng ${row.month}?`
              : `Hủy đánh dấu đã thanh toán lương cho ${teacherName(row.teacherId)} tháng ${row.month}?`,
            confirmLabel: markingPaid ? "Đã thanh toán" : "Hủy đánh dấu",
            onConfirm: () =>
              update.mutate({
                ...row,
                paymentStatus: markingPaid ? "PAID" : "UNPAID",
                paymentDate: markingPaid ? today() : "",
              }),
          });
        }}
      />
      <PaginationBar page={salaries.data.page} pageSize={salaries.data.pageSize} total={salaries.data.total} totalPages={salaries.data.totalPages} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      ) : null}
    </>
  );
}

export default function App() {
  return (
    <FeedbackProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/*"
          element={
            <Protected>
              <AppLayout />
            </Protected>
          }
        />
      </Routes>
    </FeedbackProvider>
  );
}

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
  ReceiptText,
  Search,
  School,
  Trash2,
  UserRound,
  UsersRound,
  WalletCards,
} from "lucide-react";
import dayjs from "dayjs";
import { type ReactElement, type ReactNode, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Badge, Button, Card, Field, GhostButton, Input, Select, StateBox } from "./components/ui";
import { api, auth } from "./lib/api";
import { cn, currentMonth, formatDate, formatVnd, normalize, today } from "./lib/utils";
import brandLogo from "./assets/logo.svg";
import planeIcon from "./assets/plane.svg";
import type {
  Attendance,
  AttendanceStatus,
  Class,
  Course,
  Dashboard,
  Debt,
  Enrollment,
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

function LoginPage() {
  const navigate = useNavigate();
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
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Đăng nhập thất bại"),
  });

  return (
    <main className="relative grid min-h-screen place-items-center bg-[#fdfbf7] p-4 overflow-hidden">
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
            <Route path="classes" element={<ClassesPage />} />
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

function DashboardPage() {
  const query = useQuery({ queryKey: ["dashboard"], queryFn: api.dashboard });
  const cards = (data?: Dashboard) => [
    ["Học viên đang học", data?.totalActiveStudents || 0],
    ["Doanh thu tháng", formatVnd(data?.currentMonthRevenue || 0)],
    ["Công nợ học phí", formatVnd(data?.tuitionDebt || 0)],
    ["Lương giáo viên tháng", formatVnd(data?.teacherSalaryThisMonth || 0)],
    ["Lớp đang hoạt động", data?.activeClasses || 0],
    ["Học viên bảo lưu", data?.studentsOnHold || 0],
    ["Học viên nghỉ học", data?.studentsDropped || 0],
  ];
  return (
    <>
      <PageTitle title="Dashboard" description="Tổng quan vận hành trung tâm trong tháng hiện tại." />
      {query.isLoading ? <StateBox>Đang tải dữ liệu...</StateBox> : null}
      {query.error ? <StateBox>Không tải được dashboard</StateBox> : null}
      {query.data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards(query.data).map(([label, value], idx) => {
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
              <Card key={label} className={cn("p-5 border-t-4 bg-white transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5", borderClass)}>
                <div className="text-xs font-extrabold uppercase tracking-widest text-slate-400">{label}</div>
                <div className="mt-3 text-2xl font-black text-slate-800">{value}</div>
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
    defaultValues: initialValues,
  });
  return (
    <Card className="mb-5 p-4">
      <div className="mb-4 text-base font-semibold text-ink">{title}</div>
      <form className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" onSubmit={form.handleSubmit(onSubmit)}>
        {fields
          .filter((field) => !field.hidden)
          .map((field) => (
            <Field key={field.name} label={field.label} error={form.formState.errors[field.name]?.message as string}>
              {field.type === "select" ? (
                <Select {...form.register(field.name)}>
                  <option value="">Chọn</option>
                  {field.options?.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input type={field.type || "text"} {...form.register(field.name)} />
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
    </Card>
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
  listFn: () => Promise<T[]>;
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
  const [editing, setEditing] = useState<T | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const query = useQuery({ queryKey: [queryKey], queryFn: listFn });
  const save = useMutation({
    mutationFn: (values: Record<string, unknown>) =>
      editing ? updateFn({ ...values, id: editing.id }) : createFn(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["debts"] });
      setShowForm(false);
      setEditing(null);
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => (deleteFn ? deleteFn(id) : Promise.resolve(false)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
  const rows = useMemo(() => {
    const source = query.data || [];
    return source.filter((row) => {
      const matchesSearch = !search || normalize(JSON.stringify(row)).includes(normalize(search));
      const matchesFilter = !filter || !filterKey || row[filterKey] === filter;
      return matchesSearch && matchesFilter;
    });
  }, [query.data, search, filter, filterKey]);

  return (
    <>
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
      {query.isLoading ? <StateBox>Đang tải dữ liệu...</StateBox> : null}
      {query.error ? <StateBox>Không tải được dữ liệu</StateBox> : null}
      {query.data ? (
        <DataTable
          rows={rows}
          columns={columns}
          onEdit={(row) => {
            setEditing(row);
            setShowForm(true);
          }}
          onDelete={deleteFn ? (row) => remove.mutate(row.id) : undefined}
        />
      ) : null}
    </>
  );
}

const text = z.string().min(1, "Bắt buộc");
const optionalText = z.string().optional();
const money = z.coerce.number().min(0, "Không âm");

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
        { key: "monthlySalary", label: "Lương", render: (row) => formatVnd(row.monthlySalary) },
        { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(teacherStatus, row.status)}</Badge> },
      ]}
    />
  );
}

function CoursesPage() {
  return (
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
        { key: "courseName", label: "Tên khóa học" },
        { key: "level", label: "Cấp độ" },
        { key: "totalSessions", label: "Số buổi" },
        { key: "defaultTuitionFee", label: "Học phí chuẩn", render: (row) => formatVnd(row.defaultTuitionFee) },
        { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(courseStatus, row.status)}</Badge> },
      ]}
    />
  );
}

function ClassesPage() {
  const courses = useQuery({ queryKey: ["courses"], queryFn: api.courses.list });
  const teachers = useQuery({ queryKey: ["teachers"], queryFn: api.teachers.list });
  const courseOptions = (courses.data || []).map((course) => ({ value: course.id, label: course.courseName }));
  const teacherOptions = (teachers.data || []).map((teacher) => ({ value: teacher.id, label: teacher.fullName }));
  const courseName = (id: string) => courses.data?.find((course) => course.id === id)?.courseName || id;
  const teacherName = (id: string) => teachers.data?.find((teacher) => teacher.id === id)?.fullName || id;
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
        { key: "className", label: "Tên lớp" },
        { key: "courseId", label: "Khóa học", render: (row) => courseName(row.courseId) },
        { key: "teacherId", label: "Giáo viên", render: (row) => teacherName(row.teacherId) },
        { key: "tuitionFee", label: "Học phí", render: (row) => formatVnd(row.tuitionFee) },
        { key: "schedule", label: "Lịch học" },
        { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(courseStatus, row.status)}</Badge> },
      ]}
    />
  );
}

function EnrollmentsPage() {
  const students = useQuery({ queryKey: ["students"], queryFn: api.students.list });
  const classes = useQuery({ queryKey: ["classes"], queryFn: api.classes.list });
  const studentOptions = (students.data || []).map((item) => ({ value: item.id, label: item.fullName }));
  const classOptions = (classes.data || []).map((item) => ({ value: item.id, label: item.className }));
  const studentName = (id: string) => students.data?.find((item) => item.id === id)?.fullName || id;
  const className = (id: string) => classes.data?.find((item) => item.id === id)?.className || id;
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
        { key: "classId", label: "Lớp", render: (row) => className(row.classId) },
        { key: "tuitionFee", label: "Học phí", render: (row) => formatVnd(row.tuitionFee) },
        { key: "discount", label: "Giảm giá", render: (row) => formatVnd(row.discount) },
        { key: "finalAmount", label: "Sau giảm", render: (row) => formatVnd(row.finalAmount) },
        { key: "status", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.status)}>{labelOf(enrollmentStatus, row.status)}</Badge> },
      ]}
    />
  );
}

function PaymentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const enrollments = useQuery({ queryKey: ["enrollments"], queryFn: api.enrollments.list });
  const students = useQuery({ queryKey: ["students"], queryFn: api.students.list });
  const classes = useQuery({ queryKey: ["classes"], queryFn: api.classes.list });
  const payments = useQuery({ queryKey: ["payments"], queryFn: api.payments.list });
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
    defaultValues: { enrollmentId: "", paymentDate: today(), amount: 0, paymentMethod: "CASH", collector: "Admin", note: "" },
  });
  const create = useMutation({
    mutationFn: (values: Record<string, unknown>) => {
      const enrollment = enrollments.data?.find((item) => item.id === values.enrollmentId);
      if (!enrollment) throw new Error("Chọn đăng ký học");
      return api.payments.create({ ...values, studentId: enrollment.studentId, classId: enrollment.classId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["debts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      form.reset({ enrollmentId: "", paymentDate: today(), amount: 0, paymentMethod: "CASH", collector: "Admin", note: "" });
    },
  });
  const nameOf = (items: { id: string; fullName?: string; className?: string }[], id: string) => items.find((item) => item.id === id)?.fullName || items.find((item) => item.id === id)?.className || id;
  const rows = (payments.data || []).filter((row) => normalize(JSON.stringify(row)).includes(normalize(search)));
  return (
    <>
      <PageTitle title="Thu học phí" description="Ghi nhận nhiều lần đóng tiền và tự động cập nhật công nợ." />
      <Card className="mb-5 p-4">
        <div className="mb-4 text-base font-semibold text-ink">Phiếu thu</div>
        <form className="grid gap-4 md:grid-cols-3" onSubmit={form.handleSubmit((values) => create.mutate(values))}>
          <Field label="Đăng ký học" error={form.formState.errors.enrollmentId?.message as string}>
            <Select {...form.register("enrollmentId")}>
              <option value="">Chọn học viên - lớp</option>
              {(enrollments.data || []).map((item) => (
                <option key={item.id} value={item.id}>
                  {nameOf(students.data || [], item.studentId)} - {nameOf(classes.data || [], item.classId)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ngày thu" error={form.formState.errors.paymentDate?.message as string}>
            <Input type="date" {...form.register("paymentDate")} />
          </Field>
          <Field label="Số tiền" error={form.formState.errors.amount?.message as string}>
            <Input type="number" {...form.register("amount")} />
          </Field>
          <Field label="Hình thức">
            <Select {...form.register("paymentMethod")}>
              {paymentMethods.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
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
      </Card>
      <div className="mb-4 max-w-xl">
        <Input placeholder="Tìm lịch sử thu..." value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      <DataTable<Payment>
        rows={rows}
        columns={[
          { key: "studentId", label: "Học viên", render: (row) => nameOf(students.data || [], row.studentId) },
          { key: "classId", label: "Lớp", render: (row) => nameOf(classes.data || [], row.classId) },
          { key: "paymentDate", label: "Ngày thu", render: (row) => formatDate(row.paymentDate) },
          { key: "amount", label: "Số tiền", render: (row) => formatVnd(row.amount) },
          { key: "paymentMethod", label: "Hình thức", render: (row) => labelOf(paymentMethods, row.paymentMethod) },
          { key: "note", label: "Ghi chú" },
        ]}
      />
    </>
  );
}

function DebtsPage() {
  const query = useQuery({ queryKey: ["debts"], queryFn: api.debts });
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const rows = (query.data || []).filter((row) => {
    return (!filter || row.debtStatus === filter) && (!search || normalize(JSON.stringify(row)).includes(normalize(search)));
  });
  const debtOptions = [
    { value: "UNPAID", label: "Chưa đóng" },
    { value: "PARTIAL", label: "Đóng một phần" },
    { value: "PAID", label: "Đã đóng đủ" },
  ];
  return (
    <>
      <PageTitle title="Công nợ" description="Tính tự động từ đăng ký học và các phiếu thu học phí." />
      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_220px]">
        <Input placeholder="Tìm học viên hoặc lớp..." value={search} onChange={(event) => setSearch(event.target.value)} />
        <Select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {debtOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </Select>
      </div>
      {query.isLoading ? <StateBox>Đang tải công nợ...</StateBox> : null}
      {query.data ? (
        <DataTable<Debt & { id: string }>
          rows={rows.map((row) => ({ ...row, id: row.enrollmentId }))}
          columns={[
            { key: "studentName", label: "Học viên" },
            { key: "className", label: "Lớp" },
            { key: "finalAmount", label: "Phải đóng", render: (row) => formatVnd(row.finalAmount) },
            { key: "paidAmount", label: "Đã đóng", render: (row) => formatVnd(row.paidAmount) },
            { key: "debtAmount", label: "Còn nợ", render: (row) => formatVnd(row.debtAmount) },
            { key: "debtStatus", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.debtStatus)}>{labelOf(debtOptions, row.debtStatus)}</Badge> },
          ]}
        />
      ) : null}
    </>
  );
}

function AttendancePage() {
  const queryClient = useQueryClient();
  const [selectedClassId, setSelectedClassId] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [activeCell, setActiveCell] = useState<{ studentId: string; classDate: string } | null>(null);
  const [savingCell, setSavingCell] = useState("");
  const [attendanceError, setAttendanceError] = useState("");
  const students = useQuery({ queryKey: ["students"], queryFn: api.students.list });
  const classes = useQuery({ queryKey: ["classes"], queryFn: api.classes.list });
  const enrollments = useQuery({ queryKey: ["enrollments"], queryFn: api.enrollments.list });
  const attendanceQueryKey = ["attendance", selectedClassId, month] as const;
  const attendance = useQuery({
    queryKey: attendanceQueryKey,
    queryFn: () => api.attendance.list({ classId: selectedClassId, month }),
    enabled: Boolean(selectedClassId),
    staleTime: 30_000,
  });
  const selectedClass = (classes.data || []).find((item) => item.id === selectedClassId);
  const classEnrollments = (enrollments.data || []).filter((item) => item.classId === selectedClassId && item.status === "ACTIVE");
  const classStudents = classEnrollments
    .map((enrollment) => students.data?.find((student) => student.id === enrollment.studentId))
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
    (attendance.data || [])
      .filter((item) => item.classId === selectedClassId && item.classDate.startsWith(month))
      .forEach((item) => map.set(`${item.studentId}|${item.classDate}`, item));
    return map;
  }, [attendance.data, selectedClassId, month]);
  const upsert = useMutation({
    mutationFn: (payload: Partial<Attendance>) => api.attendance.upsert(payload),
    onSuccess: (saved, variables) => {
      queryClient.setQueryData<Attendance[]>(attendanceQueryKey, (rows = []) => {
        const otherRows = rows.filter((item) => !(item.studentId === variables.studentId && item.classId === variables.classId && item.classDate === variables.classDate));
        return saved ? [...otherRows, saved] : otherRows;
      });
      setSavingCell("");
      setAttendanceError("");
    },
    onError: (err) => {
      queryClient.invalidateQueries({ queryKey: attendanceQueryKey });
      setSavingCell("");
      setAttendanceError(err instanceof Error ? err.message : "Không lưu được điểm danh");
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
    queryClient.setQueryData<Attendance[]>(attendanceQueryKey, (rows = []) => {
      const otherRows = rows.filter((item) => !(item.studentId === studentId && item.classId === selectedClassId && item.classDate === classDate));
      return attendanceStatus ? [...otherRows, optimisticRecord] : otherRows;
    });
    setActiveCell(null);
    setSavingCell(key);
    setAttendanceError("");
    upsert.mutate({
      studentId,
      classId: selectedClassId,
      classDate,
      attendanceStatus: attendanceStatus || undefined,
    });
  };

  return (
    <>
      <PageTitle title="Điểm danh" description="Điểm danh theo lớp và theo tháng bằng bảng vận hành dạng Excel." />
      <Card className="mb-3 p-3">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <Field label="Lớp học">
            <Select
              value={selectedClassId}
              onChange={(event) => {
                setSelectedClassId(event.target.value);
                setActiveCell(null);
                setAttendanceError("");
              }}
            >
              <option value="">Chọn lớp</option>
              {(classes.data || []).map((item) => (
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
                setAttendanceError("");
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
      {attendanceError ? <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{attendanceError}</div> : null}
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
  const teachers = useQuery({ queryKey: ["teachers"], queryFn: api.teachers.list });
  const salaries = useQuery({ queryKey: ["salaries"], queryFn: api.salaries.list });
  const [month, setMonth] = useState(currentMonth());
  const create = useMutation({
    mutationFn: async () => {
      const activeTeachers = (teachers.data || []).filter((teacher) => teacher.status === "ACTIVE");
      await Promise.all(
        activeTeachers
          .filter((teacher) => !(salaries.data || []).some((salary) => salary.teacherId === teacher.id && salary.month === month))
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
    },
  });
  const update = useMutation({
    mutationFn: (salary: TeacherSalary) => api.salaries.update(salary),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["salaries"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
  const rows = (salaries.data || []).filter((salary) => salary.month === month);
  const teacherName = (id: string) => teachers.data?.find((teacher) => teacher.id === id)?.fullName || id;
  return (
    <>
      <PageTitle title="Lương giáo viên" description="Tạo bảng lương tháng, cộng phụ cấp, trừ khấu trừ và đánh dấu thanh toán." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Input className="sm:w-56" type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
        <Button onClick={() => create.mutate()} disabled={create.isPending}>Tạo bảng lương tháng</Button>
      </div>
      <DataTable<TeacherSalary>
        rows={rows}
        columns={[
          { key: "teacherId", label: "Giáo viên", render: (row) => teacherName(row.teacherId) },
          { key: "month", label: "Tháng" },
          { key: "baseSalary", label: "Lương cố định", render: (row) => formatVnd(row.baseSalary) },
          { key: "allowance", label: "Phụ cấp", render: (row) => formatVnd(row.allowance) },
          { key: "deduction", label: "Khấu trừ", render: (row) => formatVnd(row.deduction) },
          { key: "totalSalary", label: "Tổng lương", render: (row) => formatVnd(row.totalSalary) },
          { key: "paymentStatus", label: "Trạng thái", render: (row) => <Badge tone={statusTone(row.paymentStatus)}>{labelOf(paymentStatus, row.paymentStatus)}</Badge> },
        ]}
        onEdit={(row) => {
          const allowance = Number(window.prompt("Phụ cấp", String(row.allowance)) || row.allowance);
          const deduction = Number(window.prompt("Khấu trừ", String(row.deduction)) || row.deduction);
          update.mutate({ ...row, allowance, deduction, totalSalary: Number(row.baseSalary) + allowance - deduction });
        }}
        onDelete={(row) => update.mutate({ ...row, paymentStatus: row.paymentStatus === "PAID" ? "UNPAID" : "PAID", paymentDate: row.paymentStatus === "PAID" ? "" : today() })}
      />
    </>
  );
}

export default function App() {
  return (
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
  );
}

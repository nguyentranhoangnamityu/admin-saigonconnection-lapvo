import clsx, { type ClassValue } from "clsx";
import dayjs from "dayjs";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatVnd(value: number | string | undefined) {
  return Number(value || 0).toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  });
}

export function formatDate(value?: string) {
  if (!value) return "";
  const date = dayjs(value);
  return date.isValid() ? date.format("DD/MM/YYYY") : value;
}

export function today() {
  return dayjs().format("YYYY-MM-DD");
}

export function currentMonth() {
  return dayjs().format("YYYY-MM");
}

export function normalize(value: unknown) {
  return String(value ?? "").toLowerCase().trim();
}

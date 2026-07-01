import clsx, { type ClassValue } from "clsx";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { twMerge } from "tailwind-merge";

dayjs.extend(customParseFormat);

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
  const date = /^\d{2}\/\d{2}\/\d{4}$/.test(value)
    ? dayjs(value, "DD/MM/YYYY", true)
    : dayjs(value);
  return date.isValid() ? date.format("DD/MM/YYYY") : value;
}

export function isValidDate(value: unknown) {
  return typeof value === "string" && dayjs(value, "DD/MM/YYYY", true).isValid();
}

export function toApiDate(value: unknown) {
  if (typeof value !== "string") return "";
  const date = dayjs(value, "DD/MM/YYYY", true);
  return date.isValid() ? date.format("YYYY-MM-DD") : value;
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

import { CURRENT_ACADEMIC_YEAR } from "@/lib/constants";

export function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function normalizeSearchText(value: string) {
  return normalizeWhitespace(value).toLowerCase();
}

export function toTitleCase(value: string) {
  const lowered = normalizeWhitespace(value).toLowerCase();
  if (!lowered) {
    return "";
  }

  return lowered.replace(/\b([a-z])([a-z']*)/g, (_, first: string, rest: string) => {
    return `${first.toUpperCase()}${rest}`;
  });
}

export function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getUsernameAccent(username: string) {
  const hash = hashString(username);
  const hue = hash % 360;
  return {
    color: `hsl(${hue} 58% 28%)`,
    background: `hsl(${hue} 70% 94%)`,
    border: `hsl(${hue} 45% 78%)`,
  };
}

export function ordinal(value: number) {
  const mod100 = value % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return `${value}th`;
  }

  switch (value % 10) {
    case 1:
      return `${value}st`;
    case 2:
      return `${value}nd`;
    case 3:
      return `${value}rd`;
    default:
      return `${value}th`;
  }
}

export function getYearNumber(entryYear: number | null | undefined) {
  if (!entryYear || !Number.isInteger(entryYear)) {
    return null;
  }

  const result = CURRENT_ACADEMIC_YEAR - entryYear;
  return result > 0 ? result : null;
}

export function getYearLabel(entryYear: number | null | undefined) {
  const yearNumber = getYearNumber(entryYear);
  return yearNumber ? ordinal(yearNumber) : null;
}

export function formatDateTime(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatRelativeTime(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const ranges: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
    ["second", 1],
  ];

  for (const [unit, unitSeconds] of ranges) {
    if (Math.abs(seconds) >= unitSeconds || unit === "second") {
      return formatter.format(Math.round(seconds / unitSeconds), unit);
    }
  }

  return formatter.format(0, "second");
}

export function uploadUrl(filePath: string) {
  return `/uploads/${filePath}`;
}

import { normalizeSearchText, toTitleCase } from "@/lib/utils";

export type CsvStudentRow = {
  entry_number?: string;
  name?: string;
  hostel?: string;
};

export type NormalizedStudentInput = {
  entryNumber: string;
  entryYear: number;
  branchDisplay: string;
  branchNorm: string | null;
  kerberosPrefix: string | null;
  nameDisplay: string;
  nameSearch: string;
  hostelDisplay: string;
  hostelNorm: string | null;
};

export function normalizeStudentRow(row: CsvStudentRow): NormalizedStudentInput | null {
  const entryNumber = (row.entry_number ?? "").trim();
  const rawName = (row.name ?? "").trim();
  const rawHostel = (row.hostel ?? "").trim();

  if (!entryNumber || !rawName || entryNumber.length < 6) {
    return null;
  }

  const entryYear = Number.parseInt(entryNumber.slice(0, 4), 10);
  if (!Number.isInteger(entryYear)) {
    return null;
  }

  const branchDisplay = entryNumber.slice(4, 6).toUpperCase() || "-";
  const branchNorm = /^[A-Za-z]{2}$/.test(entryNumber.slice(4, 6))
    ? entryNumber.slice(4, 6).toLowerCase()
    : null;
  const kerberosPrefix = /^[A-Za-z0-9]{3}$/.test(entryNumber.slice(4, 7))
    ? entryNumber.slice(4, 7).toLowerCase()
    : null;
  const nameDisplay = toTitleCase(rawName);
  const nameSearch = normalizeSearchText(nameDisplay);
  const hostelDisplay = rawHostel ? toTitleCase(rawHostel) : "-";
  const hostelNorm = rawHostel ? normalizeSearchText(rawHostel) : null;

  return {
    entryNumber,
    entryYear,
    branchDisplay,
    branchNorm,
    kerberosPrefix,
    nameDisplay,
    nameSearch,
    hostelDisplay,
    hostelNorm,
  };
}

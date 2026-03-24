"use client";

import type { StudentSummary } from "@/lib/types";
import { useEffect, useState } from "react";

type FilterOptions = {
  years: number[];
  hostels: string[];
  branches: string[];
};

type StudentPickerModalProps = {
  isOpen: boolean;
  excludeEntryNumber: string;
  filterOptions: FilterOptions;
  onClose: () => void;
  onPick: (student: StudentSummary) => Promise<void>;
};

export function StudentPickerModal({ isOpen, excludeEntryNumber, filterOptions, onClose, onPick }: StudentPickerModalProps) {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [hostel, setHostel] = useState("");
  const [branch, setBranch] = useState("");
  const [results, setResults] = useState<StudentSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    params.set("limit", "20");
    params.set("excludeEntryNumber", excludeEntryNumber);
    if (query) params.set("q", query);
    if (year) params.append("year", year);
    if (hostel) params.append("hostel", hostel);
    if (branch) params.append("branch", branch);

    queueMicrotask(() => {
      setLoading(true);
      setError(null);
    });

    fetch(`/api/search/students?${params.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => response.json().then((payload) => ({ ok: response.ok, payload })))
      .then(({ ok, payload }) => {
        if (!ok) {
          throw new Error(payload?.error ?? "search failed");
        }
        setResults(payload.results ?? []);
      })
      .catch((currentError: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setError(currentError instanceof Error ? currentError.message : "search failed");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [branch, excludeEntryNumber, hostel, isOpen, query, year]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-[2rem] border border-[--line] bg-[--card] p-5 shadow-[0_24px_80px_rgba(15,23,42,0.28)]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[--muted]">add a student</p>
            <h2 className="font-display text-3xl text-[--foreground]">Search IIT Delhi</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-[--line] px-3 py-1 text-sm font-semibold">
            X
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_120px]">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="enter name (full name or first name)"
            className="rounded-[1.25rem] border border-[--line] bg-white px-4 py-3 text-[--foreground] outline-none transition focus:border-[--gold]"
          />
          <button
            type="button"
            onClick={() => setQuery((current) => current)}
            className="rounded-[1.25rem] border border-[--gold] bg-[--gold] px-4 py-3 text-sm font-semibold uppercase tracking-[0.2em] text-black shadow-[0_14px_28px_rgba(201,168,94,0.24)]"
          >
            GO
          </button>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[--muted]">year</span>
            <select value={year} onChange={(event) => setYear(event.target.value)} className="w-full rounded-[1rem] border border-[--line] bg-white px-3 py-3">
              <option value="">all</option>
              {filterOptions.years.map((value) => (
                <option key={value} value={String(value)}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[--muted]">hostel</span>
            <select value={hostel} onChange={(event) => setHostel(event.target.value)} className="w-full rounded-[1rem] border border-[--line] bg-white px-3 py-3">
              <option value="">all</option>
              {filterOptions.hostels.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[--muted]">branch</span>
            <select value={branch} onChange={(event) => setBranch(event.target.value)} className="w-full rounded-[1rem] border border-[--line] bg-white px-3 py-3">
              <option value="">all</option>
              {filterOptions.branches.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 max-h-[420px] space-y-3 overflow-y-auto pr-1">
          {loading ? <p className="rounded-[1.2rem] border border-[--line] bg-white/70 px-4 py-4 text-sm text-[--muted]">searching...</p> : null}
          {error ? <p className="rounded-[1.2rem] border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-700">{error}</p> : null}
          {!loading && !error && !results.length ? (
            <p className="rounded-[1.2rem] border border-[--line] bg-white/70 px-4 py-4 text-sm text-[--muted]">no students found</p>
          ) : null}
          {results.map((student) => (
            <button
              key={student.id}
              type="button"
              onClick={() => void onPick(student)}
              className="block w-full rounded-[1.4rem] border border-[--line] bg-white/85 px-4 py-4 text-left transition hover:border-[--gold]"
            >
              <p className="text-lg font-semibold text-[--foreground]">{student.nameDisplay}</p>
              <p className="mt-1 text-sm text-[--muted]">
                {student.yearLabel ? `${student.yearLabel} year` : "year -"}, {student.hostelDisplay}, {student.branchDisplay}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

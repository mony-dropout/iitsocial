import { getFilterOptions, getTrendingProfiles } from "@/lib/queries";
import Link from "next/link";

function getSingle(searchParam: string | string[] | undefined) {
  return Array.isArray(searchParam) ? searchParam[0] : searchParam ?? "";
}

export default async function TrendingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const year = getSingle(params.year);
  const hostel = getSingle(params.hostel);
  const branch = getSingle(params.branch);
  const [filterOptions, items] = await Promise.all([
    getFilterOptions(),
    getTrendingProfiles({
      year: year ? [year] : [],
      hostel: hostel ? [hostel] : [],
      branch: branch ? [branch] : [],
    }),
  ]);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-8">
      <div className="rounded-[2.4rem] border border-[--line] bg-white/85 p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)] md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[--muted]">leaderboard</p>
            <h1 className="font-display text-5xl text-[--foreground]">Trending Profiles</h1>
          </div>
          <form className="grid gap-3 md:grid-cols-3">
            <select name="year" defaultValue={year} className="rounded-full border border-[--line] bg-[--card] px-4 py-3">
              <option value="">year</option>
              {filterOptions.years.map((value) => (
                <option key={value} value={String(value)}>
                  {value}
                </option>
              ))}
            </select>
            <select name="hostel" defaultValue={hostel} className="rounded-full border border-[--line] bg-[--card] px-4 py-3">
              <option value="">hostel</option>
              {filterOptions.hostels.map((value) => (
                <option key={value} value={value.toLowerCase()}>
                  {value}
                </option>
              ))}
            </select>
            <select name="branch" defaultValue={branch} className="rounded-full border border-[--line] bg-[--card] px-4 py-3">
              <option value="">branch</option>
              {filterOptions.branches.map((value) => (
                <option key={value} value={value.toLowerCase()}>
                  {value}
                </option>
              ))}
            </select>
          </form>
        </div>

        <div className="mt-8 space-y-3">
          {items.length ? (
            items.map((item, index) => (
              <Link
                key={item.student.id}
                href={`/student/${item.student.entryNumber}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[1.6rem] border border-[--line] bg-[--card] px-5 py-5 transition hover:border-[--gold]"
              >
                <p className="text-lg font-semibold text-[--foreground]">
                  #{index + 1} {item.student.nameDisplay} — {item.student.yearLabel ?? "-"} — {item.student.hostelDisplay} — {item.student.branchDisplay}
                </p>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[--gold-deep]">
                  {item.interactions} interactions
                </p>
              </Link>
            ))
          ) : (
            <div className="rounded-[1.6rem] border border-[--line] bg-[--card] px-5 py-6 text-[--muted]">
              no profiles have interactions in the past 24 hours for these filters
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

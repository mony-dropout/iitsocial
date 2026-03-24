import { getFilterOptions, searchStudents } from "@/lib/queries";
import Link from "next/link";

function getSingle(searchParam: string | string[] | undefined) {
  return Array.isArray(searchParam) ? searchParam[0] : searchParam ?? "";
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = getSingle(params.q);
  const year = getSingle(params.year);
  const hostel = getSingle(params.hostel);
  const branch = getSingle(params.branch);

  const [filterOptions, results] = await Promise.all([
    getFilterOptions(),
    searchStudents({
      q,
      year: year ? [year] : [],
      hostel: hostel ? [hostel] : [],
      branch: branch ? [branch] : [],
      limit: 120,
    }),
  ]);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-8">
      <div className="rounded-[2.4rem] border border-[--line] bg-white/85 p-5 shadow-[0_24px_70px_rgba(15,23,42,0.08)] md:p-8">
        <form className="space-y-5" method="GET">
          <div className="grid gap-3 md:grid-cols-[1fr_140px]">
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="enter name (full name or first name)"
              className="w-full rounded-[1.7rem] border border-[--line] bg-[--card] px-5 py-5 text-lg text-[--foreground] outline-none transition focus:border-[--gold]"
            />
            <button
              type="submit"
              className="rounded-[1.7rem] border border-[--gold] bg-[--gold] px-5 py-5 text-2xl font-semibold uppercase tracking-[0.18em] text-black shadow-[0_16px_30px_rgba(201,168,94,0.28)]"
            >
              GO
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="block">
              <span className="mb-2 block text-lg font-semibold text-[--foreground]">year</span>
              <select name="year" defaultValue={year} className="w-full rounded-[1.3rem] border border-[--line] bg-[--card] px-4 py-4">
                <option value="">all</option>
                {filterOptions.years.map((value) => (
                  <option key={value} value={String(value)}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-lg font-semibold text-[--foreground]">hostel</span>
              <select name="hostel" defaultValue={hostel} className="w-full rounded-[1.3rem] border border-[--line] bg-[--card] px-4 py-4">
                <option value="">all</option>
                {filterOptions.hostels.map((value) => (
                  <option key={value} value={value.toLowerCase()}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-lg font-semibold text-[--foreground]">branch</span>
              <select name="branch" defaultValue={branch} className="w-full rounded-[1.3rem] border border-[--line] bg-[--card] px-4 py-4">
                <option value="">all</option>
                {filterOptions.branches.map((value) => (
                  <option key={value} value={value.toLowerCase()}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </form>

        <div className="mt-8 space-y-3">
          {results.length ? (
            results.map((student) => (
              <Link
                key={student.id}
                href={`/student/${student.entryNumber}`}
                className="block rounded-[1.6rem] border border-[--line] bg-[--card] px-5 py-5 transition hover:border-[--gold]"
              >
                <p className="text-xl font-semibold text-[--foreground]">{student.nameDisplay}</p>
                <p className="mt-1 text-base text-[--muted]">
                  {student.yearLabel ?? "-"}, {student.hostelDisplay}, {student.branchDisplay}
                </p>
              </Link>
            ))
          ) : (
            <div className="rounded-[1.6rem] border border-[--line] bg-[--card] px-5 py-6 text-[--muted]">
              no students matched your search
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

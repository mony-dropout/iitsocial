import { getAllPosts, getFilterOptions } from "@/lib/queries";
import Link from "next/link";

function getSingle(searchParam: string | string[] | undefined) {
  return Array.isArray(searchParam) ? searchParam[0] : searchParam ?? "";
}

export default async function AllPostsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const sort = getSingle(params.sort) === "comments" ? "comments" : "newest";
  const year = getSingle(params.year);
  const hostel = getSingle(params.hostel);
  const branch = getSingle(params.branch);

  const [filterOptions, items] = await Promise.all([
    getFilterOptions(),
    getAllPosts({
      sort,
      year: year ? [year] : [],
      hostel: hostel ? [hostel] : [],
      branch: branch ? [branch] : [],
    }),
  ]);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-8">
      <div className="rounded-[2.4rem] border border-[--line] bg-white/85 p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)] md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-5xl text-[--foreground]">ALL POSTS</h1>
          <form className="flex flex-wrap items-center gap-3">
            <input type="hidden" name="year" value={year} />
            <input type="hidden" name="hostel" value={hostel} />
            <input type="hidden" name="branch" value={branch} />
            <button
              type="submit"
              name="sort"
              value="newest"
              className={`rounded-full px-4 py-2 text-sm font-semibold ${sort === "newest" ? "border border-[--gold] bg-[--gold] text-black shadow-[0_12px_24px_rgba(201,168,94,0.24)]" : "border border-[color:rgba(201,168,94,0.26)] bg-[--card] text-[--foreground] shadow-[0_10px_22px_rgba(201,168,94,0.08)]"}`}
            >
              newest
            </button>
            <button
              type="submit"
              name="sort"
              value="comments"
              className={`rounded-full px-4 py-2 text-sm font-semibold ${sort === "comments" ? "border border-[--gold] bg-[--gold] text-black shadow-[0_12px_24px_rgba(201,168,94,0.24)]" : "border border-[color:rgba(201,168,94,0.26)] bg-[--card] text-[--foreground] shadow-[0_10px_22px_rgba(201,168,94,0.08)]"}`}
            >
              #comments
            </button>
          </form>
        </div>

        <details className="mt-6 rounded-[1.6rem] border border-[--line] bg-[--card] p-5" open>
          <summary className="cursor-pointer text-lg font-semibold text-[--foreground]">filters</summary>
          <form className="mt-4 grid gap-3 md:grid-cols-4">
            <select name="year" defaultValue={year} className="rounded-full border border-[--line] bg-white px-4 py-3">
              <option value="">year</option>
              {filterOptions.years.map((value) => (
                <option key={value} value={String(value)}>
                  {value}
                </option>
              ))}
            </select>
            <select name="hostel" defaultValue={hostel} className="rounded-full border border-[--line] bg-white px-4 py-3">
              <option value="">hostel</option>
              {filterOptions.hostels.map((value) => (
                <option key={value} value={value.toLowerCase()}>
                  {value}
                </option>
              ))}
            </select>
            <select name="branch" defaultValue={branch} className="rounded-full border border-[--line] bg-white px-4 py-3">
              <option value="">branch</option>
              {filterOptions.branches.map((value) => (
                <option key={value} value={value.toLowerCase()}>
                  {value}
                </option>
              ))}
            </select>
            <input type="hidden" name="sort" value={sort} />
            <button
              type="submit"
              className="rounded-full border border-[--gold] bg-[--gold] px-4 py-3 text-sm font-semibold text-black shadow-[0_14px_28px_rgba(201,168,94,0.24)]"
            >
              apply filters
            </button>
          </form>
        </details>

        <div className="mt-8 space-y-3">
          {items.length ? (
            items.map((item) => (
              <Link
                key={item.student.id}
                href={`/student/${item.student.entryNumber}`}
                className="block rounded-[1.7rem] border border-[--line] bg-[--card] px-5 py-5 transition hover:border-[--gold]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-2xl font-semibold text-[--foreground]">{item.student.nameDisplay}</p>
                    <p className="mt-1 text-sm text-[--muted]">
                      {item.student.yearLabel ?? "-"} year, {item.student.hostelDisplay}, {item.student.branchDisplay}
                    </p>
                  </div>
                  <div className="text-right text-sm font-semibold text-[--gold-deep]">
                    <p>{item.interactionCount} interactions</p>
                    <p>{item.commentCount} comments</p>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="rounded-[1.6rem] border border-[--line] bg-[--card] px-5 py-6 text-[--muted]">
              no student profiles match these filters yet
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-16">
      <div className="w-full rounded-[2rem] border border-[--line] bg-white/85 p-10 text-center shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[--muted]">404</p>
        <h1 className="mt-3 font-display text-5xl text-[--foreground]">page not found</h1>
        <p className="mt-4 text-base leading-7 text-[--muted]">that student, page, or anonymous account does not exist here.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="rounded-full border border-[--gold] bg-[--gold] px-5 py-3 text-sm font-semibold text-black shadow-[0_14px_28px_rgba(201,168,94,0.24)]">
            home
          </Link>
          <Link href="/search" className="rounded-full border border-[--line] px-5 py-3 text-sm font-semibold text-[--foreground]">
            search
          </Link>
        </div>
      </div>
    </div>
  );
}

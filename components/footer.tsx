import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[--line] bg-[--glass]">
      <div className="mx-auto flex max-w-[1600px] items-center gap-2 px-4 py-5 text-sm text-[--muted] lg:px-8">
        <span>made by</span>
        <Link href="https://monyatwu.com" className="font-semibold text-[--gold-deep] transition hover:text-black">
          mony
        </Link>
      </div>
    </footer>
  );
}

import Image from "next/image";
import Link from "next/link";

function GoldLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-[--gold-deep] underline decoration-[rgba(201,168,94,0.55)] underline-offset-6 transition hover:text-black">
      {children}
    </Link>
  );
}

export default function AboutPage() {
  return (
    <section className="mx-auto w-full max-w-[1500px] px-4 py-8 lg:px-8">
      <div className="overflow-hidden rounded-[2.6rem] border border-[--line] bg-white/85 shadow-[0_28px_90px_rgba(15,23,42,0.08)]">
        <div className="border-b border-[--line] px-6 py-5 text-center text-sm font-semibold uppercase tracking-[0.38em] text-[--muted]">
          About
        </div>

        <div className="grid gap-8 px-6 py-8 lg:grid-cols-[420px_minmax(0,1fr)] lg:px-10 lg:py-12">
          <div className="flex items-center justify-center">
            <div className="relative overflow-hidden rounded-[2.2rem] border border-[color:rgba(201,168,94,0.38)] bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.98),_rgba(227,233,241,0.82))] p-6 shadow-[0_22px_44px_rgba(201,168,94,0.18)]">
              <Image
                src="/logo.png"
                alt="IITSocial logo"
                width={520}
                height={520}
                className="h-auto w-full max-w-[360px] rounded-[1.8rem] object-cover"
              />
            </div>
          </div>

          <div className="space-y-6 text-center lg:text-left">
            <h1 className="font-display text-5xl leading-tight text-[--foreground] md:text-6xl">
              Welcome to{" "}
              <span className="text-[--gold-deep] [text-shadow:0_0_18px_rgba(201,168,94,0.42)]">IITSOCIAL</span>!
            </h1>

            <div className="space-y-4 text-2xl leading-tight text-[--foreground] md:text-4xl">
              <p>There is so much interesting stuff in college</p>
              <p>This is THE place to discuss it all</p>
              <p>disucss very very very</p>
              <p>or ANYTHING about ANYONE</p>
            </div>

            <div className="rounded-[2rem] border border-[color:rgba(201,168,94,0.32)] bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.96),_rgba(239,243,249,0.9))] px-5 py-6 shadow-[0_18px_36px_rgba(201,168,94,0.12)]">
              <div className="space-y-3 text-xl leading-relaxed text-[--foreground] md:text-3xl">
                <p>
                  Find people with “<GoldLink href="/search">SEARCH</GoldLink>”
                </p>
                <p>Write and read about them</p>
                <p>
                  Read the newest “<GoldLink href="/">FEED</GoldLink>”
                </p>
                <p>
                  or see the “<GoldLink href="/trending">TRENDING PROFILES</GoldLink>”
                </p>
                <p>
                  or see “<GoldLink href="/all-posts">ALL POSTS</GoldLink>” with your filters
                </p>
                <p>iitsocial.com is the place for it all :)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

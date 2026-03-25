import Image from "next/image";
import Link from "next/link";

export default function ContactPage() {
  return (
    <section className="mx-auto w-full max-w-[1500px] px-4 py-8 lg:px-8">
      <div className="overflow-hidden rounded-[2.6rem] border border-[--line] bg-white/85 shadow-[0_28px_90px_rgba(15,23,42,0.08)]">
        <div className="border-b border-[--line] px-6 py-5 text-center text-sm font-semibold uppercase tracking-[0.38em] text-[--muted]">
          Contact
        </div>

        <div className="grid gap-8 px-6 py-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:px-10 lg:py-12">
          <div className="space-y-8">
            <h1 className="font-display text-6xl leading-none text-[--foreground] md:text-8xl">yo whatup, im mony</h1>

            <div className="space-y-4 text-2xl leading-tight text-[--foreground] md:text-4xl">
              <p>if you wanna talk to me;</p>
              <p>
                email me{" "}
                <Link href="mailto:infinityfun10mony@gmail.com" className="font-semibold text-[--gold-deep] underline underline-offset-6">
                  infinityfun10mony@gmail.com
                </Link>
              </p>
              <p>
                dm me{" "}
                <Link href="https://instagram.com/monyatwu10" className="font-semibold text-[--gold-deep] underline underline-offset-6">
                  @monyatwu10
                </Link>{" "}
                on instagram
              </p>
              <p>
                or write about me on{" "}
                <Link href="/student/2024BB10359" className="font-semibold text-[--gold-deep] underline underline-offset-6">
                  myprofile
                </Link> on this site lmao
              </p>
            </div>
          </div>

          <div className="flex items-start justify-center lg:justify-end">
            <div className="overflow-hidden rounded-[2rem] border border-[color:rgba(201,168,94,0.38)] bg-white p-3 shadow-[0_24px_50px_rgba(201,168,94,0.18)]">
              <Image
                src="/monyphoto.png"
                alt="Mony"
                width={520}
                height={760}
                className="h-auto w-full max-w-[380px] rounded-[1.5rem] object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

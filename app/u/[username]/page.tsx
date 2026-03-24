import { LogoutButton } from "@/components/auth-buttons";
import { getCurrentViewer } from "@/lib/auth/session";
import { getUserPageData } from "@/lib/queries";
import { formatDateTime } from "@/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function AnonymousUserPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const [data, viewer] = await Promise.all([getUserPageData(username), getCurrentViewer()]);

  if (!data) {
    notFound();
  }

  const isSelf = viewer?.username === data.user.username;

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8 lg:px-8">
      <div className="rounded-[2.2rem] border border-[--line] bg-white/85 p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[--muted]">anonymous account</p>
            <h1 className="font-display text-5xl text-[--foreground]">{data.user.username}</h1>
            <p className="mt-2 text-sm text-[--muted]">created {formatDateTime(data.user.createdAt)}</p>
          </div>
          {isSelf ? (
            <LogoutButton className="rounded-full border border-[--line] px-4 py-2 text-sm font-semibold text-[--foreground]" />
          ) : null}
        </div>

        <div className="mt-8 space-y-4">
          {data.comments.length ? (
            data.comments.map((comment) => (
              <Link
                key={comment.id}
                href={comment.href}
                className="block rounded-[1.6rem] border border-[--line] bg-[--card] px-5 py-5 transition hover:border-[--gold]"
              >
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[--muted]">on {comment.student.nameDisplay}</p>
                {comment.body ? <p className="mt-3 whitespace-pre-wrap text-base leading-7 text-[--foreground]">{comment.body}</p> : null}
                {comment.images.length ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {comment.images.map((image) => (
                      <img key={image.id} src={image.url} alt="" className="h-48 w-full rounded-[1.2rem] border border-[--line] object-cover" />
                    ))}
                  </div>
                ) : null}
              </Link>
            ))
          ) : (
            <div className="rounded-[1.6rem] border border-[--line] bg-[--card] px-5 py-6 text-[--muted]">
              this account has not commented yet
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

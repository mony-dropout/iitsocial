import { OpenAuthButton } from "@/components/auth-buttons";
import { NotificationsPageClient } from "@/components/notifications-page-client";
import { getCurrentViewer } from "@/lib/auth/session";
import { getNotificationsPageData } from "@/lib/queries";

export default async function NotificationsPage() {
  const viewer = await getCurrentViewer();

  if (!viewer) {
    return (
      <section className="mx-auto w-full max-w-3xl px-4 py-10">
        <div className="rounded-[2rem] border border-[--line] bg-white/85 p-8 text-center shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
          <h1 className="font-display text-5xl text-[--foreground]">Notifications</h1>
          <p className="mt-4 text-base leading-7 text-[--muted]">login to view your notifications.</p>
          <OpenAuthButton className="mt-6 rounded-full border border-[--gold] bg-[--gold] px-5 py-3 text-sm font-semibold text-black shadow-[0_14px_28px_rgba(201,168,94,0.24)]">
            LOGIN/SIGN UP
          </OpenAuthButton>
        </div>
      </section>
    );
  }

  const notifications = await getNotificationsPageData(viewer.id);

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-8 lg:px-8">
      <div className="rounded-[2.2rem] border border-[--line] bg-white/85 p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <h1 className="font-display text-5xl text-[--foreground]">Notifications</h1>
        <div className="mt-8">
          <NotificationsPageClient notifications={notifications} />
        </div>
      </div>
    </section>
  );
}

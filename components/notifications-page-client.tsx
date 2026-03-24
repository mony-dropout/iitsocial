"use client";

import { useAppShell } from "@/components/providers";
import type { NotificationSummary } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";
import Link from "next/link";
import { useEffect } from "react";

export function NotificationsPageClient({ notifications }: { notifications: NotificationSummary[] }) {
  const { setUnreadCount } = useAppShell();

  useEffect(() => {
    void fetch("/api/notifications/read", {
      method: "POST",
    }).then(() => setUnreadCount(0));
  }, [setUnreadCount]);

  return (
    <div className="space-y-4">
      {notifications.length ? (
        notifications.map((notification) => (
          <Link
            key={notification.id}
            href={notification.href}
            className={`flex items-center justify-between gap-4 rounded-[1.6rem] border px-5 py-5 transition hover:border-[--gold] ${
              notification.isRead ? "border-[--line] bg-white/75" : "border-[--gold] bg-[--gold-soft]"
            }`}
          >
            <p className="text-base font-medium text-[--foreground]">new interaction on {notification.student.nameDisplay}</p>
            <span className="text-sm text-[--muted]">{formatRelativeTime(notification.createdAt)}</span>
          </Link>
        ))
      ) : (
        <div className="rounded-[1.6rem] border border-[--line] bg-white/75 px-5 py-6 text-[--muted]">no notifications yet</div>
      )}
    </div>
  );
}

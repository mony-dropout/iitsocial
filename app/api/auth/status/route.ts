import { getCurrentViewer, getNextUsername } from "@/lib/auth/session";
import { getUnreadNotificationCount } from "@/lib/queries";
import { NextResponse } from "next/server";

export async function GET() {
  const viewer = await getCurrentViewer();
  const unreadCount = viewer ? await getUnreadNotificationCount(viewer.id) : 0;
  const nextUsername = viewer ? null : await getNextUsername();

  return NextResponse.json({
    user: viewer,
    unreadCount,
    nextUsername,
  });
}

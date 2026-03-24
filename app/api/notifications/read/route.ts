import { requireViewer } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const viewer = await requireViewer();

    await prisma.notification.updateMany({
      where: {
        userId: viewer.id,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "failed to mark notifications" },
      { status: error instanceof Error && error.message === "login required" ? 401 : 400 },
    );
  }
}

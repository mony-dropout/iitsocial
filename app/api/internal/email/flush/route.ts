import { flushDueEmailNotifications, hasEmailFlushSecret, isAuthorizedEmailFlushRequest } from "@/lib/email/outbox";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (!hasEmailFlushSecret()) {
    return NextResponse.json({ error: "email flush secret is not configured" }, { status: 503 });
  }

  if (!isAuthorizedEmailFlushRequest(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const result = await flushDueEmailNotifications();
  return NextResponse.json({ ok: true, ...result });
}

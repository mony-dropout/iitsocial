import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getRequestRemoteIp, verifyTurnstileToken } from "@/lib/turnstile";
import { loginSchema } from "@/lib/validation";
import bcrypt from "bcrypt";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "invalid login payload" }, { status: 400 });
  }

  const verification = await verifyTurnstileToken({
    token: parsed.data.turnstileToken,
    remoteIp: getRequestRemoteIp(request),
    expectedAction: "login",
  });

  if (!verification.ok) {
    return NextResponse.json({ error: verification.error }, { status: 400 });
  }

  const user = await prisma.anonymousUser.findUnique({
    where: {
      username: parsed.data.username,
    },
    select: {
      id: true,
      username: true,
      passwordHash: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "incorrect username or password" }, { status: 401 });
  }

  const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!isValid) {
    return NextResponse.json({ error: "incorrect username or password" }, { status: 401 });
  }

  await createSession(user.id);
  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
    },
  });
}

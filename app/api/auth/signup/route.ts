import { createSession, getNextUsername } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { signupSchema } from "@/lib/validation";
import { Prisma } from "@prisma/client";
import bcrypt from "bcrypt";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsed = signupSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "invalid signup payload" }, { status: 400 });
  }

  const remoteIp =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    null;

  const verification = await verifyTurnstileToken({
    token: parsed.data.turnstileToken,
    remoteIp,
    expectedAction: "signup",
  });

  if (!verification.ok) {
    return NextResponse.json({ error: verification.error }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const username = await getNextUsername();

    try {
      const user = await prisma.anonymousUser.create({
        data: {
          username,
          passwordHash,
        },
        select: {
          id: true,
          username: true,
        },
      });

      await createSession(user.id);
      return NextResponse.json({ user, unreadCount: 0 });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        await new Promise((resolve) => setTimeout(resolve, 10 + attempt * 10));
        continue;
      }
      throw error;
    }
  }

  return NextResponse.json({ error: "please try signing up again" }, { status: 409 });
}

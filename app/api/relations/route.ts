import { requireViewer } from "@/lib/auth/session";
import { triggerEmailNotificationFlush } from "@/lib/email/outbox";
import { createInteraction } from "@/lib/interactions";
import { prisma } from "@/lib/prisma";
import { getRequestRemoteIp, verifyTurnstileToken } from "@/lib/turnstile";
import { relationSchema } from "@/lib/validation";
import { Prisma, InteractionType } from "@prisma/client";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const viewer = await requireViewer();
    const payload = await request.json().catch(() => null);
    const parsed = relationSchema.safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "invalid relation payload" }, { status: 400 });
    }

    const verification = await verifyTurnstileToken({
      token: parsed.data.turnstileToken,
      remoteIp: getRequestRemoteIp(request),
      expectedAction: "relation",
    });

    if (!verification.ok) {
      return NextResponse.json({ error: verification.error }, { status: 400 });
    }

    if (parsed.data.studentId === parsed.data.targetStudentId) {
      return NextResponse.json({ error: "pick a different student" }, { status: 400 });
    }

    const student = await prisma.student.findUnique({
      where: { id: parsed.data.studentId },
      select: { id: true, entryNumber: true },
    });

    if (!student) {
      return NextResponse.json({ error: "student not found" }, { status: 404 });
    }

    try {
      const relation = await prisma.$transaction(async (tx) => {
        const created = await tx.profileRelation.create({
          data: {
            studentId: parsed.data.studentId,
            userId: viewer.id,
            targetStudentId: parsed.data.targetStudentId,
            relationType: parsed.data.relationType,
          },
          select: {
            id: true,
          },
        });

        await createInteraction(tx, {
          studentId: parsed.data.studentId,
          studentEntryNumber: student.entryNumber,
          actorUserId: viewer.id,
          type: InteractionType.RELATION_ADD,
          profileRelationId: created.id,
        });

        return created;
      });

      triggerEmailNotificationFlush();
      return NextResponse.json({ ok: true, relationId: relation.id });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return NextResponse.json({ error: "that name is already listed" }, { status: 409 });
      }
      throw error;
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "failed to add relation" },
      { status: error instanceof Error && error.message === "login required" ? 401 : 400 },
    );
  }
}

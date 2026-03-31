import { PROFILE_UPLOAD_LIMIT } from "@/lib/constants";
import { requireViewer } from "@/lib/auth/session";
import { triggerEmailNotificationFlush } from "@/lib/email/outbox";
import { createInteraction } from "@/lib/interactions";
import { prisma } from "@/lib/prisma";
import { getRequestRemoteIp, verifyTurnstileToken } from "@/lib/turnstile";
import { deleteUploadedFiles, saveUploadedImage } from "@/lib/uploads";
import { profileImageUploadSchema, validateFiles } from "@/lib/validation";
import { InteractionType } from "@prisma/client";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const viewer = await requireViewer();
    const formData = await request.formData();
    const files = formData
      .getAll("images")
      .filter((value): value is File => value instanceof File && value.size > 0);

    validateFiles(files, PROFILE_UPLOAD_LIMIT);

    const parsed = profileImageUploadSchema.safeParse({
      studentId: String(formData.get("studentId") ?? ""),
      imageCount: files.length,
      turnstileToken: String(formData.get("turnstileToken") ?? ""),
    });

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "invalid image payload" }, { status: 400 });
    }

    const verification = await verifyTurnstileToken({
      token: parsed.data.turnstileToken,
      remoteIp: getRequestRemoteIp(request),
      expectedAction: "profile_image",
    });

    if (!verification.ok) {
      return NextResponse.json({ error: verification.error }, { status: 400 });
    }

    const student = await prisma.student.findUnique({
      where: { id: parsed.data.studentId },
      select: { id: true, entryNumber: true },
    });

    if (!student) {
      return NextResponse.json({ error: "student not found" }, { status: 404 });
    }

    const storedFiles = await Promise.all(files.map((file) => saveUploadedImage(file, "profile")));

    try {
      await prisma.$transaction(async (tx) => {
        for (const storedFile of storedFiles) {
          const profileImage = await tx.profileImage.create({
            data: {
              studentId: student.id,
              userId: viewer.id,
              sourceType: "DIRECT_UPLOAD",
              ...storedFile,
            },
            select: {
              id: true,
            },
          });

          await createInteraction(tx, {
            studentId: student.id,
            studentEntryNumber: student.entryNumber,
            actorUserId: viewer.id,
            type: InteractionType.PROFILE_IMAGE,
            profileImageId: profileImage.id,
          });
        }
      });

      triggerEmailNotificationFlush();
      return NextResponse.json({ ok: true });
    } catch (error) {
      await deleteUploadedFiles(storedFiles.map((file) => file.filePath));
      throw error;
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "failed to upload images" },
      { status: error instanceof Error && error.message === "login required" ? 401 : 400 },
    );
  }
}

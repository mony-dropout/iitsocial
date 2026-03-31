import { createInteraction } from "@/lib/interactions";
import { triggerEmailNotificationFlush } from "@/lib/email/outbox";
import { prisma } from "@/lib/prisma";
import { getRequestRemoteIp, verifyTurnstileToken } from "@/lib/turnstile";
import { deleteUploadedFiles, saveUploadedImage } from "@/lib/uploads";
import { commentSchema, validateFiles } from "@/lib/validation";
import { InteractionType } from "@prisma/client";
import { NextResponse } from "next/server";
import { COMMENT_IMAGE_LIMIT } from "@/lib/constants";
import { requireViewer } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    const viewer = await requireViewer();
    const formData = await request.formData();
    const files = formData
      .getAll("images")
      .filter((value): value is File => value instanceof File && value.size > 0);

    validateFiles(files, COMMENT_IMAGE_LIMIT);

    const parsed = commentSchema.safeParse({
      studentId: String(formData.get("studentId") ?? ""),
      parentId: formData.get("parentId") ? String(formData.get("parentId")) : null,
      body: String(formData.get("body") ?? ""),
      imageCount: files.length,
      turnstileToken: String(formData.get("turnstileToken") ?? ""),
    });

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "invalid comment payload" }, { status: 400 });
    }

    const verification = await verifyTurnstileToken({
      token: parsed.data.turnstileToken,
      remoteIp: getRequestRemoteIp(request),
      expectedAction: parsed.data.parentId ? "reply" : "comment",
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

    let parent:
      | {
          id: string;
          studentId: string;
          depth: number;
          rootId: string | null;
        }
      | null = null;

    if (parsed.data.parentId) {
      parent = await prisma.comment.findUnique({
        where: { id: parsed.data.parentId },
        select: {
          id: true,
          studentId: true,
          depth: true,
          rootId: true,
        },
      });

      if (!parent || parent.studentId !== student.id) {
        return NextResponse.json({ error: "reply target not found" }, { status: 404 });
      }
    }

    const storedFiles = await Promise.all(files.map((file) => saveUploadedImage(file, "comments")));

    try {
      const result = await prisma.$transaction(async (tx) => {
        const comment = await tx.comment.create({
          data: {
            studentId: student.id,
            userId: viewer.id,
            parentId: parent?.id ?? null,
            rootId: parent ? parent.rootId ?? parent.id : null,
            depth: parent ? Math.min(parent.depth + 1, 3) : 0,
            body: parsed.data.body,
          },
          select: {
            id: true,
          },
        });

        for (const storedFile of storedFiles) {
          const commentImage = await tx.commentImage.create({
            data: {
              commentId: comment.id,
              studentId: student.id,
              ...storedFile,
            },
            select: {
              id: true,
              filePath: true,
              fileName: true,
              mimeType: true,
              width: true,
              height: true,
              sizeBytes: true,
            },
          });

          await tx.profileImage.create({
            data: {
              studentId: student.id,
              userId: viewer.id,
              filePath: commentImage.filePath,
              fileName: commentImage.fileName,
              mimeType: commentImage.mimeType,
              width: commentImage.width,
              height: commentImage.height,
              sizeBytes: commentImage.sizeBytes,
              sourceType: "COMMENT_IMAGE_MIRROR",
              commentImageId: commentImage.id,
            },
          });
        }

        await createInteraction(tx, {
          studentId: student.id,
          studentEntryNumber: student.entryNumber,
          actorUserId: viewer.id,
          type: parent ? InteractionType.REPLY : InteractionType.COMMENT,
          commentId: comment.id,
        });

        return comment;
      });

      triggerEmailNotificationFlush();
      return NextResponse.json({ ok: true, commentId: result.id });
    } catch (error) {
      await deleteUploadedFiles(storedFiles.map((file) => file.filePath));
      throw error;
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "failed to post comment" },
      { status: error instanceof Error && error.message === "login required" ? 401 : 400 },
    );
  }
}

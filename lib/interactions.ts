import { Prisma, InteractionType } from "@prisma/client";
import { queueEmailNotificationsForInteraction } from "@/lib/email/outbox";

type Tx = Prisma.TransactionClient;

type InteractionInput = {
  studentId: string;
  studentEntryNumber: string;
  actorUserId?: string | null;
  type: InteractionType;
  commentId?: string | null;
  profileImageId?: string | null;
  profileRelationId?: string | null;
};

async function createNotificationsForInteraction(tx: Tx, input: { interactionId: string; studentId: string; actorUserId?: string | null }) {
  const commenters = await tx.comment.findMany({
    where: {
      studentId: input.studentId,
      ...(input.actorUserId ? { userId: { not: input.actorUserId } } : {}),
    },
    select: {
      userId: true,
    },
    distinct: ["userId"],
  });

  if (!commenters.length) {
    return;
  }

  await tx.notification.createMany({
    data: commenters.map((commenter) => ({
      userId: commenter.userId,
      interactionId: input.interactionId,
    })),
  });
}

export async function createInteraction(tx: Tx, input: InteractionInput) {
  const interaction = await tx.interaction.create({
    data: {
      studentId: input.studentId,
      actorUserId: input.actorUserId ?? null,
      type: input.type,
      commentId: input.commentId ?? null,
      profileImageId: input.profileImageId ?? null,
      profileRelationId: input.profileRelationId ?? null,
    },
  });

  await createNotificationsForInteraction(tx, {
    interactionId: interaction.id,
    studentId: input.studentId,
    actorUserId: input.actorUserId ?? null,
  });

  await queueEmailNotificationsForInteraction(tx, {
    interactionId: interaction.id,
    studentId: input.studentId,
    studentEntryNumber: input.studentEntryNumber,
    type: input.type,
    profileRelationId: input.profileRelationId ?? null,
  });

  return interaction;
}

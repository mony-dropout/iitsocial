import {
  EmailNotificationKind,
  EmailNotificationStatus,
  InteractionType,
  Prisma,
} from "@prisma/client";
import { buildProfileInteractionEmail, buildTaggedOnOtherProfileEmail } from "@/lib/email/templates";
import { emailService } from "@/lib/email/service";
import { getIitdEmailFromEntryNumber } from "@/lib/kerberos";
import { prisma } from "@/lib/prisma";

type Tx = Prisma.TransactionClient;

type QueueInteractionEmailInput = {
  interactionId: string;
  studentId: string;
  studentEntryNumber: string;
  type: InteractionType;
  profileRelationId?: string | null;
};

const EMAIL_FLUSH_BATCH_SIZE = 5;
const EMAIL_LOCK_TIMEOUT_MS = 10 * 60 * 1000;
const MAX_EMAIL_RETRY_ATTEMPTS = 8;
const EMAIL_RETRY_DELAYS_MS = [
  60 * 1000,
  5 * 60 * 1000,
  15 * 60 * 1000,
  60 * 60 * 1000,
  6 * 60 * 60 * 1000,
  24 * 60 * 60 * 1000,
];

let activeFlushPromise: Promise<{ claimed: number; sent: number; failed: number; skipped: number }> | null = null;

function getFlushSecret() {
  const secret = process.env.EMAIL_FLUSH_SECRET?.trim();
  return secret ? secret : null;
}

function getNextAttemptAt(attempts: number) {
  if (attempts >= MAX_EMAIL_RETRY_ATTEMPTS) {
    return null;
  }

  const delay = EMAIL_RETRY_DELAYS_MS[Math.min(attempts - 1, EMAIL_RETRY_DELAYS_MS.length - 1)];
  return new Date(Date.now() + delay);
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message.slice(0, 1000);
  }

  return "unknown email error";
}

async function claimDueEmailNotifications(limit: number) {
  const now = new Date();
  const staleLockCutoff = new Date(now.getTime() - EMAIL_LOCK_TIMEOUT_MS);

  const candidates = await prisma.emailNotification.findMany({
    where: {
      status: {
        in: [EmailNotificationStatus.PENDING, EmailNotificationStatus.FAILED],
      },
      nextAttemptAt: {
        lte: now,
      },
      OR: [{ lockedAt: null }, { lockedAt: { lt: staleLockCutoff } }],
    },
    orderBy: [{ nextAttemptAt: "asc" }, { createdAt: "asc" }],
    take: limit,
  });

  const claimed = [];

  for (const candidate of candidates) {
    const result = await prisma.emailNotification.updateMany({
      where: {
        id: candidate.id,
        status: {
          in: [EmailNotificationStatus.PENDING, EmailNotificationStatus.FAILED],
        },
        OR: [{ lockedAt: null }, { lockedAt: { lt: staleLockCutoff } }],
      },
      data: {
        status: EmailNotificationStatus.SENDING,
        lockedAt: now,
      },
    });

    if (result.count === 1) {
      claimed.push({
        ...candidate,
        status: EmailNotificationStatus.SENDING,
        lockedAt: now,
      });
    }
  }

  return claimed;
}

export async function queueEmailNotificationsForInteraction(tx: Tx, input: QueueInteractionEmailInput) {
  const emailsToQueue: Prisma.EmailNotificationCreateManyInput[] = [];

  const profileOwnerEmail = getIitdEmailFromEntryNumber(input.studentEntryNumber);
  if (profileOwnerEmail) {
    const template = buildProfileInteractionEmail(input.studentEntryNumber);
    emailsToQueue.push({
      kind: EmailNotificationKind.PROFILE_INTERACTION,
      dedupeKey: `profile:${input.interactionId}:${input.studentId}`,
      interactionId: input.interactionId,
      recipientStudentId: input.studentId,
      toEmail: profileOwnerEmail,
      subject: template.subject,
      textBody: template.textBody,
      htmlBody: template.htmlBody,
    });
  }

  if (input.type === InteractionType.RELATION_ADD && input.profileRelationId) {
    const relation = await tx.profileRelation.findUnique({
      where: {
        id: input.profileRelationId,
      },
      select: {
        targetStudentId: true,
        targetStudent: {
          select: {
            entryNumber: true,
          },
        },
      },
    });

    if (relation && relation.targetStudentId !== input.studentId) {
      const taggedStudentEmail = getIitdEmailFromEntryNumber(relation.targetStudent.entryNumber);

      if (taggedStudentEmail) {
        const template = buildTaggedOnOtherProfileEmail(input.studentEntryNumber);
        emailsToQueue.push({
          kind: EmailNotificationKind.TAGGED_ON_OTHER_PROFILE,
          dedupeKey: `tagged:${input.interactionId}:${relation.targetStudentId}`,
          interactionId: input.interactionId,
          recipientStudentId: relation.targetStudentId,
          toEmail: taggedStudentEmail,
          subject: template.subject,
          textBody: template.textBody,
          htmlBody: template.htmlBody,
        });
      }
    }
  }

  if (!emailsToQueue.length) {
    return;
  }

  await tx.emailNotification.createMany({
    data: emailsToQueue,
  });
}

export async function flushDueEmailNotifications(limit = EMAIL_FLUSH_BATCH_SIZE) {
  if (!emailService.isConfigured()) {
    return {
      claimed: 0,
      sent: 0,
      failed: 0,
      skipped: 0,
    };
  }

  const claimedNotifications = await claimDueEmailNotifications(limit);

  if (!claimedNotifications.length) {
    return {
      claimed: 0,
      sent: 0,
      failed: 0,
      skipped: 0,
    };
  }

  let sent = 0;
  let failed = 0;

  for (const notification of claimedNotifications) {
    try {
      const result = await emailService.send({
        to: notification.toEmail,
        subject: notification.subject,
        textBody: notification.textBody,
        htmlBody: notification.htmlBody,
      });

      await prisma.emailNotification.update({
        where: {
          id: notification.id,
        },
        data: {
          status: EmailNotificationStatus.SENT,
          attempts: {
            increment: 1,
          },
          providerMessageId: result.providerMessageId,
          lastError: null,
          lockedAt: null,
          nextAttemptAt: null,
          sentAt: new Date(),
        },
      });

      sent += 1;
    } catch (error) {
      const attempts = notification.attempts + 1;
      const nextAttemptAt = getNextAttemptAt(attempts);

      await prisma.emailNotification.update({
        where: {
          id: notification.id,
        },
        data: {
          status: EmailNotificationStatus.FAILED,
          attempts: {
            increment: 1,
          },
          lastError: getErrorMessage(error),
          lockedAt: null,
          nextAttemptAt,
        },
      });

      failed += 1;
      console.error("email notification send failed", {
        emailNotificationId: notification.id,
        interactionId: notification.interactionId,
        toEmail: notification.toEmail,
        error: getErrorMessage(error),
      });
    }
  }

  return {
    claimed: claimedNotifications.length,
    sent,
    failed,
    skipped: 0,
  };
}

export function triggerEmailNotificationFlush() {
  if (!emailService.isConfigured()) {
    return;
  }

  if (!activeFlushPromise) {
    activeFlushPromise = flushDueEmailNotifications()
      .catch((error) => {
        console.error("email notification flush failed", {
          error: getErrorMessage(error),
        });

        return {
          claimed: 0,
          sent: 0,
          failed: 0,
          skipped: 0,
        };
      })
      .finally(() => {
        activeFlushPromise = null;
      });
  }
}

export function isAuthorizedEmailFlushRequest(authorizationHeader: string | null) {
  const secret = getFlushSecret();

  if (!secret) {
    return false;
  }

  return authorizationHeader === `Bearer ${secret}`;
}

export function hasEmailFlushSecret() {
  return Boolean(getFlushSecret());
}

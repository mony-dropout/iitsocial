-- CreateTable
CREATE TABLE "EmailNotification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "dedupeKey" TEXT NOT NULL,
    "interactionId" TEXT NOT NULL,
    "recipientStudentId" TEXT NOT NULL,
    "toEmail" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "textBody" TEXT NOT NULL,
    "htmlBody" TEXT,
    "providerMessageId" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "nextAttemptAt" DATETIME DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" DATETIME,
    "sentAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "EmailNotification_dedupeKey_key" ON "EmailNotification"("dedupeKey");

-- CreateIndex
CREATE INDEX "EmailNotification_status_nextAttemptAt_createdAt_idx" ON "EmailNotification"("status", "nextAttemptAt", "createdAt");

-- CreateIndex
CREATE INDEX "EmailNotification_recipientStudentId_createdAt_idx" ON "EmailNotification"("recipientStudentId", "createdAt");

-- CreateIndex
CREATE INDEX "EmailNotification_interactionId_idx" ON "EmailNotification"("interactionId");

-- CreateIndex
CREATE INDEX "EmailNotification_lockedAt_idx" ON "EmailNotification"("lockedAt");

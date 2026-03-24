-- CreateTable
CREATE TABLE "Student" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entryNumber" TEXT NOT NULL,
    "entryYear" INTEGER NOT NULL,
    "branchDisplay" TEXT NOT NULL,
    "branchNorm" TEXT,
    "kerberosPrefix" TEXT,
    "nameDisplay" TEXT NOT NULL,
    "nameSearch" TEXT NOT NULL,
    "hostelDisplay" TEXT NOT NULL,
    "hostelNorm" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AnonymousUser" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Comment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "parentId" TEXT,
    "rootId" TEXT,
    "depth" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CommentImage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "commentId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "sizeBytes" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ProfileImage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "sizeBytes" INTEGER,
    "sourceType" TEXT NOT NULL,
    "commentImageId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ProfileRelation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "relationType" TEXT NOT NULL,
    "targetStudentId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Interaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "type" TEXT NOT NULL,
    "commentId" TEXT,
    "profileImageId" TEXT,
    "profileRelationId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "interactionId" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Student_entryNumber_key" ON "Student"("entryNumber");

-- CreateIndex
CREATE INDEX "Student_nameSearch_idx" ON "Student"("nameSearch");

-- CreateIndex
CREATE INDEX "Student_entryYear_idx" ON "Student"("entryYear");

-- CreateIndex
CREATE INDEX "Student_hostelNorm_idx" ON "Student"("hostelNorm");

-- CreateIndex
CREATE INDEX "Student_branchNorm_idx" ON "Student"("branchNorm");

-- CreateIndex
CREATE UNIQUE INDEX "AnonymousUser_username_key" ON "AnonymousUser"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE INDEX "Comment_studentId_createdAt_idx" ON "Comment"("studentId", "createdAt");

-- CreateIndex
CREATE INDEX "Comment_userId_createdAt_idx" ON "Comment"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Comment_parentId_idx" ON "Comment"("parentId");

-- CreateIndex
CREATE INDEX "Comment_rootId_idx" ON "Comment"("rootId");

-- CreateIndex
CREATE INDEX "CommentImage_commentId_idx" ON "CommentImage"("commentId");

-- CreateIndex
CREATE INDEX "CommentImage_studentId_createdAt_idx" ON "CommentImage"("studentId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProfileImage_commentImageId_key" ON "ProfileImage"("commentImageId");

-- CreateIndex
CREATE INDEX "ProfileImage_studentId_createdAt_idx" ON "ProfileImage"("studentId", "createdAt");

-- CreateIndex
CREATE INDEX "ProfileImage_userId_createdAt_idx" ON "ProfileImage"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ProfileRelation_studentId_createdAt_idx" ON "ProfileRelation"("studentId", "createdAt");

-- CreateIndex
CREATE INDEX "ProfileRelation_targetStudentId_idx" ON "ProfileRelation"("targetStudentId");

-- CreateIndex
CREATE INDEX "ProfileRelation_userId_idx" ON "ProfileRelation"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ProfileRelation_studentId_relationType_targetStudentId_key" ON "ProfileRelation"("studentId", "relationType", "targetStudentId");

-- CreateIndex
CREATE UNIQUE INDEX "Interaction_commentId_key" ON "Interaction"("commentId");

-- CreateIndex
CREATE UNIQUE INDEX "Interaction_profileImageId_key" ON "Interaction"("profileImageId");

-- CreateIndex
CREATE UNIQUE INDEX "Interaction_profileRelationId_key" ON "Interaction"("profileRelationId");

-- CreateIndex
CREATE INDEX "Interaction_studentId_createdAt_idx" ON "Interaction"("studentId", "createdAt");

-- CreateIndex
CREATE INDEX "Interaction_actorUserId_createdAt_idx" ON "Interaction"("actorUserId", "createdAt");

-- CreateIndex
CREATE INDEX "Interaction_type_createdAt_idx" ON "Interaction"("type", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_isRead_createdAt_idx" ON "Notification"("userId", "isRead", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_interactionId_idx" ON "Notification"("interactionId");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_interactionId_key" ON "Notification"("userId", "interactionId");


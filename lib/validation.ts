import { ProfileRelationType } from "@prisma/client";
import {
  COMMENT_IMAGE_LIMIT,
  COMMENT_MAX_LENGTH,
  MAX_UPLOAD_BYTES,
  PASSWORD_MIN_LENGTH,
  PROFILE_UPLOAD_LIMIT,
} from "@/lib/constants";
import { normalizeSearchText } from "@/lib/utils";
import { z } from "zod";

export const signupSchema = z.object({
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `password must be at least ${PASSWORD_MIN_LENGTH} characters long`)
    .max(200),
  turnstileToken: z.string().min(1, "please complete verification"),
});

export const loginSchema = z.object({
  username: z.string().trim().regex(/^user\d+$/, "enter a valid username like user124"),
  password: z.string().min(1, "password is required"),
  turnstileToken: z.string().min(1, "please complete verification"),
});

export const commentSchema = z
  .object({
    studentId: z.string().min(1),
    parentId: z.string().min(1).optional().nullable(),
    body: z.string().max(COMMENT_MAX_LENGTH).transform((value) => value.trim()),
    imageCount: z.number().int().min(0).max(COMMENT_IMAGE_LIMIT),
    turnstileToken: z.string().min(1, "please complete verification"),
  })
  .superRefine((value, ctx) => {
    if (!value.body && value.imageCount === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "write something or upload at least one image",
        path: ["body"],
      });
    }
  });

export const profileImageUploadSchema = z.object({
  studentId: z.string().min(1),
  imageCount: z.number().int().min(1).max(PROFILE_UPLOAD_LIMIT),
  turnstileToken: z.string().min(1, "please complete verification"),
});

export const relationSchema = z.object({
  studentId: z.string().min(1),
  targetStudentId: z.string().min(1),
  relationType: z.nativeEnum(ProfileRelationType),
  turnstileToken: z.string().min(1, "please complete verification"),
});

export function validateFiles(files: File[], maxFiles: number) {
  if (files.length > maxFiles) {
    throw new Error(`you can upload up to ${maxFiles} images at once`);
  }

  for (const file of files) {
    if (!file.size) {
      throw new Error("one of the files is empty");
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error("one of the files is too large");
    }

    if (!file.type.startsWith("image/")) {
      throw new Error("only image uploads are allowed");
    }
  }
}

export const studentSearchParamsSchema = z.object({
  q: z.string().optional().default(""),
  year: z.array(z.string()).optional().default([]),
  hostel: z.array(z.string()).optional().default([]),
  branch: z.array(z.string()).optional().default([]),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  excludeEntryNumber: z.string().optional(),
});

export function normalizeFilterArray(values: string[] | undefined) {
  return values?.map((value) => normalizeSearchText(value)).filter(Boolean) ?? [];
}

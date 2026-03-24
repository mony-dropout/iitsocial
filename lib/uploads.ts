import { MAX_IMAGE_DIMENSION } from "@/lib/constants";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { randomUUID } from "node:crypto";

const uploadsRoot = path.join(/* turbopackIgnore: true */ process.cwd(), "uploads");

export type StoredUpload = {
  filePath: string;
  fileName: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
};

export async function ensureUploadDirectory(subdir?: string) {
  const target = subdir ? path.join(uploadsRoot, subdir) : uploadsRoot;
  await mkdir(target, { recursive: true });
  return target;
}

export async function saveUploadedImage(file: File, bucket: "comments" | "profile"): Promise<StoredUpload> {
  await ensureUploadDirectory(bucket);
  const arrayBuffer = await file.arrayBuffer();
  const input = Buffer.from(arrayBuffer);
  const fileName = `${randomUUID()}.webp`;
  const relativePath = path.posix.join(bucket, fileName);
  const absolutePath = path.join(uploadsRoot, relativePath);

  const transformed = sharp(input, { failOn: "none" })
    .rotate()
    .resize({
      width: MAX_IMAGE_DIMENSION,
      height: MAX_IMAGE_DIMENSION,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 });

  const metadata = await transformed.metadata();
  const output = await transformed.toBuffer();
  await writeFile(absolutePath, output);

  return {
    filePath: relativePath,
    fileName,
    mimeType: "image/webp",
    width: metadata.width ?? null,
    height: metadata.height ?? null,
    sizeBytes: output.byteLength,
  };
}

export async function deleteUploadedFiles(paths: string[]) {
  await Promise.all(
    paths.map(async (relativePath) => {
      try {
        await unlink(path.join(uploadsRoot, relativePath));
      } catch {
        return;
      }
    }),
  );
}

export function resolveUploadPath(pathParts: string[]) {
  const joined = path.join(uploadsRoot, ...pathParts);
  const normalizedRoot = path.normalize(uploadsRoot + path.sep);
  const normalizedJoined = path.normalize(joined);

  if (!normalizedJoined.startsWith(normalizedRoot)) {
    return null;
  }

  return normalizedJoined;
}

export async function readUpload(pathParts: string[]) {
  const absolutePath = resolveUploadPath(pathParts);
  if (!absolutePath) {
    return null;
  }

  try {
    const content = await readFile(absolutePath);
    return content;
  } catch {
    return null;
  }
}

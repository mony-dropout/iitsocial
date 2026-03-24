import { readUpload } from "@/lib/uploads";
import { NextResponse } from "next/server";

export async function GET(_: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const content = await readUpload(path);

  if (!content) {
    return new NextResponse("not found", { status: 404 });
  }

  return new NextResponse(content, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

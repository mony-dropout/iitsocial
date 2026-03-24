import { searchStudents } from "@/lib/queries";
import { studentSearchParamsSchema } from "@/lib/validation";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = studentSearchParamsSchema.safeParse({
    q: searchParams.get("q") ?? "",
    year: searchParams.getAll("year"),
    hostel: searchParams.getAll("hostel"),
    branch: searchParams.getAll("branch"),
    limit: searchParams.get("limit") ?? "20",
    excludeEntryNumber: searchParams.get("excludeEntryNumber") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "invalid search params" }, { status: 400 });
  }

  const results = await searchStudents(parsed.data);
  return NextResponse.json({ results });
}

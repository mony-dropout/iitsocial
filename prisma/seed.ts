import { PrismaClient } from "@prisma/client";
import { parse } from "csv-parse/sync";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { normalizeStudentRow, type CsvStudentRow } from "@/lib/student-normalization";

const prisma = new PrismaClient();

async function main() {
  const csvPath = path.join(process.cwd(), "full.csv");
  const content = await readFile(csvPath, "utf8");
  const rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  }) as CsvStudentRow[];

  let imported = 0;
  let skipped = 0;

  for (const row of rows) {
    const normalized = normalizeStudentRow(row);
    if (!normalized) {
      skipped += 1;
      continue;
    }

    await prisma.student.upsert({
      where: {
        entryNumber: normalized.entryNumber,
      },
      update: normalized,
      create: normalized,
    });

    imported += 1;
  }

  console.log(`students imported: ${imported}`);
  console.log(`rows skipped: ${skipped}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

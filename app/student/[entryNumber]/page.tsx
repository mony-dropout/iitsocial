import { StudentProfileClient } from "@/components/student-profile-client";
import { getFilterOptions, getStudentPageData } from "@/lib/queries";
import { notFound } from "next/navigation";

export default async function StudentPage({
  params,
}: {
  params: Promise<{ entryNumber: string }>;
}) {
  const { entryNumber } = await params;
  const [data, filterOptions] = await Promise.all([getStudentPageData(entryNumber), getFilterOptions()]);

  if (!data) {
    notFound();
  }

  return (
    <section className="mx-auto w-full max-w-[1500px] px-4 py-8 lg:px-8">
      <StudentProfileClient
        student={data.student}
        comments={data.comments}
        galleryImages={data.galleryImages}
        relations={data.relations}
        filterOptions={filterOptions}
      />
    </section>
  );
}

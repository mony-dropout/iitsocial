import { HomeClient } from "@/components/home-client";
import { getFilterOptions, getHomeFeed } from "@/lib/queries";

function getSingle(searchParam: string | string[] | undefined) {
  return Array.isArray(searchParam) ? searchParam[0] : searchParam ?? "";
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const pageParam = Number.parseInt(getSingle(params.page), 10);
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const feedType = getSingle(params.feedType) === "comments" ? "comments" : "full";

  const [feedPage, filterOptions] = await Promise.all([getHomeFeed({ page, feedType }), getFilterOptions()]);

  return <HomeClient feedPage={feedPage} filterOptions={filterOptions} />;
}

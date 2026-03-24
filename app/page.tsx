import { HomeClient } from "@/components/home-client";
import { getFilterOptions, getHomeFeed } from "@/lib/queries";

export default async function HomePage() {
  const [feed, filterOptions] = await Promise.all([getHomeFeed(), getFilterOptions()]);

  return <HomeClient feed={feed} filterOptions={filterOptions} />;
}

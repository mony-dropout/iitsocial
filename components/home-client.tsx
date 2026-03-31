"use client";

import { HOME_EMPTY_TEXT, RELATION_LABELS } from "@/lib/constants";
import type { FeedItem, FeedPage } from "@/lib/types";
import { formatRelativeTime, ordinal } from "@/lib/utils";
import { Filter, Flame, Search, SlidersHorizontal } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

type FilterOptions = {
  years: number[];
  hostels: string[];
  branches: string[];
};

type PickerOption = {
  value: string;
  label: string;
};

type SelectionState = {
  year: string[];
  hostel: string[];
  branch: string[];
};

function FeedFilters({
  options,
  selection,
  onChange,
  onReset,
}: {
  options: {
    years: number[];
    hostels: PickerOption[];
    branches: PickerOption[];
  };
  selection: SelectionState;
  onChange: (next: SelectionState) => void;
  onReset: () => void;
}) {
  function toggle(group: keyof SelectionState, value: string) {
    if (value === "all") {
      onChange({ ...selection, [group]: [] });
      return;
    }

    const set = new Set(selection[group]);
    if (set.has(value)) {
      set.delete(value);
    } else {
      set.add(value);
    }

    onChange({ ...selection, [group]: Array.from(set) });
  }

  const groups = [
    {
      key: "year" as const,
      label: "year",
      values: options.years.map((value) => ({ value: String(value), label: ordinal(value) })),
    },
    { key: "hostel" as const, label: "hostel", values: options.hostels },
    { key: "branch" as const, label: "branch", values: options.branches },
  ];

  return (
    <div className="rounded-[2rem] border border-[--line] bg-white/90 p-5 shadow-[0_18px_40px_rgba(15,23,42,0.12)]">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[--muted]">see posts from:</p>
        <button type="button" onClick={onReset} className="text-sm font-semibold text-[--gold-deep]">
          reset filters
        </button>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {groups.map((group) => {
          const selected = selection[group.key];
          const allSelected = selected.length === 0;

          return (
            <div key={group.key} className="rounded-[1.5rem] border border-[--line] bg-[--card] p-4">
              <p className="mb-4 text-xl font-semibold text-[--foreground]">{group.label}</p>
              <div className="space-y-3">
                <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-[--foreground]">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={() => toggle(group.key, "all")}
                    className="h-4 w-4 rounded border-[--line]"
                  />
                  <span>all</span>
                </label>
                {group.values.map((value) => (
                  <label key={value.value} className="flex cursor-pointer items-center gap-3 text-sm font-medium text-[--foreground]">
                    <input
                      type="checkbox"
                      checked={selected.includes(value.value)}
                      onChange={() => toggle(group.key, value.value)}
                      className="h-4 w-4 rounded border-[--line]"
                    />
                    <span>{value.label}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function matchesSelection(item: FeedItem, selection: SelectionState) {
  const yearMatch = selection.year.length === 0 || (item.student.yearNumber ? selection.year.includes(String(item.student.yearNumber)) : false);
  const hostelMatch =
    selection.hostel.length === 0 || (item.student.hostelDisplay !== "-" && selection.hostel.includes(item.student.hostelDisplay.toLowerCase()));
  const branchMatch = selection.branch.length === 0 || selection.branch.includes(item.student.branchDisplay.toLowerCase());
  return yearMatch && hostelMatch && branchMatch;
}

export function HomeClient({ feedPage, filterOptions }: { feedPage: FeedPage; filterOptions: FilterOptions }) {
  const [selection, setSelection] = useState<SelectionState>({ year: [], hostel: [], branch: [] });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const feed = feedPage.items;
  const feedType = feedPage.feedType;

  const normalizedOptions = useMemo(
    () => ({
      years: filterOptions.years,
      hostels: filterOptions.hostels.map((item) => ({ value: item.toLowerCase(), label: item })),
      branches: filterOptions.branches.map((item) => ({ value: item.toLowerCase(), label: item })),
    }),
    [filterOptions],
  );

  const visibleFeed = useMemo(() => {
    return feed.filter((item) => {
      if (!matchesSelection(item, selection)) {
        return false;
      }

      if (feedType === "comments") {
        return item.type === "COMMENT" || item.type === "REPLY";
      }

      return true;
    });
  }, [feed, selection, feedType]);

  function buildFeedHref(nextPage: number, nextFeedType: "full" | "comments" = feedType) {
    const params = new URLSearchParams(searchParams.toString());

    if (nextPage > 1) {
      params.set("page", String(nextPage));
    } else {
      params.delete("page");
    }

    if (nextFeedType === "comments") {
      params.set("feedType", "comments");
    } else {
      params.delete("feedType");
    }

    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  function handleFeedTypeChange(nextFeedType: "full" | "comments") {
    router.push(buildFeedHref(1, nextFeedType));
  }

  return (
    <section className="mx-auto flex w-full max-w-[1600px] flex-1 gap-8 px-4 pb-10 pt-6 lg:h-[calc(100vh-81px)] lg:overflow-hidden lg:px-8">
      <div className="min-w-0 flex-1 lg:overflow-y-auto lg:pr-2">
        <div className="space-y-6">
          <div className="grid gap-4 rounded-[2.2rem] border border-[--line] bg-[--card-strong] p-5 shadow-[0_24px_70px_rgba(148,163,184,0.16)] lg:grid-cols-[240px_1fr] lg:items-center">
            <div className="flex items-center justify-center rounded-[1.8rem] border border-[--line] bg-gradient-to-br from-white to-[#d7dde8] p-5">
              <Image
                src="/logo.png"
                alt="IITSocial logo"
                width={180}
                height={180}
                className="h-32 w-32 rounded-[1.6rem] object-cover shadow-lg shadow-slate-300/50"
              />
            </div>
            <div className="rounded-[1.8rem] border border-[--line] bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.95),_rgba(214,221,232,0.75))] px-6 py-7">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[--muted]">
                Our entire college social life put online 
                
              </p>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[--muted]">
                write drama, rumors, gossip, confessions
                
              </p>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[--muted]">
                read and spill the latest tea
                
              </p>
              
              <h1 className="mt-3 max-w-4xl font-display text-4xl leading-tight text-[--foreground] md:text-6xl">
                make IITD spicy 
              </h1>
              <p className="mt-4 text-sm font-medium text-[--muted] md:text-base">
                if any comment crosses the line, just{" "}
                <Link href="/contact" className="underline decoration-[--gold] underline-offset-4 hover:text-[--foreground]">
                  contact
                </Link>
                {" "}me. love u mwah
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setFiltersOpen((current) => !current)}
              className="inline-flex items-center gap-3 rounded-full border border-[color:rgba(201,168,94,0.42)] bg-white/95 px-5 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-[--foreground] shadow-[0_12px_24px_rgba(201,168,94,0.18)] transition hover:border-[--gold]"
            >
              <SlidersHorizontal className="h-4 w-4" />
              FILTER YOUR FEED
            </button>
            <div className="flex flex-wrap items-center gap-3">
              <label className="rounded-[1.4rem] border border-[--line] bg-white/90 px-4 py-2 shadow-[0_10px_22px_rgba(15,23,42,0.06)]">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[--muted]">feed type</span>
                <select
                  value={feedType}
                  onChange={(event) => handleFeedTypeChange(event.target.value === "comments" ? "comments" : "full")}
                  className="mt-1 bg-transparent text-sm font-medium text-[--foreground] outline-none"
                >
                  <option value="comments">cmnts only</option>
                  <option value="full">full feed</option>
                </select>
              </label>
              <Link
                href="/search"
                className="rounded-full border border-[--line] bg-white/90 px-4 py-2 text-sm font-medium text-[--muted] transition hover:border-[--gold] hover:text-[--foreground]"
              >
                make new post
              </Link>
            </div>
          </div>

          {filtersOpen ? (
            <FeedFilters
              options={normalizedOptions}
              selection={selection}
              onChange={setSelection}
              onReset={() => setSelection({ year: [], hostel: [], branch: [] })}
            />
          ) : null}

          <div className="space-y-5 pb-10">
            {visibleFeed.length ? (
              visibleFeed.map((item) => (
                <article
                  key={item.id}
                  className="rounded-[2rem] border border-[--line] bg-white/90 p-5 shadow-[0_18px_40px_rgba(15,23,42,0.08)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link href={`/student/${item.student.entryNumber}`} className="text-lg font-semibold text-[--foreground] hover:text-[--gold-deep]">
                        on {item.student.nameDisplay.toUpperCase()}
                      </Link>
                      <p className="mt-1 text-sm text-[--muted]">
                        {item.student.yearLabel ? `${item.student.yearLabel} year` : "year -"}, {item.student.hostelDisplay},{" "}
                        {item.student.branchDisplay}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-[--muted]">{formatRelativeTime(item.createdAt)}</p>
                  </div>

                  {item.type === "RELATION_ADD" && item.relation ? (
                    <Link
                      href={item.href}
                      className="mt-5 block rounded-[1.5rem] border border-dashed border-[--line] bg-[--card] px-4 py-4 text-lg font-semibold text-[--foreground] transition hover:border-[--gold]"
                    >
                      [{RELATION_LABELS[item.relation.relationType].toUpperCase()}] {item.relation.target.nameDisplay}
                    </Link>
                  ) : null}

                  {item.comment ? (
                    <div className="mt-5 space-y-3">
                      {item.comment.chain.length ? (
                        <div className="space-y-2 rounded-[1.4rem] border border-[--line] bg-[--card] p-4">
                          {item.comment.chain.map((chainItem) => (
                            <div key={chainItem.id} className="rounded-2xl border border-white/80 bg-white/80 p-3">
                              <p className="text-sm font-semibold text-[--foreground]">{chainItem.user.username}</p>
                              <p className="mt-1 text-sm leading-6 text-[--muted]">{chainItem.body || "[image]"}</p>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      <Link
                        href={item.href}
                        className="block rounded-[1.5rem] border border-[--line] bg-[--card] p-4 transition hover:border-[--gold]"
                      >
                        <p className="text-sm font-semibold text-[--foreground]">{item.comment.user.username}</p>
                        {item.comment.body ? <p className="mt-2 text-base leading-7 text-[--foreground]">{item.comment.body}</p> : null}
                        {item.comment.images.length ? (
                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            {item.comment.images.map((image) => (
                              <img
                                key={image.id}
                                src={image.url}
                                alt=""
                                className="h-52 w-full rounded-[1.2rem] border border-[--line] object-cover"
                              />
                            ))}
                          </div>
                        ) : null}
                      </Link>
                    </div>
                  ) : null}

                  {!item.comment && item.profileImage ? (
                    <Link href={item.href} className="mt-5 block">
                      <img
                        src={item.profileImage.url}
                        alt=""
                        className="h-72 w-full rounded-[1.6rem] border border-[--line] object-cover"
                      />
                    </Link>
                  ) : null}
                </article>
              ))
            ) : (
              <div className="rounded-[2rem] border border-[--line] bg-white/90 p-8 text-base leading-7 text-[--muted]">
                {HOME_EMPTY_TEXT}
              </div>
            )}

            {(feedPage.hasPreviousPage || feedPage.hasNextPage) && (
              <div className="flex items-center justify-center gap-3 pt-2">
                {feedPage.hasPreviousPage ? (
                  <Link
                    href={buildFeedHref(feedPage.page - 1)}
                    className="rounded-md border border-[--line] bg-white/90 px-3 py-2 text-sm font-semibold text-[--foreground] transition hover:border-[--gold]"
                  >
                    prev
                  </Link>
                ) : (
                  <span className="rounded-md border border-[--line] bg-white/60 px-3 py-2 text-sm font-semibold text-[--muted] opacity-60">
                    prev
                  </span>
                )}

                {feedPage.hasNextPage ? (
                  <Link
                    href={buildFeedHref(feedPage.page + 1)}
                    className="rounded-md border border-[--line] bg-white/90 px-3 py-2 text-sm font-semibold text-[--foreground] transition hover:border-[--gold]"
                  >
                    next
                  </Link>
                ) : (
                  <span className="rounded-md border border-[--line] bg-white/60 px-3 py-2 text-sm font-semibold text-[--muted] opacity-60">
                    next
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <aside className="hidden w-[340px] shrink-0 lg:block">
        <div className="sticky top-6 space-y-4">
          {[
            {
              href: "/search",
              title: "SEARCH",
              description: "search for any student at iitd\nwrite/read anything about them on their page",
              icon: Search,
            },
            {
              href: "/trending",
              title: "TRENDING PROFILES",
              description: "check out the people who're being talked about the most",
              icon: Flame,
            },
            {
              href: "/all-posts",
              title: "ALL POSTS",
              description: "see all the discussion.\nfilter by year, hostel, branch",
              icon: Filter,
            },
          ].map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="block rounded-[2rem] border border-[--line] bg-white/90 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] transition hover:-translate-y-0.5 hover:border-[--gold]"
            >
              <div className="mb-4 inline-flex rounded-full border border-[--line] bg-[--card] p-3 text-[--gold-deep]">
                <card.icon className="h-5 w-5" />
              </div>
              <h2 className="text-3xl font-semibold text-[--foreground]">{card.title}</h2>
              <p className="mt-4 whitespace-pre-line text-base leading-7 text-[--muted]">{card.description}</p>
            </Link>
          ))}
        </div>
      </aside>
    </section>
  );
}

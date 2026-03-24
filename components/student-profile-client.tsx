"use client";

import { useAppShell } from "@/components/providers";
import { StudentPickerModal } from "@/components/student-picker-modal";
import { COMMENT_IMAGE_LIMIT, RELATION_LABELS } from "@/lib/constants";
import type { CommentSummary, ImageSummary, RelationSummary, StudentSummary } from "@/lib/types";
import { formatRelativeTime, getUsernameAccent } from "@/lib/utils";
import { ProfileRelationType } from "@prisma/client";
import { ChevronLeft, ChevronRight, ImagePlus, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

type FilterOptions = {
  years: number[];
  hostels: string[];
  branches: string[];
};

type StudentProfileClientProps = {
  student: StudentSummary;
  comments: CommentSummary[];
  galleryImages: ImageSummary[];
  relations: Record<ProfileRelationType, RelationSummary[]>;
  filterOptions: FilterOptions;
};

function UsernamePill({ username }: { username: string }) {
  const accent = getUsernameAccent(username);

  return (
    <Link
      href={`/u/${username}`}
      className="inline-flex rounded-full border px-3 py-1 text-sm font-semibold transition hover:brightness-95"
      style={{
        color: accent.color,
        background: accent.background,
        borderColor: accent.border,
      }}
    >
      {username}
    </Link>
  );
}

function CommentImages({ images }: { images: ImageSummary[] }) {
  if (!images.length) {
    return null;
  }

  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {images.map((image) => (
        <img key={image.id} src={image.url} alt="" className="h-56 w-full rounded-[1.2rem] border border-[--line] object-cover" />
      ))}
    </div>
  );
}

function CommentNode({
  comment,
  activeReplyId,
  replyBody,
  pending,
  onReplyClick,
  onReplyBodyChange,
  onReplySubmit,
}: {
  comment: CommentSummary;
  activeReplyId: string | null;
  replyBody: string;
  pending: boolean;
  onReplyClick: (commentId: string) => void | Promise<void>;
  onReplyBodyChange: (value: string) => void;
  onReplySubmit: (commentId: string, formData: FormData) => void;
}) {
  return (
    <div id={`comment-${comment.id}`} className="space-y-4">
      <article
        className="rounded-[1.7rem] border border-[--line] bg-white/85 p-4 shadow-[0_14px_30px_rgba(15,23,42,0.08)]"
        style={{ marginLeft: `${Math.min(comment.depth, 3) * 18}px` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <UsernamePill username={comment.user.username} />
          <span className="text-xs font-medium uppercase tracking-[0.18em] text-[--muted]">{formatRelativeTime(comment.createdAt)}</span>
        </div>
        {comment.body ? <p className="mt-4 whitespace-pre-wrap text-base leading-7 text-[--foreground]">{comment.body}</p> : null}
        <CommentImages images={comment.images} />
        <button
          type="button"
          onClick={() => void onReplyClick(comment.id)}
          className="mt-4 text-sm font-semibold text-[--gold-deep] transition hover:text-black"
        >
          reply
        </button>

        {activeReplyId === comment.id ? (
          <form
            className="mt-4 space-y-3 rounded-[1.4rem] border border-dashed border-[--line] bg-[--card] p-4"
            onSubmit={(event) => {
              event.preventDefault();
              onReplySubmit(comment.id, new FormData(event.currentTarget));
            }}
          >
            <textarea
              name="body"
              value={replyBody}
              onChange={(event) => onReplyBodyChange(event.target.value)}
              placeholder="write a comment"
              rows={4}
              className="w-full rounded-[1.2rem] border border-[--line] bg-white px-4 py-3 text-[--foreground] outline-none transition focus:border-[--gold]"
            />
            <input name="images" type="file" accept="image/*" multiple className="block w-full text-sm text-[--muted]" />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={pending}
                className="rounded-full border border-[--gold] bg-[--gold] px-4 py-2 text-sm font-semibold text-black shadow-[0_12px_24px_rgba(201,168,94,0.24)]"
              >
                {pending ? "posting..." : "post reply"}
              </button>
              <span className="text-xs text-[--muted]">up to {COMMENT_IMAGE_LIMIT} images</span>
            </div>
          </form>
        ) : null}
      </article>

      {comment.replies.length ? (
        <div className="space-y-4">
          {comment.replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              activeReplyId={activeReplyId}
              replyBody={replyBody}
              pending={pending}
              onReplyClick={onReplyClick}
              onReplyBodyChange={onReplyBodyChange}
              onReplySubmit={onReplySubmit}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function StudentProfileClient({
  student,
  comments,
  galleryImages,
  relations,
  filterOptions,
}: StudentProfileClientProps) {
  const router = useRouter();
  const { openAuthModal } = useAppShell();
  const [isPending, startTransition] = useTransition();
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerBody, setComposerBody] = useState("");
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pickerRelationType, setPickerRelationType] = useState<ProfileRelationType | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const galleryImage = galleryImages[currentImageIndex] ?? null;

  async function ensureAuth() {
    try {
      await openAuthModal("signup");
      return true;
    } catch {
      return false;
    }
  }

  function refreshToAnchor(anchor?: string) {
    startTransition(() => {
      router.refresh();
      if (anchor) {
        window.location.hash = anchor;
      }
    });
  }

  async function submitComment(parentId: string | null, formData: FormData) {
    const allowed = await ensureAuth();
    if (!allowed) {
      return;
    }

    setError(null);
    formData.set("studentId", student.id);
    if (parentId) {
      formData.set("parentId", parentId);
    }

    const response = await fetch("/api/comments", {
      method: "POST",
      body: formData,
    });

    const payload = (await response.json().catch(() => null)) as { ok?: boolean; commentId?: string; error?: string } | null;
    if (!response.ok) {
      setError(payload?.error ?? "failed to post comment");
      return;
    }

    setComposerBody("");
    setReplyBody("");
    setComposerOpen(false);
    setActiveReplyId(null);
    refreshToAnchor(payload?.commentId ? `comment-${payload.commentId}` : undefined);
  }

  async function handleReplyClick(commentId: string) {
    const allowed = await ensureAuth();
    if (!allowed) {
      return;
    }

    setError(null);
    setActiveReplyId(commentId);
  }

  async function handleAddRelation(type: ProfileRelationType) {
    const allowed = await ensureAuth();
    if (!allowed) {
      return;
    }

    setPickerRelationType(type);
  }

  async function handlePickStudent(target: StudentSummary) {
    if (!pickerRelationType) {
      return;
    }

    setError(null);
    const response = await fetch("/api/relations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        studentId: student.id,
        targetStudentId: target.id,
        relationType: pickerRelationType,
      }),
    });

    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setError(payload?.error ?? "failed to add relation");
      return;
    }

    setPickerRelationType(null);
    refreshToAnchor("relations");
  }

  async function handleOpenGalleryUploader() {
    const allowed = await ensureAuth();
    if (!allowed) {
      return;
    }
    galleryInputRef.current?.click();
  }

  async function handleGalleryUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) {
      return;
    }

    const formData = new FormData();
    formData.set("studentId", student.id);
    for (const file of files) {
      formData.append("images", file);
    }

    setError(null);
    const response = await fetch("/api/profile-images", {
      method: "POST",
      body: formData,
    });

    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setError(payload?.error ?? "failed to upload image");
      return;
    }

    event.target.value = "";
    refreshToAnchor("gallery");
  }

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-8">
          <section className="rounded-[2.2rem] border border-[--line] bg-white/85 p-6 shadow-[0_20px_55px_rgba(15,23,42,0.1)]">
            <h1 className="font-display text-5xl text-[--foreground] md:text-6xl">{student.nameDisplay}</h1>
            <div className="mt-4 space-y-2 text-lg text-[--foreground]">
              <p>year: {student.yearLabel ?? "-"}</p>
              <p>Hostel: {student.hostelDisplay}</p>
              <p>Branch: {student.branchDisplay}</p>
            </div>

            <div id="relations" className="mt-8 space-y-4">
              {(Object.keys(RELATION_LABELS) as Array<ProfileRelationType>).map((type) => {
                const values = relations[type];
                const isExpanded = expanded[type] ?? false;
                const visible = isExpanded ? values : values.slice(0, 4);

                return (
                  <div key={type} className="rounded-[1.4rem] border border-[--line] bg-[--card] px-4 py-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-lg font-semibold text-[--foreground]">{RELATION_LABELS[type]}</p>
                      <button
                        type="button"
                        onClick={() => void handleAddRelation(type)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[--gold] text-[--gold-deep] transition hover:bg-[--gold-soft]"
                        aria-label={`Add ${RELATION_LABELS[type]}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-3">
                      {visible.length ? (
                        visible.map((relation) => (
                          <Link
                            key={relation.id}
                            href={`/student/${relation.target.entryNumber}`}
                            className="rounded-full border border-[--line] bg-white px-4 py-2 text-sm font-semibold text-[--foreground] transition hover:border-[--gold]"
                          >
                            {relation.target.nameDisplay}
                          </Link>
                        ))
                      ) : (
                        <span className="text-sm text-[--muted]">-</span>
                      )}
                      {values.length > 4 ? (
                        <button
                          type="button"
                          onClick={() => setExpanded((current) => ({ ...current, [type]: !isExpanded }))}
                          className="rounded-full border border-[--line] px-4 py-2 text-sm font-semibold text-[--gold-deep]"
                        >
                          {isExpanded ? "see less" : "see more"}
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-[2.2rem] border border-[--line] bg-white/85 p-6 shadow-[0_20px_55px_rgba(15,23,42,0.1)]">
            {!composerOpen ? (
              <button
                type="button"
                onClick={async () => {
                  const allowed = await ensureAuth();
                  if (allowed) {
                    setComposerOpen(true);
                  }
                }}
                className="flex w-full items-center rounded-[2rem] border border-[--line] bg-[--card] px-5 py-5 text-left text-3xl text-[--muted] transition hover:border-[--gold]"
              >
                write a comment
              </button>
            ) : (
              <form
                className="space-y-4 rounded-[2rem] border border-[--line] bg-[--card] p-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitComment(null, new FormData(event.currentTarget));
                }}
              >
                <textarea
                  name="body"
                  rows={6}
                  value={composerBody}
                  onChange={(event) => setComposerBody(event.target.value)}
                  placeholder="write a comment"
                  className="w-full rounded-[1.4rem] border border-[--line] bg-white px-4 py-4 text-base leading-7 text-[--foreground] outline-none transition focus:border-[--gold]"
                />
                <input name="images" type="file" accept="image/*" multiple className="block w-full text-sm text-[--muted]" />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="rounded-full border border-[--gold] bg-[--gold] px-5 py-2.5 text-sm font-semibold text-black shadow-[0_12px_24px_rgba(201,168,94,0.24)]"
                  >
                    {isPending ? "posting..." : "post comment"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setComposerOpen(false);
                      setComposerBody("");
                    }}
                    className="rounded-full border border-[--line] px-5 py-2.5 text-sm font-semibold text-[--muted]"
                  >
                    cancel
                  </button>
                  <span className="text-xs text-[--muted]">up to {COMMENT_IMAGE_LIMIT} images</span>
                </div>
              </form>
            )}

            {error ? <p className="mt-4 rounded-[1.2rem] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

            <div className="mt-8 space-y-5">
              {comments.length ? (
                comments.map((comment) => (
                  <CommentNode
                    key={comment.id}
                    comment={comment}
                    activeReplyId={activeReplyId}
                    replyBody={replyBody}
                    pending={isPending}
                    onReplyClick={handleReplyClick}
                    onReplyBodyChange={setReplyBody}
                    onReplySubmit={(commentId, formData) => void submitComment(commentId, formData)}
                  />
                ))
              ) : (
                <p className="rounded-[1.5rem] border border-[--line] bg-[--card] px-5 py-6 text-base text-[--muted]">
                  no comments yet. write something kind, interesting, or a little dramatic.
                </p>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section id="gallery" className="rounded-[2.2rem] border border-[--line] bg-white/85 p-5 shadow-[0_20px_55px_rgba(15,23,42,0.1)]">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setCurrentImageIndex((current) => (galleryImages.length ? (current - 1 + galleryImages.length) % galleryImages.length : 0))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[--line] bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="flex-1">
                {galleryImage ? (
                  <img src={galleryImage.url} alt="" className="h-[320px] w-full rounded-[1.6rem] border border-[--line] object-cover" />
                ) : (
                  <div className="flex h-[320px] items-center justify-center rounded-[1.6rem] border border-dashed border-[--line] bg-[--card] text-center text-base text-[--muted]">
                    no images yet, upload some
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCurrentImageIndex((current) => (galleryImages.length ? (current + 1) % galleryImages.length : 0))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[--line] bg-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            {galleryImages.length ? (
              <p className="mt-4 text-sm text-[--muted]">
                {currentImageIndex + 1} / {galleryImages.length}
              </p>
            ) : null}
            <input ref={galleryInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(event) => void handleGalleryUpload(event)} />
            <button
              type="button"
              onClick={() => void handleOpenGalleryUploader()}
              className="mt-5 inline-flex items-center gap-3 rounded-full border border-[color:rgba(201,168,94,0.36)] bg-white/90 px-5 py-3 text-sm font-semibold text-[--foreground] shadow-[0_12px_24px_rgba(201,168,94,0.14)] transition hover:border-[--gold]"
            >
              <ImagePlus className="h-4 w-4" />
              add images
            </button>
          </section>
        </aside>
      </div>

      <StudentPickerModal
        isOpen={Boolean(pickerRelationType)}
        excludeEntryNumber={student.entryNumber}
        filterOptions={filterOptions}
        onClose={() => setPickerRelationType(null)}
        onPick={handlePickStudent}
      />
    </>
  );
}

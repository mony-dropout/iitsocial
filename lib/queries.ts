import { CURRENT_ACADEMIC_YEAR, HIDDEN_FEED_USERNAMES, HOME_FEED_PAGE_SIZE } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import type { CommentSummary, FeedItem, FeedPage, ImageSummary, NotificationSummary, RelationSummary, StudentSummary } from "@/lib/types";
import { getYearLabel, getYearNumber, normalizeSearchText, uploadUrl } from "@/lib/utils";
import { Prisma, ProfileRelationType } from "@prisma/client";

type FilterInput = {
  year?: string[];
  hostel?: string[];
  branch?: string[];
};

function toStudentSummary(student: {
  id: string;
  entryNumber: string;
  nameDisplay: string;
  hostelDisplay: string;
  branchDisplay: string;
  entryYear: number;
}): StudentSummary {
  return {
    id: student.id,
    entryNumber: student.entryNumber,
    nameDisplay: student.nameDisplay,
    hostelDisplay: student.hostelDisplay,
    branchDisplay: student.branchDisplay,
    yearLabel: getYearLabel(student.entryYear),
    yearNumber: getYearNumber(student.entryYear),
  };
}

function toImageSummary(image: { id: string; filePath: string; width: number | null; height: number | null }): ImageSummary {
  return {
    id: image.id,
    url: uploadUrl(image.filePath),
    width: image.width,
    height: image.height,
  };
}

function getEntryYearsForFilter(years: string[] | undefined) {
  const parsed = (years ?? [])
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => Number.isInteger(value) && value > 0);
  return parsed.map((value) => CURRENT_ACADEMIC_YEAR - value);
}

export async function getFilterOptions() {
  const students = await prisma.student.findMany({
    select: {
      entryYear: true,
      hostelDisplay: true,
      hostelNorm: true,
      branchDisplay: true,
      branchNorm: true,
    },
  });

  const years = Array.from(
    new Set(
      students
        .map((student) => getYearNumber(student.entryYear))
        .filter((value): value is number => Boolean(value)),
    ),
  ).sort((left, right) => left - right);

  const hostels = Array.from(
    new Set(students.filter((student) => student.hostelNorm).map((student) => student.hostelDisplay)),
  ).sort((left, right) => left.localeCompare(right));

  const branches = Array.from(
    new Set(students.filter((student) => student.branchNorm).map((student) => student.branchDisplay)),
  ).sort((left, right) => left.localeCompare(right));

  return { years, hostels, branches };
}

export function buildStrictStudentWhere(filters: FilterInput): Prisma.StudentWhereInput {
  const clauses: Prisma.StudentWhereInput[] = [];
  const entryYears = getEntryYearsForFilter(filters.year);
  const hostels = (filters.hostel ?? []).map((value) => normalizeSearchText(value)).filter(Boolean);
  const branches = (filters.branch ?? []).map((value) => normalizeSearchText(value)).filter(Boolean);

  if (entryYears.length) {
    clauses.push({ entryYear: { in: entryYears } });
  }

  if (hostels.length) {
    clauses.push({ hostelNorm: { in: hostels } });
  }

  if (branches.length) {
    clauses.push({ branchNorm: { in: branches } });
  }

  if (!clauses.length) {
    return {};
  }

  return { AND: clauses };
}

export async function searchStudents(input: {
  q?: string;
  year?: string[];
  hostel?: string[];
  branch?: string[];
  limit?: number;
  excludeEntryNumber?: string;
}) {
  const clauses: Prisma.StudentWhereInput[] = [];
  const nameQuery = normalizeSearchText(input.q ?? "");
  const entryYears = getEntryYearsForFilter(input.year);
  const hostels = (input.hostel ?? []).map((value) => normalizeSearchText(value)).filter(Boolean);
  const branches = (input.branch ?? []).map((value) => normalizeSearchText(value)).filter(Boolean);

  if (nameQuery) {
    clauses.push({
      nameSearch: {
        contains: nameQuery,
      },
    });
  }

  if (entryYears.length) {
    clauses.push({ entryYear: { in: entryYears } });
  }

  if (hostels.length) {
    clauses.push({
      OR: [{ hostelNorm: { in: hostels } }, { hostelNorm: null }],
    });
  }

  if (branches.length) {
    clauses.push({
      OR: [{ branchNorm: { in: branches } }, { branchNorm: null }],
    });
  }

  if (input.excludeEntryNumber) {
    clauses.push({
      entryNumber: {
        not: input.excludeEntryNumber,
      },
    });
  }

  const students = await prisma.student.findMany({
    where: clauses.length ? { AND: clauses } : undefined,
    orderBy: [{ nameDisplay: "asc" }],
    take: input.limit ?? 60,
  });

  return students.map(toStudentSummary);
}

function sortReplies(nodes: CommentSummary[]) {
  nodes.sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime());
  for (const node of nodes) {
    sortReplies(node.replies);
  }
}

function buildCommentTree(
  comments: Array<{
    id: string;
    studentId: string;
    parentId: string | null;
    rootId: string | null;
    depth: number;
    body: string;
    createdAt: Date;
    user: { id: string; username: string };
    images: Array<{ id: string; filePath: string; width: number | null; height: number | null }>;
  }>,
) {
  const nodes = new Map<string, CommentSummary>();
  const roots: CommentSummary[] = [];

  for (const comment of comments) {
    nodes.set(comment.id, {
      id: comment.id,
      studentId: comment.studentId,
      parentId: comment.parentId,
      rootId: comment.rootId,
      depth: comment.depth,
      body: comment.body,
      createdAt: comment.createdAt.toISOString(),
      user: comment.user,
      images: comment.images.map(toImageSummary),
      replies: [],
    });
  }

  for (const comment of comments) {
    const node = nodes.get(comment.id)!;
    if (comment.parentId && nodes.has(comment.parentId)) {
      nodes.get(comment.parentId)!.replies.push(node);
    } else {
      roots.push(node);
    }
  }

  roots.sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());
  for (const root of roots) {
    sortReplies(root.replies);
  }
  return roots;
}

export async function getHomeFeed(input?: { page?: number; feedType?: "full" | "comments" }): Promise<FeedPage> {
  const page = Number.isInteger(input?.page) && (input?.page ?? 0) > 0 ? (input?.page as number) : 1;
  const feedType = input?.feedType === "comments" ? "comments" : "full";
  const interactions = await prisma.interaction.findMany({
    where: {
      ...(feedType === "comments"
        ? {
            type: {
              in: ["COMMENT", "REPLY"],
            },
          }
        : {}),
      ...(HIDDEN_FEED_USERNAMES.length
        ? {
            NOT: {
              comment: {
                is: {
                  user: {
                    username: {
                      in: HIDDEN_FEED_USERNAMES,
                    },
                  },
                },
              },
            },
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * HOME_FEED_PAGE_SIZE,
    take: HOME_FEED_PAGE_SIZE + 1,
    include: {
      student: true,
      comment: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
            },
          },
          images: true,
          parent: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                },
              },
              parent: {
                include: {
                  user: {
                    select: {
                      id: true,
                      username: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      profileImage: true,
      profileRelation: {
        include: {
          targetStudent: true,
        },
      },
    },
  });

  const hasNextPage = interactions.length > HOME_FEED_PAGE_SIZE;
  const visibleInteractions = hasNextPage ? interactions.slice(0, HOME_FEED_PAGE_SIZE) : interactions;

  return {
    items: visibleInteractions.map<FeedItem>((interaction) => {
    const student = toStudentSummary(interaction.student);
    const href =
      interaction.commentId && interaction.comment
        ? `/student/${student.entryNumber}#comment-${interaction.comment.id}`
        : interaction.profileImageId
          ? `/student/${student.entryNumber}#gallery`
          : interaction.profileRelationId
            ? `/student/${student.entryNumber}#relations`
            : `/student/${student.entryNumber}`;

    const chain =
      interaction.comment?.parent
        ? [
            ...(interaction.comment.parent.parent
              ? [
                  {
                    id: interaction.comment.parent.parent.id,
                    body: interaction.comment.parent.parent.body,
                    user: interaction.comment.parent.parent.user,
                  },
                ]
              : []),
            {
              id: interaction.comment.parent.id,
              body: interaction.comment.parent.body,
              user: interaction.comment.parent.user,
            },
          ].filter((item) => !HIDDEN_FEED_USERNAMES.includes(item.user.username))
        : [];

    return {
      id: interaction.id,
      type: interaction.type,
      createdAt: interaction.createdAt.toISOString(),
      href,
      student,
      comment: interaction.comment
        ? {
            id: interaction.comment.id,
            body: interaction.comment.body,
            user: interaction.comment.user,
            images: interaction.comment.images.map(toImageSummary),
            chain,
          }
        : null,
      profileImage: interaction.profileImage ? toImageSummary(interaction.profileImage) : null,
      relation: interaction.profileRelation
        ? {
            relationType: interaction.profileRelation.relationType,
            target: toStudentSummary(interaction.profileRelation.targetStudent),
          }
        : null,
      };
    }),
    page,
    hasNextPage,
    hasPreviousPage: page > 1,
    feedType,
  };
}

export async function getTrendingProfiles(filters: FilterInput) {
  const studentWhere = buildStrictStudentWhere(filters);
  const matchingStudents = await prisma.student.findMany({
    where: studentWhere,
    select: {
      id: true,
      entryNumber: true,
      nameDisplay: true,
      hostelDisplay: true,
      branchDisplay: true,
      entryYear: true,
    },
  });

  const matchingIds = matchingStudents.map((student) => student.id);
  if (!matchingIds.length) {
    return [];
  }

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const grouped = await prisma.interaction.groupBy({
    by: ["studentId"],
    where: {
      studentId: { in: matchingIds },
      createdAt: { gte: dayAgo },
    },
    _count: {
      studentId: true,
    },
  });

  const counts = new Map(grouped.map((item) => [item.studentId, item._count.studentId]));
  return matchingStudents
    .filter((student) => counts.has(student.id))
    .map((student) => ({
      student: toStudentSummary(student),
      interactions: counts.get(student.id) ?? 0,
    }))
    .sort((left, right) => right.interactions - left.interactions || left.student.nameDisplay.localeCompare(right.student.nameDisplay));
}

export async function getAllPosts(filters: FilterInput & { sort?: "newest" | "comments" }) {
  const students = await prisma.student.findMany({
    where: buildStrictStudentWhere(filters),
    select: {
      id: true,
      entryNumber: true,
      nameDisplay: true,
      hostelDisplay: true,
      branchDisplay: true,
      entryYear: true,
      _count: {
        select: {
          comments: true,
          interactions: true,
        },
      },
      interactions: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          createdAt: true,
        },
      },
    },
  });

  return students
    .filter((student) => student._count.interactions > 0)
    .map((student) => ({
      student: toStudentSummary(student),
      interactionCount: student._count.interactions,
      commentCount: student._count.comments,
      newestAt: student.interactions[0]?.createdAt.toISOString() ?? null,
    }))
    .sort((left, right) => {
      if ((filters.sort ?? "newest") === "comments") {
        return right.commentCount - left.commentCount || left.student.nameDisplay.localeCompare(right.student.nameDisplay);
      }
      return new Date(right.newestAt ?? 0).getTime() - new Date(left.newestAt ?? 0).getTime();
    });
}

export async function getStudentPageData(entryNumber: string) {
  const student = await prisma.student.findUnique({
    where: {
      entryNumber,
    },
  });

  if (!student) {
    return null;
  }

  const [comments, galleryImages, relations] = await Promise.all([
    prisma.comment.findMany({
      where: {
        studentId: student.id,
      },
      orderBy: {
        createdAt: "asc",
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
        images: true,
      },
    }),
    prisma.profileImage.findMany({
      where: {
        studentId: student.id,
      },
      orderBy: {
        createdAt: "desc",
      },
    }),
    prisma.profileRelation.findMany({
      where: {
        studentId: student.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        targetStudent: true,
      },
    }),
  ]);

  const relationsByType = Object.fromEntries(
    Object.values(ProfileRelationType).map((type) => [type, [] as RelationSummary[]]),
  ) as Record<ProfileRelationType, RelationSummary[]>;

  for (const relation of relations) {
    relationsByType[relation.relationType].push({
      id: relation.id,
      relationType: relation.relationType,
      createdAt: relation.createdAt.toISOString(),
      target: toStudentSummary(relation.targetStudent),
    });
  }

  return {
    student: toStudentSummary(student),
    comments: buildCommentTree(comments),
    galleryImages: galleryImages.map(toImageSummary),
    relations: relationsByType,
  };
}

export async function getUserPageData(username: string) {
  const user = await prisma.anonymousUser.findUnique({
    where: {
      username,
    },
    select: {
      id: true,
      username: true,
      createdAt: true,
    },
  });

  if (!user) {
    return null;
  }

  const comments = await prisma.comment.findMany({
    where: {
      userId: user.id,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 60,
    include: {
      student: true,
      images: true,
    },
  });

  return {
    user: {
      ...user,
      createdAt: user.createdAt.toISOString(),
    },
    comments: comments.map((comment) => ({
      id: comment.id,
      body: comment.body,
      createdAt: comment.createdAt.toISOString(),
      student: toStudentSummary(comment.student),
      images: comment.images.map(toImageSummary),
      href: `/student/${comment.student.entryNumber}#comment-${comment.id}`,
    })),
  };
}

export async function getUnreadNotificationCount(userId: string) {
  return prisma.notification.count({
    where: {
      userId,
      isRead: false,
    },
  });
}

export async function getNotificationsPageData(userId: string) {
  const notifications = await prisma.notification.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      interaction: {
        include: {
          student: true,
          comment: true,
          profileImage: true,
        },
      },
    },
  });

  return notifications.map<NotificationSummary>((notification) => {
    const student = toStudentSummary(notification.interaction.student);
    const href = notification.interaction.comment
      ? `/student/${student.entryNumber}#comment-${notification.interaction.comment.id}`
      : notification.interaction.profileImage
        ? `/student/${student.entryNumber}#gallery`
        : `/student/${student.entryNumber}#relations`;

    return {
      id: notification.id,
      isRead: notification.isRead,
      createdAt: notification.createdAt.toISOString(),
      href,
      student,
    };
  });
}

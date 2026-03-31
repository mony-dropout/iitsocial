import { ProfileRelationType } from "@prisma/client";

export type ViewerSummary = {
  id: string;
  username: string;
};

export type StudentSummary = {
  id: string;
  entryNumber: string;
  nameDisplay: string;
  hostelDisplay: string;
  branchDisplay: string;
  yearLabel: string | null;
  yearNumber: number | null;
};

export type ImageSummary = {
  id: string;
  url: string;
  width: number | null;
  height: number | null;
};

export type RelationSummary = {
  id: string;
  relationType: ProfileRelationType;
  createdAt: string;
  target: StudentSummary;
};

export type CommentSummary = {
  id: string;
  studentId: string;
  parentId: string | null;
  rootId: string | null;
  depth: number;
  body: string;
  createdAt: string;
  user: ViewerSummary;
  images: ImageSummary[];
  replies: CommentSummary[];
};

export type FeedItem = {
  id: string;
  type: "COMMENT" | "REPLY" | "PROFILE_IMAGE" | "RELATION_ADD";
  createdAt: string;
  href: string;
  student: StudentSummary;
  comment:
    | {
        id: string;
        body: string;
        user: ViewerSummary;
        images: ImageSummary[];
        chain: Array<{
          id: string;
          body: string;
          user: ViewerSummary;
        }>;
      }
    | null;
  profileImage: ImageSummary | null;
  relation:
    | {
        relationType: ProfileRelationType;
        target: StudentSummary;
      }
    | null;
};

export type FeedPage = {
  items: FeedItem[];
  page: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  feedType: "full" | "comments";
};

export type NotificationSummary = {
  id: string;
  isRead: boolean;
  createdAt: string;
  href: string;
  student: StudentSummary;
};

export type IdeaCategory = "cyber" | "dev" | "event" | "internal";

export type IdeaStatus = "open" | "reviewed" | "approved" | "archived";

export interface IdeaItem {
  id: string;
  title: string;
  description: string;
  category: IdeaCategory;
  tags: string[];
  authorName: string;
  authorDivision: string | null;
  status: IdeaStatus;
  upvotesCount: number;
  isPinned: boolean;
  commentsCount: number;
  hasVoted: boolean;
  createdAt: string;
}

export interface IdeaComment {
  id: string;
  ideaId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface IdeaFilters {
  category?: IdeaCategory | "all";
  status?: IdeaStatus | "all";
  search?: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  weight: number;
  sharedTags: string[];
  sameCategory: boolean;
}

export type StorageMode = "postgres" | "memory";

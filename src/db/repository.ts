import crypto from "crypto";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import type {
  IdeaCategory,
  IdeaComment,
  IdeaFilters,
  IdeaItem,
  IdeaStatus,
  StorageMode,
} from "@/lib/types";
import type {
  CreateCommentInput,
  CreateIdeaInput,
  UpdateIdeaInput,
} from "@/lib/validation";
import { getDb, hasDatabaseConfigured } from "./index";
import { ideaComments, ideas, ideaVotes } from "./schema";
import { SEED_COMMENTS, SEED_IDEAS } from "./seed-data";

interface MemoryIdea {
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
  createdAt: Date;
}

interface MemoryComment {
  id: string;
  ideaId: string;
  authorName: string;
  content: string;
  createdAt: Date;
}

interface MemoryStore {
  ideas: Map<string, MemoryIdea>;
  votes: Set<string>; // `${ideaId}:${fingerprint}`
  comments: Map<string, MemoryComment[]>;
}

const globalForMemoryStore = globalThis as typeof globalThis & {
  __bdcaMemoryStore?: MemoryStore;
};

function createInitialMemoryStore(): MemoryStore {
  const now = Date.now();
  const ideasMap = new Map<string, MemoryIdea>();
  const commentsMap = new Map<string, MemoryComment[]>();

  for (const item of SEED_IDEAS) {
    ideasMap.set(item.id, {
      id: item.id,
      title: item.title,
      description: item.description,
      category: item.category,
      tags: [...item.tags],
      authorName: item.authorName,
      authorDivision: item.authorDivision,
      status: item.status,
      upvotesCount: item.upvotesCount,
      isPinned: item.isPinned,
      createdAt: new Date(now - item.hoursAgo * 60 * 60 * 1000),
    });
  }

  for (const comment of SEED_COMMENTS) {
    const existing = commentsMap.get(comment.ideaId) ?? [];
    existing.push({
      id: comment.id,
      ideaId: comment.ideaId,
      authorName: comment.authorName,
      content: comment.content,
      createdAt: new Date(now - comment.hoursAgo * 60 * 60 * 1000),
    });
    commentsMap.set(comment.ideaId, existing);
  }

  return {
    ideas: ideasMap,
    votes: new Set<string>(),
    comments: commentsMap,
  };
}

function getMemoryStore(): MemoryStore {
  if (!globalForMemoryStore.__bdcaMemoryStore) {
    globalForMemoryStore.__bdcaMemoryStore = createInitialMemoryStore();
  }
  return globalForMemoryStore.__bdcaMemoryStore;
}

export function getStorageMode(): StorageMode {
  return hasDatabaseConfigured() ? "postgres" : "memory";
}

function toMemoryIdeaItem(
  row: MemoryIdea,
  store: MemoryStore,
  voterFingerprint?: string
): IdeaItem {
  const commentsCount = store.comments.get(row.id)?.length ?? 0;
  const hasVoted = voterFingerprint
    ? store.votes.has(`${row.id}:${voterFingerprint}`)
    : false;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    tags: [...row.tags],
    authorName: row.authorName,
    authorDivision: row.authorDivision,
    status: row.status,
    upvotesCount: row.upvotesCount,
    isPinned: row.isPinned,
    commentsCount,
    hasVoted,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listIdeas(
  filters: IdeaFilters = {},
  voterFingerprint?: string
): Promise<IdeaItem[]> {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    const searchLower = filters.search?.toLowerCase().trim() || "";

    return Array.from(store.ideas.values())
      .filter((item) => {
        if (filters.category && filters.category !== "all" && item.category !== filters.category) {
          return false;
        }
        if (filters.status && filters.status !== "all" && item.status !== filters.status) {
          return false;
        }
        if (searchLower) {
          const inTitle = item.title.toLowerCase().includes(searchLower);
          const inDesc = item.description.toLowerCase().includes(searchLower);
          const inTags = item.tags.some((t) => t.toLowerCase().includes(searchLower));
          const inAuthor = item.authorName.toLowerCase().includes(searchLower);
          if (!inTitle && !inDesc && !inTags && !inAuthor) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.createdAt.getTime() - a.createdAt.getTime();
      })
      .map((item) => toMemoryIdeaItem(item, store, voterFingerprint));
  }

  const conditions = [];
  if (filters.category && filters.category !== "all") {
    conditions.push(eq(ideas.category, filters.category));
  }
  if (filters.status && filters.status !== "all") {
    conditions.push(eq(ideas.status, filters.status));
  }
  if (filters.search && filters.search.trim().length > 0) {
    const pattern = `%${filters.search.trim()}%`;
    conditions.push(
      or(
        ilike(ideas.title, pattern),
        ilike(ideas.description, pattern),
        ilike(ideas.authorName, pattern),
        sql`array_to_string(${ideas.tags}, ' ') ILIKE ${pattern}`
      )
    );
  }

  const rows = await db
    .select()
    .from(ideas)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(ideas.isPinned), desc(ideas.createdAt));

  if (rows.length === 0) return [];

  const commentCounts = await db
    .select({
      ideaId: ideaComments.ideaId,
      count: sql<number>`count(*)::int`,
    })
    .from(ideaComments)
    .groupBy(ideaComments.ideaId);

  const countMap = new Map(commentCounts.map((c) => [c.ideaId, c.count]));

  const votedSet = new Set<string>();
  if (voterFingerprint) {
    const userVotes = await db
      .select({ ideaId: ideaVotes.ideaId })
      .from(ideaVotes)
      .where(eq(ideaVotes.voterFingerprint, voterFingerprint));
    for (const v of userVotes) {
      votedSet.add(v.ideaId);
    }
  }

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as IdeaCategory,
    tags: row.tags ?? [],
    authorName: row.authorName,
    authorDivision: row.authorDivision,
    status: row.status as IdeaStatus,
    upvotesCount: row.upvotesCount,
    isPinned: row.isPinned,
    commentsCount: countMap.get(row.id) ?? 0,
    hasVoted: votedSet.has(row.id),
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function getIdeaById(
  id: string,
  voterFingerprint?: string
): Promise<IdeaItem | null> {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    const row = store.ideas.get(id);
    return row ? toMemoryIdeaItem(row, store, voterFingerprint) : null;
  }

  const [row] = await db.select().from(ideas).where(eq(ideas.id, id)).limit(1);
  if (!row) return null;

  const [commentStat] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(ideaComments)
    .where(eq(ideaComments.ideaId, id));

  let hasVoted = false;
  if (voterFingerprint) {
    const [existingVote] = await db
      .select({ id: ideaVotes.id })
      .from(ideaVotes)
      .where(
        and(eq(ideaVotes.ideaId, id), eq(ideaVotes.voterFingerprint, voterFingerprint))
      )
      .limit(1);
    hasVoted = Boolean(existingVote);
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as IdeaCategory,
    tags: row.tags ?? [],
    authorName: row.authorName,
    authorDivision: row.authorDivision,
    status: row.status as IdeaStatus,
    upvotesCount: row.upvotesCount,
    isPinned: row.isPinned,
    commentsCount: commentStat?.count ?? 0,
    hasVoted,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function createIdea(input: CreateIdeaInput): Promise<IdeaItem> {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    const created: MemoryIdea = {
      id: crypto.randomUUID(),
      title: input.title,
      description: input.description,
      category: input.category,
      tags: input.tags,
      authorName: input.authorName,
      authorDivision: input.authorDivision,
      status: "open",
      upvotesCount: 0,
      isPinned: false,
      createdAt: new Date(),
    };
    store.ideas.set(created.id, created);
    return toMemoryIdeaItem(created, store);
  }

  const [inserted] = await db
    .insert(ideas)
    .values({
      title: input.title,
      description: input.description,
      category: input.category,
      tags: input.tags,
      authorName: input.authorName,
      authorDivision: input.authorDivision,
    })
    .returning();

  return {
    id: inserted.id,
    title: inserted.title,
    description: inserted.description,
    category: inserted.category as IdeaCategory,
    tags: inserted.tags ?? [],
    authorName: inserted.authorName,
    authorDivision: inserted.authorDivision,
    status: inserted.status as IdeaStatus,
    upvotesCount: inserted.upvotesCount,
    isPinned: inserted.isPinned,
    commentsCount: 0,
    hasVoted: false,
    createdAt: inserted.createdAt.toISOString(),
  };
}

export async function updateIdea(
  id: string,
  input: UpdateIdeaInput,
  voterFingerprint?: string
): Promise<IdeaItem | null> {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    const existing = store.ideas.get(id);
    if (!existing) return null;

    if (input.status !== undefined) existing.status = input.status;
    if (input.isPinned !== undefined) existing.isPinned = input.isPinned;
    store.ideas.set(id, existing);
    return toMemoryIdeaItem(existing, store, voterFingerprint);
  }

  const patch: Partial<typeof ideas.$inferInsert> = {};
  if (input.status !== undefined) patch.status = input.status;
  if (input.isPinned !== undefined) patch.isPinned = input.isPinned;

  const [updated] = await db
    .update(ideas)
    .set(patch)
    .where(eq(ideas.id, id))
    .returning();

  if (!updated) return null;
  return getIdeaById(id, voterFingerprint);
}

export async function deleteIdea(id: string): Promise<boolean> {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    const deleted = store.ideas.delete(id);
    if (deleted) {
      store.comments.delete(id);
      for (const voteKey of Array.from(store.votes)) {
        if (voteKey.startsWith(`${id}:`)) {
          store.votes.delete(voteKey);
        }
      }
    }
    return deleted;
  }

  const deleted = await db
    .delete(ideas)
    .where(eq(ideas.id, id))
    .returning({ id: ideas.id });

  return deleted.length > 0;
}

export async function toggleIdeaVote(
  ideaId: string,
  voterFingerprint: string
): Promise<{ ideaId: string; upvotesCount: number; hasVoted: boolean } | null> {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    const idea = store.ideas.get(ideaId);
    if (!idea) return null;

    const voteKey = `${ideaId}:${voterFingerprint}`;
    if (store.votes.has(voteKey)) {
      store.votes.delete(voteKey);
      idea.upvotesCount = Math.max(0, idea.upvotesCount - 1);
      return { ideaId, upvotesCount: idea.upvotesCount, hasVoted: false };
    }

    store.votes.add(voteKey);
    idea.upvotesCount += 1;
    return { ideaId, upvotesCount: idea.upvotesCount, hasVoted: true };
  }

  return db.transaction(async (tx) => {
    const [idea] = await tx
      .select({ id: ideas.id, upvotesCount: ideas.upvotesCount })
      .from(ideas)
      .where(eq(ideas.id, ideaId))
      .limit(1);

    if (!idea) return null;

    const [existingVote] = await tx
      .select({ id: ideaVotes.id })
      .from(ideaVotes)
      .where(
        and(
          eq(ideaVotes.ideaId, ideaId),
          eq(ideaVotes.voterFingerprint, voterFingerprint)
        )
      )
      .limit(1);

    if (existingVote) {
      const removed = await tx
        .delete(ideaVotes)
        .where(eq(ideaVotes.id, existingVote.id))
        .returning({ id: ideaVotes.id });

      if (removed.length === 0) {
        return {
          ideaId,
          upvotesCount: idea.upvotesCount,
          hasVoted: false,
        };
      }

      const [updated] = await tx
        .update(ideas)
        .set({ upvotesCount: sql`GREATEST(0, ${ideas.upvotesCount} - 1)` })
        .where(eq(ideas.id, ideaId))
        .returning({ upvotesCount: ideas.upvotesCount });

      return {
        ideaId,
        upvotesCount: updated?.upvotesCount ?? Math.max(0, idea.upvotesCount - 1),
        hasVoted: false,
      };
    }

    const inserted = await tx
      .insert(ideaVotes)
      .values({
        ideaId,
        voterFingerprint,
      })
      .onConflictDoNothing({
        target: [ideaVotes.ideaId, ideaVotes.voterFingerprint],
      })
      .returning({ id: ideaVotes.id });

    if (inserted.length === 0) {
      return {
        ideaId,
        upvotesCount: idea.upvotesCount,
        hasVoted: true,
      };
    }

    const [updated] = await tx
      .update(ideas)
      .set({ upvotesCount: sql`${ideas.upvotesCount} + 1` })
      .where(eq(ideas.id, ideaId))
      .returning({ upvotesCount: ideas.upvotesCount });

    return {
      ideaId,
      upvotesCount: updated?.upvotesCount ?? idea.upvotesCount + 1,
      hasVoted: true,
    };
  });
}

export async function listComments(ideaId: string): Promise<IdeaComment[] | null> {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    if (!store.ideas.has(ideaId)) return null;

    const list = store.comments.get(ideaId) ?? [];
    return [...list]
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((c) => ({
        id: c.id,
        ideaId: c.ideaId,
        authorName: c.authorName,
        content: c.content,
        createdAt: c.createdAt.toISOString(),
      }));
  }

  const [idea] = await db
    .select({ id: ideas.id })
    .from(ideas)
    .where(eq(ideas.id, ideaId))
    .limit(1);
  if (!idea) return null;

  const rows = await db
    .select()
    .from(ideaComments)
    .where(eq(ideaComments.ideaId, ideaId))
    .orderBy(ideaComments.createdAt);

  return rows.map((row) => ({
    id: row.id,
    ideaId: row.ideaId,
    authorName: row.authorName,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function createComment(
  ideaId: string,
  input: CreateCommentInput
): Promise<IdeaComment | null> {
  const db = getDb();
  if (!db) {
    const store = getMemoryStore();
    if (!store.ideas.has(ideaId)) return null;

    const created: MemoryComment = {
      id: crypto.randomUUID(),
      ideaId,
      authorName: input.authorName,
      content: input.content,
      createdAt: new Date(),
    };
    const existing = store.comments.get(ideaId) ?? [];
    existing.push(created);
    store.comments.set(ideaId, existing);

    return {
      id: created.id,
      ideaId: created.ideaId,
      authorName: created.authorName,
      content: created.content,
      createdAt: created.createdAt.toISOString(),
    };
  }

  const [idea] = await db
    .select({ id: ideas.id })
    .from(ideas)
    .where(eq(ideas.id, ideaId))
    .limit(1);
  if (!idea) return null;

  const [inserted] = await db
    .insert(ideaComments)
    .values({
      ideaId,
      authorName: input.authorName,
      content: input.content,
    })
    .returning();

  return {
    id: inserted.id,
    ideaId: inserted.ideaId,
    authorName: inserted.authorName,
    content: inserted.content,
    createdAt: inserted.createdAt.toISOString(),
  };
}

import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const ideas = pgTable(
  "ideas",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: varchar("title", { length: 60 }).notNull(),
    description: text("description").notNull(),
    category: varchar("category", { length: 50 }).notNull(),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    authorName: varchar("author_name", { length: 100 }).notNull(),
    authorDivision: varchar("author_division", { length: 50 }),
    status: varchar("status", { length: 20 }).notNull().default("open"),
    upvotesCount: integer("upvotes_count").notNull().default(0),
    isPinned: boolean("is_pinned").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("ideas_category_idx").on(table.category),
    index("ideas_status_idx").on(table.status),
    index("ideas_created_at_idx").on(table.createdAt),
  ]
);

export const ideaVotes = pgTable(
  "idea_votes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ideaId: uuid("idea_id")
      .notNull()
      .references(() => ideas.id, { onDelete: "cascade" }),
    voterFingerprint: varchar("voter_fingerprint", { length: 255 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("idea_votes_idea_voter_unique").on(table.ideaId, table.voterFingerprint),
    index("idea_votes_idea_id_idx").on(table.ideaId),
  ]
);

export const ideaComments = pgTable(
  "idea_comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ideaId: uuid("idea_id")
      .notNull()
      .references(() => ideas.id, { onDelete: "cascade" }),
    authorName: varchar("author_name", { length: 100 }).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idea_comments_idea_id_idx").on(table.ideaId)]
);

export type IdeaRow = typeof ideas.$inferSelect;
export type NewIdeaRow = typeof ideas.$inferInsert;
export type IdeaVoteRow = typeof ideaVotes.$inferSelect;
export type IdeaCommentRow = typeof ideaComments.$inferSelect;

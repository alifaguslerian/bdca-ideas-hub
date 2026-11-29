import fs from "fs";
import path from "path";
import { getDb, hasDatabaseConfigured } from "./index";
import { ideaComments, ideas } from "./schema";
import { SEED_COMMENTS, SEED_IDEAS } from "./seed-data";

function loadLocalEnv() {
  for (const filename of [".env.local", ".env"]) {
    const fullPath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function seed() {
  loadLocalEnv();

  if (!hasDatabaseConfigured()) {
    console.error(
      "DATABASE_URL is not set. Set DATABASE_URL in .env.local to seed PostgreSQL."
    );
    process.exit(1);
  }

  const db = getDb();
  if (!db) {
    console.error("Failed to initialize database client.");
    process.exit(1);
  }

  const now = Date.now();

  for (const item of SEED_IDEAS) {
    await db
      .insert(ideas)
      .values({
        id: item.id,
        title: item.title,
        description: item.description,
        category: item.category,
        tags: item.tags,
        authorName: item.authorName,
        authorDivision: item.authorDivision,
        status: item.status,
        upvotesCount: item.upvotesCount,
        isPinned: item.isPinned,
        createdAt: new Date(now - item.hoursAgo * 60 * 60 * 1000),
      })
      .onConflictDoNothing({ target: ideas.id });
  }

  for (const comment of SEED_COMMENTS) {
    await db
      .insert(ideaComments)
      .values({
        id: comment.id,
        ideaId: comment.ideaId,
        authorName: comment.authorName,
        content: comment.content,
        createdAt: new Date(now - comment.hoursAgo * 60 * 60 * 1000),
      })
      .onConflictDoNothing({ target: ideaComments.id });
  }

  console.log(
    `Seeded ${SEED_IDEAS.length} ideas and ${SEED_COMMENTS.length} comments.`
  );
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

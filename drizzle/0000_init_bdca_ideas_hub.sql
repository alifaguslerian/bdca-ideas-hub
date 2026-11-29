-- BDCA Ideas Hub - Initial PostgreSQL Schema
-- Compatible with PostgreSQL 14+, Supabase, and Neon.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS ideas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(60) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('cyber', 'dev', 'event', 'internal')),
  tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  author_name VARCHAR(100) NOT NULL,
  author_division VARCHAR(50),
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'approved', 'archived')),
  upvotes_count INT NOT NULL DEFAULT 0 CHECK (upvotes_count >= 0),
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS idea_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id UUID NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  voter_fingerprint VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT idea_votes_idea_voter_unique UNIQUE (idea_id, voter_fingerprint)
);

CREATE TABLE IF NOT EXISTS idea_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id UUID NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  author_name VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ideas_category_idx ON ideas (category);
CREATE INDEX IF NOT EXISTS ideas_status_idx ON ideas (status);
CREATE INDEX IF NOT EXISTS ideas_created_at_idx ON ideas (created_at DESC);
CREATE INDEX IF NOT EXISTS idea_votes_idea_id_idx ON idea_votes (idea_id);
CREATE INDEX IF NOT EXISTS idea_comments_idea_id_idx ON idea_comments (idea_id);

-- Lock down direct PostgREST / anon key access on Supabase (server-side postgres role bypasses RLS)
ALTER TABLE ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE idea_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE idea_comments ENABLE ROW LEVEL SECURITY;

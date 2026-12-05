-- Safe to re-run: every statement is idempotent.
CREATE TABLE IF NOT EXISTS users (
  uid        TEXT PRIMARY KEY,          -- Firebase Auth uid (Google sign-in)
  email      TEXT,
  name       TEXT,
  picture    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS trees (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  style      TEXT NOT NULL DEFAULT 'forest',
  topper     TEXT NOT NULL DEFAULT '⭐',
  scene      TEXT NOT NULL DEFAULT 'pines',
  owner_uid  TEXT REFERENCES users(uid) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Trees made before sign-in existed: ownership moved from a secret cookie key to the owner's account.
ALTER TABLE trees ADD COLUMN IF NOT EXISTS owner_uid TEXT REFERENCES users(uid) ON DELETE SET NULL;
ALTER TABLE trees DROP COLUMN IF EXISTS owner_key;
CREATE INDEX IF NOT EXISTS trees_owner_uid_idx ON trees(owner_uid);
CREATE TABLE IF NOT EXISTS wishes (
  id         SERIAL PRIMARY KEY,
  tree_id    TEXT NOT NULL REFERENCES trees(id) ON DELETE CASCADE,
  author     TEXT NOT NULL,
  message    TEXT NOT NULL,
  ornament   TEXT NOT NULL,
  is_public  BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wishes_tree_id_idx ON wishes(tree_id);
-- Email the owner about new wishes (they can turn it off). Old wishes count as already notified; new ones start pending.
ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_wishes BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE trees ADD COLUMN IF NOT EXISTS notified_at TIMESTAMPTZ;
ALTER TABLE wishes ADD COLUMN IF NOT EXISTS notified BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE wishes ALTER COLUMN notified SET DEFAULT false;

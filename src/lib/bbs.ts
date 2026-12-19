import type Database from "better-sqlite3";

export type Thread = {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
  postCount: number;
};

export type Post = {
  id: number;
  threadId: number;
  author: string;
  body: string;
  createdAt: string;
  favorite: boolean;
};

export type FavoritePost = Post & { threadTitle: string; favoritedAt: string };

import { LIMITS } from "./limits";
export { LIMITS };
const DEFAULT_AUTHOR = "名無しさん";

export class ValidationError extends Error {}

export function migrate(db: Database.Database): void {
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS threads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      thread_id INTEGER NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
      author TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_posts_thread ON posts(thread_id, id);
    CREATE TABLE IF NOT EXISTS favorites (
      post_id INTEGER PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);
}

function clean(value: unknown, field: keyof typeof LIMITS, label: string, required: boolean): string {
  const text = typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
  if (required && text.length === 0) throw new ValidationError(`${label}を入力してください`);
  if (text.length > LIMITS[field]) throw new ValidationError(`${label}は${LIMITS[field]}文字以内にしてください`);
  return text;
}

export function listThreads(db: Database.Database): Thread[] {
  return db
    .prepare(
      `SELECT t.id, t.title, t.created_at AS createdAt, t.updated_at AS updatedAt,
              (SELECT COUNT(*) FROM posts p WHERE p.thread_id = t.id) AS postCount
         FROM threads t
        ORDER BY t.updated_at DESC, t.id DESC`,
    )
    .all() as Thread[];
}

export function getThread(db: Database.Database, id: number): { thread: Thread; posts: Post[] } | null {
  const thread = db
    .prepare(
      `SELECT t.id, t.title, t.created_at AS createdAt, t.updated_at AS updatedAt,
              (SELECT COUNT(*) FROM posts p WHERE p.thread_id = t.id) AS postCount
         FROM threads t WHERE t.id = ?`,
    )
    .get(id) as Thread | undefined;
  if (!thread) return null;
  const rows = db
    .prepare(
      `SELECT p.id, p.thread_id AS threadId, p.author, p.body, p.created_at AS createdAt,
              f.post_id IS NOT NULL AS favorite
         FROM posts p LEFT JOIN favorites f ON f.post_id = p.id
        WHERE p.thread_id = ? ORDER BY p.id`,
    )
    .all(id) as (Omit<Post, "favorite"> & { favorite: number })[];
  return { thread, posts: rows.map((r) => ({ ...r, favorite: r.favorite === 1 })) };
}

export function createThread(
  db: Database.Database,
  input: { title: unknown; author?: unknown; body: unknown },
): number {
  const title = clean(input.title, "title", "タイトル", true);
  const author = clean(input.author, "author", "名前", false) || DEFAULT_AUTHOR;
  const body = clean(input.body, "body", "本文", true);
  return db.transaction(() => {
    const { lastInsertRowid } = db.prepare("INSERT INTO threads (title) VALUES (?)").run(title);
    const threadId = Number(lastInsertRowid);
    db.prepare("INSERT INTO posts (thread_id, author, body) VALUES (?, ?, ?)").run(threadId, author, body);
    return threadId;
  })();
}

export function addPost(
  db: Database.Database,
  threadId: number,
  input: { author?: unknown; body: unknown },
): number {
  const author = clean(input.author, "author", "名前", false) || DEFAULT_AUTHOR;
  const body = clean(input.body, "body", "本文", true);
  return db.transaction(() => {
    const touched = db
      .prepare("UPDATE threads SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?")
      .run(threadId);
    if (touched.changes === 0) throw new ValidationError("スレッドが見つかりません");
    const { lastInsertRowid } = db
      .prepare("INSERT INTO posts (thread_id, author, body) VALUES (?, ?, ?)")
      .run(threadId, author, body);
    return Number(lastInsertRowid);
  })();
}

/** Deletes a post. Deleting the last remaining post also deletes its thread. */
export function deletePost(db: Database.Database, postId: number): { threadDeleted: boolean } {
  return db.transaction(() => {
    const row = db.prepare("SELECT thread_id AS threadId FROM posts WHERE id = ?").get(postId) as
      | { threadId: number }
      | undefined;
    if (!row) return { threadDeleted: false };
    db.prepare("DELETE FROM posts WHERE id = ?").run(postId);
    const left = db.prepare("SELECT COUNT(*) AS n FROM posts WHERE thread_id = ?").get(row.threadId) as { n: number };
    if (left.n === 0) {
      db.prepare("DELETE FROM threads WHERE id = ?").run(row.threadId);
      return { threadDeleted: true };
    }
    return { threadDeleted: false };
  })();
}

export function deleteThread(db: Database.Database, threadId: number): void {
  db.prepare("DELETE FROM threads WHERE id = ?").run(threadId);
}

/** Marks or unmarks a post as a favorite. Returns false if the post does not exist. */
export function setFavorite(db: Database.Database, postId: number, favorite: boolean): boolean {
  if (!db.prepare("SELECT 1 FROM posts WHERE id = ?").get(postId)) return false;
  if (favorite) db.prepare("INSERT OR IGNORE INTO favorites (post_id) VALUES (?)").run(postId);
  else db.prepare("DELETE FROM favorites WHERE post_id = ?").run(postId);
  return true;
}

/** Favorite posts, most recently favorited first. */
export function listFavorites(db: Database.Database): FavoritePost[] {
  return db
    .prepare(
      `SELECT p.id, p.thread_id AS threadId, p.author, p.body, p.created_at AS createdAt,
              t.title AS threadTitle, f.created_at AS favoritedAt
         FROM favorites f
         JOIN posts p ON p.id = f.post_id
         JOIN threads t ON t.id = p.thread_id
        ORDER BY f.created_at DESC, f.post_id DESC`,
    )
    .all()
    .map((r) => ({ ...(r as Omit<FavoritePost, "favorite">), favorite: true }));
}

import Database from "better-sqlite3";
import { beforeEach, describe, expect, it } from "vitest";
import {
  addPost,
  createThread,
  deletePost,
  getThread,
  listFavorites,
  listThreads,
  migrate,
  setFavorite,
  ValidationError,
} from "./bbs";

let db: Database.Database;

beforeEach(() => {
  db = new Database(":memory:");
  migrate(db);
});

describe("createThread", () => {
  it("creates a thread with its first post", () => {
    const id = createThread(db, { title: " はじめまして ", author: "", body: "最初の投稿" });
    const data = getThread(db, id)!;
    expect(data.thread.title).toBe("はじめまして");
    expect(data.posts).toHaveLength(1);
    expect(data.posts[0]).toMatchObject({ author: "名無しさん", body: "最初の投稿" });
  });

  it("rejects an empty title or body", () => {
    expect(() => createThread(db, { title: "  ", body: "x" })).toThrow(ValidationError);
    expect(() => createThread(db, { title: "t", body: "" })).toThrow(ValidationError);
    expect(listThreads(db)).toHaveLength(0);
  });

  it("rejects text over the limit", () => {
    expect(() => createThread(db, { title: "a".repeat(101), body: "x" })).toThrow("100文字以内");
  });
});

describe("addPost", () => {
  it("appends posts in order and bumps the thread", () => {
    const a = createThread(db, { title: "A", body: "a1" });
    const b = createThread(db, { title: "B", body: "b1" });
    const setUpdated = db.prepare("UPDATE threads SET updated_at = ? WHERE id = ?");
    setUpdated.run("2000-01-01T00:00:00.000Z", a);
    setUpdated.run("2001-01-01T00:00:00.000Z", b);
    expect(listThreads(db).map((t) => t.id)).toEqual([b, a]);

    addPost(db, a, { author: "Koji", body: "a2" });
    const data = getThread(db, a)!;
    expect(data.posts.map((p) => p.body)).toEqual(["a1", "a2"]);
    expect(data.posts[1].author).toBe("Koji");
    expect(listThreads(db)[0]).toMatchObject({ id: a, postCount: 2 });
  });

  it("rejects a missing thread", () => {
    expect(() => addPost(db, 999, { body: "x" })).toThrow("スレッドが見つかりません");
  });
});

describe("deletePost", () => {
  it("deletes one post and keeps the thread", () => {
    const id = createThread(db, { title: "T", body: "1" });
    const postId = addPost(db, id, { body: "2" });
    expect(deletePost(db, postId)).toEqual({ threadDeleted: false });
    expect(getThread(db, id)!.posts.map((p) => p.body)).toEqual(["1"]);
  });

  it("deletes the thread when its last post goes", () => {
    const id = createThread(db, { title: "T", body: "1" });
    const [only] = getThread(db, id)!.posts;
    expect(deletePost(db, only.id)).toEqual({ threadDeleted: true });
    expect(getThread(db, id)).toBeNull();
  });

  it("ignores an unknown post", () => {
    expect(deletePost(db, 123)).toEqual({ threadDeleted: false });
  });
});

describe("line endings", () => {
  it("stores CRLF from form submissions as LF", () => {
    const id = createThread(db, { title: "T", body: "1行目\r\n2行目" });
    expect(getThread(db, id)!.posts[0].body).toBe("1行目\n2行目");
  });
});

describe("favorites", () => {
  it("marks and unmarks a post", () => {
    const id = createThread(db, { title: "T", body: "1" });
    const second = addPost(db, id, { body: "2" });
    expect(getThread(db, id)!.posts.map((p) => p.favorite)).toEqual([false, false]);

    expect(setFavorite(db, second, true)).toBe(true);
    expect(setFavorite(db, second, true)).toBe(true); // idempotent
    expect(getThread(db, id)!.posts.map((p) => p.favorite)).toEqual([false, true]);
    expect(listFavorites(db)).toEqual([
      expect.objectContaining({ id: second, threadId: id, threadTitle: "T", body: "2", favorite: true }),
    ]);

    expect(setFavorite(db, second, false)).toBe(true);
    expect(getThread(db, id)!.posts[1].favorite).toBe(false);
    expect(listFavorites(db)).toHaveLength(0);
  });

  it("lists the most recently favorited first", () => {
    const id = createThread(db, { title: "T", body: "1" });
    const [first] = getThread(db, id)!.posts;
    const second = addPost(db, id, { body: "2" });
    setFavorite(db, first.id, true);
    setFavorite(db, second, true);
    db.prepare("UPDATE favorites SET created_at = ? WHERE post_id = ?").run("2000-01-01T00:00:00.000Z", second);
    expect(listFavorites(db).map((p) => p.id)).toEqual([first.id, second]);
  });

  it("ignores an unknown post", () => {
    expect(setFavorite(db, 999, true)).toBe(false);
    expect(listFavorites(db)).toHaveLength(0);
  });

  it("drops the favorite when the post or thread is deleted", () => {
    const id = createThread(db, { title: "T", body: "1" });
    const second = addPost(db, id, { body: "2" });
    const [first] = getThread(db, id)!.posts;
    setFavorite(db, first.id, true);
    setFavorite(db, second, true);
    deletePost(db, second);
    expect(listFavorites(db).map((p) => p.id)).toEqual([first.id]);
    deletePost(db, first.id);
    expect(listFavorites(db)).toHaveLength(0);
  });
});

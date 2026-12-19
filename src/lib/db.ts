import "server-only";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { migrate } from "./bbs";

const globalForDb = globalThis as unknown as { bbsDb?: Database.Database };

function open(): Database.Database {
  const file = process.env.BBS_DB_PATH ?? path.join(process.cwd(), "data", "bbs.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  migrate(db);
  return db;
}

export function getDb(): Database.Database {
  globalForDb.bbsDb ??= open();
  return globalForDb.bbsDb;
}

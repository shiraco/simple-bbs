import Link from "next/link";
import { listThreads } from "@/lib/bbs";
import { getDb } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { createThreadAction } from "./actions";
import PostForm from "./PostForm";

export const dynamic = "force-dynamic";

export default function Home() {
  const threads = listThreads(getDb());
  return (
    <main className="container">
      <h1>掲示板</h1>
      <p>
        <Link href="/favorites">★ お気に入り</Link>
      </p>
      <section>
        <h2>スレッド一覧</h2>
        {threads.length === 0 ? (
          <p className="muted">まだスレッドがありません。</p>
        ) : (
          <ul className="threads">
            {threads.map((t) => (
              <li key={t.id}>
                <Link href={`/threads/${t.id}`}>{t.title}</Link>
                <span className="muted">
                  {" "}
                  ({t.postCount}) 最終更新 {formatDate(t.updatedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2>新しいスレッドを作る</h2>
        <PostForm action={createThreadAction} withTitle submitLabel="スレッドを作成" />
      </section>
    </main>
  );
}

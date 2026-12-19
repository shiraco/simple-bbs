import Link from "next/link";
import { listFavorites } from "@/lib/bbs";
import { getDb } from "@/lib/db";
import { formatDate } from "@/lib/format";
import FavoriteButton from "../FavoriteButton";

export const dynamic = "force-dynamic";

export default function FavoritesPage() {
  const favorites = listFavorites(getDb());
  return (
    <main className="container">
      <p>
        <Link href="/">← スレッド一覧へ</Link>
      </p>
      <h1>お気に入り</h1>
      {favorites.length === 0 ? (
        <p className="muted">お気に入りの投稿はまだありません。投稿の ☆ を押すと追加できます。</p>
      ) : (
        <ol className="posts">
          {favorites.map((p) => (
            <li key={p.id}>
              <div className="post-head">
                <span>
                  <Link href={`/threads/${p.threadId}#post-${p.id}`}>{p.threadTitle}</Link> /{" "}
                  <strong>{p.author}</strong> <span className="muted">{formatDate(p.createdAt)}</span>
                </span>
                <FavoriteButton postId={p.id} threadId={p.threadId} favorite />
              </div>
              <p className="post-body">{p.body}</p>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}

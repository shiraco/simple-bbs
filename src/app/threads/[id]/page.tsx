import Link from "next/link";
import { notFound } from "next/navigation";
import { getThread } from "@/lib/bbs";
import { getDb } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { addPostAction, deletePostAction } from "../../actions";
import PostForm from "../../PostForm";
import FavoriteButton from "../../FavoriteButton";

export const dynamic = "force-dynamic";

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const threadId = Number(id);
  if (!Number.isInteger(threadId)) notFound();
  const data = getThread(getDb(), threadId);
  if (!data) notFound();
  const { thread, posts } = data;

  return (
    <main className="container">
      <p>
        <Link href="/">← スレッド一覧へ</Link>
      </p>
      <h1>{thread.title}</h1>
      <ol className="posts">
        {posts.map((p, i) => (
          <li key={p.id} id={`post-${p.id}`}>
            <div className="post-head">
              <span>
                {i + 1}. <strong>{p.author}</strong> <span className="muted">{formatDate(p.createdAt)}</span>
              </span>
              <div className="post-actions">
                <FavoriteButton postId={p.id} threadId={thread.id} favorite={p.favorite} />
                <form action={deletePostAction}>
                  <input type="hidden" name="postId" value={p.id} />
                  <input type="hidden" name="threadId" value={thread.id} />
                  <button type="submit" className="link-button">削除</button>
                </form>
              </div>
            </div>
            <p className="post-body">{p.body}</p>
          </li>
        ))}
      </ol>
      <section>
        <h2>書き込む</h2>
        <PostForm action={addPostAction} threadId={thread.id} submitLabel="書き込む" />
      </section>
    </main>
  );
}

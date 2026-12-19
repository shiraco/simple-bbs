import { toggleFavoriteAction } from "./actions";

export default function FavoriteButton({ postId, threadId, favorite }: { postId: number; threadId: number; favorite: boolean }) {
  return (
    <form action={toggleFavoriteAction}>
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="threadId" value={threadId} />
      <input type="hidden" name="favorite" value={favorite ? "0" : "1"} />
      <button
        type="submit"
        className={favorite ? "fav-button on" : "fav-button"}
        aria-pressed={favorite}
        title={favorite ? "お気に入りを外す" : "お気に入りに追加"}
      >
        {favorite ? "★" : "☆"}
        <span className="visually-hidden">{favorite ? "お気に入りを外す" : "お気に入りに追加"}</span>
      </button>
    </form>
  );
}

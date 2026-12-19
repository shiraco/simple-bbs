"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addPost, createThread, deletePost, setFavorite, ValidationError } from "@/lib/bbs";
import { getDb } from "@/lib/db";

export type FormState = { error?: string };

export async function createThreadAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let id: number;
  try {
    id = createThread(getDb(), {
      title: formData.get("title"),
      author: formData.get("author"),
      body: formData.get("body"),
    });
  } catch (e) {
    if (e instanceof ValidationError) return { error: e.message };
    throw e;
  }
  revalidatePath("/");
  redirect(`/threads/${id}`);
}

export async function addPostAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const threadId = Number(formData.get("threadId"));
  try {
    addPost(getDb(), threadId, { author: formData.get("author"), body: formData.get("body") });
  } catch (e) {
    if (e instanceof ValidationError) return { error: e.message };
    throw e;
  }
  revalidatePath("/");
  revalidatePath(`/threads/${threadId}`);
  return {};
}

export async function deletePostAction(formData: FormData): Promise<void> {
  const postId = Number(formData.get("postId"));
  const threadId = Number(formData.get("threadId"));
  const { threadDeleted } = deletePost(getDb(), postId);
  revalidatePath("/");
  if (threadDeleted) redirect("/");
  revalidatePath(`/threads/${threadId}`);
}

export async function toggleFavoriteAction(formData: FormData): Promise<void> {
  const postId = Number(formData.get("postId"));
  const favorite = formData.get("favorite") === "1";
  setFavorite(getDb(), postId, favorite);
  revalidatePath("/favorites");
  const threadId = Number(formData.get("threadId"));
  if (Number.isInteger(threadId)) revalidatePath(`/threads/${threadId}`);
}

"use client";

import { useActionState, useEffect, useRef } from "react";
import type { FormState } from "./actions";
import { LIMITS } from "@/lib/limits";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  threadId?: number;
  withTitle?: boolean;
  submitLabel: string;
};

export default function PostForm({ action, threadId, withTitle, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);

  useEffect(() => {
    if (submitted.current && !pending && !state.error) formRef.current?.reset();
    submitted.current = pending;
  }, [pending, state]);

  return (
    <form ref={formRef} action={formAction} className="form">
      {threadId !== undefined && <input type="hidden" name="threadId" value={threadId} />}
      {withTitle && (
        <label>
          タイトル
          <input name="title" required maxLength={LIMITS.title} />
        </label>
      )}
      <label>
        名前（空欄なら「名無しさん」）
        <input name="author" maxLength={LIMITS.author} />
      </label>
      <label>
        本文
        <textarea name="body" required rows={4} maxLength={LIMITS.body} />
      </label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending}>
        {pending ? "送信中…" : submitLabel}
      </button>
    </form>
  );
}

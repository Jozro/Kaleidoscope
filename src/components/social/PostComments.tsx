import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PostComment } from "@/types/social";

interface PostCommentsProps {
  postId: string;
  comments: PostComment[];
  onAddComment: (postId: string, content: string) => void;
}

export function PostComments({ postId, comments, onAddComment }: PostCommentsProps) {
  const [draft, setDraft] = useState("");
  const canSubmit = draft.trim().length > 0;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    onAddComment(postId, draft);
    setDraft("");
  }

  return (
    <div className="mt-3 border-t border-border/70 pt-3">
      {comments.length > 0 && (
        <ul className="mb-3 space-y-2" aria-label="Comentarios">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-lg bg-muted/55 px-3 py-2 text-xs leading-relaxed"
            >
              <span className="font-semibold text-foreground">{comment.authorName}</span>{" "}
              <span className="text-foreground/85">{comment.content}</span>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <label htmlFor={`comment-input-${postId}`} className="sr-only">
          Escribir un comentario
        </label>
        <input
          id={`comment-input-${postId}`}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Escribe un comentario..."
          className="h-8 min-w-0 flex-1 rounded-lg border border-border/80 bg-muted/40 px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:bg-card focus:outline-none"
        />
        <Button
          type="submit"
          variant="secondary"
          size="sm"
          disabled={!canSubmit}
          aria-label="Publicar comentario"
          className="h-8 px-3 text-xs"
        >
          <Send className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Comentar</span>
        </Button>
      </form>
    </div>
  );
}
import { useEffect, useState, type FormEvent } from "react";
import { ChevronDown, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_VISIBLE_COMMENTS, getVisibleComments } from "@/data/mockSocialData";
import { cn } from "@/lib/utils";
import { canModerate } from "@/lib/social-schemas";
import type { PostComment } from "@/types/social";

interface PostCommentsProps {
  postId: string;
  comments: PostComment[];
  open: boolean;
  currentUserId?: string;
  role?: string;
  onDelete?: (id: string) => void;
  onAddComment: (postId: string, content: string) => void | Promise<void>;
}

export function PostComments({
  postId,
  comments,
  open,
  onAddComment,
  currentUserId,
  role,
  onDelete,
}: PostCommentsProps) {
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [showAll, setShowAll] = useState(false);
  const canSubmit = draft.trim().length > 0;
  const visibleComments = getVisibleComments(comments, showAll);
  const hiddenCount = comments.length - visibleComments.length;

  // Al recoger el acordeón se vuelve a la vista corta de comentarios.
  useEffect(() => {
    if (!open) setShowAll(false);
  }, [open]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    try {
      await onAddComment(postId, draft);
      setDraft("");
    } catch {
      /* The feed displays the error and retains this draft. */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      id={`comentarios-${postId}`}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="overflow-hidden">
        <div className="mt-3 border-t border-border/70 pt-3" inert={!open}>
          {comments.length > 0 ? (
            <ul className="mb-2.5 space-y-2" aria-label="Comentarios">
              {visibleComments.map((comment) => (
                <li
                  key={comment.id}
                  className="rounded-lg bg-muted/55 px-3 py-2 text-xs leading-relaxed"
                >
                  <span className="font-semibold text-foreground">{comment.authorName}</span>{" "}
                  <span className="text-foreground/85">{comment.content}</span>
                  {onDelete &&
                    currentUserId &&
                    comment.authorId &&
                    canModerate(role ?? "STUDENT", currentUserId, comment.authorId) && (
                      <button
                        type="button"
                        aria-label={`Eliminar comentario de ${comment.authorName}`}
                        className="ml-2 inline-flex text-muted-foreground hover:text-destructive"
                        onClick={() => onDelete(comment.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-2.5 text-xs text-muted-foreground">
              Aún no hay comentarios: sé la primera persona en comentar.
            </p>
          )}

          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="mb-2.5 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-primary transition-colors hover:underline"
            >
              Ver {hiddenCount}{" "}
              {hiddenCount === 1 ? "comentario restante" : "comentarios restantes"}
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          )}

          {showAll && comments.length > MAX_VISIBLE_COMMENTS && (
            <button
              type="button"
              onClick={() => setShowAll(false)}
              className="mb-2.5 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Mostrar menos comentarios
              <ChevronDown className="h-3.5 w-3.5 rotate-180" />
            </button>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <label htmlFor={`comment-input-${postId}`} className="sr-only">
              Escribir un comentario
            </label>
            <input
              id={`comment-input-${postId}`}
              type="text"
              maxLength={1000}
              disabled={busy}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Escribe un comentario..."
              className="h-8 min-w-0 flex-1 rounded-lg border border-border/80 bg-muted/40 px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:bg-card focus:outline-none"
            />
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              disabled={!canSubmit || busy}
              aria-label="Publicar comentario"
              className="h-8 px-3 text-xs"
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Comentar</span>
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

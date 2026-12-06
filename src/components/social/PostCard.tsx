import { useState } from "react";
import { ChevronDown, Heart, MessageCircle, Trash2, ImageMinus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PostComments } from "@/components/social/PostComments";
import { formatPostTimestamp, getInitials } from "@/data/mockSocialData";
import { cn } from "@/lib/utils";
import { usePrivateImage } from "@/hooks/use-private-image";
import { canModerate, isModerator } from "@/lib/social-schemas";
import type { Post } from "@/types/social";

interface PostCardProps {
  post: Post;
  currentUserId?: string;
  role?: string;
  canLike?: boolean;
  onDelete?: (id: string, kind: "post" | "comment" | "photo") => void;
  onToggleLike: (postId: string) => void | Promise<void>;
  onAddComment: (postId: string, content: string) => void | Promise<void>;
}

export function PostCard({
  post,
  onToggleLike,
  onAddComment,
  currentUserId,
  role,
  canLike = true,
  onDelete,
}: PostCardProps) {
  const avatarUrl = usePrivateImage(post.authorAvatarUrl);
  const imageUrl = usePrivateImage(post.imageUrl);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const formattedDate = formatPostTimestamp(post.createdAt);
  const commentCount = post.comments.length;

  return (
    <article className="surface-card p-4 sm:p-5">
      <header className="flex items-center gap-3">
        <Avatar className="h-10 w-10 shrink-0">
          <AvatarImage src={avatarUrl} alt={post.authorName} className="object-cover" />
          <AvatarFallback className="text-xs font-medium text-foreground">
            {getInitials(post.authorName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-foreground">{post.authorName}</h3>
          <time dateTime={post.createdAt} className="block text-xs text-muted-foreground">
            {formattedDate}
          </time>
        </div>
        {onDelete &&
          currentUserId &&
          canModerate(role ?? "student", currentUserId, post.authorId) && (
            <button
              type="button"
              aria-label="Eliminar publicación"
              className="ml-auto shrink-0 text-muted-foreground hover:text-destructive"
              onClick={() => onDelete(post.id, "post")}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
      </header>

      {post.content && (
        <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-foreground/90">
          {post.content}
        </p>
      )}

      {post.imageUrl && (
        <div className="mt-3.5 overflow-hidden rounded-lg border border-border/70 bg-muted/30">
          <img
            src={imageUrl}
            alt={`Fotografía publicada por ${post.authorName}`}
            className="max-h-[460px] w-full object-cover"
            loading="lazy"
          />
        </div>
      )}

      <div className="mt-3.5 flex items-center gap-4 border-t border-border/70 pt-3">
        {canLike ? (
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            aria-pressed={post.likedByCurrentUser}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
              post.likedByCurrentUser
                ? "bg-like-soft text-like"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Heart className={cn("h-4 w-4", post.likedByCurrentUser && "fill-current")} />
            <span>Me gusta</span>
            <span className="tabular-nums">({post.likesCount})</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-muted-foreground">
            <Heart className="h-4 w-4" />
            {post.likesCount} Me gusta
          </span>
        )}

        <button
          type="button"
          onClick={() => setCommentsOpen((open) => !open)}
          aria-expanded={commentsOpen}
          aria-controls={`comentarios-${post.id}`}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
            commentsOpen
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <MessageCircle className="h-4 w-4" />
          <span className="tabular-nums">{commentCount}</span>
          <span>{commentCount === 1 ? "comentario" : "comentarios"}</span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-300",
              commentsOpen && "rotate-180",
            )}
          />
        </button>
      </div>

      {isModerator(role ?? "student") && post.imageUrl && onDelete && (
        <button
          type="button"
          className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(post.id, "photo")}
        >
          <ImageMinus className="h-3.5 w-3.5" />
          Eliminar fotografía
        </button>
      )}

      <PostComments
        postId={post.id}
        comments={post.comments}
        open={commentsOpen}
        {...(currentUserId ? { currentUserId } : {})}
        {...(role ? { role } : {})}
        {...(onDelete ? { onDelete: (id: string) => onDelete(id, "comment") } : {})}
        onAddComment={onAddComment}
      />
    </article>
  );
}

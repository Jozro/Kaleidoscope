import { useState } from "react";
import { ChevronDown, Heart, MessageCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PostComments } from "@/components/social/PostComments";
import { formatPostTimestamp, getInitials } from "@/data/mockSocialData";
import { cn } from "@/lib/utils";
import type { Post } from "@/types/social";

interface PostCardProps {
  post: Post;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, content: string) => void;
}

export function PostCard({ post, onToggleLike, onAddComment }: PostCardProps) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const formattedDate = formatPostTimestamp(post.createdAt);
  const commentCount = post.comments.length;

  return (
    <article className="surface-card p-4 sm:p-5">
      <header className="flex items-center gap-3">
        <Avatar className="h-10 w-10 shrink-0">
          <AvatarImage src={post.authorAvatarUrl} alt={post.authorName} className="object-cover" />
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
      </header>

      {post.content && (
        <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-foreground/90">
          {post.content}
        </p>
      )}

      {post.imageUrl && (
        <div className="mt-3.5 overflow-hidden rounded-lg border border-border/70 bg-muted/30">
          <img
            src={post.imageUrl}
            alt={`Fotografía publicada por ${post.authorName}`}
            className="max-h-[460px] w-full object-cover"
            loading="lazy"
          />
        </div>
      )}

      <div className="mt-3.5 flex items-center gap-4 border-t border-border/70 pt-3">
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

      <PostComments
        postId={post.id}
        comments={post.comments}
        open={commentsOpen}
        onAddComment={onAddComment}
      />
    </article>
  );
}
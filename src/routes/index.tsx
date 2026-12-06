import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { PostCard } from "@/components/social/PostCard";
import { PostComposer } from "@/components/social/PostComposer";
import { ProfileModal } from "@/components/social/ProfileModal";
import { ProfileSidebarCard } from "@/components/social/ProfileSidebarCard";
import {
  CURRENT_STUDENT,
  INITIAL_POSTS,
  addCommentToPost,
  createPostRecord,
  loadStoredPosts,
  saveStoredPosts,
  sortPostsChronologically,
  togglePostLike,
} from "@/data/mockSocialData";
import type { Post } from "@/types/social";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Feed Estudiantil — Institución Educativa Normal Superior Montes de María" },
      {
        name: "description",
        content:
          "Feed de publicaciones educativas de la Institución Educativa Normal Superior Montes de María.",
      },
      {
        property: "og:title",
        content: "Feed Estudiantil — Institución Educativa Normal Superior Montes de María",
      },
      {
        property: "og:description",
        content:
          "Feed de publicaciones educativas de la Institución Educativa Normal Superior Montes de María.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FeedPage,
});

function FeedPage() {
  const [posts, setPosts] = useState<Post[]>(() => sortPostsChronologically(INITIAL_POSTS));
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    setPosts(loadStoredPosts());
  }, []);

  function updatePosts(updater: (prev: Post[]) => Post[]) {
    setPosts((prev) => {
      const next = sortPostsChronologically(updater(prev));
      saveStoredPosts(next);
      return next;
    });
  }

  function handlePublishPost(content: string, imageUrl?: string) {
    const newPost = createPostRecord(CURRENT_STUDENT, content, imageUrl);
    updatePosts((prev) => [newPost, ...prev]);
  }

  function handleToggleLike(postId: string) {
    updatePosts((prev) => togglePostLike(prev, postId));
  }

  function handleAddComment(postId: string, content: string) {
    updatePosts((prev) => addCommentToPost(prev, postId, CURRENT_STUDENT.fullName, content));
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-2.5 px-4 sm:px-6">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <GraduationCap className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold tracking-tight text-foreground sm:text-[15px]">
              {CURRENT_STUDENT.institution}
            </h1>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          <div className="w-full lg:sticky lg:top-22 lg:w-64 lg:shrink-0">
            <ProfileSidebarCard
              student={CURRENT_STUDENT}
              onOpenProfile={() => setIsProfileOpen(true)}
            />
          </div>

          <main className="min-w-0 flex-1 space-y-5 lg:max-w-2xl">
            <PostComposer student={CURRENT_STUDENT} onPublish={handlePublishPost} />

            <section aria-label="Feed de publicaciones" className="space-y-4">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onToggleLike={handleToggleLike}
                  onAddComment={handleAddComment}
                />
              ))}
            </section>
          </main>
        </div>
      </div>

      <ProfileModal
        student={CURRENT_STUDENT}
        open={isProfileOpen}
        onOpenChange={setIsProfileOpen}
      />
    </div>
  );
}

import { describe, expect, it } from "vitest";
import {
  CURRENT_STUDENT,
  INITIAL_POSTS,
  addCommentToPost,
  createPostRecord,
  sortPostsChronologically,
  togglePostLike,
} from "@/data/mockSocialData";

describe("Red social educativa — lógica del feed", () => {
  it("ordena las publicaciones cronológicamente con las más recientes primero", () => {
    const reversed = [...INITIAL_POSTS].reverse();
    const sorted = sortPostsChronologically(reversed);
    expect(sorted[0]?.id).toBe("post-1");
    expect(sorted[1]?.id).toBe("post-2");
    expect(sorted[2]?.id).toBe("post-3");
  });

  it("crea una nueva publicación con los datos del estudiante y foto opcional", () => {
    const created = createPostRecord(
      CURRENT_STUDENT,
      "  Resumen de clase de pedagogía  ",
      "data:image/png;base64,abc",
    );
    expect(created.authorName).toBe(CURRENT_STUDENT.fullName);
    expect(created.content).toBe("Resumen de clase de pedagogía");
    expect(created.imageUrl).toBe("data:image/png;base64,abc");
    expect(created.likesCount).toBe(0);
    expect(created.likedByCurrentUser).toBe(false);
  });

  it("alterna Me gusta incrementando y decrementando el contador", () => {
    const firstPost = INITIAL_POSTS[0];
    expect(firstPost).toBeDefined();
    if (!firstPost) return;

    const liked = togglePostLike(INITIAL_POSTS, firstPost.id);
    expect(liked[0]?.likedByCurrentUser).toBe(true);
    expect(liked[0]?.likesCount).toBe(firstPost.likesCount + 1);

    const unliked = togglePostLike(liked, firstPost.id);
    expect(unliked[0]?.likedByCurrentUser).toBe(false);
    expect(unliked[0]?.likesCount).toBe(firstPost.likesCount);
  });

  it("agrega un comentario con el nombre del autor e ignora comentarios vacíos", () => {
    const targetId = INITIAL_POSTS[2]?.id ?? "post-3";
    const unchanged = addCommentToPost(INITIAL_POSTS, targetId, CURRENT_STUDENT.fullName, "   ");
    expect(unchanged[2]?.comments.length).toBe(0);

    const updated = addCommentToPost(
      INITIAL_POSTS,
      targetId,
      CURRENT_STUDENT.fullName,
      "Yo tengo el diagrama del punto 3.",
    );
    expect(updated[2]?.comments.length).toBe(1);
    expect(updated[2]?.comments[0]?.authorName).toBe(CURRENT_STUDENT.fullName);
    expect(updated[2]?.comments[0]?.content).toBe("Yo tengo el diagrama del punto 3.");
  });
});
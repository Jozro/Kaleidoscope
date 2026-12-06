import avatarCamila from "@/assets/avatar-camila.jpg";
import avatarMateo from "@/assets/avatar-mateo.jpg";
import avatarSofia from "@/assets/avatar-sofia.jpg";
import postLab from "@/assets/post-lab.jpg";
import postLibrary from "@/assets/post-library.jpg";
import type { Post, PostComment, StudentProfile } from "@/types/social";

export const STORAGE_KEY = "aulared.feed.posts.v1";

// Máximo de comentarios que se muestran antes de ofrecer ver los restantes.
export const MAX_VISIBLE_COMMENTS = 2;

export function getVisibleComments(comments: PostComment[], showAll: boolean): PostComment[] {
  if (showAll) return comments;
  return comments.slice(0, MAX_VISIBLE_COMMENTS);
}

// Perfil simulado del estudiante con sesión iniciada (listo para reemplazar por autenticación real).
export const CURRENT_STUDENT: StudentProfile = {
  id: "student-camila",
  fullName: "Camila Morales Vega",
  username: "@camila.morales",
  schoolId: "NSMM-2026-0418",
  institution: "Institución Educativa Normal Superior Montes de María",
  avatarUrl: avatarCamila,
  profileType: "student",
  relationWithStudent: null,
};

// Publicaciones de ejemplo ordenadas cronológicamente (más recientes primero).
export const INITIAL_POSTS: Post[] = [
  {
    id: "post-1",
    authorId: "student-mateo",
    authorName: "Mateo Herrera Ríos",
    authorAvatarUrl: avatarMateo,
    content:
      "Terminamos de calibrar el sensor ultrasónico del prototipo en el laboratorio de electrónica. Por fin las lecturas son estables a menos de un centímetro.",
    imageUrl: postLab,
    createdAt: "2026-12-05T18:40:00.000Z",
    likesCount: 14,
    likedByCurrentUser: false,
    comments: [
      {
        id: "comment-1",
        authorName: "Sofía Navarro",
        content: "¡Qué buen avance! ¿Usaron filtro de mediana en el código?",
        createdAt: "2026-12-05T19:05:00.000Z",
      },
      {
        id: "comment-2",
        authorName: "Camila Morales Vega",
        content: "Se ve súper ordenado el montaje, mañana paso a verlo.",
        createdAt: "2026-12-05T19:22:00.000Z",
      },
      {
        id: "comment-4",
        authorName: "Sofía Navarro",
        content: "Si necesitan el osciloscopio del laboratorio 2, está libre el jueves.",
        createdAt: "2026-12-05T19:48:00.000Z",
      },
    ],
  },
  {
    id: "post-2",
    authorId: "student-sofia",
    authorName: "Sofía Navarro Pardo",
    authorAvatarUrl: avatarSofia,
    content:
      "Dejé los apuntes resumidos de Cálculo Vectorial en la mesa del segundo piso de la biblioteca para quienes quieran repasar integrales de línea antes del parcial.",
    imageUrl: postLibrary,
    createdAt: "2026-12-05T15:15:00.000Z",
    likesCount: 19,
    likedByCurrentUser: true,
    comments: [
      {
        id: "comment-3",
        authorName: "Mateo Herrera Ríos",
        content: "Mil gracias Sofía, me vienen perfecto para el repaso de hoy.",
        createdAt: "2026-12-05T15:42:00.000Z",
      },
    ],
  },
  {
    id: "post-3",
    authorId: "student-camila",
    authorName: "Camila Morales Vega",
    authorAvatarUrl: avatarCamila,
    content:
      "¿Alguien del grupo de Bases de Datos ya probó los ejercicios de normalización de la guía 4? Estoy comparando el diagrama relacional del punto 3.",
    createdAt: "2026-12-04T20:10:00.000Z",
    likesCount: 7,
    likedByCurrentUser: false,
    comments: [],
  },
];

export function sortPostsChronologically(posts: Post[]): Post[] {
  return [...posts].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function createPostRecord(
  author: StudentProfile,
  content: string,
  imageUrl?: string,
): Post {
  const post: Post = {
    id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    authorId: author.id,
    authorName: author.fullName,
    authorAvatarUrl: author.avatarUrl,
    content: content.trim(),
    createdAt: new Date().toISOString(),
    likesCount: 0,
    likedByCurrentUser: false,
    comments: [],
  };
  if (imageUrl) {
    post.imageUrl = imageUrl;
  }
  return post;
}

export function togglePostLike(posts: Post[], postId: string): Post[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const nextLiked = !post.likedByCurrentUser;
    return {
      ...post,
      likedByCurrentUser: nextLiked,
      likesCount: Math.max(0, post.likesCount + (nextLiked ? 1 : -1)),
    };
  });
}

export function addCommentToPost(
  posts: Post[],
  postId: string,
  authorName: string,
  rawContent: string,
): Post[] {
  const content = rawContent.trim();
  if (!content) return posts;

  return posts.map((post) => {
    if (post.id !== postId) return post;
    return {
      ...post,
      comments: [
        ...post.comments,
        {
          id: `comment-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          authorName,
          content,
          createdAt: new Date().toISOString(),
        },
      ],
    };
  });
}

export function loadStoredPosts(): Post[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return sortPostsChronologically(INITIAL_POSTS);
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return sortPostsChronologically(INITIAL_POSTS);
    return sortPostsChronologically(parsed as Post[]);
  } catch {
    return sortPostsChronologically(INITIAL_POSTS);
  }
}

export function saveStoredPosts(posts: Post[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  } catch {
    // Ignora errores de cuota si se adjuntan imágenes muy grandes en almacenamiento local.
  }
}

export function formatPostTimestamp(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getInitials(fullName: string): string {
  return fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { institution } from "./social-schemas";
export type DBClient = SupabaseClient<Database>;
export async function account(db: DBClient, id: string) {
  const [profile, status, roles] = await Promise.all([
    db.from("profiles").select("*").eq("id", id).single(),
    db.from("account_status").select("blocked").eq("user_id", id).single(),
    db.from("user_roles").select("role").eq("user_id", id),
  ]);
  if (profile.error || status.error || roles.error)
    throw new Error("No se pudo consultar tu cuenta.");
  const role = roles.data.some((r) => r.role === "ADMIN")
    ? ("ADMIN" as const)
    : ("STUDENT" as const);
  return {
    student: {
      id,
      fullName: profile.data.full_name,
      username: `@${profile.data.username}`,
      schoolId: profile.data.school_id,
      institution,
      avatarUrl: profile.data.avatar_path ?? "",
    },
    role,
    blocked: status.data.blocked,
  };
}
export async function requireActive(db: DBClient, id: string) {
  const a = await account(db, id);
  if (a.blocked) throw new Error("Tu cuenta está bloqueada. Contacta con la institución.");
  return a;
}
export async function requireAdmin(db: DBClient, id: string) {
  const a = await requireActive(db, id);
  if (a.role !== "ADMIN") throw new Error("No tienes permisos de administración.");
  return a;
}
export async function uploadPhoto(db: DBClient, id: string, photo: string) {
  const [header, base64] = photo.split(",");
  if (!header || !base64) throw new Error("Fotografía no válida.");
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const png = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
  const jpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp =
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  const mime = png ? "image/png" : jpg ? "image/jpeg" : webp ? "image/webp" : null;
  if (!mime || header !== `data:${mime};base64` || bytes.length > 5 * 1024 * 1024)
    throw new Error("Usa una fotografía JPG, PNG o WebP de hasta 5 MB.");
  const path = `${id}/${crypto.randomUUID()}.${png ? "png" : jpg ? "jpg" : "webp"}`;
  const { error } = await db.storage
    .from("student-media")
    .upload(path, bytes, { contentType: mime, upsert: false });
  if (error) throw new Error("No se pudo guardar la fotografía.");
  return path;
}
export async function readFeed(db: DBClient, id: string, offset: number, moderation = false) {
  const a = await requireActive(db, id);
  if (moderation && a.role !== "ADMIN") throw new Error("No tienes permisos de moderación.");
  const blocked =
    a.role === "ADMIN" && !moderation
      ? await db.from("account_status").select("user_id").eq("blocked", true)
      : { data: [], error: null };
  if (blocked.error) throw new Error("No se pudieron consultar los estados.");
  const hiddenIds = new Set((blocked.data ?? []).map((s) => s.user_id));
  let query = db
    .from("posts")
    .select(
      "*, author:profiles!posts_author_id_fkey(full_name,avatar_path), comments(*, author:profiles!comments_author_id_fkey(full_name)), likes(user_id)",
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (hiddenIds.size) query = query.not("author_id", "in", `(${[...hiddenIds].join(",")})`);
  const { data, error } = await query.range(offset, offset + 19);
  if (error) throw new Error("No se pudieron cargar las publicaciones.");
  return (data ?? []).map((p) => ({
    id: p.id,
    authorId: p.author_id,
    authorName: p.author?.full_name ?? "Estudiante",
    authorAvatarUrl: p.author?.avatar_path ?? "",
    content: p.content,
    ...(p.image_path ? { imageUrl: p.image_path } : {}),
    createdAt: p.created_at,
    likesCount: p.likes.filter((l) => !hiddenIds.has(l.user_id)).length,
    likedByCurrentUser: p.likes.some((l) => l.user_id === id),
    comments: p.comments
      .filter((c) => !hiddenIds.has(c.author_id))
      .map((c) => ({
        id: c.id,
        authorId: c.author_id,
        authorName: c.author?.full_name ?? "Estudiante",
        content: c.content,
        createdAt: c.created_at,
      }))
      .sort((x, y) => x.createdAt.localeCompare(y.createdAt)),
    moderatorView: a.role === "ADMIN",
  }));
}

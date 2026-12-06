import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { commentSchema, editProfileSchema, idSchema, postSchema } from "./social-schemas";

export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { account } = await import("./social.server");
    return account(context.supabase, context.userId);
  });
export const getFeed = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      offset: z.number().int().min(0).max(100000),
      moderation: z.boolean().default(false),
    }),
  )
  .handler(async ({ context, data }) => {
    const { readFeed } = await import("./social.server");
    return readFeed(context.supabase, context.userId, data.offset, data.moderation);
  });
export const publishPost = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(postSchema)
  .handler(async ({ context, data }) => {
    const { requireActive, uploadPhoto } = await import("./social.server");
    await requireActive(context.supabase, context.userId);
    const imagePath = data.photo
      ? await uploadPhoto(context.supabase, context.userId, data.photo)
      : null;
    const { error } = await context.supabase
      .from("posts")
      .insert({ author_id: context.userId, content: data.content, image_path: imagePath });
    if (error) {
      if (imagePath) await context.supabase.storage.from("student-media").remove([imagePath]);
      throw new Error("No se pudo publicar.");
    }
    return { ok: true };
  });
export const addComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(commentSchema)
  .handler(async ({ context, data }) => {
    const { requireActive } = await import("./social.server");
    await requireActive(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("comments")
      .insert({ author_id: context.userId, post_id: data.postId, content: data.content });
    if (error) throw new Error("No se pudo comentar.");
    return { ok: true };
  });
export const setLike = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idSchema.extend({ liked: z.boolean() }))
  .handler(async ({ context, data }) => {
    const { requireActive } = await import("./social.server");
    await requireActive(context.supabase, context.userId);
    const result = data.liked
      ? await context.supabase
          .from("likes")
          .upsert(
            { user_id: context.userId, post_id: data.id },
            { onConflict: "post_id,user_id", ignoreDuplicates: true },
          )
      : await context.supabase
          .from("likes")
          .delete()
          .eq("post_id", data.id)
          .eq("user_id", context.userId);
    if (result.error) throw new Error("No se pudo guardar el Me gusta.");
    return { ok: true };
  });
export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(editProfileSchema)
  .handler(async ({ context, data }) => {
    const { requireActive, uploadPhoto } = await import("./social.server");
    const a = await requireActive(context.supabase, context.userId);
    const path = data.photo
      ? await uploadPhoto(context.supabase, context.userId, data.photo)
      : null;
    const { error } = await context.supabase
      .from("profiles")
      .update({
        full_name: data.fullName,
        username: data.username,
        school_id: data.schoolId,
        ...(path ? { avatar_path: path } : {}),
      })
      .eq("id", context.userId);
    if (error) {
      if (path) await context.supabase.storage.from("student-media").remove([path]);
      throw new Error("No se pudo guardar: revisa si el usuario o School ID ya está registrado.");
    }
    if (path && a.student.avatarUrl)
      await context.supabase.storage.from("student-media").remove([a.student.avatarUrl]);
    return { ok: true };
  });
export const deleteContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idSchema.extend({ kind: z.enum(["post", "comment", "photo"]) }))
  .handler(async ({ context, data }) => {
    const { requireActive } = await import("./social.server");
    const a = await requireActive(context.supabase, context.userId);
    if (data.kind === "comment") {
      const { data: row, error } = await context.supabase
        .from("comments")
        .select("author_id")
        .eq("id", data.id)
        .single();
      if (error || !row || !(a.role === "ADMIN" || row.author_id === context.userId))
        throw new Error("No puedes eliminar este comentario.");
      const result = await context.supabase.from("comments").delete().eq("id", data.id);
      if (result.error) throw new Error("No se pudo eliminar.");
    } else {
      const { data: row, error } = await context.supabase
        .from("posts")
        .select("author_id,image_path,content")
        .eq("id", data.id)
        .single();
      if (
        error ||
        !row ||
        !(a.role === "ADMIN" || (data.kind === "post" && row.author_id === context.userId))
      )
        throw new Error("No puedes eliminar este contenido.");
      const result =
        data.kind === "photo" && row.content.trim()
          ? await context.supabase.from("posts").update({ image_path: null }).eq("id", data.id)
          : await context.supabase.from("posts").delete().eq("id", data.id);
      if (result.error) throw new Error("No se pudo eliminar.");
      if (row.image_path)
        await context.supabase.storage.from("student-media").remove([row.image_path]);
    }
    return { ok: true };
  });
export const getUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ search: z.string().trim().max(100), offset: z.number().int().min(0).max(100000) }),
  )
  .handler(async ({ context, data }) => {
    const { requireAdmin } = await import("./social.server");
    await requireAdmin(context.supabase, context.userId);
    const {
      data: profiles,
      error,
      count,
    } = await context.supabase
      .from("profiles")
      .select("*, account_status!account_status_user_id_fkey(blocked)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(data.offset, data.offset + 19)
      .or(
        `full_name.ilike.%${data.search.replace(/[^\p{L}\p{N}\s_.-]/gu, "")}%,school_id.ilike.%${data.search.replace(/[^\p{L}\p{N}\s_.-]/gu, "")}%`,
      );
    if (error) throw new Error("No se pudieron consultar los usuarios.");
    const ids = (profiles ?? []).map((p) => p.id);
    const roles = ids.length
      ? await context.supabase.from("user_roles").select("user_id,role").in("user_id", ids)
      : { data: [], error: null };
    if (roles.error) throw new Error("No se pudieron consultar los roles.");
    return {
      users: (profiles ?? []).map((p) => ({
        id: p.id,
        fullName: p.full_name,
        username: p.username,
        schoolId: p.school_id,
        blocked: p.account_status?.blocked ?? false,
        role: roles.data?.some((r) => r.user_id === p.id && r.role === "ADMIN")
          ? "ADMIN"
          : "STUDENT",
      })),
      count: count ?? 0,
    };
  });
export const blockUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idSchema.extend({ blocked: z.boolean() }))
  .handler(async ({ context, data }) => {
    const { requireAdmin } = await import("./social.server");
    await requireAdmin(context.supabase, context.userId);
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: data.id,
      _role: "ADMIN",
    });
    if (roleError || isAdmin || data.id === context.userId)
      throw new Error("Solo puedes bloquear cuentas de estudiantes.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: previous, error: statusError } = await supabaseAdmin
      .from("account_status")
      .select("blocked")
      .eq("user_id", data.id)
      .single();
    if (statusError || !previous) throw new Error("Cuenta no encontrada.");
    const { error } = await supabaseAdmin
      .from("account_status")
      .update({
        blocked: data.blocked,
        changed_by: context.userId,
        changed_at: new Date().toISOString(),
      })
      .eq("user_id", data.id);
    if (error) throw new Error("No se pudo cambiar el estado.");
    const auth = await supabaseAdmin.auth.admin.updateUserById(data.id, {
      ban_duration: data.blocked ? "876000h" : "none",
    });
    if (auth.error) {
      await supabaseAdmin
        .from("account_status")
        .update({ blocked: previous.blocked })
        .eq("user_id", data.id);
      throw new Error("No se pudo cambiar el acceso de la cuenta. Inténtalo de nuevo.");
    }
    return { ok: true };
  });

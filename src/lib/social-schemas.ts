import { z } from "zod";
export const institution = "Institución Educativa Normal Superior Montes de María";
export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Escribe tu nombre completo.").max(100),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.]{3,30}$/, "Usuario: entre 3 y 30 letras, números, puntos o guiones bajos."),
  schoolId: z.string().trim().toUpperCase().min(2, "Escribe tu School ID.").max(40),
});
export const signupSchema = profileSchema.extend({
  email: z.email("Escribe un correo válido.").max(255),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(128),
});
export const loginSchema = z.object({
  email: z.email("Escribe un correo válido.").max(255),
  password: z.string().min(1).max(128),
});
export const photoSchema = z
  .string()
  .max(7_000_000)
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Fotografía no válida.");
export const postSchema = z
  .object({ content: z.string().trim().max(5000), photo: photoSchema.optional() })
  .refine((d) => d.content.length > 0 || !!d.photo, "Escribe un mensaje o adjunta una fotografía.");
export const commentSchema = z.object({
  postId: z.uuid(),
  content: z.string().trim().min(1).max(1000),
});
export const idSchema = z.object({ id: z.uuid() });
export const editProfileSchema = profileSchema.extend({ photo: photoSchema.optional() });
export function canModerate(role: string, ownId: string, authorId: string) {
  return role === "ADMIN" || ownId === authorId;
}
export function safeError(error: unknown) {
  return error instanceof Error &&
    !/Unauthorized|permission|jwt|fetch|database|SQL/i.test(error.message)
    ? error.message
    : "No se pudo completar la acción. Comprueba tu acceso e inténtalo de nuevo.";
}

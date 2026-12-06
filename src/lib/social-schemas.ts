import { z } from "zod";
import { PROFILE_ROLES, type ProfileRole } from "@/types/social";

export const institution = "Institución Educativa Normal Superior Montes de María";
export const profileTypeSchema = z.enum(PROFILE_ROLES);
export const relationSchema = z.enum([
  "father",
  "mother",
  "grandparent",
  "sibling",
  "aunt_uncle",
  "legal_representative",
  "other",
]);
export const verificationStatusSchema = z.enum(["pending", "approved", "rejected", "suspended"]);

export const profileLabels: Record<ProfileRole, string> = {
  student: "Estudiante",
  teacher: "Docente",
  admin: "Administrador",
  father: "Padre",
  mother: "Madre",
  legal_representative: "Representante legal",
  family_member: "Familiar",
  other: "Otro acudiente",
};
export const relationLabels: Record<z.infer<typeof relationSchema>, string> = {
  father: "Padre",
  mother: "Madre",
  grandparent: "Abuelo o abuela",
  sibling: "Hermano o hermana",
  aunt_uncle: "Tío o tía",
  legal_representative: "Representante legal",
  other: "Otra relación",
};
export const statusLabels = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
  suspended: "Suspendida",
} as const;

export function isGuardian(role: string): boolean {
  return ["father", "mother", "legal_representative", "family_member", "other"].includes(role);
}
export function isModerator(role: string): boolean {
  return role === "teacher" || role === "admin";
}
export function canPublish(role: string): boolean {
  return role === "student" || isModerator(role);
}
export function canModerate(role: string, ownId: string, authorId: string): boolean {
  return isModerator(role) || ownId === authorId;
}

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Escribe tu nombre completo.").max(100),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.]{3,30}$/, "Usuario: entre 3 y 30 letras, números, puntos o guiones bajos."),
  schoolId: z.string().trim().toUpperCase().max(40).default(""),
  relationWithStudent: relationSchema.optional(),
});
export const signupSchema = profileSchema
  .extend({
    email: z.email("Escribe un correo válido.").max(255),
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(128),
    profileType: profileTypeSchema,
  })
  .superRefine((data, ctx) => {
    if (data.profileType === "student" && data.schoolId.length < 2) {
      ctx.addIssue({ code: "custom", path: ["schoolId"], message: "Escribe tu School ID." });
    }
    if (isGuardian(data.profileType) && !data.relationWithStudent) {
      ctx.addIssue({
        code: "custom",
        path: ["relationWithStudent"],
        message: "Selecciona tu relación con el estudiante.",
      });
    }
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
export function canManageRoles(role: string, status: string, blocked: boolean): boolean {
  return role === "admin" && status === "approved" && !blocked;
}
export function assertAdministrativeApproval(
  actorRole: string,
  targetRoles: string[],
  status: string,
) {
  if (status === "approved" && targetRoles.includes("admin") && actorRole !== "admin")
    throw new Error("Solo un administrador puede aprobar una cuenta administrativa.");
}
export function assertRoleChangeAllowed(
  actor: { role: string; status: string; blocked: boolean },
  actorId: string,
  targetId: string,
) {
  if (!canManageRoles(actor.role, actor.status, actor.blocked))
    throw new Error("Solo administradores aprobados pueden cambiar roles.");
  if (actorId === targetId) throw new Error("No puedes cambiar tu propio rol.");
}
export const roleChangeSchema = idSchema
  .extend({
    expectedRole: profileTypeSchema,
    newRole: profileTypeSchema,
    schoolId: z.string().trim().toUpperCase().max(40).default(""),
    relationWithStudent: relationSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.expectedRole === data.newRole)
      ctx.addIssue({ code: "custom", path: ["newRole"], message: "Selecciona un rol diferente." });
    if (data.newRole === "student" && data.schoolId.length < 2)
      ctx.addIssue({
        code: "custom",
        path: ["schoolId"],
        message: "Escribe un School ID válido para el estudiante.",
      });
    if (isGuardian(data.newRole) && !data.relationWithStudent)
      ctx.addIssue({
        code: "custom",
        path: ["relationWithStudent"],
        message: "Selecciona la relación con el estudiante.",
      });
  });
export const editProfileSchema = profileSchema.extend({ photo: photoSchema.optional() });
export function safeRoleCorrectionError(message: string) {
  const allowed = [
    "Solo administradores aprobados pueden cambiar roles.",
    "No puedes cambiar tu propio rol.",
    "Cuenta no encontrada.",
    "El rol cambió desde que abriste la ventana. Actualiza la lista.",
    "La cuenta debe tener un único rol antes de corregirlo.",
    "Selecciona un rol diferente.",
    "Escribe un School ID válido para el estudiante.",
    "Selecciona la relación con el estudiante.",
  ];
  return allowed.includes(message)
    ? message
    : "No se pudo corregir el rol. Ningún cambio fue guardado.";
}
export function safeError(error: unknown) {
  return error instanceof Error &&
    !/Unauthorized|permission|jwt|fetch|database|SQL/i.test(error.message)
    ? error.message
    : "No se pudo completar la acción. Comprueba tu acceso e inténtalo de nuevo.";
}

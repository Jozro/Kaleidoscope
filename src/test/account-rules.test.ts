import { describe, expect, it, vi } from "vitest";
import {
  profileSchema,
  signupSchema,
  postSchema,
  commentSchema,
  canModerate,
  canPublish,
  isGuardian,
  isModerator,
} from "@/lib/social-schemas";
import {
  requireActive,
  requireAdmin,
  requireCanPublish,
  readFeed,
  uploadPhoto,
  type DBClient,
} from "@/lib/social.server";
import { PROFILE_ROLES, type ProfileRole, type VerificationStatus } from "@/types/social";

function db(
  blocked: boolean,
  role: ProfileRole = "student",
  verificationStatus: VerificationStatus = "approved",
) {
  const responses: Record<string, unknown> = {
    profiles: {
      id: "test",
      full_name: "Estudiante de prueba",
      username: "estudiante",
      school_id: role === "student" ? "NS-001" : "",
      institution: "Institución Educativa Normal Superior Montes de María",
      relation_with_student: isGuardian(role) ? "father" : null,
      avatar_path: null,
    },
    account_status: {
      blocked,
      verification_status: verificationStatus,
      reviewed_by: null,
      reviewed_at: null,
    },
    user_roles: [{ role }],
  };
  return {
    from: (table: string) => {
      const value = { data: responses[table], error: null };
      return { select: () => ({ eq: () => ({ ...value, single: async () => value }) }) };
    },
  } as unknown as DBClient;
}

describe("Reglas de cuentas", () => {
  it("rechaza acciones de una cuenta bloqueada", async () => {
    await expect(requireActive(db(true), "test")).rejects.toThrow("bloqueada");
  });
  it("rechaza todo el contenido privado para una cuenta pendiente", async () => {
    await expect(readFeed(db(false, "student", "pending"), "test", 0)).rejects.toThrow(
      "pendiente de verificación",
    );
  });
  it("rechaza el contenido privado para cuentas rechazadas o suspendidas", async () => {
    await expect(requireActive(db(false, "student", "rejected"), "test")).rejects.toThrow(
      "rechazada",
    );
    await expect(requireActive(db(false, "student", "suspended"), "test")).rejects.toThrow(
      "suspendida",
    );
  });
  it("autoriza administración a docentes y administradores aprobados", async () => {
    expect((await requireAdmin(db(false, "teacher"), "test")).role).toBe("teacher");
    expect((await requireAdmin(db(false, "admin"), "test")).role).toBe("admin");
    await expect(requireAdmin(db(true, "admin"), "test")).rejects.toThrow("bloqueada");
  });
  it("rechaza administración para estudiantes y acudientes", async () => {
    await expect(requireAdmin(db(false, "student"), "test")).rejects.toThrow("permisos");
    await expect(requireAdmin(db(false, "father"), "test")).rejects.toThrow("permisos");
  });
  it("docentes y administradores comparten la categoría funcional de moderación", () => {
    expect(isModerator("teacher")).toBe(true);
    expect(isModerator("admin")).toBe(true);
    expect(isModerator("student")).toBe(false);
    expect(isModerator("mother")).toBe(false);
  });
  it("los acudientes no pueden publicar ni dar Me gusta, pero sí comentar", async () => {
    for (const role of ["father", "mother", "legal_representative", "family_member", "other"]) {
      expect(canPublish(role)).toBe(false);
      await expect(requireCanPublish(db(false, role as ProfileRole), "test")).rejects.toThrow(
        "acudientes",
      );
      await expect(requireActive(db(false, role as ProfileRole), "test")).resolves.toMatchObject({
        permissions: { canComment: true },
      });
    }
  });
  it("estudiantes, docentes y administradores pueden publicar y dar Me gusta", () => {
    expect(canPublish("student")).toBe(true);
    expect(canPublish("teacher")).toBe(true);
    expect(canPublish("admin")).toBe(true);
  });
  it("el registro admite los ocho tipos de perfil con sus campos específicos", () => {
    for (const profileType of PROFILE_ROLES) {
      const result = signupSchema.safeParse({
        fullName: "Persona de prueba",
        username: "persona_prueba",
        email: "persona@ejemplo.com",
        password: "Password123",
        profileType,
        schoolId: profileType === "student" ? "NS-001" : "",
        relationWithStudent: isGuardian(profileType) ? "father" : undefined,
      });
      expect(result.success, profileType).toBe(true);
    }
  });
  it("exige School ID al estudiante y una relación de la lista al acudiente", () => {
    expect(
      signupSchema.safeParse({
        fullName: "Estudiante",
        username: "estudiante",
        email: "e@ejemplo.com",
        password: "Password123",
        profileType: "student",
        schoolId: "",
      }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({
        fullName: "Acudiente",
        username: "acudiente",
        email: "a@ejemplo.com",
        password: "Password123",
        profileType: "father",
        relationWithStudent: "texto libre",
      }).success,
    ).toBe(false);
  });
  it("el perfil no admite roles ni verificación como campos editables", () => {
    const result = profileSchema.parse({
      fullName: "Estudiante",
      username: "alumno",
      schoolId: "NS-001",
      role: "admin",
      verificationStatus: "approved",
    });
    expect(result).not.toHaveProperty("role");
    expect(result).not.toHaveProperty("verificationStatus");
  });
  it("exige los datos individuales del registro", () => {
    expect(
      signupSchema.safeParse({
        email: "a@ejemplo.com",
        password: "Password123",
        profileType: "student",
      }).success,
    ).toBe(false);
  });
  it("normaliza el nombre de usuario y School ID", () => {
    expect(
      profileSchema.parse({
        fullName: " Ana Pérez ",
        username: " ANA.PEREZ ",
        schoolId: " ns-001 ",
      }),
    ).toEqual({ fullName: "Ana Pérez", username: "ana.perez", schoolId: "NS-001" });
  });
  it("solo moderadores o el autor pueden solicitar eliminación", () => {
    expect(canModerate("student", "a", "b")).toBe(false);
    expect(canModerate("student", "a", "a")).toBe(true);
    expect(canModerate("teacher", "a", "b")).toBe(true);
    expect(canModerate("admin", "a", "b")).toBe(true);
    expect(canModerate("father", "a", "b")).toBe(false);
  });
  it("rechaza publicaciones vacías y comentarios excesivos", () => {
    expect(postSchema.safeParse({ content: "  " }).success).toBe(false);
    expect(
      commentSchema.safeParse({
        postId: "00000000-0000-4000-8000-000000000001",
        content: "a".repeat(1001),
      }).success,
    ).toBe(false);
  });
  it("rechaza una imagen falsa aunque declare un MIME permitido", async () => {
    const upload = vi.fn();
    const client = { storage: { from: () => ({ upload }) } } as unknown as DBClient;
    await expect(uploadPhoto(client, "test", "data:image/png;base64,aG9sYQ==")).rejects.toThrow(
      "fotografía",
    );
    expect(upload).not.toHaveBeenCalled();
  });
});

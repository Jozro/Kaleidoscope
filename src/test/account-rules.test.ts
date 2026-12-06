import { describe, expect, it, vi } from "vitest";
import {
  profileSchema,
  signupSchema,
  postSchema,
  commentSchema,
  canModerate,
} from "@/lib/social-schemas";
import {
  requireActive,
  requireAdmin,
  readFeed,
  uploadPhoto,
  type DBClient,
} from "@/lib/social.server";
function db(blocked: boolean, admin: boolean) {
  const responses: Record<string, unknown> = {
    profiles: {
      id: "test",
      full_name: "Estudiante de prueba",
      username: "estudiante",
      school_id: "NS-001",
      avatar_path: null,
    },
    account_status: { blocked },
    user_roles: admin ? [{ role: "ADMIN" }] : [{ role: "STUDENT" }],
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
    await expect(requireActive(db(true, false), "test")).rejects.toThrow("bloqueada");
  });
  it("rechaza administración para estudiantes", async () => {
    await expect(requireAdmin(db(false, false), "test")).rejects.toThrow("permisos");
  });
  it("autoriza administración solo para ADMIN activo", async () => {
    expect((await requireAdmin(db(false, true), "test")).role).toBe("ADMIN");
    await expect(requireAdmin(db(true, true), "test")).rejects.toThrow("bloqueada");
  });
  it("rechaza el feed de moderación para estudiantes", async () => {
    await expect(readFeed(db(false, false), "test", 0, true)).rejects.toThrow("moderación");
  });
  it("el perfil no admite roles ni bloqueo como campos editables", () => {
    const result = profileSchema.parse({
      fullName: "Estudiante",
      username: "alumno",
      schoolId: "NS-001",
      role: "ADMIN",
      blocked: false,
    });
    expect(result).not.toHaveProperty("role");
    expect(result).not.toHaveProperty("blocked");
  });
  it("exige los datos individuales del registro", () => {
    expect(
      signupSchema.safeParse({ email: "a@ejemplo.com", password: "Password123" }).success,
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
  it("solo ADMIN o el autor pueden solicitar eliminación", () => {
    expect(canModerate("STUDENT", "a", "b")).toBe(false);
    expect(canModerate("STUDENT", "a", "a")).toBe(true);
    expect(canModerate("ADMIN", "a", "b")).toBe(true);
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

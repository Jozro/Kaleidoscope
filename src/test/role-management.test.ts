import { describe, expect, it, vi } from "vitest";
import {
  assertAdministrativeApproval,
  canManageRoles,
  isGuardian,
  roleChangeSchema,
} from "@/lib/social-schemas";
import { correctRole } from "@/lib/role-management.server";
import { PROFILE_ROLES, type ProfileRole } from "@/types/social";
import type { DBClient } from "@/lib/social.server";

const actorId = "00000000-0000-4000-8000-000000000001";
const targetId = "00000000-0000-4000-8000-000000000002";
function client(role: ProfileRole = "admin", status = "approved", blocked = false) {
  const rpc = vi.fn().mockResolvedValue({ error: null });
  const from = vi.fn((table: string) => {
    const data =
      table === "profiles"
        ? { full_name: "Administrador", username: "admin", school_id: "", avatar_path: null }
        : table === "user_roles"
          ? [{ role }]
          : { verification_status: status, blocked };
    const response = { data, error: null };
    return { select: () => ({ eq: () => ({ ...response, single: async () => response }) }) };
  });
  return { db: { from, rpc } as unknown as DBClient, rpc, from };
}
const correction = roleChangeSchema.parse({
  id: targetId,
  expectedRole: "student",
  newRole: "father",
  relationWithStudent: "father",
});

describe("Corrección segura de roles", () => {
  it("impide a docentes conceder privilegios al aprobar una solicitud administrativa", () => {
    expect(() => assertAdministrativeApproval("teacher", ["admin"], "approved")).toThrow(
      "Solo un administrador",
    );
    expect(() => assertAdministrativeApproval("admin", ["admin"], "approved")).not.toThrow();
  });
  it("conserva la aprobación de perfiles no administrativos y las demás acciones de moderación", () => {
    for (const role of PROFILE_ROLES.filter((r) => r !== "admin")) {
      expect(() => assertAdministrativeApproval("teacher", [role], "approved")).not.toThrow();
    }
    expect(() => assertAdministrativeApproval("teacher", ["admin"], "rejected")).not.toThrow();
    expect(() => assertAdministrativeApproval("teacher", ["admin"], "suspended")).not.toThrow();
  });
  it.each(PROFILE_ROLES.filter((role) => role !== "admin"))(
    "impide a %s cambiar roles, incluidos administradores",
    async (role) => {
      const { db, rpc } = client(role);
      await expect(correctRole(db, actorId, { ...correction, newRole: "admin" })).rejects.toThrow(
        "Solo administradores",
      );
      expect(rpc).not.toHaveBeenCalled();
    },
  );
  it.each(["pending", "rejected", "suspended"])(
    "impide cambios a un administrador %s",
    async (status) => {
      const { db, rpc } = client("admin", status);
      await expect(correctRole(db, actorId, correction)).rejects.toThrow("Solo administradores");
      expect(rpc).not.toHaveBeenCalled();
    },
  );
  it("impide cambios a un administrador bloqueado", async () => {
    const { db, rpc } = client("admin", "approved", true);
    await expect(correctRole(db, actorId, correction)).rejects.toThrow("Solo administradores");
    expect(rpc).not.toHaveBeenCalled();
  });
  it("impide cambiar el propio rol aunque el administrador esté aprobado", async () => {
    const { db, rpc } = client();
    await expect(correctRole(db, actorId, { ...correction, id: actorId })).rejects.toThrow(
      "propio rol",
    );
    expect(rpc).not.toHaveBeenCalled();
  });
  it("envía la corrección y auditoría a una única operación sin modificar el estado ni el contenido", async () => {
    const { db, rpc, from } = client();
    await expect(correctRole(db, actorId, correction)).resolves.toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledExactlyOnceWith("correct_user_role", {
      _target: targetId,
      _expected_role: "student",
      _new_role: "father",
      _relation: "father",
    });
    expect(from.mock.calls.map(([table]) => table)).toEqual([
      "profiles",
      "account_status",
      "user_roles",
    ]);
  });
  it("no anuncia éxito cuando hay una corrección simultánea", async () => {
    const { db, rpc } = client();
    rpc.mockResolvedValue({
      error: { message: "El rol cambió desde que abriste la ventana. Actualiza la lista." },
    });
    await expect(correctRole(db, actorId, correction)).rejects.toThrow("El rol cambió");
  });
  it.each(PROFILE_ROLES)("admite asignar %s con los datos correspondientes", (newRole) => {
    expect(
      roleChangeSchema.safeParse({
        id: targetId,
        expectedRole: newRole === "student" ? "father" : "student",
        newRole,
        schoolId: "ST-002",
        ...(isGuardian(newRole) ? { relationWithStudent: "father" } : {}),
      }).success,
    ).toBe(true);
  });
  it("exige School ID al convertir un acudiente en estudiante", () => {
    expect(
      roleChangeSchema.safeParse({
        id: targetId,
        expectedRole: "father",
        newRole: "student",
        schoolId: "",
      }).success,
    ).toBe(false);
  });
  it("exige una relación válida al convertir un estudiante en acudiente", () => {
    expect(
      roleChangeSchema.safeParse({ id: targetId, expectedRole: "student", newRole: "mother" })
        .success,
    ).toBe(false);
    expect(
      roleChangeSchema.safeParse({
        id: targetId,
        expectedRole: "student",
        newRole: "mother",
        relationWithStudent: "texto libre",
      }).success,
    ).toBe(false);
  });
  it("rechaza roles desconocidos y cambios sin modificación", () => {
    expect(roleChangeSchema.safeParse({ ...correction, newRole: "superadmin" }).success).toBe(
      false,
    );
    expect(roleChangeSchema.safeParse({ ...correction, newRole: "student" }).success).toBe(false);
  });
  it("seleccionar administrador en el registro no permite administrar estando pendiente", () => {
    expect(canManageRoles("admin", "pending", false)).toBe(false);
  });
});

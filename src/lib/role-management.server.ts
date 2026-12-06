import type { z } from "zod";
import { account, type DBClient } from "./social.server";
import {
  assertRoleChangeAllowed,
  roleChangeSchema,
  safeRoleCorrectionError,
} from "./social-schemas";

export async function correctRole(
  db: DBClient,
  actorId: string,
  input: z.infer<typeof roleChangeSchema>,
) {
  const actor = await account(db, actorId);
  assertRoleChangeAllowed(actor, actorId, input.id);
  const { error } = await db.rpc("correct_user_role", {
    _target: input.id,
    _expected_role: input.expectedRole,
    _new_role: input.newRole,
    ...(input.newRole === "student" ? { _school_id: input.schoolId } : {}),
    ...(input.relationWithStudent ? { _relation: input.relationWithStudent } : {}),
  });
  if (error) throw new Error(safeRoleCorrectionError(error.message));
  return { ok: true };
}

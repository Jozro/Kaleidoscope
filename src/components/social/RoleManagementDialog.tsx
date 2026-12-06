import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { changeUserRole, getRoleHistory, getUsers } from "@/lib/social.functions";
import {
  isGuardian,
  profileLabels,
  relationLabels,
  roleChangeSchema,
  safeError,
  statusLabels,
} from "@/lib/social-schemas";
import { PROFILE_ROLES, type ProfileRole } from "@/types/social";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmAction } from "./ConfirmAction";

type User = Awaited<ReturnType<typeof getUsers>>["users"][number];
export function RoleManagementDialog({
  user,
  actorId,
  onClose,
}: {
  user: User;
  actorId: string;
  onClose: () => void;
}) {
  const [newRole, setNewRole] = useState<ProfileRole>(user.role);
  const [schoolId, setSchoolId] = useState(user.schoolId);
  const [relation, setRelation] = useState(user.relationWithStudent ?? "");
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const save = useServerFn(changeUserRole);
  const readHistory = useServerFn(getRoleHistory);
  const qc = useQueryClient();
  const history = useQuery({
    queryKey: ["role-history", actorId, user.id],
    queryFn: () => readHistory({ data: { id: user.id } }),
  });
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      setConfirm(false);
      await Promise.all(
        ["users", "verifications", "account", "feed", "role-history"].map((key) =>
          qc.invalidateQueries({ queryKey: [key] }),
        ),
      );
      toast.success("Rol actualizado. El cambio quedó registrado.");
      onClose();
    },
    onError: (e) => {
      setConfirm(false);
      setError(safeError(e));
    },
  });
  function input() {
    return roleChangeSchema.safeParse({
      id: user.id,
      expectedRole: user.role,
      newRole,
      schoolId,
      ...(isGuardian(newRole) && relation ? { relationWithStudent: relation } : {}),
    });
  }
  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) onClose();
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Gestionar rol de {user.fullName}</DialogTitle>
            <DialogDescription>
              Rol actual: {profileLabels[user.role]}. Cuenta{" "}
              {statusLabels[user.status].toLowerCase()}
              {user.blocked ? " y bloqueada" : ""}. Cambiar el rol no aprueba ni desbloquea la
              cuenta.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = input();
              if (!parsed.success) {
                setError(parsed.error.issues[0]?.message ?? "Revisa los datos.");
                return;
              }
              setError("");
              setConfirm(true);
            }}
          >
            <div className="space-y-2">
              <label htmlFor="new-role" className="text-sm font-medium">
                Nuevo rol
              </label>
              <select
                id="new-role"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as ProfileRole)}
              >
                {PROFILE_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {profileLabels[role]}
                  </option>
                ))}
              </select>
            </div>
            {newRole === "student" && (
              <div className="space-y-2">
                <label htmlFor="role-school-id" className="text-sm font-medium">
                  School ID del estudiante
                </label>
                <Input
                  id="role-school-id"
                  value={schoolId}
                  maxLength={40}
                  onChange={(e) => setSchoolId(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Confirma el identificador antes de asignar el rol de estudiante.
                </p>
              </div>
            )}
            {isGuardian(newRole) && (
              <div className="space-y-2">
                <label htmlFor="role-relation" className="text-sm font-medium">
                  Relación con el estudiante
                </label>
                <select
                  id="role-relation"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={relation}
                  onChange={(e) => setRelation(e.target.value)}
                >
                  <option value="">Selecciona una relación</option>
                  {Object.entries(relationLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {newRole === "admin" && user.role !== "admin" && (
              <p className="rounded-md bg-muted p-3 text-sm">
                Este rol permite gestionar usuarios y conceder roles. Solo tendrá acceso si la
                cuenta está aprobada y no bloqueada.
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Se conservan sus publicaciones, comentarios, fotos y datos personales.
            </p>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={newRole === user.role || mutation.isPending}>
              Revisar cambio
            </Button>
          </form>
          <section aria-label="Historial de roles" className="border-t border-border pt-4">
            <h3 className="text-sm font-semibold">Historial de roles</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Hasta los 50 cambios más recientes.
            </p>
            {history.isPending ? (
              <p className="mt-3 text-sm">Cargando historial…</p>
            ) : history.isError ? (
              <p role="alert" className="mt-3 text-sm text-destructive">
                No se pudo cargar el historial.
              </p>
            ) : history.data.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Todavía no hay cambios de rol registrados.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {history.data.map((item) => (
                  <li key={item.id} className="text-sm">
                    <p>
                      {profileLabels[item.previous_role]} → {profileLabels[item.new_role]}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.actor?.full_name ?? "Administrador"} ·{" "}
                      {new Date(item.changed_at).toLocaleString("es-CO")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </DialogContent>
      </Dialog>
      <ConfirmAction
        open={confirm}
        onClose={() => setConfirm(false)}
        busy={mutation.isPending}
        title={`¿Cambiar el rol de ${user.fullName}?`}
        description={`Rol actual: ${profileLabels[user.role]}. Nuevo rol: ${profileLabels[newRole]}. Los permisos se actualizarán inmediatamente; la aprobación y el bloqueo no cambiarán. Se registrará quién realizó esta corrección y cuándo.`}
        onConfirm={() => {
          const parsed = input();
          if (parsed.success) mutation.mutate({ data: parsed.data });
        }}
      />
    </>
  );
}

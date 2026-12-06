import { useState, type FormEvent } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { getAccount, getUsers, blockUser } from "@/lib/social.functions";
import { profileLabels, safeError, statusLabels } from "@/lib/social-schemas";
import { pageHead } from "@/lib/page-head";
import { InstitutionHeader } from "@/components/social/InstitutionHeader";
import { ConfirmAction } from "@/components/social/ConfirmAction";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RoleManagementDialog } from "@/components/social/RoleManagementDialog";
export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (s: Record<string, unknown>) => ({
    q: typeof s["q"] === "string" ? s["q"] : "",
    page: typeof s["page"] === "number" ? s["page"] : 1,
  }),
  loaderDeps: ({ search }) => ({
    search: search.q.slice(0, 100),
    offset: (Math.max(1, Math.min(5001, Math.floor(search.page) || 1)) - 1) * 20,
  }),
  beforeLoad: async () => {
    const a = await getAccount();
    if (!a.permissions.canModerate || a.blocked || a.status !== "approved")
      throw redirect({ to: "/feed" });
  },
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ["users", context.userId, deps.search, deps.offset],
      queryFn: () => getUsers({ data: deps }),
    });
  },
  head: () => pageHead("Administración"),
  component: Admin,
  errorComponent: () => (
    <div className="p-8">No se pudo abrir la administración. Comprueba tus permisos.</div>
  ),
  notFoundComponent: () => <p className="p-8">Página no encontrada.</p>,
});
function Admin() {
  const { userId } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const offset = (Math.max(1, Math.min(5001, Math.floor(search.page) || 1)) - 1) * 20;
  const read = useServerFn(getUsers);
  const block = useServerFn(blockUser);
  const qc = useQueryClient();
  const { data } = useSuspenseQuery({
    queryKey: ["users", userId, search.q.slice(0, 100), offset],
    queryFn: () => read({ data: { search: search.q.slice(0, 100), offset } }),
  });
  const [target, setTarget] = useState<{ id: string; blocked: boolean; name: string } | null>(null);
  const [roleTarget, setRoleTarget] = useState<
    Awaited<ReturnType<typeof getUsers>>["users"][number] | null
  >(null);
  const m = useMutation({
    mutationFn: block,
    onSuccess: async () => {
      setTarget(null);
      await qc.invalidateQueries();
      toast.success("Estado de la cuenta actualizado");
    },
    onError: (e) => toast.error(safeError(e)),
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") ?? "").slice(0, 100);
    void navigate({ search: { q, page: 1 } });
  }
  return (
    <div className="min-h-screen bg-background">
      <InstitutionHeader>
        <Link to="/feed" className="shrink-0 text-xs text-primary">
          Volver al feed
        </Link>
      </InstitutionHeader>
      <main className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold">Administración</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Usuarios registrados y moderación de la comunidad.
            </p>
          </div>
          <Link
            to="/moderation"
            className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium"
          >
            Moderar publicaciones
          </Link>
        </div>
        <nav aria-label="Secciones administrativas" className="flex gap-2 border-b border-border">
          <span className="border-b-2 border-primary px-3 py-2 text-sm font-medium text-primary">
            Usuarios
          </span>
          <Link
            to="/verification"
            search={{ status: "pending", profileType: "all", page: 1 }}
            className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Verificación de perfiles
          </Link>
        </nav>
        <section className="surface-card p-5">
          <form onSubmit={submit} className="flex gap-2">
            <label htmlFor="user-search" className="sr-only">
              Buscar por nombre o School ID
            </label>
            <Input
              id="user-search"
              name="q"
              defaultValue={search.q}
              placeholder="Buscar por nombre o School ID"
              maxLength={100}
            />
            <Button>Buscar</Button>
          </form>
          <p className="mt-4 text-xs text-muted-foreground">{data.count} usuarios encontrados</p>
          <ul className="mt-3 divide-y divide-border">
            {data.users.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium">{u.fullName}</h3>
                  <p className="text-xs text-muted-foreground">
                    @{u.username}
                    {u.role === "student" && u.schoolId ? ` · ${u.schoolId}` : ""}
                  </p>
                </div>
                <span className="rounded-md bg-muted px-2 py-1 text-xs">
                  {profileLabels[u.role]}
                </span>
                <span className="text-xs text-muted-foreground">{statusLabels[u.status]}</span>
                {u.blocked && <span className="text-xs text-destructive">Bloqueada</span>}
                {data.canChangeRoles && u.id !== userId && (
                  <Button variant="outline" size="sm" onClick={() => setRoleTarget(u)}>
                    Gestionar rol
                  </Button>
                )}
                {u.id !== userId && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setTarget({ id: u.id, blocked: !u.blocked, name: u.fullName })}
                  >
                    {u.blocked ? "Desbloquear" : "Bloquear"}
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {data.users.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No hay usuarios que coincidan.
            </p>
          )}
          <div className="mt-4 flex justify-between">
            <Button
              variant="secondary"
              disabled={offset === 0}
              onClick={() =>
                void navigate({ search: { q: search.q, page: Math.max(1, search.page - 1) } })
              }
            >
              Anterior
            </Button>
            <Button
              variant="secondary"
              disabled={offset + 20 >= data.count}
              onClick={() => void navigate({ search: { q: search.q, page: search.page + 1 } })}
            >
              Siguiente
            </Button>
          </div>
        </section>
      </main>
      {roleTarget && (
        <RoleManagementDialog
          user={roleTarget}
          actorId={userId}
          onClose={() => setRoleTarget(null)}
        />
      )}
      <ConfirmAction
        open={!!target}
        onClose={() => setTarget(null)}
        onConfirm={() => {
          if (target) m.mutate({ data: { id: target.id, blocked: target.blocked } });
        }}
        title={`${target?.blocked ? "¿Bloquear" : "¿Desbloquear"} a ${target?.name ?? "este usuario"}?`}
        description={
          target?.blocked
            ? "No podrá acceder ni realizar acciones. Sus publicaciones y comentarios quedarán ocultos sin eliminar sus datos."
            : "Podrá volver a acceder si su cuenta también está aprobada."
        }
        busy={m.isPending}
      />
    </div>
  );
}

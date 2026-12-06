import { useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmAction } from "@/components/social/ConfirmAction";
import { InstitutionHeader } from "@/components/social/InstitutionHeader";
import { getAccount, getVerifications, reviewAccount } from "@/lib/social.functions";
import {
  profileLabels,
  relationLabels,
  safeError,
  statusLabels,
} from "@/lib/social-schemas";
import { pageHead } from "@/lib/page-head";
import { getInitials } from "@/data/mockSocialData";
import { usePrivateImage } from "@/hooks/use-private-image";
import { PROFILE_ROLES, type ProfileRole, type VerificationStatus } from "@/types/social";

type StatusFilter = VerificationStatus | "all";
type TypeFilter = ProfileRole | "guardians" | "all";
type RequestData = Awaited<ReturnType<typeof getVerifications>>["requests"][number];
type ReviewStatus = "approved" | "rejected" | "suspended";

const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground sm:w-auto";

export const Route = createFileRoute("/_authenticated/verification")({
  validateSearch: (s: Record<string, unknown>): {
    status: StatusFilter;
    profileType: TypeFilter;
    page: number;
  } => ({
    status: ["pending", "approved", "rejected", "suspended", "all"].includes(String(s["status"]))
      ? (s["status"] as StatusFilter)
      : "pending",
    profileType: [...PROFILE_ROLES, "guardians", "all"].includes(String(s["profileType"]))
      ? (s["profileType"] as TypeFilter)
      : "all",
    page: typeof s["page"] === "number" ? s["page"] : 1,
  }),
  loaderDeps: ({ search }) => ({
    status: search.status,
    profileType: search.profileType,
    offset: (Math.max(1, Math.min(5001, Math.floor(search.page) || 1)) - 1) * 20,
  }),
  beforeLoad: async () => {
    const a = await getAccount();
    if (!a.permissions.canModerate || a.blocked || a.status !== "approved")
      throw redirect({ to: "/feed" });
  },
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ["verifications", context.userId, deps.status, deps.profileType, deps.offset],
      queryFn: () => getVerifications({ data: deps }),
    });
  },
  head: () => pageHead("Verificación de perfiles"),
  component: Verification,
  errorComponent: () => (
    <div className="p-8">No se pudo abrir la verificación. Comprueba tus permisos.</div>
  ),
  notFoundComponent: () => <p className="p-8">Página no encontrada.</p>,
});

function Verification() {
  const { userId } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const offset = (Math.max(1, Math.min(5001, Math.floor(search.page) || 1)) - 1) * 20;
  const read = useServerFn(getVerifications);
  const review = useServerFn(reviewAccount);
  const qc = useQueryClient();
  const { data } = useSuspenseQuery({
    queryKey: ["verifications", userId, search.status, search.profileType, offset],
    queryFn: () =>
      read({
        data: { status: search.status, profileType: search.profileType, offset },
      }),
  });
  const [selected, setSelected] = useState<RequestData | null>(null);
  const [target, setTarget] = useState<{
    id: string;
    status: ReviewStatus;
    name: string;
  } | null>(null);
  const mutation = useMutation({
    mutationFn: review,
    onSuccess: async () => {
      setTarget(null);
      setSelected(null);
      await qc.invalidateQueries();
      toast.success("Verificación actualizada");
    },
    onError: (error) => toast.error(safeError(error)),
  });
  function changeFilters(next: Partial<{ status: StatusFilter; profileType: TypeFilter }>) {
    void navigate({
      search: {
        status: next.status ?? search.status,
        profileType: next.profileType ?? search.profileType,
        page: 1,
      },
    });
  }
  return (
    <div className="min-h-screen bg-background">
      <InstitutionHeader>
        <Link to="/feed" className="shrink-0 text-xs text-primary">
          Volver al feed
        </Link>
      </InstitutionHeader>
      <main className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6">
        <div>
          <h2 className="text-2xl font-semibold">Administración</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Revisa las solicitudes y el estado de acceso de la comunidad.
          </p>
        </div>
        <nav aria-label="Secciones administrativas" className="flex gap-2 border-b border-border">
          <Link
            to="/admin"
            search={{ q: "", page: 1 }}
            className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Usuarios
          </Link>
          <span className="border-b-2 border-primary px-3 py-2 text-sm font-medium text-primary">
            Verificación de perfiles
          </span>
        </nav>
        <section className="surface-card p-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="text-sm font-medium">
              <span className="mb-1.5 block">Estado</span>
              <select
                aria-label="Filtrar por estado"
                className={selectClass}
                value={search.status}
                onChange={(e) => changeFilters({ status: e.target.value as StatusFilter })}
              >
                <option value="pending">Pendientes</option>
                <option value="approved">Aprobadas</option>
                <option value="rejected">Rechazadas</option>
                <option value="suspended">Suspendidas</option>
                <option value="all">Todos los estados</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              <span className="mb-1.5 block">Tipo de perfil</span>
              <select
                aria-label="Filtrar por tipo de perfil"
                className={selectClass}
                value={search.profileType}
                onChange={(e) => changeFilters({ profileType: e.target.value as TypeFilter })}
              >
                <option value="all">Todos los perfiles</option>
                <option value="guardians">Todos los acudientes</option>
                {PROFILE_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {profileLabels[role]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-5 text-xs text-muted-foreground">
            {data.count} solicitudes encontradas
          </p>
          <ul className="mt-3 divide-y divide-border">
            {data.requests.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                onReview={() => setSelected(request)}
              />
            ))}
          </ul>
          {data.requests.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No hay solicitudes con estos filtros.
            </p>
          )}
          <div className="mt-4 flex justify-between">
            <Button
              variant="secondary"
              disabled={offset === 0}
              onClick={() =>
                void navigate({
                  search: { ...search, page: Math.max(1, search.page - 1) },
                })
              }
            >
              Anterior
            </Button>
            <Button
              variant="secondary"
              disabled={offset + 20 >= data.count}
              onClick={() => void navigate({ search: { ...search, page: search.page + 1 } })}
            >
              Siguiente
            </Button>
          </div>
        </section>
      </main>
      {selected && (
        <ReviewDialog
          request={selected}
          isSelf={selected.id === userId}
          onClose={() => setSelected(null)}
          onAction={(status) =>
            setTarget({ id: selected.id, status, name: selected.fullName })
          }
        />
      )}
      <ConfirmAction
        open={!!target}
        onClose={() => setTarget(null)}
        onConfirm={() => {
          if (target) mutation.mutate({ data: { id: target.id, status: target.status } });
        }}
        title={
          target?.status === "approved"
            ? `¿Aprobar a ${target.name}?`
            : target?.status === "rejected"
              ? `¿Rechazar a ${target.name}?`
              : `¿Suspender a ${target?.name ?? "este usuario"}?`
        }
        description={
          target?.status === "approved"
            ? "La cuenta quedará verificada y tendrá solamente los permisos de su tipo de perfil."
            : target?.status === "rejected"
              ? "La solicitud quedará rechazada y la cuenta no podrá acceder al contenido privado."
              : "La cuenta perderá el acceso hasta que sea aprobada nuevamente."
        }
        busy={mutation.isPending}
      />
    </div>
  );
}

function RequestRow({ request, onReview }: { request: RequestData; onReview: () => void }) {
  const avatarUrl = usePrivateImage(request.avatarUrl);
  return (
    <li className="flex flex-wrap items-center gap-3 py-4">
      <Avatar className="h-11 w-11">
        <AvatarImage src={avatarUrl} alt={request.fullName} className="object-cover" />
        <AvatarFallback>{getInitials(request.fullName)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <h3 className="font-medium">{request.fullName}</h3>
        <p className="text-xs text-muted-foreground">
          @{request.username} · {profileLabels[request.role]}
          {request.role === "student" && request.schoolId ? ` · ${request.schoolId}` : ""}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Registro: {new Date(request.createdAt).toLocaleString("es-CO")}
        </p>
      </div>
      <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
        {statusLabels[request.status]}
      </span>
      <Button variant="outline" size="sm" onClick={onReview}>
        Revisar perfil
      </Button>
    </li>
  );
}

function ReviewDialog({
  request,
  isSelf,
  onClose,
  onAction,
}: {
  request: RequestData;
  isSelf: boolean;
  onClose: () => void;
  onAction: (status: ReviewStatus) => void;
}) {
  const avatarUrl = usePrivateImage(request.avatarUrl);
  const relation = request.relationWithStudent as keyof typeof relationLabels | null;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="items-center text-center sm:items-center sm:text-center">
          <Avatar className="h-20 w-20">
            <AvatarImage src={avatarUrl} alt={request.fullName} className="object-cover" />
            <AvatarFallback>{getInitials(request.fullName)}</AvatarFallback>
          </Avatar>
          <DialogTitle>{request.fullName}</DialogTitle>
          <DialogDescription>
            {profileLabels[request.role]} · {statusLabels[request.status]}
          </DialogDescription>
        </DialogHeader>
        <dl className="divide-y divide-border rounded-lg border border-border bg-muted/40 text-sm">
          <Detail label="Nombre de usuario" value={`@${request.username}`} />
          <Detail label="Tipo de perfil" value={profileLabels[request.role]} />
          {request.role === "student" && request.schoolId && (
            <Detail label="School ID" value={request.schoolId} />
          )}
          {relation && <Detail label="Relación" value={relationLabels[relation]} />}
          <Detail label="Institución educativa" value={request.institution} />
          <Detail
            label="Fecha de registro"
            value={new Date(request.createdAt).toLocaleString("es-CO")}
          />
          {request.reviewedAt && (
            <Detail
              label="Última revisión"
              value={new Date(request.reviewedAt).toLocaleString("es-CO")}
            />
          )}
        </dl>
        <DialogFooter className="flex-wrap gap-2 sm:justify-end">
          {isSelf && (
            <p className="text-center text-xs text-muted-foreground">
              No puedes cambiar el estado de tu propia cuenta.
            </p>
          )}
          {!isSelf && request.status !== "approved" && (
            <Button onClick={() => onAction("approved")}>Aprobar cuenta</Button>
          )}
          {!isSelf && request.status !== "rejected" && (
            <Button variant="outline" onClick={() => onAction("rejected")}>
              Rechazar
            </Button>
          )}
          {!isSelf && request.status !== "suspended" && (
            <Button variant="destructive" onClick={() => onAction("suspended")}>
              Suspender
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

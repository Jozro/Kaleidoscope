import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getAccount } from "@/lib/social.functions";
import { InstitutionHeader } from "@/components/social/InstitutionHeader";
import { Button } from "@/components/ui/button";
import { profileLabels, statusLabels } from "@/lib/social-schemas";
import { pageHead } from "@/lib/page-head";
import { appName } from "@/lib/app-brand";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  head: () => pageHead("Acceso"),
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { userId: data.user.id };
  },
  loader: async ({ context }) => {
    const a = await getAccount();
    context.queryClient.setQueryData(["account", context.userId], a);
    return a;
  },
  component: AccessLayout,
  errorComponent: () => (
    <div className="mx-auto max-w-md p-8">
      <p>No se pudo consultar tu acceso.</p>
      <a className="mt-4 block text-primary" href="/auth">
        Volver al acceso
      </a>
    </div>
  ),
  notFoundComponent: () => <p className="p-8">Página no encontrada.</p>,
});
function AccessLayout() {
  const a = Route.useLoaderData();
  if (a.status === "approved" && !a.blocked) return <Outlet />;
  const message = a.blocked
    ? `Tu cuenta está bloqueada. Contacta con la administración de ${appName} para revisar tu acceso.`
    : a.status === "pending"
      ? `Tu cuenta está pendiente de verificación. Un administrador de ${appName} debe revisar y aprobar tu perfil antes de que puedas acceder al contenido de la comunidad`
      : a.status === "rejected"
        ? `Tu solicitud de acceso fue rechazada. Contacta con la administración de ${appName} si necesitas revisarla.`
        : `Tu cuenta está suspendida. Contacta con la administración de ${appName} para revisar tu acceso.`;
  return (
    <div className="min-h-screen bg-background">
      <InstitutionHeader />
      <main className="mx-auto max-w-md px-4 py-12">
        <section className="surface-card p-6 text-center sm:p-8">
          <p className="text-xs font-medium text-primary">{profileLabels[a.role]}</p>
          <h1 className="mt-2 text-2xl font-semibold">{statusLabels[a.status]}</h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{message}</p>
          <p className="mt-4 text-sm font-medium">{a.student.fullName}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-6"
            onClick={() => void supabase.auth.signOut()}
          >
            Cerrar sesión
          </Button>
        </section>
      </main>
    </div>
  );
}

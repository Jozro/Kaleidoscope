import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getAccount } from "@/lib/social.functions";
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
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
  return a.blocked ? (
    <div className="mx-auto max-w-md p-8">
      <h1 className="text-xl font-semibold">Tu cuenta está bloqueada</h1>
      <p className="mt-3 text-sm">Contacta con la institución para revisar tu acceso.</p>
      <button className="mt-4 text-primary" onClick={() => void supabase.auth.signOut()}>
        Cerrar sesión
      </button>
    </div>
  ) : (
    <Outlet />
  );
}

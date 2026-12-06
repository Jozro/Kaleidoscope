import { createFileRoute, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getAccount, getFeed } from "@/lib/social.functions";
import { FeedView } from "@/components/social/FeedView";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/_authenticated/moderation")({
  validateSearch: (s: Record<string, unknown>): { page?: number } =>
    typeof s["page"] === "number" ? { page: s["page"] } : {},
  loaderDeps: ({ search }) => ({
    offset: (Math.max(1, Math.min(5001, Math.floor(search.page ?? 1) || 1)) - 1) * 20,
  }),
  beforeLoad: async () => {
    const a = await getAccount();
    if (!a.permissions.canModerate || a.blocked || a.status !== "approved")
      throw redirect({ to: "/feed" });
  },
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ["feed", context.userId, deps.offset, true],
      queryFn: () => getFeed({ data: { offset: deps.offset, moderation: true } }),
    });
  },
  head: () => pageHead("Moderación de contenido"),
  component: Moderation,
  errorComponent: () => (
    <div className="p-8">No se pudo abrir la moderación. Comprueba tus permisos.</div>
  ),
  notFoundComponent: () => <p className="p-8">Página no encontrada.</p>,
});
function Moderation() {
  const { userId } = Route.useRouteContext();
  const { data: a } = useSuspenseQuery({
    queryKey: ["account", userId],
    queryFn: () => getAccount(),
  });
  return <FeedView account={a} moderation />;
}

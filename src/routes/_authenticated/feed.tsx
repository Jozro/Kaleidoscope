import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getAccount, getFeed } from "@/lib/social.functions";
import { FeedView } from "@/components/social/FeedView";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/_authenticated/feed")({
  validateSearch: (s: Record<string, unknown>): { page?: number } =>
    typeof s["page"] === "number" ? { page: s["page"] } : {},
  loaderDeps: ({ search }) => ({
    offset: (Math.max(1, Math.min(5001, Math.floor(search.page ?? 1) || 1)) - 1) * 20,
  }),
  head: () => pageHead("Feed estudiantil"),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(
        queryOptions({
          queryKey: ["feed", context.userId, deps.offset, false],
          queryFn: () => getFeed({ data: { offset: deps.offset } }),
        }),
      ),
      context.queryClient.ensureQueryData(
        queryOptions({ queryKey: ["account", context.userId], queryFn: () => getAccount() }),
      ),
    ]);
  },
  component: Feed,
  errorComponent: () => (
    <div className="p-8">
      No se pudieron cargar las publicaciones. Vuelve a iniciar sesión o recarga la página.
    </div>
  ),
  notFoundComponent: () => <p className="p-8">Página no encontrada.</p>,
});
function Feed() {
  const { userId } = Route.useRouteContext();
  const { data: a } = useSuspenseQuery({
    queryKey: ["account", userId],
    queryFn: () => getAccount(),
  });
  return <FeedView account={a} />;
}

import { useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { PostCard } from "./PostCard";
import { PostComposer } from "./PostComposer";
import { ProfileModal } from "./ProfileModal";
import { ProfileSidebarCard } from "./ProfileSidebarCard";
import { ProfileEditor } from "./ProfileEditor";
import { ConfirmAction } from "./ConfirmAction";
import { InstitutionHeader } from "./InstitutionHeader";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  getAccount,
  getFeed,
  publishPost,
  addComment,
  setLike,
  deleteContent,
} from "@/lib/social.functions";
import { safeError } from "@/lib/social-schemas";
type Account = Awaited<ReturnType<typeof getAccount>>;
type Target = { id: string; kind: "post" | "comment" | "photo" };
export function FeedView({
  account,
  moderation = false,
}: {
  account: Account;
  moderation?: boolean;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const search = useSearch({ strict: false });
  const offset = (Math.max(1, Math.min(5001, Math.floor(search.page ?? 1) || 1)) - 1) * 20;
  const qc = useQueryClient();
  const navigate = useNavigate();
  function setOffset(n: number) {
    void navigate({
      to: moderation ? "/moderation" : "/feed",
      search: { page: Math.floor(n / 20) + 1 },
    });
  }
  const read = useServerFn(getFeed);
  const publish = useServerFn(publishPost);
  const comment = useServerFn(addComment);
  const like = useServerFn(setLike);
  const remove = useServerFn(deleteContent);
  const { data: posts } = useSuspenseQuery({
    queryKey: ["feed", account.student.id, offset, moderation],
    queryFn: () => read({ data: { offset, moderation } }),
  });
  async function refresh() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["feed"] }),
      qc.invalidateQueries({ queryKey: ["users"] }),
      qc.invalidateQueries({ queryKey: ["verifications"] }),
    ]);
  }
  const publication = useMutation({
    mutationFn: publish,
    onSuccess: async () => {
      setOffset(0);
      await refresh();
    },
    onError: (e) => toast.error(safeError(e)),
  });
  const commenting = useMutation({
    mutationFn: comment,
    onSuccess: refresh,
    onError: (e) => toast.error(safeError(e)),
  });
  const liking = useMutation({
    mutationFn: like,
    onSuccess: refresh,
    onError: (e) => toast.error(safeError(e)),
  });
  const deleting = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      setTarget(null);
      await refresh();
      toast.success("Contenido eliminado");
    },
    onError: (e) => toast.error(safeError(e)),
  });
  async function logout() {
    await qc.cancelQueries();
    qc.clear();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("No se pudo cerrar sesión. Inténtalo de nuevo.");
      return;
    }
    await navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="min-h-screen bg-background">
      <InstitutionHeader>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0 text-xs"
          onClick={() => void logout()}
        >
          Cerrar sesión
        </Button>
      </InstitutionHeader>
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          <div className="w-full lg:sticky lg:top-22 lg:w-64 lg:shrink-0">
            <ProfileSidebarCard
              student={account.student}
              onOpenProfile={() => setProfileOpen(true)}
            />
            {account.permissions.canModerate && (
              <Link
                to={moderation ? "/feed" : "/admin"}
                search={{ q: "", page: 1 }}
                className="mt-3 block rounded-lg px-3 py-2 text-sm font-medium text-primary"
              >
                {moderation ? "Volver al feed" : "Administración"}
              </Link>
            )}
          </div>
          <main className="min-w-0 flex-1 space-y-5 lg:max-w-2xl">
            {moderation ? (
              <div className="surface-card p-5">
                <h2 className="font-semibold">Moderación de contenido</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Incluye contenido de cuentas no aprobadas o bloqueadas, visible solo para
                  docentes y administradores.
                </p>
                <Link
                  to="/admin"
                  search={{ q: "", page: 1 }}
                  className="mt-3 block text-sm text-primary"
                >
                  Gestionar usuarios
                </Link>
              </div>
            ) : account.permissions.canPublish ? (
              <PostComposer
                student={account.student}
                onPublish={async (content, imageUrl) => {
                  await publication.mutateAsync({
                    data: { content, ...(imageUrl ? { photo: imageUrl } : {}) },
                  });
                }}
              />
            ) : (
              <div className="surface-card p-5">
                <h2 className="font-semibold">Participación de acudientes</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Puedes consultar las publicaciones y participar en los comentarios.
                </p>
              </div>
            )}
            <section aria-label="Feed de publicaciones" className="space-y-4">
              {posts.length === 0 && (
                <div className="surface-card p-6 text-center">
                  <p className="font-medium">
                    {offset ? "No hay más publicaciones" : "Todavía no hay publicaciones"}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Comparte la primera idea con tu comunidad.
                  </p>
                </div>
              )}
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUserId={account.student.id}
                  role={account.role}
                  canLike={account.permissions.canLike}
                  onDelete={(id, kind) => setTarget({ id, kind })}
                  onToggleLike={(id) => {
                    if (account.permissions.canLike && !liking.isPending)
                      liking.mutate({ data: { id, liked: !post.likedByCurrentUser } });
                  }}
                  onAddComment={async (postId, content) => {
                    await commenting.mutateAsync({ data: { postId, content } });
                  }}
                />
              ))}
            </section>
            {(offset > 0 || posts.length === 20) && (
              <div className="flex justify-between">
                <Button
                  variant="secondary"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - 20))}
                >
                  Más recientes
                </Button>
                <Button
                  variant="secondary"
                  disabled={posts.length < 20}
                  onClick={() => setOffset(offset + 20)}
                >
                  Más antiguas
                </Button>
              </div>
            )}
          </main>
        </div>
      </div>
      <ProfileModal
        student={account.student}
        open={profileOpen}
        onOpenChange={setProfileOpen}
        onEdit={() => {
          setProfileOpen(false);
          setEditOpen(true);
        }}
      />
      {editOpen && (
        <ProfileEditor
          student={account.student}
          open={editOpen}
          onClose={() => setEditOpen(false)}
        />
      )}
      <ConfirmAction
        open={!!target}
        onClose={() => setTarget(null)}
        onConfirm={() => {
          if (target) deleting.mutate({ data: target });
        }}
        title="¿Eliminar este contenido?"
        description={
          target?.kind === "photo"
            ? "Se quitará la fotografía. Si es una publicación sin texto, se eliminará también la publicación."
            : "Esta acción no se puede deshacer."
        }
        busy={deleting.isPending}
      />
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useContext, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InstitutionHeader } from "@/components/social/InstitutionHeader";
import { RecoveryContext } from "@/lib/recovery-context";
import {
  classifyLinkError,
  classifyResetError,
  readLinkError,
  resetErrorMessages,
} from "@/lib/recovery-errors";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Nueva contraseña"),
  component: Reset,
});

type State = "checking" | "ready" | "invalid" | "blocked" | "done";

function Reset() {
  const recovery = useContext(RecoveryContext);
  const [state, setState] = useState<State>("checking");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const linkError = readLinkError(window.location.hash, window.location.search);
    if (linkError) {
      // Clear the error params so a reload starts clean.
      window.history.replaceState(null, "", window.location.pathname);
      setState(classifyLinkError(linkError) === "blocked" ? "blocked" : "invalid");
      return;
    }
    const hashSaysRecovery =
      new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    if (recovery) {
      setState("ready");
      return;
    }
    if (!hashSaysRecovery) {
      setState("invalid");
      return;
    }
    // The auth client is still processing the link; wait briefly for the session.
    const t = setTimeout(async () => {
      const { data } = await supabase.auth.getSession();
      setState((s) => (s === "checking" ? (data.session ? "ready" : "invalid") : s));
    }, 2500);
    return () => clearTimeout(t);
  }, [recovery]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state !== "ready" || busy) return;
    const d = new FormData(e.currentTarget);
    const password = String(d.get("password") ?? "");
    if (password.length < 8 || password.length > 128) {
      setMessage("La contraseña debe tener entre 8 y 128 caracteres.");
      return;
    }
    if (password !== d.get("confirm")) {
      setMessage("Las contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) {
        setState("invalid");
        return;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        const kind = classifyResetError(error);
        if (kind === "invalid") setState("invalid");
        else if (kind === "blocked") setState("blocked");
        else setMessage(resetErrorMessages[kind]);
        return;
      }
      window.history.replaceState(null, "", window.location.pathname);
      await supabase.auth.signOut();
      setState("done");
      setMessage("Contraseña actualizada. Ya puedes iniciar sesión con tu nueva contraseña.");
    } catch {
      setMessage("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <InstitutionHeader />
      <main className="mx-auto max-w-md px-4 py-12">
        <section className="surface-card p-6">
          <h2 className="text-xl font-semibold">Nueva contraseña</h2>
          {state === "checking" && <p className="mt-4 text-sm">Comprobando el enlace…</p>}
          {state === "ready" && (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <p className="text-sm text-muted-foreground">
                Usa al menos 8 caracteres. Evita contraseñas comunes como «12345678» o «password»:
                se rechazan por seguridad.
              </p>
              <label htmlFor="new-password">Nueva contraseña</label>
              <Input
                id="new-password"
                name="password"
                type="password"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
              />
              <label htmlFor="confirm-password">Repetir contraseña</label>
              <Input
                id="confirm-password"
                name="confirm"
                type="password"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
              />
              <Button disabled={busy}>{busy ? "Guardando…" : "Guardar contraseña"}</Button>
            </form>
          )}
          {state === "invalid" && (
            <div className="mt-4 space-y-4 text-sm">
              <p>
                Este enlace no es válido, ya se usó o caducó. Si pediste varios, solo funciona el
                del correo más reciente. Algunos programas de correo o antivirus abren los enlaces
                por su cuenta antes que tú; si pasa, pide uno nuevo y ábrelo enseguida.
              </p>
              <Button asChild>
                <Link to="/forgot-password">Solicitar un enlace nuevo</Link>
              </Button>
            </div>
          )}
          {state === "blocked" && (
            <div className="mt-4 space-y-4 text-sm">
              <p>
                No puedes cambiar la contraseña porque esta cuenta está suspendida o bloqueada.
                Pide a un administrador que la reactive y vuelve a solicitar el enlace.
              </p>
              <Button asChild variant="outline">
                <Link to="/auth">Volver al acceso</Link>
              </Button>
            </div>
          )}
          {message && (
            <p role="status" className="mt-4 text-sm">
              {message}
            </p>
          )}
          {state === "done" && (
            <Link to="/auth" className="mt-5 block text-primary">
              Iniciar sesión
            </Link>
          )}
        </section>
      </main>
    </>
  );
}

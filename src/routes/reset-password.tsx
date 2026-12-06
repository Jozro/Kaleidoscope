import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useContext, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InstitutionHeader } from "@/components/social/InstitutionHeader";
import { RecoveryContext } from "@/lib/recovery-context";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Nueva contraseña"),
  component: Reset,
});
function Reset() {
  const recovery = useContext(RecoveryContext);
  const [valid, setValid] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    setValid(
      recovery || new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery",
    );
  }, [recovery]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valid) return;
    const d = new FormData(e.currentTarget);
    const password = String(d.get("password") ?? "");
    if (password.length < 8 || password.length > 128 || password !== d.get("confirm")) {
      setMessage("Usa al menos 8 caracteres y repite la misma contraseña.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setMessage("El enlace no es válido o ha caducado. Solicita uno nuevo.");
      } else {
        await supabase.auth.signOut();
        setDone(true);
        setMessage("Contraseña actualizada. Ya puedes iniciar sesión.");
      }
    } catch {
      setMessage("No se pudo actualizar la contraseña.");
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
          {valid && !done ? (
            <form onSubmit={submit} className="mt-5 space-y-4">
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
              />
              <Button disabled={busy}>Guardar contraseña</Button>
            </form>
          ) : (
            !done && (
              <p className="mt-4 text-sm">Abre el enlace de recuperación enviado a tu correo.</p>
            )
          )}
          {message && (
            <p role="status" className="mt-4 text-sm">
              {message}
            </p>
          )}
          <Link to={done ? "/auth" : "/forgot-password"} className="mt-5 block text-primary">
            {done ? "Iniciar sesión" : "Solicitar otro enlace"}
          </Link>
        </section>
      </main>
    </>
  );
}

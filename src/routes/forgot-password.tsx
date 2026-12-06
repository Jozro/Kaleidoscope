import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InstitutionHeader } from "@/components/social/InstitutionHeader";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/forgot-password")({
  head: () => pageHead("Recuperar contraseña"),
  component: Forgot,
});
function Forgot() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get("email");
    const p = z.email().max(255).safeParse(email);
    if (!p.success) {
      setMessage("Escribe un correo válido.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(p.data, {
        redirectTo: window.location.origin + "/reset-password",
      });
      setMessage(
        error
          ? "No se pudo enviar el enlace. Inténtalo de nuevo."
          : "Si la cuenta existe, recibirás un enlace para cambiar tu contraseña.",
      );
    } catch {
      setMessage("No se pudo conectar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <InstitutionHeader />
      <main className="mx-auto max-w-md px-4 py-12">
        <section className="surface-card p-6">
          <h2 className="text-xl font-semibold">Recuperar contraseña</h2>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <label htmlFor="recovery-email">Correo electrónico</label>
            <Input id="recovery-email" name="email" type="email" required maxLength={255} />
            <Button disabled={busy}>Enviar enlace</Button>
            {message && (
              <p role="status" className="text-sm">
                {message}
              </p>
            )}
          </form>
          <Link to="/auth" className="mt-5 block text-sm text-primary">
            Volver al acceso
          </Link>
        </section>
      </main>
    </>
  );
}

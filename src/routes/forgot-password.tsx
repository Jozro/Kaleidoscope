import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InstitutionHeader } from "@/components/social/InstitutionHeader";
import { pageHead } from "@/lib/page-head";

const COOLDOWN = 60;

export const Route = createFileRoute("/forgot-password")({
  head: () => pageHead("Recuperar contraseña"),
  component: Forgot,
});

function Forgot() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentCount, setSentCount] = useState(0);
  const [left, setLeft] = useState(0);
  const inFlight = useRef(false);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current || left > 0) return;
    const email = new FormData(e.currentTarget).get("email");
    const p = z
      .email()
      .max(255)
      .safeParse(String(email ?? "").trim());
    if (!p.success) {
      setMessage("Escribe un correo válido.");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(p.data, {
        redirectTo: window.location.origin + "/reset-password",
      });
      if (error && (error.status === 429 || error.code?.includes("rate_limit"))) {
        setLeft(COOLDOWN);
        setMessage("Se han solicitado demasiados enlaces. Espera un momento antes de pedir otro.");
      } else if (error) {
        setMessage("No se pudo enviar el enlace. Inténtalo de nuevo.");
      } else {
        const n = sentCount + 1;
        setSentCount(n);
        setLeft(COOLDOWN);
        setMessage(
          n > 1
            ? "Si la cuenta existe, te enviamos un enlace nuevo. Usa solo el correo más reciente: los anteriores dejan de funcionar."
            : "Si la cuenta existe, recibirás un enlace para cambiar tu contraseña. Abre solo el correo más reciente.",
        );
      }
    } catch {
      setMessage("No se pudo conectar.");
    } finally {
      inFlight.current = false;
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
            <Button disabled={busy || left > 0}>
              {busy
                ? "Enviando…"
                : left > 0
                  ? `Podrás pedir otro en ${left} s`
                  : sentCount
                    ? "Enviar otro enlace"
                    : "Enviar enlace"}
            </Button>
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

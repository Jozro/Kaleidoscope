import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InstitutionHeader } from "./InstitutionHeader";
import { supabase } from "@/integrations/supabase/client";
import { loginSchema, signupSchema } from "@/lib/social-schemas";
export function AuthForm() {
  const [signup, setSignup] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const router = useRouter();
  const qc = useQueryClient();
  useEffect(() => {
    let live = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!live) return;
      if (data.user) void navigate({ to: "/feed", replace: true });
      else setReady(true);
    });
    return () => {
      live = false;
    };
  }, [navigate]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = (signup ? signupSchema : loginSchema).safeParse(values);
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "Revisa los datos.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (signup) {
        const d = signupSchema.parse(values);
        const { error } = await supabase.auth.signUp({
          email: d.email,
          password: d.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: d.fullName, username: d.username, school_id: d.schoolId },
          },
        });
        setMessage(
          error
            ? "No se pudo completar el registro. Revisa si el correo, usuario o School ID ya está registrado."
            : "Revisa tu correo y confirma tu cuenta antes de iniciar sesión.",
        );
      } else {
        const d = loginSchema.parse(values);
        const { error } = await supabase.auth.signInWithPassword(d);
        if (error) {
          setMessage(
            "No se pudo iniciar sesión. Revisa tus datos, confirma tu correo o consulta si tu cuenta está bloqueada.",
          );
          return;
        }
        qc.clear();
        await router.invalidate();
        await navigate({ to: "/feed", replace: true });
      }
    } catch {
      setMessage("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-h-screen bg-background">
      <InstitutionHeader />
      <main className="mx-auto max-w-md px-4 py-12 sm:py-20">
        <section className="surface-card p-6 sm:p-8">
          <p className="mb-2 text-xs font-medium text-primary">COMUNIDAD EDUCATIVA</p>
          <h2 className="text-2xl font-semibold">{signup ? "Crea tu cuenta" : "Inicia sesión"}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Un espacio privado para compartir y aprender juntos.
          </p>
          {ready ? (
            <>
              <form onSubmit={submit} className="mt-6 space-y-4">
                {signup && (
                  <>
                    <Field
                      name="fullName"
                      label="Nombre completo"
                      autoComplete="name"
                      maxLength={100}
                    />
                    <Field
                      name="username"
                      label="Nombre de usuario"
                      autoComplete="username"
                      maxLength={30}
                    />
                    <Field name="schoolId" label="School ID" maxLength={40} />
                  </>
                )}
                <Field
                  name="email"
                  label="Correo electrónico"
                  type="email"
                  autoComplete="email"
                  maxLength={255}
                />
                <Field
                  name="password"
                  label="Contraseña"
                  type="password"
                  autoComplete={signup ? "new-password" : "current-password"}
                  minLength={signup ? 8 : 1}
                  maxLength={128}
                />
                {signup && (
                  <p className="text-xs text-muted-foreground">
                    Todos los registros reciben el rol de estudiante. El School ID no sustituye la
                    validación de la institución.
                  </p>
                )}
                {message && (
                  <p role="status" className="text-sm text-foreground">
                    {message}
                  </p>
                )}
                <Button className="w-full" disabled={busy}>
                  {busy ? "Procesando…" : signup ? "Registrarme" : "Entrar"}
                </Button>
              </form>
              <div className="mt-5 flex flex-col gap-3 text-center text-sm">
                <button
                  type="button"
                  className="cursor-pointer text-primary"
                  onClick={() => {
                    setSignup(!signup);
                    setMessage("");
                  }}
                >
                  {signup ? "Ya tengo cuenta. Iniciar sesión" : "¿No tienes cuenta? Regístrate"}
                </button>
                {!signup && (
                  <Link to="/forgot-password" className="text-muted-foreground">
                    ¿Olvidaste tu contraseña?
                  </Link>
                )}
              </div>
            </>
          ) : (
            <p role="status" className="mt-6 text-sm text-muted-foreground">
              Comprobando acceso…
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
function Field({ label, ...props }: React.ComponentProps<typeof Input> & { label: string }) {
  return (
    <div>
      <label htmlFor={`auth-${props.name}`} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <Input id={`auth-${props.name}`} required {...props} />
    </div>
  );
}

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { applyTheme, defaultTheme, readThemeCookie, resolveTheme, type Theme } from "@/lib/theme";

const ThemeContext = createContext<{
  theme: Theme;
  disabled: boolean;
  message: string;
  selectTheme: (next: Theme) => void;
} | null>(null);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("ThemeProvider is required");
  return context;
}

export function ThemeProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<Theme>(defaultTheme);
  const [loadedUser, setLoadedUser] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const currentUser = useRef(userId);
  currentUser.current = userId;

  useEffect(() => {
    const saved = readThemeCookie(document.cookie);
    setTheme(saved);
    applyTheme(saved);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setMessage("");
    if (!userId) {
      setLoadedUser(null);
      return;
    }
    void supabase
      .from("user_preferences")
      .select("theme")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setMessage(
            "No se pudo consultar tu preferencia. Puedes cambiar el tema e intentar guardarlo de nuevo.",
          );
        } else {
          const saved = resolveTheme(data?.theme);
          setTheme(saved);
          applyTheme(saved);
        }
        setLoadedUser(userId);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const save = useMutation({
    mutationFn: async ({ id, next }: { id: string; next: Theme }) => {
      const { error } = await supabase
        .from("user_preferences")
        .upsert({ user_id: id, theme: next });
      if (error) throw error;
    },
    onSuccess: (_, { id }) => {
      if (currentUser.current === id) setMessage("Preferencia guardada en tu cuenta.");
    },
    onError: (_, { id }) => {
      if (currentUser.current === id)
        setMessage("El tema cambió aquí, pero no se guardó en tu cuenta. Vuelve a intentarlo.");
    },
  });
  const disabled = !userId || loadedUser !== userId || save.isPending;
  function selectTheme(next: Theme) {
    if (disabled || !userId) return;
    setTheme(next);
    applyTheme(next);
    setMessage("");
    save.mutate({ id: userId, next });
  }
  return (
    <ThemeContext.Provider value={{ theme, disabled, message, selectTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

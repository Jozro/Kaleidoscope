export type Theme = "light" | "dark";
export function resolveTheme(value: unknown): Theme {
  return value === "dark" ? "dark" : "light";
}
export function readThemeCookie(cookie: string): Theme {
  return resolveTheme(
    cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith("aula-theme="))
      ?.slice("aula-theme=".length),
  );
}
export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
  document.cookie = `aula-theme=${theme}; Path=/; Max-Age=31536000; ${window.location.protocol === "https:" ? "SameSite=None; Secure; Partitioned" : "SameSite=Lax"}`;
}

export type Theme = "light" | "dark" | "colorful";
export const defaultTheme: Theme = "colorful";
export function resolveTheme(value: unknown): Theme {
  return value === "dark" || value === "light" || value === "colorful" ? value : defaultTheme;
}
export function readThemeCookie(cookie: string): Theme {
  const parts = cookie.split(";").map((part) => part.trim());
  return resolveTheme(
    parts.find((part) => part.startsWith("kaleidoscope-theme="))?.slice("kaleidoscope-theme=".length)
      ?? parts.find((part) => part.startsWith("aula-theme="))?.slice("aula-theme=".length),
  );
}
export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.classList.toggle("light", theme === "light");
  document.documentElement.classList.toggle("colorful", theme === "colorful");
  document.documentElement.style.colorScheme = theme === "dark" ? "dark" : "light";
  document.cookie = `kaleidoscope-theme=${theme}; Path=/; Max-Age=31536000; ${window.location.protocol === "https:" ? "SameSite=None; Secure; Partitioned" : "SameSite=Lax"}`;
}

import { describe, expect, it, afterEach } from "vitest";
import { applyTheme, readThemeCookie, resolveTheme } from "@/lib/theme";

afterEach(() => {
  document.documentElement.classList.remove("dark");
  document.documentElement.style.colorScheme = "";
  document.cookie = "aula-theme=; Max-Age=0; Path=/";
});

describe("Theme preference", () => {
  it("defaults to light without a valid account preference", () => {
    expect(resolveTheme(undefined)).toBe("light");
    expect(resolveTheme(null)).toBe("light");
    expect(resolveTheme("system")).toBe("light");
    expect(resolveTheme("dark")).toBe("dark");
  });
  it("applies the selected theme immediately and preserves it for signed-out pages", () => {
    applyTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(readThemeCookie(document.cookie)).toBe("dark");
    applyTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(readThemeCookie(document.cookie)).toBe("light");
  });
});

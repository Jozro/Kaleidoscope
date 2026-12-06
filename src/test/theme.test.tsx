import { describe, expect, it, afterEach } from "vitest";
import { applyTheme, readThemeCookie, resolveTheme } from "@/lib/theme";

afterEach(() => {
  document.documentElement.classList.remove("dark", "light", "colorful");
  document.documentElement.style.colorScheme = "";
  document.cookie = "aula-theme=; Max-Age=0; Path=/";
  document.cookie = "kaleidoscope-theme=; Max-Age=0; Path=/";
});

describe("Theme preference", () => {
  it("defaults to colorful for new accounts and accounts without a preference", () => {
    expect(resolveTheme(undefined)).toBe("colorful");
    expect(resolveTheme(null)).toBe("colorful");
    expect(resolveTheme("system")).toBe("colorful");
  });
  it("preserves explicitly saved light and dark preferences", () => {
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme("dark")).toBe("dark");
    expect(resolveTheme("colorful")).toBe("colorful");
  });
  it("preserves legacy browser choices but prefers the renamed cookie", () => {
    expect(readThemeCookie("")).toBe("colorful");
    expect(readThemeCookie("aula-theme=light")).toBe("light");
    expect(readThemeCookie("aula-theme=dark")).toBe("dark");
    expect(readThemeCookie("aula-theme=light; kaleidoscope-theme=colorful")).toBe("colorful");
  });
  it("applies the selected theme immediately and preserves it for signed-out pages", () => {
    applyTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(readThemeCookie(document.cookie)).toBe("dark");
    applyTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(readThemeCookie(document.cookie)).toBe("light");
    applyTheme("colorful");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.classList.contains("light")).toBe(false);
    expect(document.documentElement.classList.contains("colorful")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(readThemeCookie(document.cookie)).toBe("colorful");
  });
});

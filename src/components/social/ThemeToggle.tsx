import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
  const { theme, disabled, message, toggle } = useTheme();
  return (
    <div className="border-t border-border pt-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Apariencia</p>
          <p className="text-xs text-muted-foreground">
            {theme === "dark" ? "Modo oscuro" : "Modo claro"}
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={toggle}
          disabled={disabled}
          aria-pressed={theme === "dark"}
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
        </Button>
      </div>
      {message && (
        <p role="status" className="mt-2 text-xs text-muted-foreground">
          {message}
        </p>
      )}
    </div>
  );
}

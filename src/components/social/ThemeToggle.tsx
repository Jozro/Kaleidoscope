import { Moon, Sun, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Theme } from "@/lib/theme";
import { useTheme } from "./ThemeProvider";

const choices = [
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Oscuro", icon: Moon },
  { value: "colorful", label: "Colorido", icon: Palette },
] satisfies { value: Theme; label: string; icon: typeof Sun }[];

export function ThemeToggle() {
  const { theme, disabled, message, selectTheme } = useTheme();
  return (
    <div className="border-t border-border pt-4">
      <div>
        <div>
          <p className="text-sm font-medium">Apariencia</p>
          <p className="text-xs text-muted-foreground">
            Modo {choices.find((choice) => choice.value === theme)?.label.toLowerCase()}
          </p>
        </div>
        <div role="group" aria-label="Seleccionar tema" className="mt-3 grid grid-cols-3 gap-2">
          {choices.map(({ value, label, icon: Icon }) => (
            <Button
              key={value}
              type="button"
              variant={theme === value ? "default" : "secondary"}
              onClick={() => selectTheme(value)}
              disabled={disabled}
              aria-pressed={theme === value}
              className="min-w-0 gap-1.5 px-2 text-xs sm:text-sm"
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Button>
          ))}
        </div>
      </div>
      {message && (
        <p role="status" className="mt-2 text-xs text-muted-foreground">
          {message}
        </p>
      )}
    </div>
  );
}

import { GraduationCap } from "lucide-react";
import type { ReactNode } from "react";
import { institution } from "@/lib/social-schemas";
export function InstitutionHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-card/90 backdrop-blur-sm">
      <div className="mx-auto flex min-h-14 max-w-5xl items-center gap-2.5 px-4 py-2 sm:px-6">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <GraduationCap className="h-4 w-4" />
        </span>
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold tracking-tight sm:text-[15px]">
          {institution}
        </h1>
        {children}
      </div>
    </header>
  );
}

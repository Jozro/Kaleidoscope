import { IdCard, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/data/mockSocialData";
import { usePrivateImage } from "@/hooks/use-private-image";
import { profileLabels } from "@/lib/social-schemas";
import type { StudentProfile } from "@/types/social";

interface ProfileSidebarCardProps {
  student: StudentProfile;
  onOpenProfile: () => void;
}

export function ProfileSidebarCard({ student, onOpenProfile }: ProfileSidebarCardProps) {
  const avatarUrl = usePrivateImage(student.avatarUrl);
  return (
    <aside aria-label="Perfil del usuario" className="surface-card p-4">
      <button
        type="button"
        onClick={onOpenProfile}
        className="group flex w-full cursor-pointer items-center gap-3 text-left lg:flex-col lg:items-start lg:gap-3"
      >
        <Avatar className="h-12 w-12 ring-2 ring-border transition-all group-hover:ring-primary/40 lg:h-14 lg:w-14">
          <AvatarImage src={avatarUrl} alt={student.fullName} className="object-cover" />
          <AvatarFallback className="text-sm font-medium text-foreground">
            {getInitials(student.fullName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-semibold tracking-tight text-foreground group-hover:text-primary">
            {student.fullName}
          </h2>
          <p className="truncate text-xs text-muted-foreground">{student.username}</p>
          <p className="mt-1.5 text-xs font-medium text-primary">
            {profileLabels[student.profileType]}
          </p>
          {student.profileType === "student" && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <IdCard className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80" />
              <span className="truncate font-medium text-foreground/80">{student.schoolId}</span>
            </p>
          )}
        </div>
      </button>
      <div className="mt-3.5 border-t border-border/80 pt-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onOpenProfile}
          className="h-8 w-full justify-start px-2 text-xs font-medium text-primary hover:bg-accent hover:text-accent-foreground"
        >
          <User className="h-3.5 w-3.5" />
          Ver perfil completo
        </Button>
      </div>
    </aside>
  );
}

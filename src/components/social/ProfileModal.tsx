import { IdCard, AtSign, UserRound, UsersRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getInitials } from "@/data/mockSocialData";
import { usePrivateImage } from "@/hooks/use-private-image";
import { isGuardian, profileLabels, relationLabels } from "@/lib/social-schemas";
import { ThemeToggle } from "./ThemeToggle";
import type { StudentProfile } from "@/types/social";

interface ProfileModalProps {
  student: StudentProfile;
  open: boolean;
  onEdit?: () => void;
  onOpenChange: (open: boolean) => void;
}

export function ProfileModal({ student, open, onOpenChange, onEdit }: ProfileModalProps) {
  const avatarUrl = usePrivateImage(student.avatarUrl);
  const relation = student.relationWithStudent as keyof typeof relationLabels | null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card dark:bg-popover sm:max-w-md">
        <DialogHeader className="items-center text-center sm:items-center sm:text-center">
          <Avatar className="h-20 w-20 ring-2 ring-border">
            <AvatarImage src={avatarUrl} alt={student.fullName} className="object-cover" />
            <AvatarFallback className="text-lg font-semibold text-foreground">
              {getInitials(student.fullName)}
            </AvatarFallback>
          </Avatar>
          <DialogTitle className="pt-2 text-xl font-semibold text-foreground">
            {student.fullName}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {profileLabels[student.profileType]}
          </DialogDescription>
        </DialogHeader>
        <dl className="mt-2 divide-y divide-border/80 rounded-lg border border-border/80 bg-muted/40">
          <Row
            icon={<AtSign className="h-4 w-4" />}
            label="Nombre de usuario"
            value={student.username}
          />
          <Row
            icon={<UserRound className="h-4 w-4" />}
            label="Tipo de perfil"
            value={profileLabels[student.profileType]}
          />
          {student.schoolId && (
            <Row icon={<IdCard className="h-4 w-4" />} label="School ID" value={student.schoolId} />
          )}
          {isGuardian(student.profileType) && relation && (
            <Row
              icon={<UsersRound className="h-4 w-4" />}
              label="Relación"
              value={relationLabels[relation]}
            />
          )}
        </dl>
        <ThemeToggle />
        <DialogFooter className="mt-2 sm:justify-end">
          {onEdit && (
            <Button type="button" onClick={onEdit}>
              Editar perfil
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
      <dt className="flex shrink-0 items-center gap-2 text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="text-right font-medium text-foreground">{value}</dd>
    </div>
  );
}

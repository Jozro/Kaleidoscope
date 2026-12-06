import { Building2, IdCard, AtSign } from "lucide-react";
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
import type { StudentProfile } from "@/types/social";

interface ProfileModalProps {
  student: StudentProfile;
  open: boolean;
  onEdit?: () => void;
  onOpenChange: (open: boolean) => void;
}

export function ProfileModal({ student, open, onOpenChange, onEdit }: ProfileModalProps) {
  const avatarUrl = usePrivateImage(student.avatarUrl);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card sm:max-w-md">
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
            Información del estudiante
          </DialogDescription>
        </DialogHeader>

        <dl className="mt-2 divide-y divide-border/80 rounded-lg border border-border/80 bg-muted/40">
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <AtSign className="h-4 w-4 shrink-0" />
              Nombre de usuario
            </dt>
            <dd className="font-medium text-foreground">{student.username}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <IdCard className="h-4 w-4 shrink-0" />
              School ID
            </dt>
            <dd className="font-medium text-foreground">{student.schoolId}</dd>
          </div>
          <div className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
            <dt className="flex shrink-0 items-center gap-2 text-muted-foreground">
              <Building2 className="h-4 w-4 shrink-0" />
              Institución
            </dt>
            <dd className="text-right font-medium text-foreground">{student.institution}</dd>
          </div>
        </dl>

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

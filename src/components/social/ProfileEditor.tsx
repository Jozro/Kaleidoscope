import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { saveProfile } from "@/lib/social.functions";
import {
  editProfileSchema,
  isGuardian,
  relationLabels,
  safeError,
} from "@/lib/social-schemas";
import type { StudentProfile } from "@/types/social";
export function ProfileEditor({
  student,
  open,
  onClose,
}: {
  student: StudentProfile;
  open: boolean;
  onClose: () => void;
}) {
  const [photo, setPhoto] = useState<string>();
  const [error, setError] = useState("");
  const qc = useQueryClient();
  const save = useServerFn(saveProfile);
  const m = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await qc.invalidateQueries();
      toast.success("Perfil actualizado");
      onClose();
    },
    onError: (e) => setError(safeError(e)),
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = editProfileSchema.safeParse({
      ...Object.fromEntries(new FormData(e.currentTarget)),
      ...(photo ? { photo } : {}),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos.");
      return;
    }
    m.mutate({ data: parsed.data });
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o && !m.isPending) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar perfil</DialogTitle>
          <DialogDescription>
            Actualiza tu información. El tipo de perfil y el estado de tu cuenta no son editables.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">
            Nombre completo
            <Input name="fullName" defaultValue={student.fullName} maxLength={100} required />
          </label>
          <label className="block text-sm">
            Nombre de usuario
            <Input
              name="username"
              defaultValue={student.username.replace(/^@/, "")}
              maxLength={30}
              required
            />
          </label>
          {student.profileType === "student" && (
            <label className="block text-sm">
              School ID
              <Input name="schoolId" defaultValue={student.schoolId} maxLength={40} required />
            </label>
          )}
          {isGuardian(student.profileType) && (
            <label className="block text-sm">
              Relación con el estudiante
              <select
                name="relationWithStudent"
                defaultValue={student.relationWithStudent ?? ""}
                required
                className="mt-2 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Selecciona una relación</option>
                {Object.entries(relationLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block text-sm">
            Institución educativa
            <Input value={student.institution} readOnly className="mt-2" />
          </label>
          <label className="block text-sm">
            Fotografía de perfil
            <input
              className="mt-2 block max-w-full text-xs"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (
                  f.size > 5 * 1024 * 1024 ||
                  !["image/jpeg", "image/png", "image/webp"].includes(f.type)
                ) {
                  setError("Usa JPG, PNG o WebP de hasta 5 MB.");
                  return;
                }
                const r = new FileReader();
                r.onload = () => {
                  if (typeof r.result === "string") setPhoto(r.result);
                };
                r.readAsDataURL(f);
              }}
            />
          </label>
          {photo && (
            <img
              src={photo}
              alt="Vista previa del perfil"
              className="h-20 w-20 rounded-full object-cover"
            />
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button disabled={m.isPending}>{m.isPending ? "Guardando…" : "Guardar cambios"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

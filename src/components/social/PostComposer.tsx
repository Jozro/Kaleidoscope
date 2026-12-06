import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/data/mockSocialData";
import { usePrivateImage } from "@/hooks/use-private-image";
import { postSchema, safeError } from "@/lib/social-schemas";
import type { StudentProfile } from "@/types/social";

interface PostComposerProps {
  student: StudentProfile;
  onPublish: (content: string, imageUrl?: string) => void | Promise<void>;
}

export function PostComposer({ student, onPublish }: PostComposerProps) {
  const avatarUrl = usePrivateImage(student.avatarUrl);
  const [busy, setBusy] = useState(false);
  const [content, setContent] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canPublish = content.trim().length > 0 || imagePreview !== null;

  function handleImageSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError("Usa JPG, PNG o WebP de hasta 5 MB.");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveImage() {
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canPublish) {
      setError("Escribe un mensaje o adjunta una fotografía antes de publicar.");
      return;
    }

    const parsed = postSchema.safeParse({
      content,
      ...(imagePreview ? { photo: imagePreview } : {}),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa tu publicación.");
      return;
    }
    setBusy(true);
    try {
      await onPublish(content, imagePreview ?? undefined);
      setContent("");
      handleRemoveImage();
      setError(null);
    } catch (e) {
      setError(safeError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Crear publicación" className="surface-card p-4 sm:p-5">
      <form onSubmit={handleSubmit}>
        <div className="flex items-start gap-3">
          <Avatar className="mt-0.5 h-9 w-9 shrink-0">
            <AvatarImage src={avatarUrl} alt={student.fullName} className="object-cover" />
            <AvatarFallback className="text-xs font-medium text-foreground">
              {getInitials(student.fullName)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <label htmlFor="new-post-content" className="sr-only">
              Escribe una publicación
            </label>
            <textarea
              id="new-post-content"
              rows={3}
              maxLength={5000}
              disabled={busy}
              value={content}
              onChange={(event) => {
                setContent(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Comparte una idea, duda o avance con tus compañeros..."
              className="w-full resize-none rounded-lg border border-transparent bg-muted/50 px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-border focus:bg-card focus:outline-none"
            />

            {imagePreview && (
              <div className="relative mt-3 overflow-hidden rounded-lg border border-border bg-muted/40">
                <img
                  src={imagePreview}
                  alt="Vista previa de la fotografía adjunta"
                  className="max-h-72 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  aria-label="Quitar fotografía"
                  className="absolute right-2.5 top-2.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-foreground/80 text-background transition-opacity hover:opacity-90"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                  id="post-image-upload"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 px-2.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <ImagePlus className="h-4 w-4" />
                  Adjuntar foto
                </Button>
              </div>

              <Button
                type="submit"
                size="sm"
                disabled={!canPublish || busy}
                className="h-8 px-4 text-xs"
              >
                {busy ? "Publicando…" : "Publicar"}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}

export type ResetErrorKind = "weak" | "same" | "invalid" | "blocked" | "rate" | "other";

/** Classifies an auth error from updateUser on the reset page. */
export function classifyResetError(err: {
  code?: string | undefined;
  message?: string | undefined;
  status?: number | undefined;
}): ResetErrorKind {
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();
  if (code === "user_banned") return "blocked";
  if (code === "weak_password" || msg.includes("weak")) return "weak";
  if (code === "same_password" || msg.includes("different from the old")) return "same";
  if (code === "over_request_rate_limit" || err.status === 429) return "rate";
  if (
    code === "session_not_found" ||
    code === "bad_jwt" ||
    msg.includes("session") ||
    err.status === 401 ||
    err.status === 403
  )
    return "invalid";
  return "other";
}

export const resetErrorMessages: Record<ResetErrorKind, string> = {
  weak: "Esta contraseña es muy común o aparece en filtraciones conocidas. Elige una más difícil de adivinar (combina palabras, números y símbolos).",
  same: "La nueva contraseña debe ser distinta de la anterior.",
  blocked: "Esta cuenta está suspendida o bloqueada. Pide a un administrador que la reactive.",
  invalid: "El enlace no es válido o ha caducado. Solicita uno nuevo.",
  rate: "Demasiados intentos seguidos. Espera un minuto e inténtalo de nuevo.",
  other: "No se pudo actualizar la contraseña. Inténtalo de nuevo.",
};

/** Reads Supabase error params from the URL hash or query (e.g. otp_expired). */
export function readLinkError(hash: string, search: string): string | null {
  const h = new URLSearchParams(hash.replace(/^#/, ""));
  const s = new URLSearchParams(search.replace(/^\?/, ""));
  return h.get("error_code") || h.get("error") || s.get("error_code") || s.get("error") || null;
}

export type LinkErrorKind = "blocked" | "expired";

/** Maps the error code Auth puts on the reset link to what the user should be told. */
export function classifyLinkError(code: string): LinkErrorKind {
  return code === "user_banned" ? "blocked" : "expired";
}

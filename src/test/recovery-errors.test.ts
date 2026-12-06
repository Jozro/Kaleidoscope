import { describe, it, expect } from "vitest";
import { classifyResetError, readLinkError } from "@/lib/recovery-errors";

describe("password reset errors", () => {
  it("a weak password is not reported as an expired link", () => {
    expect(
      classifyResetError({
        code: "weak_password",
        status: 422,
        message: "Password is known to be weak",
      }),
    ).toBe("weak");
  });
  it("a missing session means the link is invalid", () => {
    expect(classifyResetError({ code: "session_not_found", status: 403 })).toBe("invalid");
  });
  it("detects expired link params in the hash", () => {
    expect(readLinkError("#error=access_denied&error_code=otp_expired", "")).toBe("otp_expired");
    expect(readLinkError("#access_token=x&type=recovery", "")).toBeNull();
  });
});

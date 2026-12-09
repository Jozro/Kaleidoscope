import { describe, it, expect } from "vitest";
import { classifyLinkError, classifyResetError, readLinkError } from "@/lib/recovery-errors";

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

describe("reset link errors", () => {
  it("a suspended or blocked account is not told its link expired", () => {
    expect(classifyLinkError("user_banned")).toBe("blocked");
  });
  it("a used or expired link is reported as expired", () => {
    expect(classifyLinkError("otp_expired")).toBe("expired");
  });
});

describe("saving a new password on a suspended account", () => {
  it("is reported as a blocked account, not an expired link", () => {
    expect(classifyResetError({ code: "user_banned", status: 403 })).toBe("blocked");
  });
});

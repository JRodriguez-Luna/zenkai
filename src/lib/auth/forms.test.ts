import { describe, expect, it } from "vitest";
import {
  authFieldErrors,
  displayNameFromEmail,
  signInSchema,
  signUpSchema,
} from "./forms";

describe("signUpSchema", () => {
  it("accepts an email and a long enough password, lowercasing the email", () => {
    const result = signUpSchema.safeParse({
      email: "  Goku@Example.COM ",
      password: "kamehameha",
    });

    expect(result.success).toBe(true);
    expect(result.data?.email).toBe("goku@example.com");
  });

  it("rejects an invalid email", () => {
    const result = signUpSchema.safeParse({
      email: "not-an-email",
      password: "kamehameha",
    });

    expect(result.success).toBe(false);
    expect(authFieldErrors(result.error!).email).toEqual([
      "Enter a valid email address.",
    ]);
  });

  it("rejects passwords shorter than 8 or longer than 128 characters", () => {
    const short = signUpSchema.safeParse({
      email: "goku@example.com",
      password: "short",
    });
    expect(short.success).toBe(false);
    expect(authFieldErrors(short.error!).password).toEqual([
      "Use at least 8 characters.",
    ]);

    const long = signUpSchema.safeParse({
      email: "goku@example.com",
      password: "a".repeat(129),
    });
    expect(long.success).toBe(false);
    expect(authFieldErrors(long.error!).password).toEqual([
      "Use 128 characters or fewer.",
    ]);
  });

  it("rejects non-string form values", () => {
    const result = signUpSchema.safeParse({
      email: new File(["x"], "x.txt"),
      password: "kamehameha",
    });

    expect(result.success).toBe(false);
  });
});

describe("signInSchema", () => {
  it("accepts any non-empty password so the server can answer generically", () => {
    const result = signInSchema.safeParse({
      email: "goku@example.com",
      password: "x",
    });

    expect(result.success).toBe(true);
  });

  it("asks for a password before calling Better Auth", () => {
    const result = signInSchema.safeParse({
      email: "goku@example.com",
      password: "",
    });

    expect(result.success).toBe(false);
    expect(authFieldErrors(result.error!).password).toEqual([
      "Enter your password.",
    ]);
  });
});

describe("displayNameFromEmail", () => {
  it("uses the email local part as Better Auth's required name", () => {
    expect(displayNameFromEmail("goku@example.com")).toBe("goku");
    expect(displayNameFromEmail("vegeta.blue@example.com")).toBe("vegeta.blue");
  });

  it("falls back to a placeholder for an empty local part", () => {
    expect(displayNameFromEmail("")).toBe("Player");
    expect(displayNameFromEmail("   @example.com")).toBe("Player");
  });

  it("caps very long local parts", () => {
    expect(displayNameFromEmail(`${"a".repeat(100)}@example.com`)).toHaveLength(
      80,
    );
  });
});

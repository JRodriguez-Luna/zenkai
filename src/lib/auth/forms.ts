import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."));

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "Use 128 characters or fewer.");

const currentPassword = z
  .string()
  .min(1, "Enter your password.")
  .max(128, "Use 128 characters or fewer.");

export const signUpSchema = z.object({ email, password: newPassword });
export const signInSchema = z.object({ email, password: currentPassword });

export type SignUpValues = z.infer<typeof signUpSchema>;
export type SignInValues = z.infer<typeof signInSchema>;

export type AuthFormState = {
  /** Form-level message, such as wrong credentials or a rate limit. */
  error?: string;
  fieldErrors?: Partial<Record<"email" | "password", string[]>>;
  values?: { email?: string };
};

/** Zod's flattened errors, limited to the fields these forms have. */
export function authFieldErrors(
  error: z.ZodError,
): NonNullable<AuthFormState["fieldErrors"]> {
  const flattened: Record<string, string[] | undefined> =
    z.flattenError(error).fieldErrors;
  return { email: flattened.email, password: flattened.password };
}

/** Better Auth needs a display name; FR-2 only asks for email and password. */
export function displayNameFromEmail(email: string): string {
  const at = email.indexOf("@");
  const local = at > 0 ? email.slice(0, at) : email;
  return local.trim().slice(0, 80) || "Player";
}

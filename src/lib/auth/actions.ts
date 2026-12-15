"use server";

import "server-only";
import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  authFieldErrors,
  displayNameFromEmail,
  signInSchema,
  signUpSchema,
  type AuthFormState,
} from "./forms";
import { safeNextPath } from "./next-path";
import { auth } from "./index";
import {
  authRateLimitStore,
  checkRateLimit,
  clientIpFrom,
  rateLimitKeys,
  resetRateLimit,
  SIGN_IN_EMAIL_RULE,
  SIGN_IN_IP_RULE,
  SIGN_UP_IP_RULE,
} from "./rate-limit";

/** One message for every failed sign-in, so it never reveals the account. */
const INVALID_CREDENTIALS = "Email or password is incorrect.";
const GENERIC_FAILURE = "Something went wrong. Please try again.";

function emailValue(formData: FormData): string | undefined {
  const value = formData.get("email");
  return typeof value === "string" ? value : undefined;
}

export async function signInAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      fieldErrors: authFieldErrors(parsed.error),
      values: { email: emailValue(formData) },
    };
  }

  const { email, password } = parsed.data;
  const requestHeaders = await headers();
  const ip = clientIpFrom(requestHeaders);

  const ipLimit = checkRateLimit(
    authRateLimitStore,
    rateLimitKeys.signInIp(ip),
    SIGN_IN_IP_RULE,
  );
  const emailLimit = checkRateLimit(
    authRateLimitStore,
    rateLimitKeys.signInEmail(email),
    SIGN_IN_EMAIL_RULE,
  );
  if (!ipLimit.allowed || !emailLimit.allowed) {
    return { error: INVALID_CREDENTIALS, values: { email } };
  }

  try {
    await auth.api.signInEmail({
      body: { email, password },
      headers: requestHeaders,
    });
  } catch (error) {
    if (isAPIError(error) && error.status === "UNAUTHORIZED") {
      return { error: INVALID_CREDENTIALS, values: { email } };
    }
    console.error("Sign-in failed", error);
    return { error: GENERIC_FAILURE, values: { email } };
  }

  // Only a successful sign-in clears the failed-attempt counter for the email.
  resetRateLimit(authRateLimitStore, rateLimitKeys.signInEmail(email));
  redirect(safeNextPath(formData.get("next")));
}

export async function signUpAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const requestHeaders = await headers();
  const ip = clientIpFrom(requestHeaders);

  const ipLimit = checkRateLimit(
    authRateLimitStore,
    rateLimitKeys.signUpIp(ip),
    SIGN_UP_IP_RULE,
  );
  if (!ipLimit.allowed) {
    return {
      error: "Too many sign-up attempts. Please try again in a little while.",
    };
  }

  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      fieldErrors: authFieldErrors(parsed.error),
      values: { email: emailValue(formData) },
    };
  }

  const { email, password } = parsed.data;

  try {
    await auth.api.signUpEmail({
      body: { email, password, name: displayNameFromEmail(email) },
      headers: requestHeaders,
    });
  } catch (error) {
    if (
      isAPIError(error) &&
      (error.body?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
        error.body?.code === "USER_ALREADY_EXISTS")
    ) {
      return {
        fieldErrors: {
          email: [
            "An account with that email already exists. Sign in instead.",
          ],
        },
        values: { email },
      };
    }
    console.error("Sign-up failed", error);
    return { error: GENERIC_FAILURE, values: { email } };
  }

  redirect(safeNextPath(formData.get("next")));
}

export async function signOutAction() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}

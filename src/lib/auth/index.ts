import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import { account, session, user, verification } from "@/db/schema";

const secret = process.env.BETTER_AUTH_SECRET;
if (!secret) {
  throw new Error(
    "BETTER_AUTH_SECRET is not set. Copy .env.example to .env.local.",
  );
}

const baseURL = process.env.BETTER_AUTH_URL;
if (!baseURL) {
  throw new Error(
    "BETTER_AUTH_URL is not set. Copy .env.example to .env.local.",
  );
}

export const auth = betterAuth({
  baseURL,
  secret,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      // Players cannot choose their own role at sign-up; admins are set in the
      // database for now. See SPEC section 6.
      role: {
        type: "string",
        required: false,
        defaultValue: "player",
        input: false,
      },
    },
  },
  // Must stay last: it copies Better Auth's Set-Cookie headers into Next's
  // cookie store when an auth call runs inside a server action.
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;

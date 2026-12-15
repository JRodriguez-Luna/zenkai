import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "./index";

/**
 * The signed-in user, or null. Cached per request so the header and pages can
 * both ask without a second database round trip.
 */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

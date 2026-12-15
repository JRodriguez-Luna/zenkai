/** Where the auth forms land when no safe `next` path is given. */
export const DEFAULT_NEXT_PATH = "/builder";

/**
 * Only allow same-site relative paths as a post-auth destination. A URL that
 * starts with `//` or `/\` is treated by browsers as protocol-relative, so it
 * would leave the site; anything with a scheme or a backslash is rejected too.
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_NEXT_PATH;
  if (!value.startsWith("/")) return DEFAULT_NEXT_PATH;
  if (value.startsWith("//")) return DEFAULT_NEXT_PATH;
  if (value.includes("\\")) return DEFAULT_NEXT_PATH;
  if (/[\u0000-\u001f\u007f]/.test(value)) return DEFAULT_NEXT_PATH;
  if (/^\/[a-z][a-z\d+.-]*:/i.test(value)) return DEFAULT_NEXT_PATH;
  return value;
}

import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { safeNextPath } from "@/lib/auth/next-path";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage(props: PageProps<"/sign-in">) {
  const params = await props.searchParams;
  const next = safeNextPath(params.next);

  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-card border border-line bg-panel p-6">
        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="mt-1 text-sm text-fg-secondary">
          Sign in to save teams and run Analyze beyond the free guest try.
        </p>
        <AuthForm mode="sign-in" next={next} />
        <p className="mt-4 text-sm text-fg-muted">
          New to Zenkai?{" "}
          <Link
            href={`/sign-up?next=${encodeURIComponent(next)}`}
            className="inline-flex min-h-touch items-center text-accent-soft-fg underline underline-offset-4 hover:text-accent"
          >
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}

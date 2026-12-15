import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { safeNextPath } from "@/lib/auth/next-path";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignUpPage(props: PageProps<"/sign-up">) {
  const params = await props.searchParams;
  const next = safeNextPath(params.next);

  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-card border border-line bg-panel p-6">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-fg-secondary">
          Email and password only. You can save teams and analyze lineups.
        </p>
        <AuthForm mode="sign-up" next={next} />
        <p className="mt-4 text-sm text-fg-muted">
          Already have an account?{" "}
          <Link
            href={`/sign-in?next=${encodeURIComponent(next)}`}
            className="inline-flex min-h-touch items-center text-accent-soft-fg underline underline-offset-4 hover:text-accent"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

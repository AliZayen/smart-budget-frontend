"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { loginRequest } from "@/lib/api";
import { persistSession } from "@/lib/auth-storage";
import {
  AuthShell,
  FieldWrap,
  IconLock,
  IconUser,
} from "@/app/auth/_components/AuthShell";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await loginRequest({ email: email.trim(), password });
      persistSession(data.user, data.tokens);
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="mb-8 text-2xl font-bold uppercase tracking-wide text-black">
        SIGN IN
      </h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <FieldWrap icon={<IconUser className="size-5" />}>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-transparent text-base text-neutral-800 outline-none placeholder:text-neutral-400"
          />
        </FieldWrap>

        <FieldWrap icon={<IconLock className="size-5" />}>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-transparent text-base text-neutral-800 outline-none placeholder:text-neutral-400"
          />
        </FieldWrap>

        {error ? (
          <p className="text-center text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-full rounded-xl bg-[#283568] py-3.5 text-center text-sm font-semibold uppercase tracking-wide text-white shadow-[0_10px_24px_-8px_rgba(40,53,104,0.65)] transition hover:bg-[#1f284f] disabled:opacity-60"
        >
          {loading ? "SIGN IN…" : "SIGN IN"}
        </button>
      </form>

      <div className="mt-6 flex flex-col gap-6 text-center">
        <Link
          href="/auth/forgot-password"
          className="text-sm text-neutral-400 hover:text-neutral-600"
        >
          Forgot Password?
        </Link>

        <p className="text-sm text-neutral-500">
          don&apos;t have a account?{" "}
          <Link
            href="/auth/sign-up"
            className="font-bold text-[#283568] hover:underline"
          >
            SIGN UP
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

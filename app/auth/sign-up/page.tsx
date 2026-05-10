"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { registerRequest } from "@/lib/api";
import { persistSession } from "@/lib/auth-storage";
import {
  AuthShell,
  FieldWrap,
  IconCurrency,
  IconEnvelope,
  IconLock,
  IconUser,
} from "@/app/auth/_components/AuthShell";

const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "CHF", "JPY"] as const;

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currency, setCurrency] = useState<string>("USD");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        ...(currency && currency !== "USD" ? { currency } : {}),
      };
      const data = await registerRequest(payload);
      persistSession(data.user, data.tokens);
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="mb-8 text-2xl font-bold uppercase tracking-wide text-black">
        SIGN UP
      </h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <FieldWrap icon={<IconUser className="size-5" />}>
          <input
            type="text"
            name="name"
            autoComplete="name"
            required
            placeholder="Mark Garnier"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-transparent text-base text-neutral-800 outline-none placeholder:text-neutral-400"
          />
        </FieldWrap>

        <FieldWrap icon={<IconEnvelope className="size-5" />}>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            placeholder="Mail id"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-transparent text-base text-neutral-800 outline-none placeholder:text-neutral-400"
          />
        </FieldWrap>

        <FieldWrap icon={<IconCurrency className="size-5" />}>
          <select
            name="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full cursor-pointer bg-transparent text-base text-neutral-800 outline-none"
            aria-label="Currency"
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </FieldWrap>

        <FieldWrap icon={<IconLock className="size-5" />}>
          <input
            type="password"
            name="password"
            autoComplete="new-password"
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
          {loading ? "SIGN UP…" : "SIGN UP"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-neutral-500">
        already have a account?{" "}
        <Link
          href="/auth/sign-in"
          className="font-bold text-[#283568] hover:underline"
        >
          SIGN IN
        </Link>
      </p>
    </AuthShell>
  );
}

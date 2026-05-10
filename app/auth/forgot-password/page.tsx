import Link from "next/link";

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 bg-white px-6 py-16 text-center text-neutral-600">
      <p className="text-lg text-neutral-800">Forgot password</p>
      <p className="max-w-sm text-sm">
        Password recovery is not wired yet. Use sign in if you already have an
        account, or contact support.
      </p>
      <Link href="/auth/sign-in" className="text-sm font-semibold text-[#283568]">
        Back to sign in
      </Link>
    </div>
  );
}

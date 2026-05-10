import type { ReactNode } from "react";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-white text-neutral-900">
      <div
        className="pointer-events-none absolute -right-24 -top-24 size-[280px] rounded-full bg-[#283568]/90"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-28 -left-20 size-[320px] rounded-full bg-neutral-200"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute left-1/2 top-24 size-[180px] -translate-x-1/2 rounded-full bg-neutral-100 md:left-auto md:right-[12%] md:translate-x-0"
        aria-hidden
      />

      <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
        <div className="rounded-2xl bg-[#F5F5F5] px-6 py-10 shadow-[0_18px_45px_-15px_rgba(40,53,104,0.35)]">
          {children}
        </div>
      </div>
    </div>
  );
}

export function IconUser({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export function IconEnvelope({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

export function IconLock({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export function IconCurrency({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
      <path d="M12 18V6" />
    </svg>
  );
}

type FieldWrapProps = {
  icon: ReactNode;
  children: ReactNode;
};

export function FieldWrap({ icon, children }: FieldWrapProps) {
  return (
    <label className="flex items-center gap-3 rounded-xl border border-transparent bg-white px-4 py-3 shadow-sm ring-1 ring-black/[0.06] focus-within:ring-2 focus-within:ring-[#283568]/40">
      <span className="shrink-0 text-neutral-400">{icon}</span>
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  );
}

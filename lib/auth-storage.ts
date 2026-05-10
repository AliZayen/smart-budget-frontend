export type AuthUser = {
  id: string;
  name: string;
  email: string;
  currency: string;
  created_at: string;
};

export type AuthTokens = {
  access: string;
  refresh: string;
};

const ACCESS_KEY = "smart_budget_access";
const REFRESH_KEY = "smart_budget_refresh";
const USER_KEY = "smart_budget_user";

export function persistSession(user: AuthUser, tokens: AuthTokens): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCESS_KEY, tokens.access);
  localStorage.setItem(REFRESH_KEY, tokens.refresh);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_KEY);
}

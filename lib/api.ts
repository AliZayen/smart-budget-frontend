import type { AuthTokens, AuthUser } from "./auth-storage";
import { getAccessToken } from "./auth-storage";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export type LoginPayload = {
  email: string;
  password: string;
};

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  currency?: string;
};

export type AuthSuccessResponse = {
  user: AuthUser;
  tokens: AuthTokens;
};

export type CategoryType = "income" | "expense";

export type Category = {
  id: string;
  user: string | null;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  is_default: boolean;
};

export type CreateCategoryPayload = {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
};

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as Record<string, unknown>;
    const detail = data.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as Record<string, unknown>;
      if (typeof first.msg === "string") return first.msg;
    }
    const message = data.message;
    if (typeof message === "string") return message;
  } catch {
    /* ignore */
  }
  return res.statusText || "Request failed";
}

function jsonHeaders(token?: string | null): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function loginRequest(
  payload: LoginPayload,
): Promise<AuthSuccessResponse> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<AuthSuccessResponse>;
}

export async function registerRequest(
  payload: RegisterPayload,
): Promise<AuthSuccessResponse> {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<AuthSuccessResponse>;
}

function requireToken(): string {
  const token = getAccessToken();
  if (!token) {
    throw new Error("Authentication required. Please sign in again.");
  }
  return token;
}

export async function getCategoriesRequest(): Promise<Category[]> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/categories`, {
    headers: jsonHeaders(token),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Category[]>;
}

export async function createCategoryRequest(
  payload: CreateCategoryPayload,
): Promise<Category> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/categories`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Category>;
}

export async function getCategoryDetailsRequest(id: string): Promise<Category> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/categories/${id}`, {
    headers: jsonHeaders(token),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Category>;
}

export async function updateCategoryRequest(
  id: string,
  payload: CreateCategoryPayload,
): Promise<Category> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/categories/${id}`, {
    method: "PUT",
    headers: jsonHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Category>;
}

export async function deleteCategoryRequest(id: string): Promise<void> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/categories/${id}`, {
    method: "DELETE",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
}

export type TransactionType = "income" | "expense";

export type Transaction = {
  id: string;
  user: string;
  category: string | null;
  amount: string;
  type: TransactionType;
  description: string;
  date: string;
  created_at: string;
};

export type TransactionPayload = {
  category: string | null;
  amount: string;
  type: TransactionType;
  description: string;
  date: string;
};

export type TransactionsSummary = {
  period: "monthly" | "weekly";
  summary: Array<{ type: TransactionType; total: string }>;
};

export type TransactionsFilters = {
  type?: TransactionType;
  date_from?: string;
  date_to?: string;
  category?: string;
};

function toQueryString(filters: TransactionsFilters = {}): string {
  const params = new URLSearchParams();
  if (filters.type) params.set("type", filters.type);
  if (filters.date_from) params.set("date_from", filters.date_from);
  if (filters.date_to) params.set("date_to", filters.date_to);
  if (filters.category) params.set("category", filters.category);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export async function getTransactionsRequest(
  filters: TransactionsFilters = {},
): Promise<Transaction[]> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/transactions${toQueryString(filters)}`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Transaction[]>;
}

export async function createTransactionRequest(
  payload: TransactionPayload,
): Promise<Transaction> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/transactions`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Transaction>;
}

export async function getTransactionDetailsRequest(id: string): Promise<Transaction> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/transactions/${id}`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Transaction>;
}

export async function updateTransactionRequest(
  id: string,
  payload: TransactionPayload,
): Promise<Transaction> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/transactions/${id}`, {
    method: "PUT",
    headers: jsonHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Transaction>;
}

export async function deleteTransactionRequest(id: string): Promise<void> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/transactions/${id}`, {
    method: "DELETE",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
}

export async function getTransactionsSummaryRequest(
  period: "monthly" | "weekly" = "monthly",
): Promise<TransactionsSummary> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/transactions/summary?period=${period}`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<TransactionsSummary>;
}

export async function getTransactionsBalanceRequest(): Promise<{ balance: string }> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/transactions/balance`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<{ balance: string }>;
}

export async function exportTransactionsCsvRequest(): Promise<Blob> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/transactions/export?format=csv`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.blob();
}

export type BudgetPeriod = "monthly" | "weekly";

export type Budget = {
  id: string;
  user: string;
  category: string;
  amount_limit: string;
  period: BudgetPeriod;
  start_date: string;
  end_date: string;
  progress: string;
  remaining_amount: string;
  is_exceeded: boolean;
};

export type BudgetPayload = {
  category: string;
  amount_limit: string;
  period: BudgetPeriod;
  start_date: string;
  end_date: string;
};

export async function getBudgetsRequest(): Promise<Budget[]> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/budgets`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Budget[]>;
}

export async function getBudgetRequest(id: string): Promise<Budget> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/budgets/${id}`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Budget>;
}

export async function createBudgetRequest(payload: BudgetPayload): Promise<Budget> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/budgets`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Budget>;
}

export async function updateBudgetRequest(id: string, payload: BudgetPayload): Promise<Budget> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/budgets/${id}`, {
    method: "PUT",
    headers: jsonHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<Budget>;
}

export async function deleteBudgetRequest(id: string): Promise<void> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/budgets/${id}`, {
    method: "DELETE",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
}

export type MonthlyReport = {
  month: number;
  year: number;
  income: string;
  expense: string;
  balance: string;
};

export type CategoryReportRow = {
  category__id: string | null;
  category__name: string | null;
  type: TransactionType;
  total: string;
};

export type ByCategoryReport = {
  results: CategoryReportRow[];
};

export type TrendReportRow = {
  month: string; // YYYY-MM
  type: TransactionType;
  total: string;
};

export type TrendsReport = {
  months: number;
  results: TrendReportRow[];
};

export type YearlyReport = {
  year: number;
  income: string;
  expense: string;
  balance: string;
};

export async function getMonthlyReportRequest(): Promise<MonthlyReport> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/reports/monthly`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<MonthlyReport>;
}

export async function getReportsByCategoryRequest(): Promise<ByCategoryReport> {
  const token = requireToken();
  const res = await fetch(`${API_BASE}/api/reports/by-category`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<ByCategoryReport>;
}

export async function getReportsTrendsRequest(months = 6): Promise<TrendsReport> {
  const token = requireToken();
  const params = new URLSearchParams();
  params.set("months", String(months));
  const res = await fetch(`${API_BASE}/api/reports/trends?${params.toString()}`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<TrendsReport>;
}

export async function getYearlyReportRequest(year?: number): Promise<YearlyReport> {
  const token = requireToken();
  const params = new URLSearchParams();
  if (typeof year === "number" && Number.isFinite(year)) {
    params.set("year", String(year));
  }
  const query = params.toString();
  const res = await fetch(`${API_BASE}/api/reports/yearly${query ? `?${query}` : ""}`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return res.json() as Promise<YearlyReport>;
}

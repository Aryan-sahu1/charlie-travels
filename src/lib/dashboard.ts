import "server-only";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
export async function requireDashboard() {
  if (!(await isAdmin())) redirect("/login");
}
export type DashboardSearch = Promise<{
  q?: string | string[];
  status?: string | string[];
  page?: string | string[];
  saved?: string | string[];
}>;
export function listFilters(value: Awaited<DashboardSearch>) {
  const query = typeof value.q === "string" ? value.q : "";
  const page = typeof value.page === "string" ? value.page : "";
  return {
    query: query.slice(0, 200),
    status: value.status === "draft" || value.status === "published" ? value.status : "all",
    page: /^\d{1,6}$/.test(page) ? Number(page) : 1,
  };
}

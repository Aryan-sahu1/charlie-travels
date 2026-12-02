export function postListUrl(
  base: string,
  { status = "all", query = "", page = 1 }: { status?: string; query?: string; page?: number },
) {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  return base + (params.size ? `?${params}` : "");
}

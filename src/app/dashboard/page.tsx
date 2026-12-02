import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireDashboard } from "@/lib/dashboard";
import DashboardLoading from "@/components/dashboard/DashboardLoading";
export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardRedirect />
    </Suspense>
  );
}
async function DashboardRedirect() {
  await requireDashboard();
  return redirect("/dashboard/blogs");
}

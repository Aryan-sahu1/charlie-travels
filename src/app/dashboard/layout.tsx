import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { requireDashboard } from "@/lib/dashboard";
import DashboardShell from "@/components/dashboard/DashboardShell";
import DashboardLoading from "@/components/dashboard/DashboardLoading";
import "@/styles/blog.css";
import "@/styles/dashboard.css";
export const metadata: Metadata = {
  title: "Content studio",
  robots: { index: false, follow: false },
};
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <AuthorizedLayout>{children}</AuthorizedLayout>
    </Suspense>
  );
}
async function AuthorizedLayout({ children }: { children: ReactNode }) {
  await requireDashboard();
  return <DashboardShell>{children}</DashboardShell>;
}

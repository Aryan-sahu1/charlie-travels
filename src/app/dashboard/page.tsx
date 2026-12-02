import type { Metadata } from "next";
import DashboardGate from "@/components/login/DashboardGate";
import "@/styles/login.css";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return <DashboardGate />;
}

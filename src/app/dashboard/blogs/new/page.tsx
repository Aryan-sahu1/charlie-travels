import { Suspense } from "react";
import type { Metadata } from "next";
import { requireDashboard } from "@/lib/dashboard";
import { blankPost } from "@/lib/content-types";
import PostEditor from "@/components/dashboard/PostEditor";
import DashboardLoading from "@/components/dashboard/DashboardLoading";
export const metadata: Metadata = { title: "New article" };
export default function NewPostPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <NewPost />
    </Suspense>
  );
}
async function NewPost() {
  await requireDashboard();
  return <PostEditor key="new" initialPost={{ ...blankPost }} />;
}

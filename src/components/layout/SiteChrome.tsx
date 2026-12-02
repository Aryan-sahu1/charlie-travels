"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import PageMotion from "@/components/ui/PageMotion";

export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (pathname.startsWith("/dashboard")) {
    return <div className="admin-site-content">{children}</div>;
  }

  return (
    <>
      <PageMotion />
      <Header />
      <div className="site-content">{children}</div>
      <Footer />
    </>
  );
}

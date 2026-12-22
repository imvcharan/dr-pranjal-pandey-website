"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import styles from "./admin.module.scss";

export function AdminFrame({ children }: { children: ReactNode }) {
  const isLoginPage = usePathname()?.replace(/\/+$/, "") === "/admin/login";

  return (
    <div className={`adminFrame ${styles.adminFrame} ${isLoginPage ? styles.loginFrame : ""}`}>
      {children}
    </div>
  );
}

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon, SecurityCheckIcon } from "@hugeicons/core-free-icons";
import { BrandLockup } from "@/components/brand";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { docs, repository } from "@/components/landing/links";
import "./auth.css";

async function Copyright() {
  await connection();
  return <>© {new Date().getFullYear()} RequestFlow</>;
}

export function Assurance({ children }: { children: ReactNode }) {
  return (
    <p className="rf-assurance">
      <HugeiconsIcon icon={SecurityCheckIcon} size={16} aria-hidden />
      {children}
    </p>
  );
}

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="rf-auth">
      <header>
        <div className="rf-auth-bar">
          <Link href="/" className="rf-brand"><BrandLockup /></Link>
          <Link href="/" className="rf-back" aria-label="Back to home">
            <HugeiconsIcon icon={ArrowLeft02Icon} size={16} aria-hidden />
            Home
          </Link>
          <ThemeSwitcher />
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>{children}</main>

      <footer>
        <div className="rf-auth-bar">
          <span><Suspense fallback="© RequestFlow"><Copyright /></Suspense></span>
          <Link href="/status">Status</Link>
          <a href={repository}>GitHub</a>
          <a href={docs}>Documentation</a>
        </div>
      </footer>
    </div>
  );
}

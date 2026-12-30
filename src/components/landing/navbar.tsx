"use client";

import { useEffect, useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { GithubIcon, Menu01Icon } from "@hugeicons/core-free-icons";
import { BrandLockup } from "@/components/brand";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { navigation, repository } from "./links";

export function Navbar({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [raised, setRaised] = useState(false);
  const [active, setActive] = useState("");

  useEffect(() => {
    const top = new IntersectionObserver(([entry]) => setRaised(!entry.isIntersecting));
    top.observe(document.getElementById("top")!);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(entry.target.id);
        else setActive(current => current === entry.target.id ? "" : current);
      }
    }, { rootMargin: "-18% 0px -55% 0px" });
    for (const [id] of navigation) observer.observe(document.getElementById(id)!);
    return () => {
      top.disconnect();
      observer.disconnect();
    };
  }, []);

  const links = navigation.map(([id, label]) => (
    <a key={id} href={"#" + id} aria-current={active === id ? "location" : undefined}
      onClick={() => setOpen(false)} className="rf-nav-link">
      {label}
    </a>
  ));

  return (
    <header className="rf-header" data-raised={raised}>
      <a href="#top" className="rf-brand" aria-label="RequestFlow home">
        <BrandLockup size="md" />
      </a>
      <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">{links}</nav>
      <div className="flex items-center gap-1">
        <div className="mr-3 hidden items-center gap-1 border-r pr-4 sm:flex">
          <a className="rf-icon" href={repository} aria-label="GitHub">
            <HugeiconsIcon icon={GithubIcon} size={21} aria-hidden />
          </a>
          <ThemeSwitcher />
        </div>
        {children}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger aria-label="Open navigation" className="rf-icon lg:hidden">
            <HugeiconsIcon icon={Menu01Icon} size={22} aria-hidden />
          </SheetTrigger>
          <SheetContent className="max-w-sm gap-5 p-6 motion-reduce:transition-none">
            <SheetTitle>RequestFlow</SheetTitle>
            <nav aria-label="Mobile" className="grid gap-2">
              {links}
              <a href={repository} className="rf-nav-link" onClick={() => setOpen(false)}>GitHub</a>
            </nav>
            <div className="flex items-center justify-between border-t pt-4">Theme <ThemeSwitcher /></div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

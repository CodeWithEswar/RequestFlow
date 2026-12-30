"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { BrandMark } from "@/components/brand";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";

const subscribe = () => () => {};

export function Preview({ screen, title, hero = false }: {
  screen: string;
  title: string;
  hero?: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const theme = mounted && resolvedTheme === "dark" ? "dark" : "light";
  const src = "/assets/landing/" + screen + "-" + theme + ".webp";

  return (
    <div className="rf-frame">
      <div className="rf-window">
        <div className="rf-chrome">
          <span aria-hidden className="rf-dots" />
          <BrandMark size={17} decorative />
          RequestFlow <span className="opacity-50">/</span> {title}
          <a href={src} target="_blank" rel="noopener" className="rf-expand"
            aria-label={"Open full-size " + title + " screenshot in a new tab"}>
            <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden />
          </a>
        </div>
        <Image width={2016} height={1400} src={src} unoptimized
          loading={hero ? "eager" : "lazy"}
          alt={"RequestFlow " + title + " with seeded Local demo data"}
          className="block h-auto w-full" />
      </div>
    </div>
  );
}

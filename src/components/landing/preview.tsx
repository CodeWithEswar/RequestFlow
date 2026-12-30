"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { BrandMark } from "@/components/brand";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";

const subscribe = () => () => {};

// Intrinsic pixel sizes reserve the right space before each screenshot loads.
const previews = {
  creator: {
    desktop: [2016, 1497], mobile: [780, 1392],
    alt: "Creator dashboard with five requests, one draft and one request awaiting review.",
  },
  reviewer: {
    desktop: [2016, 1458], mobile: [780, 1392],
    alt: "Reviewer dashboard showing pending, approved and rejected requests.",
  },
  requests: {
    desktop: [2016, 1194], mobile: [780, 1520],
    alt: "My requests with status counts, search, filters and five demo requests.",
  },
  review: {
    desktop: [2016, 1107], mobile: [780, 1668],
    alt: "Review center showing submitted and resolved requests, their creators and review times.",
  },
  details: {
    desktop: [1776, 990], mobile: [780, 1700],
    alt: "Approved travel reimbursement with its description, workflow progress and activity history.",
  },
  history: {
    desktop: [2016, 1230], mobile: [780, 1492],
    alt: "Activity timeline grouped by date with status changes and the people who made them.",
  },
  search: {
    desktop: [1776, 1086], mobile: [860, 1276],
    alt: "Command search results for requests and workspace navigation.",
  },
} as const;

export function Preview({ screen, title, hero = false }: {
  screen: keyof typeof previews;
  title: string;
  hero?: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const theme = mounted && resolvedTheme === "dark" ? "dark" : "light";
  const { desktop, mobile, alt } = previews[screen];
  const base = `/assets/landing/${screen}-${theme}`;
  const desktopSrc = `${base}.webp`;
  const mobileSrc = `${base}-mobile.webp`;

  return (
    <div className="rf-frame">
      <div className="rf-window">
        <div className="rf-chrome">
          <span aria-hidden className="rf-dots" />
          <BrandMark size={17} decorative />
          RequestFlow <span className="opacity-50">/</span> {title}
          {[desktopSrc, mobileSrc].map(src => (
            <a key={src} href={src} target="_blank" rel="noopener"
              className={src === mobileSrc ? "rf-expand rf-expand-mobile" : "rf-expand rf-expand-desktop"}
              aria-label={"Open full-size " + title + " screenshot in a new tab"}>
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden />
            </a>
          ))}
        </div>
        <picture>
          <source media="(max-width: 600px)" srcSet={mobileSrc} width={mobile[0]} height={mobile[1]} />
          <Image width={desktop[0]} height={desktop[1]} src={desktopSrc} unoptimized
            loading={hero ? "eager" : "lazy"} alt={alt} className="block h-auto w-full" />
        </picture>
      </div>
    </div>
  );
}

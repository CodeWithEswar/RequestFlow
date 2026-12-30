"use client";

import { useEffect, useId, useRef } from "react";
import { inView } from "motion";
import "./empty-state-art.css";

export type EmptyStateArtwork =
  | "requests"
  | "submitted"
  | "search"
  | "review"
  | "activity"
  | "error"
  | "notFound";

function DocumentArt({ plate, accent, artwork }: {
  plate: string;
  accent: string;
  artwork: "requests" | "submitted" | "search";
}) {
  return (
    <>
      <g data-part="back">
        <rect x="36" y="17" width="52" height="62" rx="9" fill="#6e86ae" stroke="#a6bcdf"
          transform="rotate(-12 62 48)" />
      </g>
      <g data-part="surface">
        <path d="M55 14h24l16 16v40a8 8 0 0 1-8 8H55a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8Z"
          fill={plate} stroke="#f6faff" strokeWidth="1.2" />
        <path d="M79 14v11a5 5 0 0 0 5 5h11" fill="#8da5c9" />
        <path d="M58 38h19m-19 9h24m-24 9h15m-15 9h10"
          stroke="#526684" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g data-part="accent">
        <circle cx="100" cy="63" r="19" fill="#244eab" />
        <circle cx="100" cy="61" r="19" fill={accent} stroke="#acd3ff" />
        {artwork === "submitted" ? (
          <>
            <path d="m89 59 22-8-6 21-5-6-5 3 1-6z" fill="#fff" />
            <path d="m96 63 15-12-11 15-5 3z" fill="#b8d9ff" />
          </>
        ) : artwork === "search" ? (
          <path data-part="trace" d="M104 59a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.7 4.2 5.7 5.7"
            pathLength="1" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
        ) : (
          <path data-part="trace" d="M100 54v14m-7-7h14"
            pathLength="1" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        )}
      </g>
    </>
  );
}

function ReviewArt({ plate, mint }: { plate: string; mint: string }) {
  return (
    <>
      <g data-part="surface">
        <path d="M39 28h66c4 0 7 2 9 6l10 22v17c0 4-3 7-7 7H27c-4 0-7-3-7-7V56l10-22c2-4 5-6 9-6Z"
          fill="#8499b9" stroke="#adc1dc" />
        <path d="M36 35h72c2 0 3 2 4 4l7 16H25l7-16c1-2 2-4 4-4Z" fill="#344969" />
        <path d="M20 56h36l5 8h22l5-8h36v14c0 4-3 7-7 7H27c-4 0-7-3-7-7Z"
          fill={plate} stroke="#d5e2f3" strokeLinejoin="round" />
      </g>
      <g data-part="accent">
        <circle cx="72" cy="34" r="19" fill="#167556" />
        <circle cx="72" cy="32" r="19" fill={mint} stroke="#b5ffe0" />
        <path data-part="trace" d="m63 32 6 6 11-12" pathLength="1"
          stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  );
}

function ActivityArt({ plate, accent }: { plate: string; accent: string }) {
  return (
    <>
      <g data-part="back">
        <rect x="37" y="18" width="80" height="56" rx="10" fill="#6e86ae" stroke="#a6bcdf"
          transform="rotate(8 77 46)" />
      </g>
      <g data-part="surface">
        <rect x="23" y="21" width="92" height="56" rx="11" fill={plate} stroke="#dce8f8" />
        <path d="M33 33h79" stroke="#91a4c0" opacity=".6" />
        <path d="M33 66h68M33 57h68M33 48h68" stroke="#91a4c0" strokeDasharray="3 4" opacity=".5" />
        <path data-part="trace" d="M33 56h15l8-13 12 19 9-12h25" pathLength="1"
          stroke="#2563c4" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g data-part="accent">
        <circle cx="106" cy="49" r="11" fill={accent} stroke="#b7d9ff" />
        <circle cx="106" cy="49" r="3.2" fill="#fff" />
      </g>
    </>
  );
}

function ErrorArt({ plate, coral }: { plate: string; coral: string }) {
  return (
    <>
      <g data-part="back">
        <rect
          x="32"
          y="20"
          width="74"
          height="54"
          rx="10"
          fill="#6e86ae"
          stroke="#a6bcdf"
          transform="rotate(-8 69 47)"
        />
      </g>
      <g data-part="surface">
        <path
          d="M47 64h52a13 13 0 0 0 2.5-25.8A18 18 0 0 0 67.5 34 15 15 0 0 0 47 64Z"
          fill={plate}
          stroke="#f6faff"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
      <g data-part="accent">
        <circle cx="96" cy="59" r="18" fill="#991b1b" />
        <circle cx="96" cy="57" r="18" fill={coral} stroke="#fecaca" />
        <path
          data-part="trace"
          d="M96 49v9"
          pathLength="1"
          stroke="#fff"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="96" cy="64" r="2" fill="#fff" />
      </g>
    </>
  );
}

function NotFoundArt({ plate, accent }: { plate: string; accent: string }) {
  return (
    <>
      <g data-part="back">
        <rect
          x="30"
          y="18"
          width="66"
          height="58"
          rx="10"
          fill="#6e86ae"
          stroke="#a6bcdf"
          transform="rotate(-10 63 47)"
        />
      </g>
      <g data-part="surface">
        <rect
          x="44"
          y="18"
          width="64"
          height="58"
          rx="10"
          fill={plate}
          stroke="#f6faff"
          strokeWidth="1.2"
        />
        <path
          d="M55 34h26m-26 9h36m-36 9h18"
          stroke="#526684"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".75"
        />
      </g>
      <g data-part="accent">
        <circle cx="98" cy="59" r="18" fill="#244eab" />
        <circle cx="98" cy="57" r="18" fill={accent} stroke="#acd3ff" />
        <path
          data-part="trace"
          d="M101 54a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.5 4.4 5.5 5.5"
          pathLength="1"
          stroke="#fff"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}

export function EmptyStateArt({ artwork }: { artwork: EmptyStateArtwork }) {
  const id = useId();
  const graphic = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const element = graphic.current;
    if (!element) return;
    return inView(element, () => {
      element.setAttribute("data-in-view", "");
    }, { amount: 0.35 });
  }, []);

  const plate = `url(#${id}-plate)`;
  const blue = `url(#${id}-blue)`;
  const mint = `url(#${id}-mint)`;
  const coral = `url(#${id}-coral)`;

  return (
    <svg
      ref={graphic}
      className="rf-empty-art"
      data-artwork={artwork}
      width="144"
      height="96"
      viewBox="0 0 144 96"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id + "-plate"} x2="0" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".55" stopColor="#dce7f7" />
          <stop offset="1" stopColor="#a1b3ce" />
        </linearGradient>
        <linearGradient id={id + "-blue"} x2="0" y2="1">
          <stop stopColor="#8bc7ff" />
          <stop offset=".5" stopColor="#4c91f5" />
          <stop offset="1" stopColor="#2a58c2" />
        </linearGradient>
        <linearGradient id={id + "-mint"} x2="0" y2="1">
          <stop stopColor="#83f0c9" />
          <stop offset=".5" stopColor="#37c59a" />
          <stop offset="1" stopColor="#128661" />
        </linearGradient>
        <linearGradient id={id + "-coral"} x2="0" y2="1">
          <stop stopColor="#fca5a5" />
          <stop offset=".5" stopColor="#ef4444" />
          <stop offset="1" stopColor="#b91c1c" />
        </linearGradient>
      </defs>
      <ellipse cx="72" cy="85" rx="43" ry="3.5" fill="#617da6" opacity=".18" />
      {artwork === "review" ? (
        <ReviewArt plate={plate} mint={mint} />
      ) : artwork === "activity" ? (
        <ActivityArt plate={plate} accent={blue} />
      ) : artwork === "error" ? (
        <ErrorArt plate={plate} coral={coral} />
      ) : artwork === "notFound" ? (
        <NotFoundArt plate={plate} accent={blue} />
      ) : (
        <DocumentArt plate={plate} accent={blue} artwork={artwork} />
      )}
    </svg>
  );
}

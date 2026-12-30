import { useId } from "react";
import type { WorkspaceType } from "@/types/workspace";
import "./workspace-art.css";

function CloudArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id + "-cloud"} x2="0" y2="1">
          <stop stopColor="#d6efff" />
          <stop offset=".46" stopColor="#79baff" />
          <stop offset="1" stopColor="#2765e3" />
        </linearGradient>
        <linearGradient id={id + "-badge"} x2=".4" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#c3d5ed" />
        </linearGradient>
        <linearGradient id={id + "-user"} x2="0" y2="1">
          <stop stopColor="#5486e2" />
          <stop offset="1" stopColor="#22439b" />
        </linearGradient>
      </defs>
      <ellipse cx="87" cy="87" rx="49" ry="4" fill="#546a97" opacity=".16" />
      <g data-part="cloud">
        <path d="M51 77a22 22 0 0 1 0-44 33 33 0 0 1 64-2 23 23 0 0 1 1 46Z" fill="#22479e" />
        <path d="M51 74a22 22 0 0 1 0-44 33 33 0 0 1 64-2 23 23 0 0 1 1 46Z"
          fill={`url(#${id}-cloud)`} stroke="#a2d1ff" strokeWidth="1.5" />
        <path data-part="gleam" d="M57 31a27 27 0 0 1 27-19"
          stroke="#fff" strokeOpacity=".8" pathLength="1" strokeDasharray="1" strokeLinecap="round" strokeWidth="3" />
        <path d="M52 31a22 22 0 0 1 16 8" stroke="#f0faff" strokeWidth="2" opacity=".36" />
      </g>
      <g data-part="badge">
        <rect x="103" y="40" width="46" height="52" rx="12" fill="#425987" />
        <rect x="103" y="38" width="46" height="51" rx="12" fill={`url(#${id}-badge)`} stroke="#fff" strokeWidth="1.5" />
        <rect x="121" y="43" width="10" height="3" rx="1.5" fill="#8296b5" />
        <circle cx="126" cy="58" r="7" fill={`url(#${id}-user)`} />
        <path d="M113 78a13 11 0 0 1 26 0q0 2-2 2h-22q-2 0-2-2" fill={`url(#${id}-user)`} />
      </g>
    </>
  );
}

function LocalArt({ id }: { id: string }) {
  const shell = `url(#${id}-shell)`;
  return (
    <>
      <defs>
        <linearGradient id={id + "-shell"} x2="0" y2="1">
          <stop stopColor="#f8fbff" />
          <stop offset="1" stopColor="#8da1bd" />
        </linearGradient>
        <linearGradient id={id + "-screen"} x2=".8" y2="1">
          <stop stopColor="#42587e" />
          <stop offset="1" stopColor="#101d36" />
        </linearGradient>
        <linearGradient id={id + "-disk"}>
          <stop stopColor="#228865" />
          <stop offset=".32" stopColor="#5edfb2" />
          <stop offset=".6" stopColor="#39c797" />
          <stop offset="1" stopColor="#0b7754" />
        </linearGradient>
      </defs>
      <ellipse cx="89" cy="86" rx="69" ry="5" fill="#546a97" opacity=".16" />
      <g data-part="laptop">
        <rect x="31" y="8" width="106" height="71" rx="9" fill={shell} stroke="#96a7c1" />
        <rect x="36" y="13" width="96" height="61" rx="5" fill={`url(#${id}-screen)`} />
        <circle cx="44" cy="21" r="2" fill="#b6c8e0" />
        <circle cx="51" cy="21" r="2" fill="#b6c8e0" />
        <circle cx="58" cy="21" r="2" fill="#b6c8e0" />
        <path data-part="prompt" d="m58 36 10 9-10 9m19 0h15"
          pathLength="1" strokeDasharray="1" stroke="#b7dbff" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M30 75h107l13 5q0 5-8 5H24q-8 0-8-5z" fill={shell} stroke="#92a4bf" />
        <path d="M72 76h22" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
      </g>
      {[73, 60, 47].map((y, index) => (
        <g key={y} data-part="disk" style={{ animationDelay: `${300 + 120 * index}ms` }}>
          <path d={`M109 ${y}v11a25 7 0 0 0 50 0V${y}`} fill={`url(#${id}-disk)`} />
          <ellipse cx="134" cy={y} rx="25" ry="7"
            fill={y === 47 ? "#a1f2d6" : "#135941"} stroke={y === 47 ? "#d6fff1" : undefined} />
        </g>
      ))}
    </>
  );
}

export function WorkspaceArt({ type }: { type: WorkspaceType }) {
  const id = useId();
  return (
    <svg className="rf-workspace-art" width="180" height="96" viewBox="0 0 180 96" fill="none" aria-hidden="true">
      {type === "cloud" ? <CloudArt id={id} /> : <LocalArt id={id} />}
    </svg>
  );
}

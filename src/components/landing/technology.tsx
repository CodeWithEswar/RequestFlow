import { HugeiconsIcon } from "@hugeicons/react";
import {
  BrowserIcon, SecurityCheckIcon, Database01Icon, FlowConnectionIcon, FingerprintScanIcon,
  Layers01Icon, CodeSquareIcon, Key01Icon,
} from "@hugeicons/core-free-icons";
import { Reveal } from "./reveal";
import { TechBadge, type TechIconId } from "./tech-icons";

const layers = [
  [BrowserIcon, "Interface", "Choose a request action."],
  [SecurityCheckIcon, "API", "Check the request origin for writes."],
  [FingerprintScanIcon, "Session", "Verify the signed-in identity."],
  [Layers01Icon, "Workspace", "Use the matching database."],
  [CodeSquareIcon, "Validation", "Check the ID and input."],
  [Key01Icon, "Permissions", "Check role and ownership."],
  [FlowConnectionIcon, "Workflow", "Verify the current status."],
  [Database01Icon, "Transaction", "Save the change and event together."],
] as const;

export function Architecture() {
  return (
    <Reveal className="rf-layers">
      {layers.map(([icon, title, description], index) => (
        <div key={title}>
          <span className="rf-layer-icon">
            <HugeiconsIcon icon={icon} size={22} aria-hidden />
          </span>
          {index < layers.length - 1 && (
            <svg aria-hidden viewBox="0 0 100 12" preserveAspectRatio="none" fill="none" stroke="currentColor">
              <path d="M0 6h100m-53-4 6 4-6 4" />
            </svg>
          )}
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      ))}
    </Reveal>
  );
}

const stack: ReadonlyArray<readonly [TechIconId, string, string]> = [
  ["nextjs", "Next.js", "App Router"],
  ["react", "React", "Interface"],
  ["typescript", "TypeScript", "Type checking"],
  ["tailwindcss", "Tailwind CSS", "Styling"],
  ["prisma", "Prisma", "Dual-provider ORM"],
  ["database", "PostgreSQL & SQLite", "Cloud & Local storage"],
  ["supabase", "Supabase", "Auth & Postgres"],
  ["zod", "Zod", "Input validation"],
  ["tanstack", "TanStack Query", "Server state"],
  ["vitest", "Vitest", "Automated tests"],
];

export function Technology() {
  return (
    <ul className="rf-stack">
      {stack.map(([icon, title, purpose]) => (
        <li key={title}>
          <TechBadge id={icon} />
          <div><h3>{title}</h3><p>{purpose}</p></div>
        </li>
      ))}
    </ul>
  );
}

import { HugeiconsIcon } from "@hugeicons/react";
import {
  BrowserIcon, SecurityCheckIcon, Database01Icon, FlowConnectionIcon, FingerprintScanIcon,
  Layers01Icon, CodeSquareIcon, TypescriptIcon, ReactIcon, TailwindcssIcon, SqlIcon,
  Key01Icon, TestTube01Icon, ServerIcon, DatabaseSyncIcon, SourceCodeIcon,
} from "@hugeicons/core-free-icons";
import { Reveal } from "./reveal";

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

const stack = [
  [ServerIcon, "Next.js", "App Router"],
  [ReactIcon, "React", "Interface"],
  [TypescriptIcon, "TypeScript", "Type checking"],
  [TailwindcssIcon, "Tailwind CSS", "Styling"],
  [Database01Icon, "Prisma", "Dual-provider ORM"],
  [SqlIcon, "PostgreSQL & SQLite", "Cloud & Local storage"],
  [Key01Icon, "Supabase", "Auth & Postgres"],
  [SourceCodeIcon, "Zod", "Input validation"],
  [DatabaseSyncIcon, "TanStack Query", "Server state"],
  [TestTube01Icon, "Vitest", "Automated tests"],
] as const;

export function Technology() {
  return (
    <ul className="rf-stack">
      {stack.map(([icon, title, purpose]) => (
        <li key={title}>
          <HugeiconsIcon icon={icon} size={24} aria-hidden />
          <div><h3>{title}</h3><p>{purpose}</p></div>
        </li>
      ))}
    </ul>
  );
}

import { HugeiconsIcon } from "@hugeicons/react";
import { Database01Icon, FlowConnectionIcon, SecurityCheckIcon, TaskDone01Icon } from "@hugeicons/core-free-icons";
import { AnalyticsArt, HistoryArt, PermissionArt, PersistenceArt, WorkflowArt, WorkspaceArt } from "./feature-art";
import { Reveal } from "./reveal";

const highlights = [
  [SecurityCheckIcon, "Role-based access"],
  [FlowConnectionIcon, "Controlled transitions"],
  [Database01Icon, "Persistent storage"],
  [TaskDone01Icon, "Traceable decisions"],
] as const;

export function Highlights() {
  return (
    <ul className="rf-highlights">
      {highlights.map(([icon, title]) => (
        <li key={title}><HugeiconsIcon icon={icon} size={21} aria-hidden />{title}</li>
      ))}
    </ul>
  );
}

const features = [
  {
    title: "Workflow engine",
    text: "One set of rules checks every change, from the first draft to the final decision.",
    art: <WorkflowArt />,
  },
  {
    title: "Role-based authorization",
    text: "The server checks your role and who owns the request before allowing an action.",
    art: <PermissionArt />,
  },
  {
    title: "Workflow history",
    text: "Follow the timeline to see who acted, what changed and when.",
    art: <HistoryArt />,
  },
  {
    title: "Dashboard analytics",
    text: "Check your workload, compare activity across dates and see which requests need attention.",
    art: <AnalyticsArt />,
  },
  {
    title: "Two workspaces",
    text: "Sign in with Google in Cloud or use the Local demo identities. Each workspace keeps its own data.",
    art: <WorkspaceArt />,
  },
  {
    title: "Reliable persistence",
    text: "A single database transaction saves the status change and its history entry together.",
    art: <PersistenceArt />,
  },
];

export function Features() {
  return (
    <Reveal className="rf-bento">
      {features.map(({ title, text, art }) => (
        <article key={title}>
          <div className="rf-art">{art}</div>
          <h3>{title}</h3>
          <p>{text}</p>
        </article>
      ))}
    </Reveal>
  );
}

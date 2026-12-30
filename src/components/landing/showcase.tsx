"use client";

import { Tabs } from "@base-ui/react/tabs";
import { AppIcon } from "@/components/icons";
import { Preview } from "./preview";

const roles = [
  ["creator", "Creator", "Create and manage drafts, submit requests for review and follow each decision in the activity history."],
  ["reviewer", "Reviewer", "Inspect submitted requests, approve or reject them and revisit decisions in your review history."],
] as const;

const screens = [
  ["creator", "Overview", "Check request totals, status distribution and activity over time."],
  ["requests", "My Requests", "Find a draft or filter your requests by status."],
  ["review", "Review Center", "See which requests are waiting for your decision in the review queue."],
  ["details", "Request Details", "Read the original request alongside its current status and history."],
  ["history", "Activity", "Follow status changes by date or filter the timeline by request, person or status."],
  ["search", "Command Search", "Press Ctrl or ⌘ + K in the app to find requests, pages and actions."],
] as const;

export function Showcase({ mode }: { mode: "roles" | "gallery" }) {
  const isRole = mode === "roles";
  const items = isRole ? roles : screens;
  return (
    <Tabs.Root defaultValue={isRole ? "reviewer" : "creator"}>
      <Tabs.List
        activateOnFocus
        aria-label={isRole ? "Role preview" : "Application screens"}
        className={isRole ? "rf-tabs rf-role-tabs" : "rf-tabs"}
        onFocus={({ currentTarget, target }) => {
          if (currentTarget.scrollWidth > currentTarget.clientWidth) {
            target.scrollIntoView({ block: "nearest", inline: "nearest" });
          }
        }}
      >
        {items.map(([key, title]) => (
          <Tabs.Tab key={key} value={key}>
            {isRole && <AppIcon name={key === "creator" ? "creator" : "reviewer"} />}
            {title}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      <div className="rf-panels">
        {items.map(([key, title, description]) => (
          <Tabs.Panel key={key} value={key} className="rf-panel">
            <p className="rf-description">{description}</p>
            <Preview screen={key} title={isRole ? title + " dashboard" : title} />
          </Tabs.Panel>
        ))}
      </div>
    </Tabs.Root>
  );
}

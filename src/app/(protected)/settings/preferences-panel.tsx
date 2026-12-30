"use client";

import { useSidebar } from "@/hooks/use-sidebar";
import { useRequestsViewMode } from "@/hooks/use-requests-view";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import { Button } from "@/components/ui/button";

interface PreferencesPanelProps {
  role: UserRole;
}

export function PreferencesPanel({ role }: PreferencesPanelProps) {
  const { isCollapsed, setCollapsed } = useSidebar();
  const { viewMode, setViewMode } = useRequestsViewMode();
  const isCreator = role === USER_ROLES.CREATOR;

  return (
    <div className="@container/prefs divide-y">
      <Preference
        label="Desktop sidebar"
        options={["Expanded", "Collapsed"]}
        selected={isCollapsed ? "Collapsed" : "Expanded"}
        onSelect={(value) => setCollapsed(value === "Collapsed")}
      />
      {isCreator && (
        <Preference
          label="My requests layout"
          options={["Table", "Grid"]}
          selected={viewMode === "table" ? "Table" : "Grid"}
          onSelect={(value) => setViewMode(value === "Table" ? "table" : "grid")}
        />
      )}
    </div>
  );
}

function Preference({
  label, options, selected, onSelect,
}: {
  label: string;
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 @[21rem]/prefs:flex-row @[21rem]/prefs:items-center @[21rem]/prefs:justify-between">
      <p className="text-[13px] font-medium">{label}</p>
      <div
        role="group"
        aria-label={`${label} preference`}
        className="grid shrink-0 grid-cols-2 rounded-lg bg-muted p-0.5 @[21rem]/prefs:w-48"
      >
        {options.map((option) => (
          <Button
            key={option}
            type="button"
            variant="ghost"
            aria-pressed={selected === option}
            onClick={() => onSelect(option)}
            className="rounded-md px-2 text-xs text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs @[21rem]/prefs:h-8"
          >
            {option}
          </Button>
        ))}
      </div>
    </div>
  );
}

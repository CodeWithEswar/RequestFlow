"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ComputerIcon,
  Loading03Icon,
  Moon02Icon,
  Search01Icon,
  Sun03Icon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/shared/status-badge";
import { NavIcon } from "@/components/shell/nav-icons";
import {
  getRequestDetailHref,
  type NavigationItem,
  type QuickActionItem,
} from "@/config/navigation.config";
import type { UserRole } from "@/constants/roles";
import { requestsApi } from "@/features/requests/api/requests.api";
import type { SerializedRequest } from "@/types/request";
import { cn } from "@/lib/utils";

interface CommandSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: UserRole;
  navigationItems: NavigationItem[];
  quickActions: QuickActionItem[];
}

interface CommandOption {
  id: string;
  group: "Requests" | "Navigation" | "Actions" | "Preferences";
  label: string;
  description?: string;
  onSelect: () => void;
  renderLeading: () => React.ReactNode;
  renderTrailing?: () => React.ReactNode;
}

const SEARCH_DEBOUNCE_MS = 250;

export function CommandSearch({
  open,
  onOpenChange,
  role,
  navigationItems,
  quickActions,
}: CommandSearchProps) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const listId = useId();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [results, setResults] = useState<SerializedRequest[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState("");

  const closeDialog = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  // Global Ctrl/Cmd + K shortcut with cleanup and focus tracking.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!open) {
          lastFocusedRef.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
          setQuery("");
          setActiveIndex(0);
          setResults([]);
          setSearchError(null);
          setSearchedQuery("");
          onOpenChange(true);
        } else {
          onOpenChange(false);
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  // Focus input when opened; restore focus when closed.
  useEffect(() => {
    if (open) {
      const raf = window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(raf);
    }

    const previous = lastFocusedRef.current;
    if (previous && document.contains(previous)) {
      window.requestAnimationFrame(() => {
        previous.focus();
      });
      lastFocusedRef.current = null;
    }
    return undefined;
  }, [open]);

  // Debounced authorized request search with abort cancellation.
  useEffect(() => {
    if (!open) return;

    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const data = await requestsApi.listRequests(
          { search: trimmed, pageSize: 6 },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setResults(data.items);
          setSearchedQuery(trimmed);
          setIsSearching(false);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setResults([]);
        setSearchedQuery(trimmed);
        setSearchError("Unable to search requests right now.");
        setIsSearching(false);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const trimmedQuery = query.trim();
  const normalizedQuery = trimmedQuery.toLowerCase();

  const visibleRequests = useMemo(
    () => (trimmedQuery ? results : []),
    [trimmedQuery, results]
  );

  const options = useMemo<CommandOption[]>(() => {
    const items: CommandOption[] = [];

    for (const req of visibleRequests) {
      items.push({
        id: `req-${req.id}`,
        group: "Requests",
        label: req.title,
        description: req.id,
        onSelect: () => {
          closeDialog();
          router.push(getRequestDetailHref(role, req.id));
        },
        renderLeading: () => (
          <AppIcon
            name="requests"
            size={16}
            className="text-muted-foreground"
          />
        ),
        renderTrailing: () => <StatusBadge status={req.status} />,
      });
    }

    const filteredNav = navigationItems.filter((item) =>
      !normalizedQuery
        ? true
        : item.label.toLowerCase().includes(normalizedQuery)
    );
    for (const nav of filteredNav) {
      items.push({
        id: `nav-${nav.id}`,
        group: "Navigation",
        label: nav.label,
        onSelect: () => {
          closeDialog();
          router.push(nav.href);
        },
        renderLeading: () => (
          <NavIcon
            icon={nav.icon}
            size={16}
            className="shrink-0 text-muted-foreground"
          />
        ),
      });
    }

    const filteredActions = quickActions.filter((action) =>
      !normalizedQuery
        ? true
        : action.label.toLowerCase().includes(normalizedQuery) ||
          action.description.toLowerCase().includes(normalizedQuery)
    );
    for (const action of filteredActions) {
      items.push({
        id: `action-${action.id}`,
        group: "Actions",
        label: action.label,
        description: action.description,
        onSelect: () => {
          closeDialog();
          router.push(action.href);
        },
        renderLeading: () => (
          <NavIcon
            icon={action.icon}
            size={16}
            className="shrink-0 text-muted-foreground"
          />
        ),
      });
    }

    const preferences: CommandOption[] = [
      {
        id: "pref-theme-light",
        group: "Preferences",
        label: "Switch to Light theme",
        onSelect: () => {
          setTheme("light");
          closeDialog();
        },
        renderLeading: () => (
          <HugeiconsIcon
            icon={Sun03Icon}
            size={16}
            className="shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        ),
      },
      {
        id: "pref-theme-dark",
        group: "Preferences",
        label: "Switch to Dark theme",
        onSelect: () => {
          setTheme("dark");
          closeDialog();
        },
        renderLeading: () => (
          <HugeiconsIcon
            icon={Moon02Icon}
            size={16}
            className="shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        ),
      },
      {
        id: "pref-theme-system",
        group: "Preferences",
        label: "Use System theme",
        onSelect: () => {
          setTheme("system");
          closeDialog();
        },
        renderLeading: () => (
          <HugeiconsIcon
            icon={ComputerIcon}
            size={16}
            className="shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        ),
      },
      {
        id: "pref-workspace",
        group: "Preferences",
        label: "Change workspace",
        description: "Return to workspace selection",
        onSelect: () => {
          closeDialog();
          router.push("/workspace");
        },
        renderLeading: () => (
          <AppIcon
            name="workspaceSwitch"
            size={16}
            className="text-muted-foreground"
          />
        ),
      },
    ];

    for (const pref of preferences) {
      if (
        !normalizedQuery ||
        pref.label.toLowerCase().includes(normalizedQuery) ||
        pref.description?.toLowerCase().includes(normalizedQuery)
      ) {
        items.push(pref);
      }
    }

    return items;
  }, [
    visibleRequests,
    navigationItems,
    quickActions,
    normalizedQuery,
    role,
    router,
    setTheme,
    closeDialog,
  ]);

  const safeActiveIndex =
    options.length === 0 ? -1 : Math.min(activeIndex, options.length - 1);

  const groupedOptions = useMemo(() => {
    const groups: { name: CommandOption["group"]; items: { option: CommandOption; index: number }[] }[] = [];
    const order: CommandOption["group"][] = [
      "Requests",
      "Navigation",
      "Actions",
      "Preferences",
    ];
    for (const name of order) {
      const items = options
        .map((option, index) => ({ option, index }))
        .filter((entry) => entry.option.group === name);
      if (items.length > 0) {
        groups.push({ name, items });
      }
    }
    return groups;
  }, [options]);

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (options.length > 0) {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (options.length > 0) {
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if (event.key === "Enter") {
      if (safeActiveIndex >= 0 && options[safeActiveIndex]) {
        event.preventDefault();
        options[safeActiveIndex]!.onSelect();
      }
    }
  }

  const activeOptionId =
    safeActiveIndex >= 0 && options[safeActiveIndex]
      ? `${listId}-${options[safeActiveIndex]!.id}`
      : undefined;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setQuery("");
          setActiveIndex(0);
          setResults([]);
          setSearchError(null);
          setSearchedQuery("");
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="top-[15%] translate-y-0 gap-0 overflow-hidden rounded-2xl border bg-popover p-0 shadow-2xl sm:max-w-xl"
      >
        <DialogTitle className="sr-only">
          Search requests and navigation
        </DialogTitle>
        <DialogDescription className="sr-only">
          Type to search authorized requests, navigate pages, or run quick actions.
        </DialogDescription>

        <div className="flex items-center gap-2.5 border-b px-4 py-3">
          <HugeiconsIcon
            icon={isSearching ? Loading03Icon : Search01Icon}
            size={18}
            className={cn(
              "shrink-0 text-muted-foreground",
              isSearching && "animate-spin motion-reduce:animate-none"
            )}
            aria-hidden="true"
          />
          <Input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={activeOptionId}
            aria-label="Search requests, pages, and actions"
            placeholder="Search requests, pages, or actions..."
            value={query}
            onChange={(event) => {
              const nextValue = event.target.value;
              setQuery(nextValue);
              setActiveIndex(0);
              if (!nextValue.trim()) {
                setResults([]);
                setSearchError(null);
                setSearchedQuery("");
                setIsSearching(false);
              }
            }}
            onKeyDown={handleInputKeyDown}
            className="h-8 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
          />
          <kbd className="hidden shrink-0 rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        </div>

        <div
          id={listId}
          role="listbox"
          aria-label="Search results"
          className="max-h-[min(60vh,24rem)] overflow-y-auto p-2"
        >
          {searchError && trimmedQuery && (
            <p
              role="alert"
              className="mx-1 mb-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {searchError}
            </p>
          )}

          {isSearching && trimmedQuery && visibleRequests.length === 0 && (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              Searching requests...
            </p>
          )}

          {groupedOptions.length === 0 && !isSearching && (
            <div className="px-3 py-10 text-center">
              <p className="text-sm font-medium text-foreground">
                No matching results
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {trimmedQuery
                  ? `No authorized requests or actions matched "${trimmedQuery}".`
                  : "Start typing to search your workspace."}
              </p>
            </div>
          )}

          <div className="space-y-3">
            {groupedOptions.map((group) => (
              <div key={group.name} role="group" aria-label={group.name}>
                <p className="px-2.5 pb-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                  {group.name}
                </p>
                <div className="space-y-0.5">
                  {group.items.map(({ option, index }) => {
                    const selected = index === safeActiveIndex;
                    return (
                      <button
                        key={option.id}
                        id={`${listId}-${option.id}`}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={option.onSelect}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-sm transition-colors outline-none",
                          selected
                            ? "bg-accent text-accent-foreground"
                            : "text-foreground hover:bg-accent/60"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          {option.renderLeading()}
                          <span className="min-w-0">
                            <span className="block truncate font-medium">
                              {option.label}
                            </span>
                            {option.description && (
                              <span className="block truncate font-mono text-[11px] text-muted-foreground">
                                {option.description}
                              </span>
                            )}
                          </span>
                        </span>
                        {option.renderTrailing?.()}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {trimmedQuery &&
            !isSearching &&
            !searchError &&
            searchedQuery === trimmedQuery &&
            visibleRequests.length === 0 && (
              <p className="mt-2 border-t px-3 pt-2 text-xs text-muted-foreground">
                No authorized requests matched &ldquo;{trimmedQuery}&rdquo;.
              </p>
            )}
        </div>

        <div className="flex items-center justify-between border-t bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
          <span>Use ↑↓ to navigate, Enter to select</span>
          <span>Authorized workspace scope</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

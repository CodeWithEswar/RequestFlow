"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { MoreHorizontalIcon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { REQUEST_STATUSES } from "@/constants/request-status";
import type { SerializedRequest } from "@/types/request";

interface RequestTableProps {
  items: SerializedRequest[];
  onEdit: (request: SerializedRequest) => void;
  onSubmit: (request: SerializedRequest) => void;
  onCancel: (request: SerializedRequest) => void;
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

function RequestRowMenu({
  request,
  onEdit,
  onSubmit,
  onCancel,
}: {
  request: SerializedRequest;
  onEdit: (request: SerializedRequest) => void;
  onSubmit: (request: SerializedRequest) => void;
  onCancel: (request: SerializedRequest) => void;
}) {
  const isDraft = request.status === REQUEST_STATUSES.DRAFT;
  const isSubmitted = request.status === REQUEST_STATUSES.SUBMITTED;
  const canCancel = isDraft || isSubmitted;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${request.title}`}
          />
        }
      >
        <HugeiconsIcon
          icon={MoreHorizontalIcon}
          size={16}
          aria-hidden="true"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Request actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            render={
              <Link href={`/requests/${encodeURIComponent(request.id)}`} />
            }
          >
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={15}
              aria-hidden="true"
            />
            <span>View details</span>
          </DropdownMenuItem>

          {isDraft && (
            <>
              <DropdownMenuItem onClick={() => onEdit(request)}>
                <AppIcon name="drafts" size={15} />
                <span>Edit draft</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSubmit(request)}>
                <AppIcon name="submitRequest" size={15} />
                <span>Submit request</span>
              </DropdownMenuItem>
            </>
          )}

          {canCancel && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => onCancel(request)}
              >
                <AppIcon name="cancelRequest" size={15} />
                <span>Cancel request</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function RequestTable({
  items,
  onEdit,
  onSubmit,
  onCancel,
}: RequestTableProps) {
  return (
    <div className="w-full min-w-0 overflow-hidden rounded-xl border bg-card">
      {/* Mobile stacked list (no wide table on narrow viewports) */}
      <ul className="divide-y md:hidden">
        {items.map((request) => (
          <li
            key={request.id}
            className="flex items-start justify-between gap-2 p-4"
          >
            <Link
              href={`/requests/${encodeURIComponent(request.id)}`}
              className="min-w-0 flex-1 space-y-2 rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={request.status} />
                <span className="font-mono text-[11px] text-muted-foreground">
                  {formatDate(request.updatedAt)}
                </span>
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="truncate text-sm font-medium text-foreground">
                  {request.title}
                </p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {request.id}
                </p>
              </div>
            </Link>
            <RequestRowMenu
              request={request}
              onEdit={onEdit}
              onSubmit={onSubmit}
              onCancel={onCancel}
            />
          </li>
        ))}
      </ul>

      {/* Desktop semantic table */}
      <div className="hidden w-full min-w-0 overflow-x-auto md:block">
        <table className="w-full min-w-[680px] border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs font-medium text-muted-foreground">
              <th scope="col" className="px-4 py-3 font-medium">
                Request
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Created
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Updated
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((request) => (
              <tr
                key={request.id}
                className="transition-colors hover:bg-muted/30"
              >
                <td className="max-w-sm px-4 py-3.5">
                  <Link
                    href={`/requests/${encodeURIComponent(request.id)}`}
                    className="group flex min-w-0 items-start gap-3 rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted/60 text-foreground"
                    >
                      <AppIcon name="requests" size={15} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-foreground group-hover:underline">
                        {request.title}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-muted-foreground">
                        {request.id}
                      </span>
                    </span>
                  </Link>
                </td>

                <td className="px-4 py-3.5">
                  <StatusBadge status={request.status} />
                </td>

                <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-muted-foreground">
                  {formatDate(request.createdAt)}
                </td>

                <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-muted-foreground">
                  {formatDate(request.updatedAt)}
                </td>

                <td className="px-4 py-3.5 text-right">
                  <RequestRowMenu
                    request={request}
                    onEdit={onEdit}
                    onSubmit={onSubmit}
                    onCancel={onCancel}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

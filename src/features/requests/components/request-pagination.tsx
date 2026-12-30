import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PaginationMeta } from "@/lib/api/api.types";

interface RequestPaginationProps {
  itemName?: "request" | "decision";
  pagination: PaginationMeta;
  isFetching: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function RequestPagination({
  itemName = "request",
  pagination,
  isFetching,
  onPageChange,
  onPageSizeChange,
}: RequestPaginationProps) {
  const { page, pageSize, total, totalPages, hasNextPage, hasPreviousPage } = pagination;
  const showPages = totalPages > 1 || hasPreviousPage;

  return (
    <nav
      aria-label={itemName === "decision" ? "Decision pagination" : "Request pagination"}
      className="flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums"
    >
      <p className={showPages ? "hidden @md:block" : undefined}>
        {total} {itemName}{total === 1 ? "" : "s"}
      </p>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              className="rounded-lg px-2 text-xs @md:ml-auto"
            />
          }
        >
          {pageSize} per page
          <HugeiconsIcon icon={ArrowDown01Icon} aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="min-w-36">
          <DropdownMenuRadioGroup
            aria-label="Items per page"
            value={pageSize}
            onValueChange={onPageSizeChange}
          >
            {[10, 20, 50].map((size) => (
              <DropdownMenuRadioItem key={size} value={size} closeOnClick className="min-h-10">
                {size} per page
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {showPages && (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="rounded-lg"
            aria-label="Previous page"
            disabled={!hasPreviousPage || isFetching}
            onClick={() => onPageChange(page - 1)}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden="true" />
          </Button>
          <span aria-live="polite">
            <span className="sr-only">Page </span>{page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="rounded-lg"
            aria-label="Next page"
            disabled={!hasNextPage || isFetching}
            onClick={() => onPageChange(page + 1)}
          >
            <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
          </Button>
        </div>
      )}
    </nav>
  );
}

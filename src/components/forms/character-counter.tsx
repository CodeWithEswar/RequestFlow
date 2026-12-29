import { cn } from "@/lib/utils";

interface CharacterCounterProps {
  value: number;
  max: number;
}

export function CharacterCounter({ value, max }: CharacterCounterProps) {
  const nearLimit = value >= max * 0.9;
  const exceeded = value > max;

  return (
    <span
      className={cn(
        "text-xs tabular-nums text-muted-foreground",
        nearLimit && "text-amber-700 dark:text-amber-400",
        exceeded && "text-destructive"
      )}
    >
      {value}/{max}
    </span>
  );
}

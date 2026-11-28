import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatChange, formatPercent, getMovement } from "@/lib/format";

type RateChangeProps = {
  change: string | null;
  changePercent?: string | null;
  className?: string;
};

/**
 * Movement against the previous publication. The arrow and the sign both carry
 * the direction, so the colour is never the only signal.
 */
export function RateChange({
  change,
  changePercent = null,
  className,
}: RateChangeProps) {
  const movement = getMovement(change);
  const variant =
    movement === "up" ? "success" : movement === "down" ? "destructive" : "muted";

  const Icon =
    movement === "up" ? ArrowUpRight : movement === "down" ? ArrowDownRight : Minus;

  return (
    <Badge variant={variant} className={cn("gap-1", className)}>
      <Icon aria-hidden="true" />
      <span className="sr-only">
        {movement === "up" ? "Increased" : movement === "down" ? "Decreased" : "Unchanged"} by
      </span>
      <span>{formatChange(change)}</span>
      {changePercent !== null ? (
        <span className="opacity-80">({formatPercent(changePercent)})</span>
      ) : null}
    </Badge>
  );
}

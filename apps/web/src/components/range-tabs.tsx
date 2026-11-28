import Link from "next/link";

import { RANGE_LABELS, RANGES, type Range } from "@/lib/ranges";
import { cn } from "@/lib/utils";

type RangeTabsProps = {
  code: string;
  active: Range;
};

export function RangeTabs({ code, active }: RangeTabsProps) {
  return (
    <div
      role="group"
      aria-label="Chart range"
      className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-muted/40 p-1"
    >
      {RANGES.map((range) => (
        <Link
          key={range}
          href={`/currencies/${code}?range=${range}`}
          aria-current={active === range ? "true" : undefined}
          className={cn(
            "rounded-md px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            active === range
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {RANGE_LABELS[range]}
        </Link>
      ))}
    </div>
  );
}

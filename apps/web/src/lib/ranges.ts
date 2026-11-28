export const RANGES = ["1M", "6M", "1Y", "5Y", "All"] as const;

export type Range = (typeof RANGES)[number];

export const DEFAULT_RANGE: Range = "6M";

const RANGE_DAYS: Record<Exclude<Range, "All">, number> = {
  "1M": 30,
  "6M": 182,
  "1Y": 365,
  "5Y": 1825,
};

export function parseRange(value: string | undefined): Range {
  return RANGES.find((range) => range === value) ?? DEFAULT_RANGE;
}

/**
 * Start date of the range, relative to the latest publication date. `All` has
 * no lower bound.
 */
export function rangeStart(latestDate: string, range: Range): string | undefined {
  if (range === "All") {
    return undefined;
  }

  const start = new Date(`${latestDate}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - RANGE_DAYS[range]);

  return start.toISOString().slice(0, 10);
}

export const RANGE_LABELS: Record<Range, string> = {
  "1M": "1 month",
  "6M": "6 months",
  "1Y": "1 year",
  "5Y": "5 years",
  All: "All time",
};

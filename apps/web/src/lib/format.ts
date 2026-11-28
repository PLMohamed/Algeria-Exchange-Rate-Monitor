const rateFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

const amountFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function toNumber(value: string | number | null): number | null {
  if (value === null) {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
}

/** Formats a rate as a plain DZD amount, e.g. `136.6998`. */
export function formatRate(value: string | number | null): string {
  const parsed = toNumber(value);

  return parsed === null ? "—" : rateFormatter.format(parsed);
}

export function formatAmount(value: number): string {
  return Number.isFinite(value) ? amountFormatter.format(value) : "—";
}

/** Signed absolute movement, e.g. `+0.0253` / `-0.0408`. */
export function formatChange(value: string | null): string {
  const parsed = toNumber(value);

  if (parsed === null) {
    return "—";
  }

  const sign = parsed > 0 ? "+" : "";

  return `${sign}${rateFormatter.format(parsed)}`;
}

/** Signed percentage, e.g. `+0.07%`. */
export function formatPercent(value: string | null): string {
  const parsed = toNumber(value);

  if (parsed === null) {
    return "—";
  }

  const sign = parsed > 0 ? "+" : "";

  return `${sign}${parsed.toFixed(2)}%`;
}

export type Movement = "up" | "down" | "flat";

export function getMovement(change: string | null): Movement {
  const parsed = toNumber(change);

  if (parsed === null || parsed === 0) {
    return "flat";
  }

  return parsed > 0 ? "up" : "down";
}

/** Converts an amount of a foreign currency into DZD. */
export function convertToDzd(
  amount: number,
  rate: string | number,
  units: number,
): number | null {
  const parsedRate = toNumber(rate);

  if (parsedRate === null || !Number.isFinite(amount)) {
    return null;
  }

  return (amount / units) * parsedRate;
}

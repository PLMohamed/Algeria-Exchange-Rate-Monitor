"use client";

import { useId, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import type { LatestRate } from "@aer/types";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getCurrencyInfo } from "@/lib/currencies";
import { convertToDzd, formatAmount } from "@/lib/format";

type Direction = "toDzd" | "fromDzd";

type ConverterProps = {
  rows: LatestRate[];
  date: string;
};

export function Converter({ rows, date }: ConverterProps) {
  const [amount, setAmount] = useState("100");
  const [currency, setCurrency] = useState("USD");
  const [direction, setDirection] = useState<Direction>("toDzd");
  const amountId = useId();
  const currencyId = useId();

  const selected = rows.find((row) => row.currency === currency);
  const rate = selected?.rate ?? null;
  const { units } = getCurrencyInfo(currency);

  const parsedAmount = Number(amount.replace(",", "."));
  const validAmount = amount.trim() !== "" && Number.isFinite(parsedAmount);
  const dzdValue = rate === null ? null : convertToDzd(parsedAmount, rate, units);

  const result =
    !validAmount || rate === null || dzdValue === null
      ? null
      : direction === "toDzd"
        ? `${formatAmount(dzdValue)} DZD`
        : `${formatAmount(parsedAmount / (Number(rate) / units))} ${currency}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Converter</CardTitle>
        <p className="text-sm text-muted-foreground">
          Using the {date} quotation.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor={amountId} className="text-sm font-medium">
            {direction === "toDzd" ? `Amount in ${currency}` : "Amount in DZD"}
          </label>
          <Input
            id={amountId}
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex flex-1 flex-col gap-2">
            <label htmlFor={currencyId} className="text-sm font-medium">
              Currency
            </label>
            <select
              id={currencyId}
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
            >
              {rows.map((row) => (
                <option key={row.currency} value={row.currency}>
                  {row.currency} — {getCurrencyInfo(row.currency).name}
                </option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() =>
              setDirection((current) =>
                current === "toDzd" ? "fromDzd" : "toDzd",
              )
            }
            aria-label="Swap conversion direction"
          >
            <ArrowLeftRight aria-hidden="true" />
          </Button>
        </div>

        <div className="rounded-lg border border-border bg-muted/40 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Result
          </p>
          <p
            className="mt-1 font-mono text-xl font-semibold tabular-nums"
            aria-live="polite"
          >
            {result ?? "—"}
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          {direction === "toDzd"
            ? `1 ${currency} = ${selected ? formatAmount(Number(selected.rate) / units) : "—"} DZD`
            : `1 DZD = ${selected ? (units / Number(selected.rate)).toFixed(4) : "—"} ${currency}`}
          {units > 1
            ? ` · quoted per ${units} ${currency}`
            : null}
        </p>
      </CardContent>
    </Card>
  );
}

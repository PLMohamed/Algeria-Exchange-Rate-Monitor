"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Search } from "lucide-react";
import type { LatestRate } from "@aer/types";

import { RateChange } from "@/components/rate-change";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getCurrencyInfo, rateUnitLabel } from "@/lib/currencies";
import { formatRate } from "@/lib/format";

type RatesTableProps = {
  rows: LatestRate[];
};

export function RatesTable({ rows }: RatesTableProps) {
  const [query, setQuery] = useState("");
  const searchId = useId();

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = normalizedQuery
    ? rows.filter((row) => {
        const info = getCurrencyInfo(row.currency);

        return (
          row.currency.toLowerCase().includes(normalizedQuery) ||
          info.name.toLowerCase().includes(normalizedQuery)
        );
      })
    : rows;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <label htmlFor={searchId} className="sr-only">
            Filter currencies
          </label>
          <Input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by code or currency"
            className="pl-9"
            autoComplete="off"
          />
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {filtered.length} of {rows.length} currencies
        </p>
      </div>

      <Table>
        <caption className="sr-only">
          Latest published exchange rate for every currency
        </caption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-0">Currency</TableHead>
            <TableHead className="text-right">Rate</TableHead>
            <TableHead className="pr-0 text-right">Change</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((row) => {
            const info = getCurrencyInfo(row.currency);

            return (
              <TableRow key={row.currency} className="relative">
                <TableCell className="pl-0">
                  <Link
                    href={`/currencies/${row.currency}`}
                    className="flex items-center gap-3 rounded-sm outline-none after:absolute after:inset-0 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-xs font-semibold uppercase">
                      {row.currency}
                    </span>
                    <span className="flex flex-col">
                      <span className="font-medium">{info.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {rateUnitLabel(row.currency)}
                      </span>
                    </span>
                  </Link>
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {formatRate(row.rate)}
                </TableCell>
                <TableCell className="pr-0 text-right">
                  <RateChange
                    change={row.change}
                    changePercent={row.changePercent}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          No currency matches “{query.trim()}”.
        </p>
      ) : null}
    </div>
  );
}

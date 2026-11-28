import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Info } from "lucide-react";

import { RangeTabs } from "@/components/range-tabs";
import { RateChange } from "@/components/rate-change";
import { RateChart, type ChartPoint } from "@/components/rate-chart";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, getLatestRates, getRateSeries } from "@/lib/api";
import { getCurrencyInfo, rateUnitLabel } from "@/lib/currencies";
import { formatRate } from "@/lib/format";
import { RANGE_LABELS, parseRange, rangeStart } from "@/lib/ranges";

type CurrencyPageProps = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export async function generateMetadata({
  params,
}: Pick<CurrencyPageProps, "params">): Promise<Metadata> {
  const { code } = await params;
  const info = getCurrencyInfo(code.toUpperCase());

  return {
    title: `${info.name} (${code.toUpperCase()}) rate in DZD`,
    description: `Historical Bank of Algeria exchange rate of the ${info.name} against the Algerian dinar.`,
  };
}

export default function Page({ params, searchParams }: CurrencyPageProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10 sm:px-6">
      <Suspense fallback={<CurrencySkeleton />}>
        <CurrencyDetail params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CurrencyDetail({ params, searchParams }: CurrencyPageProps) {
  const { code: rawCode } = await params;
  const { range: rawRange } = await searchParams;

  const code = rawCode.toUpperCase();
  const range = parseRange(typeof rawRange === "string" ? rawRange : undefined);
  const info = getCurrencyInfo(code);

  const latest = await getLatestRates();

  if (latest.meta.date === null || latest.data.length === 0) {
    return (
      <Alert>
        <Info aria-hidden="true" />
        <AlertTitle>No rates collected yet</AlertTitle>
        <AlertDescription>
          The database is empty, so there is no history to display.
        </AlertDescription>
      </Alert>
    );
  }

  const latestRow = latest.data.find((row) => row.currency === code);
  const latestDate = latest.meta.date;
  // A currency that is no longer published (e.g. MRO) has no latest row, so the
  // only useful view of it is the full history.
  const effectiveRange = latestRow ? range : "All";

  const series = await getRateSeries(code, {
    from: rangeStart(latestDate, effectiveRange),
    to: latestDate,
  }).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }

    throw error;
  });

  const points: ChartPoint[] = series.data.map((point) => ({
    date: point.date,
    value: Number(point.rate),
  }));

  const values = points.map((point) => point.value);
  const low = values.length > 0 ? Math.min(...values) : null;
  const high = values.length > 0 ? Math.max(...values) : null;
  const average =
    values.length > 0
      ? values.reduce((total, value) => total + value, 0) / values.length
      : null;

  const bucketLabel =
    series.meta.interval === "day"
      ? "daily values"
      : series.meta.interval === "week"
        ? "weekly averages"
        : "monthly averages";

  return (
    <>
      <div className="flex flex-col gap-6">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All currencies
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              {code}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {info.name}
            </h1>
            <p className="text-sm text-muted-foreground">{rateUnitLabel(code)}</p>
          </div>

          {latestRow ? (
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <p className="font-mono text-3xl font-semibold tabular-nums">
                {formatRate(latestRow.rate)}
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  DZD
                </span>
              </p>
              <div className="flex items-center gap-2">
                <RateChange
                  change={latestRow.change}
                  changePercent={latestRow.changePercent}
                />
                <span className="text-xs text-muted-foreground">
                  {longDate.format(new Date(`${latestDate}T00:00:00Z`))}
                </span>
              </div>
            </div>
          ) : (
            <Alert className="sm:max-w-sm">
              <Info aria-hidden="true" />
              <AlertTitle>Not in the latest publication</AlertTitle>
              <AlertDescription>
                {code} no longer appears in the Bank of Algeria quotations; the
                history below is all that is available.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Range low" value={low} />
          <StatCard label="Range high" value={high} />
          <StatCard label="Range average" value={average} />
        </div>

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <CardTitle className="text-base">History</CardTitle>
              <p className="text-sm text-muted-foreground">
                {RANGE_LABELS[effectiveRange]} · {bucketLabel}
              </p>
            </div>
            <RangeTabs code={code} active={effectiveRange} />
          </CardHeader>
          <CardContent>
            {points.length > 0 ? (
              <RateChart
                points={points}
                currency={code}
                interval={series.meta.interval}
              />
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No quotations for {code} in the selected range.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function StatCard({ label, value }: { label: string; value: number | null }) {
  return (
    <Card className="gap-2 py-4">
      <CardContent className="flex flex-col gap-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="font-mono text-xl font-semibold tabular-nums">
          {value === null ? "—" : formatRate(value)}
        </p>
      </CardContent>
    </Card>
  );
}

function CurrencySkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-4 w-28" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-16 w-40" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-20 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  );
}

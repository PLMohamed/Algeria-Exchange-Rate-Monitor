import { Suspense } from "react";

import { LatestRatesSection } from "@/components/latest-rates-section";
import { Skeleton } from "@/components/ui/skeleton";

function LatestRatesFallback() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-5 w-64" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
          <Skeleton className="h-9 w-full max-w-xs" />
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </div>
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Algerian dinar exchange rates
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Official Bank of Algeria quotations, collected daily. Rates are
          expressed in Algerian dinars per one unit of foreign currency.
        </p>
      </section>

      <Suspense fallback={<LatestRatesFallback />}>
        <LatestRatesSection />
      </Suspense>
    </div>
  );
}

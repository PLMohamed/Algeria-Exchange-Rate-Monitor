import { Info } from "lucide-react";

import { Converter } from "@/components/converter";
import { RatesTable } from "@/components/rates-table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getLatestRates } from "@/lib/api";

const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function formatDate(value: string | null): string {
  if (!value) {
    return "—";
  }

  return longDate.format(new Date(`${value}T00:00:00Z`));
}

export async function LatestRatesSection() {
  const { data, meta } = await getLatestRates();

  if (data.length === 0 || meta.date === null) {
    return (
      <Alert>
        <Info aria-hidden="true" />
        <AlertTitle>No rates collected yet</AlertTitle>
        <AlertDescription>
          The database is empty. Run the ingestion job
          (<code className="font-mono text-xs">POST /api/v1/rates/ingest</code>)
          or import the historical archive to populate it.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        Rates of{" "}
        <span className="font-medium text-foreground">{formatDate(meta.date)}</span>
        {meta.previousDate ? (
          <>
            {" "}
            · movement compared with{" "}
            <span className="font-medium text-foreground">
              {formatDate(meta.previousDate)}
            </span>
          </>
        ) : null}
      </p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Latest rates</CardTitle>
            <p className="text-sm text-muted-foreground">
              Select a currency to see its full history.
            </p>
          </CardHeader>
          <CardContent>
            <RatesTable rows={data} />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Converter rows={data} date={meta.date} />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">About these rates</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
              <p>
                Source: Bank of Algeria daily quotation. Rates are published on
                business days only, so the “previous” date skips weekends and
                holidays.
              </p>
              <p>
                The Japanese yen is quoted per 100 yen; every other currency is
                quoted per one unit.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

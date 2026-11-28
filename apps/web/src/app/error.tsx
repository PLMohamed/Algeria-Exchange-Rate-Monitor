"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-4 px-4 py-24 text-center sm:px-6">
      <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" aria-hidden="true" />
      </span>
      <h1 className="text-xl font-semibold">Could not load the rates</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        The exchange-rate API did not answer. Check that it is running and try
        again.
      </p>
      <Button onClick={reset} variant="outline">
        <RotateCcw aria-hidden="true" />
        Try again
      </Button>
    </div>
  );
}

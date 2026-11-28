import Link from "next/link";
import { SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-4 px-4 py-24 text-center sm:px-6">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <SearchX className="size-6" aria-hidden="true" />
      </span>
      <h1 className="text-xl font-semibold">Currency not found</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        The Bank of Algeria has never published a rate for this currency code.
      </p>
      <Button asChild variant="outline">
        <Link href="/">Back to the latest rates</Link>
      </Button>
    </div>
  );
}

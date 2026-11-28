import type {
  LatestRatesResult,
  Paginated,
  RateItem,
  SeriesResult,
} from "@aer/types";

/**
 * Base URL of the NestJS API, e.g. `http://localhost:3001/api`.
 * The `/v1` version segment is appended by the client.
 */
const API_URL = process.env.API_URL ?? "http://localhost:3001/api";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiGet<T>(path: string): Promise<T> {
  const url = `${API_URL}/v1${path}`;

  let response: Response;

  try {
    response = await fetch(url, {
      headers: { accept: "application/json" },
    });
  } catch {
    throw new ApiError("The exchange-rate API is unreachable.", 503);
  }

  if (!response.ok) {
    const message =
      response.status === 404
        ? "The requested data was not found."
        : "The exchange-rate API returned an error.";

    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

/** Latest publication per currency, with the movement since the previous one. */
export function getLatestRates(): Promise<LatestRatesResult> {
  return apiGet<LatestRatesResult>("/rates/latest");
}

/** Paginated history for a single currency. */
export function getCurrencyHistory(
  currency: string,
  params: { from?: string; to?: string; page?: number; limit?: number } = {},
): Promise<Paginated<RateItem>> {
  const search = new URLSearchParams();

  if (params.from) search.set("from", params.from);
  if (params.to) search.set("to", params.to);
  search.set("page", String(params.page ?? 1));
  search.set("limit", String(params.limit ?? 100));

  return apiGet<Paginated<RateItem>>(
    `/rates/${encodeURIComponent(currency)}?${search.toString()}`,
  );
}

/** Bucketed history for charts. */
export function getRateSeries(
  currency: string,
  params: { from?: string; to?: string } = {},
): Promise<SeriesResult> {
  const search = new URLSearchParams();

  if (params.from) search.set("from", params.from);
  if (params.to) search.set("to", params.to);

  const query = search.size > 0 ? `?${search.toString()}` : "";

  return apiGet<SeriesResult>(
    `/rates/${encodeURIComponent(currency)}/series${query}`,
  );
}

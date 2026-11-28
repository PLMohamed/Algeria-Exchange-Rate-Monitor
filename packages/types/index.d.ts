/**
 * Shared API response contracts.
 *
 * Rates are DZD per one unit of the foreign currency (except JPY, which the
 * Bank of Algeria quotes per 100 yen) and are always transported as decimal
 * strings so no float round-trip happens between the database and the client.
 */

/** A single stored quotation. */
export interface RateItem {
  currency: string;
  rate: string;
  /** Publication date, `YYYY-MM-DD`. */
  date: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

/** A rate together with its movement against the previous publication date. */
export interface LatestRate extends RateItem {
  /** Rate published on `meta.previousDate`; `null` on the first publication. */
  previousRate: string | null;
  /** Absolute difference, decimal string; `null` when there is no previous rate. */
  change: string | null;
  /** Percentage difference with 2 decimals; `null` when there is no previous rate. */
  changePercent: string | null;
}

export interface LatestRatesResult {
  data: LatestRate[];
  meta: {
    /** Latest publication date in the database, `null` when it is empty. */
    date: string | null;
    /** Publication date before `date`, `null` when there is only one. */
    previousDate: string | null;
  };
}

export interface CurrencyItem {
  currencyCode: string;
}

export type SeriesInterval = 'day' | 'week' | 'month';

export interface SeriesPoint {
  /** Start of the bucket, `YYYY-MM-DD`. */
  date: string;
  /** Average rate over the bucket. */
  rate: string;
}

export interface SeriesResult {
  data: SeriesPoint[];
  meta: {
    currency: string;
    interval: SeriesInterval;
    from: string | null;
    to: string | null;
  };
}

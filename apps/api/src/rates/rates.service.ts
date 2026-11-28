import type {
  LatestRate,
  LatestRatesResult,
  Paginated,
  RateItem,
  SeriesResult,
} from '@aer/types';
import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  lte,
  sql,
  type SQL,
} from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { BankOfAlgeriaService } from '../bank-of-algeria/bank-of-algeria.service.js';
import { exchangeRates } from '../db/schema/exchange-rates.js';
import type { GetCurrencyHistoryQueryDto } from './dto/get-currency-history-query.dto.js';
import type { GetRatesQueryDto } from './dto/get-rates-query.dto.js';
import type {
  GetSeriesQueryDto,
  SeriesIntervalQuery,
} from './dto/get-series-query.dto.js';

export type {
  LatestRate,
  LatestRatesResult,
  RateItem,
  SeriesResult,
} from '@aer/types';

export type IngestRatesResult = {
  fetched: number;
  inserted: number;
};

export type FindRatesResult = Paginated<RateItem>;

type SeriesInterval = Exclude<SeriesIntervalQuery, 'auto'>;

/** Upper bound on returned buckets so a chart request stays small. */
export const MAX_SERIES_POINTS = 2000;

const TRUNC_UNIT: Record<SeriesInterval, string> = {
  day: 'day',
  week: 'week',
  month: 'month',
};

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class RatesService {
  private readonly logger = new Logger(RatesService.name, { timestamp: true });

  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    private readonly bankOfAlgeriaService: BankOfAlgeriaService,
  ) {}

  async findRates(query: GetRatesQueryDto): Promise<FindRatesResult> {
    const { currency, from, to } = query;
    const page = query.page ?? 1;
    const limit = query.limit ?? 100;

    this.assertDateRange(from, to);

    const filters: SQL[] = [];

    if (currency) {
      filters.push(eq(exchangeRates.currency, currency.toUpperCase()));
    }

    if (from) {
      filters.push(gte(exchangeRates.rateDate, from));
    }

    if (to) {
      filters.push(lte(exchangeRates.rateDate, to));
    }

    const where = filters.length > 0 ? and(...filters) : undefined;

    try {
      const [rows, totals] = await Promise.all([
        this.db
          .select({
            currency: exchangeRates.currency,
            rate: exchangeRates.rate,
            date: exchangeRates.rateDate,
          })
          .from(exchangeRates)
          .where(where)
          .orderBy(desc(exchangeRates.rateDate), asc(exchangeRates.currency))
          .limit(limit)
          .offset((page - 1) * limit),
        this.db.select({ total: count() }).from(exchangeRates).where(where),
      ]);

      const total = Number(totals[0]?.total ?? 0);

      return {
        data: rows,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      this.logger.error(
        'Error fetching rates from the database',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Error fetching rates from the database. Please check the logs for more details.',
      );
    }
  }

  /**
   * History for a single currency. Returns `404` when the code has never been
   * stored, and an empty page when it exists but has no rates in the range.
   */
  async findCurrencyHistory(
    currency: string,
    query: GetCurrencyHistoryQueryDto,
  ): Promise<FindRatesResult> {
    const code = currency.toUpperCase();
    const result = await this.findRates({
      currency: code,
      from: query.from,
      to: query.to,
      page: query.page,
      limit: query.limit,
    });

    if (result.meta.total === 0 && !(await this.currencyExists(code))) {
      throw new NotFoundException(`Unknown currency: ${code}`);
    }

    return result;
  }

  /**
   * Latest published rates for every currency, with their movement against the
   * previous publication date. Rates are published on business days only, so
   * the previous date is the previous *publication*, not the previous calendar
   * day.
   */
  async findLatestRates(): Promise<LatestRatesResult> {
    const latestDate = sql<
      string | null
    >`(select max(${exchangeRates.rateDate}) from ${exchangeRates})`;
    const previousDate = sql<
      string | null
    >`(select max(${exchangeRates.rateDate}) from ${exchangeRates}
        where ${exchangeRates.rateDate} < ${latestDate})`;

    try {
      const [current, previous] = await Promise.all([
        this.db
          .select({
            currency: exchangeRates.currency,
            rate: exchangeRates.rate,
            date: exchangeRates.rateDate,
          })
          .from(exchangeRates)
          .where(eq(exchangeRates.rateDate, latestDate))
          .orderBy(asc(exchangeRates.currency)),
        this.db
          .select({
            currency: exchangeRates.currency,
            rate: exchangeRates.rate,
            date: exchangeRates.rateDate,
          })
          .from(exchangeRates)
          .where(eq(exchangeRates.rateDate, previousDate)),
      ]);

      const previousRates = new Map(
        previous.map((row) => [row.currency, row.rate]),
      );

      const data: LatestRate[] = current.map((row) => {
        const previousRate = previousRates.get(row.currency) ?? null;
        const movement = this.computeMovement(row.rate, previousRate);

        return { ...row, previousRate, ...movement };
      });

      return {
        data,
        meta: {
          date: current[0]?.date ?? null,
          previousDate: previous[0]?.date ?? null,
        },
      };
    } catch (error) {
      this.logger.error(
        'Error fetching the latest rates from the database',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Error fetching the latest rates from the database. Please check the logs for more details.',
      );
    }
  }

  /**
   * Bucketed history for charts. The range is downsampled server-side so a
   * multi-year request returns a few hundred points instead of ~10k rows.
   */
  async findSeries(
    currency: string,
    query: GetSeriesQueryDto,
  ): Promise<SeriesResult> {
    const code = currency.toUpperCase();
    const { from, to } = query;

    this.assertDateRange(from, to);

    const interval = this.resolveInterval(query);
    // The unit comes from a fixed map, so it is safe to inline it: parameterizing
    // it would produce `date_trunc($1, …)` in SELECT and `date_trunc($3, …)` in
    // GROUP BY, which Postgres does not recognize as the same expression.
    const unit = sql.raw(`'${TRUNC_UNIT[interval]}'`);
    const bucket = sql`date_trunc(${unit}, ${exchangeRates.rateDate})`;

    const filters: SQL[] = [eq(exchangeRates.currency, code)];

    if (from) {
      filters.push(gte(exchangeRates.rateDate, from));
    }

    if (to) {
      filters.push(lte(exchangeRates.rateDate, to));
    }

    try {
      const rows = await this.db
        .select({
          date: sql<string>`(${bucket})::date::text`,
          rate: sql<string>`avg(${exchangeRates.rate})::numeric(12, 6)::text`,
        })
        .from(exchangeRates)
        .where(and(...filters))
        .groupBy(bucket)
        .orderBy(bucket)
        .limit(MAX_SERIES_POINTS + 1);

      if (rows.length > MAX_SERIES_POINTS) {
        throw new BadRequestException(
          `The requested range has more than ${MAX_SERIES_POINTS} points; use a coarser interval or a narrower range`,
        );
      }

      if (rows.length === 0 && !(await this.currencyExists(code))) {
        throw new NotFoundException(`Unknown currency: ${code}`);
      }

      return {
        data: rows,
        meta: {
          currency: code,
          interval,
          from: from ?? null,
          to: to ?? null,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error(
        'Error fetching the rate series from the database',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Error fetching the rate series from the database. Please check the logs for more details.',
      );
    }
  }

  async ingestRates(): Promise<IngestRatesResult> {
    const rates = await this.bankOfAlgeriaService.fetchLatestRates();

    if (rates.length === 0) {
      this.logger.error('No rates fetched from the Bank of Algeria');
      throw new InternalServerErrorException(
        'No rates fetched from the Bank of Algeria. Please check the logs for more details.',
      );
    }

    let inserted: { id: string }[];

    try {
      inserted = await this.db
        .insert(exchangeRates)
        .values(rates)
        .onConflictDoNothing({
          target: [exchangeRates.currency, exchangeRates.rateDate],
        })
        .returning({ id: exchangeRates.id });
    } catch (error) {
      this.logger.error(
        'Error inserting rates into the database',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Error inserting rates into the database. Please check the logs for more details.',
      );
    }

    this.logger.log(
      `Ingested ${inserted.length} new rate(s) out of ${rates.length} fetched from the Bank of Algeria`,
    );

    return { fetched: rates.length, inserted: inserted.length };
  }

  private assertDateRange(from?: string, to?: string): void {
    if (from && to && from > to) {
      throw new BadRequestException('"from" must be before or equal to "to"');
    }
  }

  private async currencyExists(code: string): Promise<boolean> {
    const rows = await this.db
      .select({ currency: exchangeRates.currency })
      .from(exchangeRates)
      .where(eq(exchangeRates.currency, code))
      .limit(1);

    return rows.length > 0;
  }

  private resolveInterval(query: GetSeriesQueryDto): SeriesInterval {
    if (query.interval !== 'auto') {
      return query.interval;
    }

    if (!query.from) {
      return 'month';
    }

    const from = Date.parse(`${query.from}T00:00:00Z`);
    const to = query.to ? Date.parse(`${query.to}T00:00:00Z`) : Date.now();
    const days = (to - from) / MILLISECONDS_PER_DAY;

    if (days <= 120) {
      return 'day';
    }

    return days <= 1200 ? 'week' : 'month';
  }

  private computeMovement(
    rate: string,
    previousRate: string | null,
  ): Pick<LatestRate, 'change' | 'changePercent'> {
    if (previousRate === null) {
      return { change: null, changePercent: null };
    }

    const delta = Number(rate) - Number(previousRate);
    const change = Math.abs(delta) < 1e-9 ? 0 : delta;
    const previous = Number(previousRate);

    return {
      change: change.toFixed(6),
      changePercent:
        previous === 0 ? null : ((change / previous) * 100).toFixed(2),
    };
  }
}

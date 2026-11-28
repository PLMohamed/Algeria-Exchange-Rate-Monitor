import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { BankOfAlgeriaService } from '../bank-of-algeria/bank-of-algeria.service.js';
import type { SeriesPoint } from '@aer/types';
import { MAX_SERIES_POINTS, RatesService } from './rates.service.js';

function createSeriesDatabase(points: SeriesPoint[], currencyExists = true) {
  const limit = vi.fn().mockResolvedValue(points);
  const orderBy = vi.fn().mockReturnValue({ limit });
  const groupBy = vi.fn().mockReturnValue({ orderBy });
  const where = vi.fn().mockReturnValue({ groupBy });
  const from = vi.fn().mockReturnValue({ where });

  const existsLimit = vi
    .fn()
    .mockResolvedValue(currencyExists ? [{ currency: 'USD' }] : []);
  const existsWhere = vi.fn().mockReturnValue({ limit: existsLimit });
  const existsFrom = vi.fn().mockReturnValue({ where: existsWhere });

  const select = vi
    .fn()
    .mockReturnValueOnce({ from })
    .mockReturnValueOnce({ from: existsFrom });

  return {
    db: { select } as unknown as NodePgDatabase,
    select,
    groupBy,
    orderBy,
    limit,
  };
}

function createService(db: NodePgDatabase) {
  return new RatesService(db, {} as BankOfAlgeriaService);
}

describe('RatesService.findSeries', () => {
  it('returns the buckets with the resolved interval and range', async () => {
    const points: SeriesPoint[] = [
      { date: '2026-06-01', rate: '135.100000' },
      { date: '2026-06-08', rate: '135.400000' },
    ];
    const { db, groupBy } = createSeriesDatabase(points);
    const service = createService(db);

    const result = await service.findSeries('usd', {
      from: '2026-06-01',
      to: '2026-06-30',
      interval: 'auto',
    });

    expect(result).toEqual({
      data: points,
      meta: {
        currency: 'USD',
        interval: 'day',
        from: '2026-06-01',
        to: '2026-06-30',
      },
    });
    expect(groupBy).toHaveBeenCalledOnce();
  });

  it('picks weeks for a range up to ~3 years', async () => {
    const { db } = createSeriesDatabase([]);
    const service = createService(db);

    const result = await service.findSeries('EUR', {
      from: '2024-01-01',
      to: '2026-01-01',
      interval: 'auto',
    });

    expect(result.meta.interval).toBe('week');
  });

  it('picks months for a multi-year range', async () => {
    const { db } = createSeriesDatabase([]);
    const service = createService(db);

    const result = await service.findSeries('USD', {
      from: '2000-01-03',
      interval: 'auto',
    });

    expect(result.meta.interval).toBe('month');
  });

  it('keeps an explicit interval', async () => {
    const { db } = createSeriesDatabase([]);
    const service = createService(db);

    const result = await service.findSeries('USD', {
      from: '2026-06-01',
      to: '2026-06-30',
      interval: 'month',
    });

    expect(result.meta.interval).toBe('month');
  });

  it('rejects a range that is too wide for the requested interval', async () => {
    const points: SeriesPoint[] = Array.from(
      { length: MAX_SERIES_POINTS + 1 },
      (_, index) => ({ date: `2026-01-01`, rate: String(index) }),
    );
    const { db } = createSeriesDatabase(points);
    const service = createService(db);

    await expect(
      service.findSeries('USD', { from: '2000-01-01', interval: 'day' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an inverted date range', async () => {
    const { db } = createSeriesDatabase([]);
    const service = createService(db);

    await expect(
      service.findSeries('USD', {
        from: '2026-10-31',
        to: '2026-10-01',
        interval: 'day',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown currency', async () => {
    const { db } = createSeriesDatabase([], false);
    const service = createService(db);

    await expect(
      service.findSeries('XXX', { interval: 'month' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

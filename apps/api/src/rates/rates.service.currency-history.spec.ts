import { NotFoundException } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { BankOfAlgeriaService } from '../bank-of-algeria/bank-of-algeria.service.js';
import { RatesService, type RateItem } from './rates.service.js';

const ROWS: RateItem[] = [
  { currency: 'USD', rate: '135.507900', date: '2026-10-30' },
];

function createDatabase(rows: RateItem[], total: number, exists: boolean) {
  const offset = vi.fn().mockResolvedValue(rows);
  const limit = vi.fn().mockReturnValue({ offset });
  const orderBy = vi.fn().mockReturnValue({ limit });
  const rowsWhere = vi.fn().mockReturnValue({ orderBy });
  const rowsFrom = vi.fn().mockReturnValue({ where: rowsWhere });

  const countWhere = vi.fn().mockResolvedValue([{ total }]);
  const countFrom = vi.fn().mockReturnValue({ where: countWhere });

  const existsLimit = vi
    .fn()
    .mockResolvedValue(exists ? [{ currency: 'USD' }] : []);
  const existsWhere = vi.fn().mockReturnValue({ limit: existsLimit });
  const existsFrom = vi.fn().mockReturnValue({ where: existsWhere });

  const select = vi
    .fn()
    .mockReturnValueOnce({ from: rowsFrom })
    .mockReturnValueOnce({ from: countFrom })
    .mockReturnValueOnce({ from: existsFrom });

  return { db: { select } as unknown as NodePgDatabase, select };
}

function createService(db: NodePgDatabase) {
  return new RatesService(db, {} as BankOfAlgeriaService);
}

describe('RatesService.findCurrencyHistory', () => {
  it('queries the path currency case-insensitively', async () => {
    const { db, select } = createDatabase(ROWS, 1, true);
    const service = createService(db);

    const result = await service.findCurrencyHistory('usd', {
      page: 1,
      limit: 100,
    });

    expect(result).toEqual({
      data: ROWS,
      meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    });
    expect(select).toHaveBeenCalledTimes(2);
  });

  it('returns an empty page for a known currency with no rates in range', async () => {
    const { db } = createDatabase([], 0, true);
    const service = createService(db);

    const result = await service.findCurrencyHistory('USD', {
      from: '2026-01-01',
      to: '2026-01-02',
      page: 1,
      limit: 100,
    });

    expect(result.data).toEqual([]);
    expect(result.meta.total).toBe(0);
  });

  it('rejects a currency that was never stored', async () => {
    const { db } = createDatabase([], 0, false);
    const service = createService(db);

    await expect(
      service.findCurrencyHistory('XXX', { page: 1, limit: 100 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

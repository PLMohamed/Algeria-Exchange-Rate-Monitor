import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { BankOfAlgeriaService } from '../bank-of-algeria/bank-of-algeria.service.js';
import { RatesService } from './rates.service.js';

type LatestRow = { currency: string; rate: string; date: string };

type PreviousRow = { currency: string; rate: string; date: string };

function createDatabase(current: LatestRow[], previous: PreviousRow[]) {
  const orderBy = vi.fn().mockResolvedValue(current);
  const currentWhere = vi.fn().mockReturnValue({ orderBy });
  const currentFrom = vi.fn().mockReturnValue({ where: currentWhere });

  const previousWhere = vi.fn().mockResolvedValue(previous);
  const previousFrom = vi.fn().mockReturnValue({ where: previousWhere });

  const select = vi
    .fn()
    .mockReturnValueOnce({ from: currentFrom })
    .mockReturnValueOnce({ from: previousFrom });

  return { db: { select } as unknown as NodePgDatabase, select };
}

function createService(db: NodePgDatabase) {
  return new RatesService(db, {} as BankOfAlgeriaService);
}

describe('RatesService.findLatestRates', () => {
  it('joins each currency with its previous publication', async () => {
    const { db } = createDatabase(
      [
        { currency: 'EUR', rate: '152.000000', date: '2026-11-12' },
        { currency: 'USD', rate: '136.500000', date: '2026-11-12' },
        { currency: 'XYZ', rate: '10.000000', date: '2026-11-12' },
      ],
      [
        { currency: 'EUR', rate: '152.000000', date: '2026-11-11' },
        { currency: 'USD', rate: '136.000000', date: '2026-11-11' },
      ],
    );
    const service = createService(db);

    const result = await service.findLatestRates();

    expect(result.meta).toEqual({
      date: '2026-11-12',
      previousDate: '2026-11-11',
    });
    expect(result.data).toEqual([
      {
        currency: 'EUR',
        rate: '152.000000',
        date: '2026-11-12',
        previousRate: '152.000000',
        change: '0.000000',
        changePercent: '0.00',
      },
      {
        currency: 'USD',
        rate: '136.500000',
        date: '2026-11-12',
        previousRate: '136.000000',
        change: '0.500000',
        changePercent: '0.37',
      },
      {
        currency: 'XYZ',
        rate: '10.000000',
        date: '2026-11-12',
        previousRate: null,
        change: null,
        changePercent: null,
      },
    ]);
  });

  it('returns empty data and null dates when the table is empty', async () => {
    const { db } = createDatabase([], []);
    const service = createService(db);

    await expect(service.findLatestRates()).resolves.toEqual({
      data: [],
      meta: { date: null, previousDate: null },
    });
  });

  it('rounds float noise to six decimals', async () => {
    const { db } = createDatabase(
      [{ currency: 'USD', rate: '136.334800', date: '2026-11-12' }],
      [{ currency: 'USD', rate: '136.107800', date: '2026-11-11' }],
    );
    const service = createService(db);

    const [row] = (await service.findLatestRates()).data;

    expect(row?.change).toBe('0.227000');
  });
});

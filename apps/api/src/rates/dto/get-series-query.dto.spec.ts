import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { GetSeriesQueryDto } from './get-series-query.dto.js';

async function validateQuery(input: Record<string, unknown>) {
  const dto = plainToInstance(GetSeriesQueryDto, input);

  return { dto, errors: await validate(dto) };
}

describe('GetSeriesQueryDto', () => {
  it('defaults to the auto interval', async () => {
    const { dto, errors } = await validateQuery({});

    expect(errors).toHaveLength(0);
    expect(dto.interval).toBe('auto');
  });

  it('accepts every supported interval', async () => {
    for (const interval of ['auto', 'day', 'week', 'month']) {
      const { errors } = await validateQuery({ interval });

      expect(errors).toHaveLength(0);
    }
  });

  it('rejects an unsupported interval', async () => {
    const { errors } = await validateQuery({ interval: 'year' });

    expect(errors).toHaveLength(1);
  });

  it('rejects a malformed date', async () => {
    const { errors } = await validateQuery({ from: '2026-13-01' });

    expect(errors).toHaveLength(1);
  });
});

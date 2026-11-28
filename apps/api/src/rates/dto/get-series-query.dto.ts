import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, Matches } from 'class-validator';
import { ISO_DATE_REGEX } from './get-rates-query.dto.js';

/** `auto` lets the API pick the finest interval that stays under the point cap. */
export const SERIES_INTERVALS = ['auto', 'day', 'week', 'month'] as const;

export type SeriesIntervalQuery = (typeof SERIES_INTERVALS)[number];

export class GetSeriesQueryDto {
  @ApiPropertyOptional({
    description: 'Inclusive start date (YYYY-MM-DD)',
    example: '2026-01-01',
  })
  @IsOptional()
  @Matches(ISO_DATE_REGEX, { message: 'from must use the YYYY-MM-DD format' })
  @IsDateString(
    { strict: true },
    { message: 'from must be a valid calendar date' },
  )
  from?: string;

  @ApiPropertyOptional({
    description: 'Inclusive end date (YYYY-MM-DD)',
    example: '2026-10-30',
  })
  @IsOptional()
  @Matches(ISO_DATE_REGEX, { message: 'to must use the YYYY-MM-DD format' })
  @IsDateString(
    { strict: true },
    { message: 'to must be a valid calendar date' },
  )
  to?: string;

  @ApiPropertyOptional({
    description:
      'Bucket size. `auto` picks day/week/month from the requested range.',
    enum: SERIES_INTERVALS,
    default: 'auto',
  })
  @IsOptional()
  @IsIn(SERIES_INTERVALS)
  interval: SeriesIntervalQuery = 'auto';
}

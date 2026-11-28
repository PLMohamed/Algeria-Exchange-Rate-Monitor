import { OmitType } from '@nestjs/swagger';
import { GetRatesQueryDto } from './get-rates-query.dto.js';

/**
 * Query for `GET /rates/:currency`: the currency comes from the path, so it is
 * removed from the base query DTO.
 */
export class GetCurrencyHistoryQueryDto extends OmitType(GetRatesQueryDto, [
  'currency',
] as const) {}

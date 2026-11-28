import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';
import { CURRENCY_REGEX } from './get-rates-query.dto.js';

export class CurrencyParamDto {
  @ApiProperty({
    description: 'ISO 4217 currency code (case-insensitive)',
    example: 'USD',
  })
  @Matches(CURRENCY_REGEX, {
    message: 'currency must be a 3-letter ISO 4217 code',
  })
  currency!: string;
}

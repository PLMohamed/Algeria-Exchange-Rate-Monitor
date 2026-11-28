import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiHeader,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CronSecretGuard } from '../common/guards/cron-secret.guard.js';
import { CurrencyParamDto } from './dto/currency-param.dto.js';
import { GetCurrencyHistoryQueryDto } from './dto/get-currency-history-query.dto.js';
import { GetRatesQueryDto } from './dto/get-rates-query.dto.js';
import { GetSeriesQueryDto } from './dto/get-series-query.dto.js';
import {
  RatesService,
  type FindRatesResult,
  type IngestRatesResult,
  type LatestRatesResult,
  type SeriesResult,
} from './rates.service.js';

@ApiTags('rates')
@Controller('rates')
export class RatesController {
  constructor(private readonly ratesService: RatesService) {}

  @Get()
  @ApiOperation({
    summary: 'Paginated rates, filterable by currency and range',
  })
  findRates(@Query() query: GetRatesQueryDto): Promise<FindRatesResult> {
    return this.ratesService.findRates(query);
  }

  // Declared before `:currency`: Express matches routes in declaration order.
  @Get('latest')
  @ApiOperation({
    summary: 'Latest published rate per currency, with the daily movement',
  })
  findLatestRates(): Promise<LatestRatesResult> {
    return this.ratesService.findLatestRates();
  }

  @Get(':currency/series')
  @ApiOperation({ summary: 'Bucketed history for charts' })
  @ApiParam({ name: 'currency', example: 'USD' })
  @ApiNotFoundResponse({ description: 'Unknown currency code' })
  findSeries(
    @Param() params: CurrencyParamDto,
    @Query() query: GetSeriesQueryDto,
  ): Promise<SeriesResult> {
    return this.ratesService.findSeries(params.currency, query);
  }

  @Get(':currency')
  @ApiOperation({ summary: 'Paginated history for a single currency' })
  @ApiParam({ name: 'currency', example: 'USD' })
  @ApiNotFoundResponse({ description: 'Unknown currency code' })
  findCurrencyHistory(
    @Param() params: CurrencyParamDto,
    @Query() query: GetCurrencyHistoryQueryDto,
  ): Promise<FindRatesResult> {
    return this.ratesService.findCurrencyHistory(params.currency, query);
  }

  @Post('ingest')
  @UseGuards(CronSecretGuard)
  @ApiHeader({
    name: 'x-cron-secret',
    required: true,
  })
  ingestRates(): Promise<IngestRatesResult> {
    return this.ratesService.ingestRates();
  }
}

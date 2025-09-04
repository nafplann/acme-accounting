import { Controller, Get, Post, HttpCode, Delete } from '@nestjs/common';
import { ReportsService } from './reports.service';

@Controller('api/v1/reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get()
  report() {
    return {
      'accounts.csv': this.reportsService.state('accounts' as const),
      'yearly.csv': this.reportsService.state('yearly' as const),
      'fs.csv': this.reportsService.state('fs' as const),
    };
  }

  @Post()
  @HttpCode(202)
  generate() {
    this.reportsService.start();
    return {
      message:
        'Report generation started. Check status via GET /api/v1/reports',
    };
  }

  @Delete('cache')
  @HttpCode(204)
  clearCache() {
    this.reportsService.clearCache();
    return { message: 'cache cleared' };
  }
}

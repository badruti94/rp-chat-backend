import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import {
  HealthCheckResponseDto,
  ModelsResponseDto,
} from 'src/Aplications/dto/system.dto';
import { AbstractNineRouterService } from 'src/Aplications/service/ninerouter';
import { HttpOkDto } from 'src/Aplications/dto';

@ApiTags('System')
@Controller('')
export class SystemController {
  constructor(
    private readonly nineRouter: AbstractNineRouterService,
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {}

  @Get('/health')
  @ApiOperation({ summary: 'Mengecek status kesehatan server dan Postgres' })
  @ApiOkResponse({ type: HealthCheckResponseDto })
  async checkHealth() {
    let database = 'down';
    try {
      await this.dataSource.query('SELECT 1');
      database = 'up';
    } catch {
      database = 'down';
    }

    return {
      status: database === 'up' ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database,
      model: this.configService.get<string>('MODEL_ID'),
    };
  }

  @Get('/models')
  @ApiOperation({ summary: 'Daftar model dari 9Router' })
  @ApiOkResponse({ type: ModelsResponseDto })
  async listModels() {
    const data = await this.nineRouter.listModels();
    const responseOk: HttpOkDto<typeof data> = {
      message: 'Daftar model 9Router',
      data,
    };
    return responseOk;
  }
}

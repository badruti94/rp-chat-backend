import { ApiProperty } from '@nestjs/swagger';

export class HealthCheckResponseDto {
  @ApiProperty({ example: 'ok' })
  status: string;

  @ApiProperty({ example: '2026-09-27T20:39:31.757Z' })
  timestamp: string;

  @ApiProperty({ example: 29.008932554 })
  uptime: number;
}

export class NineRouterModelDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ required: false })
  object?: string;
}

export class ModelsResponseDto {
  @ApiProperty({ example: 'Daftar model 9Router' })
  message: string;

  @ApiProperty({ type: [NineRouterModelDto] })
  data: NineRouterModelDto[];
}

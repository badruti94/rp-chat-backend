import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { SystemController } from 'src/Interfaces/http/controllers/system.controller';
import { AbstractNineRouterService } from 'src/Aplications/service/ninerouter';
import { NineRouterHttpService } from '../service/ninerouter-http';

@Module({
  imports: [HttpModule],
  controllers: [SystemController],
  providers: [
    {
      provide: AbstractNineRouterService,
      useClass: NineRouterHttpService,
    },
  ],
  exports: [AbstractNineRouterService],
})
export class SystemModule {}

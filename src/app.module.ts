import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';
import { RequestIdMiddleware } from './Infrastructures/http/middlewares/request-id.middleware';
import { LoggerMiddleware } from './Infrastructures/http/middlewares/logger.middleware';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { SystemModule } from './Infrastructures/modules/system.module';
import { CharacterModule } from './Infrastructures/modules/character.module';
import { ChatModule } from './Infrastructures/modules/chat.module';
import { CharacterTypeOrmEntity } from './Infrastructures/entities/character.entity';
import { ChatTypeOrmEntity } from './Infrastructures/entities/chat.entity';
import { MessageTypeOrmEntity } from './Infrastructures/entities/message.entity';
import { MemoryNoteTypeOrmEntity } from './Infrastructures/entities/memory-note.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    WinstonModule.forRoot({
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json(),
          ),
        }),
      ],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: Number(configService.get('DB_PORT')),
        username: configService.get<string>('DB_USER'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_NAME'),
        entities: [
          CharacterTypeOrmEntity,
          ChatTypeOrmEntity,
          MessageTypeOrmEntity,
          MemoryNoteTypeOrmEntity,
        ],
        synchronize: false,
      }),
    }),
    HttpModule.register({
      timeout: 180000,
    }),
    SystemModule,
    CharacterModule,
    ChatModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware, LoggerMiddleware).forRoutes('*');
  }
}

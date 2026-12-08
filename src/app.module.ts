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
import { UserTypeOrmEntity } from './Infrastructures/entities/user.entity';
import { RefreshTypeOrmEntity } from './Infrastructures/entities/refresh.entity';
import { CacheModule } from '@nestjs/cache-manager';
import KeyvRedis from '@keyv/redis';
import { AuthModule } from './Infrastructures/modules/auth.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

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
    ThrottlerModule.forRoot({
      throttlers: [
        { name: 'short', ttl: 1000, limit: 10 },
        { name: 'medium', ttl: 10000, limit: 20 },
        { name: 'long', ttl: 60000, limit: 100 },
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
        ssl: configService.get<boolean>('DB_USE_SSL', false),
        entities: [
          UserTypeOrmEntity,
          RefreshTypeOrmEntity,
          CharacterTypeOrmEntity,
          ChatTypeOrmEntity,
          MessageTypeOrmEntity,
          MemoryNoteTypeOrmEntity,
        ],
        synchronize: false,
      }),
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const host = configService.get<string>('REDIS_HOST', 'localhost');
        const port = configService.get<number>('REDIS_PORT', 6379);
        const username = configService.get<string>('REDIS_USERNAME', '');
        const password = configService.get<string>('REDIS_PASSWORD', '');
        const useSsl = configService.get<boolean>('REDIS_USE_SSL', false);

        return {
          stores: [
            new KeyvRedis(
              `${useSsl ? 'rediss' : 'redis'}://${username}:${password}@${host}:${port}`,
            ),
          ],
        };
      },
    }),
    HttpModule.register({
      timeout: 180000,
    }),
    AuthModule,
    SystemModule,
    CharacterModule,
    ChatModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware, LoggerMiddleware).forRoutes('*');
  }
}

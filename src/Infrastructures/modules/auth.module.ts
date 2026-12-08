import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserTypeOrmEntity } from 'src/Infrastructures/entities/user.entity';
import { PasswordHash } from 'src/Aplications/security/password-hash';
import { PasswordHashBcrypt } from 'src/Infrastructures/security/PasswordHashBcrypt';
import { AuthUseCase } from 'src/Aplications/use_case/auth.usecase';
import { AbstractUserRepository } from 'src/Domains/repositories/user.repository';
import { UserRepository } from 'src/Infrastructures/repositories/user.repository';
import { PassportModule } from '@nestjs/passport';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import type { StringValue } from 'ms';
import { AuthController } from 'src/Interfaces/http/controllers/auth.controller';
import { JwtStrategy } from '../../Interfaces/guards/jwt.strategy';
import { AbstractRefreshRepository } from 'src/Domains/repositories/refresh.repository';
import { RefreshRepository } from '../repositories/refresh.repository';
import { RefreshTypeOrmEntity } from '../entities/refresh.entity';
import { CharacterModule } from './character.module';
import { ChatModule } from './chat.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserTypeOrmEntity, RefreshTypeOrmEntity]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService): JwtModuleOptions => {
        const secret = configService.get<string>('JWT_SECRET');
        if (!secret)
          throw new Error(
            'JWT_SECRET belum diisi di environment; isi .env sebelum menjalankan server',
          );

        return {
          secret: secret,
          signOptions: {
            expiresIn: configService.get<StringValue>('JWT_EXPIRES_IN', '1h'),
          },
        };
      },
    }),
    ClientsModule.registerAsync([
      {
        name: 'OTP_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [
              configService.get<string>(
                'RABBITMQ_URL',
                'amqp://localhost:5672',
              ),
            ],
            queue: 'otp_queue',
            queueOptions: {
              durable: true,
              arguments: {
                'x-queue-type': 'quorum',
              },
            },
          },
        }),
      },
    ]),
    CharacterModule,
    ChatModule,
  ],
  controllers: [AuthController],
  providers: [
    {
      provide: PasswordHash,
      useClass: PasswordHashBcrypt,
    },
    {
      provide: AbstractUserRepository,
      useClass: UserRepository,
    },
    {
      provide: AbstractRefreshRepository,
      useClass: RefreshRepository,
    },
    AuthUseCase,
    JwtStrategy,
  ],
  exports: [AuthUseCase],
})
export class AuthModule {}

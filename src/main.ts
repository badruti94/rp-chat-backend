import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import {
  WINSTON_MODULE_NEST_PROVIDER,
  WINSTON_MODULE_PROVIDER,
} from 'nest-winston';
import { Logger } from 'winston';
import { HttExceptionfilter } from './Commons/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);

  const originsFromEnv = (configService.get<string>('CORS_ORIGINS') ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const originDev = [
    'http://localhost:3000',
    'http://localhost:4173',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://localhost:5176',
    'http://localhost:5177',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:4173',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:5175',
    'http://127.0.0.1:5176',
    'http://127.0.0.1:5177',
  ];
  app.enableCors({
    origin: originsFromEnv.length > 0 ? originsFromEnv : originDev,
    credentials: true,
  });

  app.use(helmet({ contentSecurityPolicy: false }));

  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));

  const logger: Logger = app.get(WINSTON_MODULE_PROVIDER);
  app.useGlobalFilters(new HttExceptionfilter(logger));

  const nodeEnv = configService.get<string>('NODE_ENV', 'development');
  if (nodeEnv !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Fantasia Web')
      .setDescription('API roleplay chat. Tanpa langganan.')
      .setVersion('0.1.0')
      .addServer('http://localhost:3000', 'Local')
      .addTag('System', 'Health dan proxy model 9Router')
      .addTag('Auth', 'Registrasi, login, refresh token, dan profil')
      .addTag('Character', 'CRUD karakter roleplay')
      .addTag('Chat', 'Thread, pesan, dan stream 9Router')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'JWT',
          description: 'Masukkan JWT Token di sini',
          in: 'header',
        },
        'JWT-auth',
      )
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api-docs', app, document);
  }

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);
}
bootstrap();

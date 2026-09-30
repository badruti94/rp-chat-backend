import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import {
  WINSTON_MODULE_NEST_PROVIDER,
  WINSTON_MODULE_PROVIDER,
} from 'nest-winston';
import { Logger } from 'winston';
import { HttExceptionfilter } from './Commons/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();

  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));

  const logger: Logger = app.get(WINSTON_MODULE_PROVIDER);
  app.useGlobalFilters(new HttExceptionfilter(logger));

  const config = new DocumentBuilder()
    .setTitle('Fantasia Web')
    .setDescription('API roleplay chat. Tanpa langganan.')
    .setVersion('0.1.0')
    .addServer('http://localhost:3000', 'Local')
    .addTag('System', 'Health dan proxy model 9Router')
    .addTag('Character', 'CRUD karakter roleplay')
    .addTag('Chat', 'Thread, pesan, dan stream 9Router')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);
}
bootstrap();

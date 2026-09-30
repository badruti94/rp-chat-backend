import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatTypeOrmEntity } from '../entities/chat.entity';
import { MessageTypeOrmEntity } from '../entities/message.entity';
import { MemoryNoteTypeOrmEntity } from '../entities/memory-note.entity';
import { ChatController } from 'src/Interfaces/http/controllers/chat.controller';
import {
  AbstractChatRepository,
  AbstractMessageRepository,
} from 'src/Domains/repositories/chat.repository';
import { AbstractMemoryNoteRepository } from 'src/Domains/repositories/memory-note.repository';
import { ChatRepository } from '../repositories/chat.repository';
import { MessageRepository } from '../repositories/message.repository';
import { MemoryNoteRepository } from '../repositories/memory-note.repository';
import { ChatUseCase } from 'src/Aplications/use_case/chat.usecase';
import { CharacterModule } from './character.module';
import { SystemModule } from './system.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ChatTypeOrmEntity,
      MessageTypeOrmEntity,
      MemoryNoteTypeOrmEntity,
    ]),
    CharacterModule,
    SystemModule,
  ],
  controllers: [ChatController],
  providers: [
    {
      provide: AbstractChatRepository,
      useClass: ChatRepository,
    },
    {
      provide: AbstractMessageRepository,
      useClass: MessageRepository,
    },
    {
      provide: AbstractMemoryNoteRepository,
      useClass: MemoryNoteRepository,
    },
    ChatUseCase,
  ],
  exports: [
    AbstractChatRepository,
    AbstractMessageRepository,
    AbstractMemoryNoteRepository,
    ChatUseCase,
  ],
})
export class ChatModule {}

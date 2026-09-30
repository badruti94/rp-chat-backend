import { NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Chat } from 'src/Domains/entities/chat.entity';
import { AbstractChatRepository } from 'src/Domains/repositories/chat.repository';
import { ChatTypeOrmEntity } from '../entities/chat.entity';

export class ChatRepository extends AbstractChatRepository {
  constructor(
    @InjectRepository(ChatTypeOrmEntity)
    private readonly chatModel: Repository<ChatTypeOrmEntity>,
  ) {
    super();
  }

  async create(chat: Chat): Promise<Chat> {
    return await this.chatModel.save(chat);
  }

  async get(): Promise<Chat[]> {
    return await this.chatModel.find({ order: { updated_at: 'DESC' } });
  }

  async getById(id: string): Promise<Chat | null> {
    const chat = await this.chatModel.findOneBy({ id });
    if (!chat) throw new NotFoundException('chat tidak ditemukan');
    return chat;
  }

  async getByCharacterId(characterId: string): Promise<Chat[]> {
    return await this.chatModel.find({
      where: { character_id: characterId },
      order: { updated_at: 'DESC' },
    });
  }

  async touch(id: string): Promise<void> {
    await this.chatModel.update({ id }, { updated_at: new Date() });
  }
}

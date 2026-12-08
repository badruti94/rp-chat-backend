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

  async get(userId: string): Promise<Chat[]> {
    return await this.chatModel.find({
      where: { user_id: userId },
      order: { updated_at: 'DESC' },
    });
  }

  async getById(id: string): Promise<Chat | null> {
    const chat = await this.chatModel.findOneBy({ id });
    if (!chat) throw new NotFoundException('chat tidak ditemukan');
    return chat;
  }

  async getByCharacterId(characterId: string, userId: string): Promise<Chat[]> {
    return await this.chatModel.find({
      where: { character_id: characterId, user_id: userId },
      order: { updated_at: 'DESC' },
    });
  }

  async touch(id: string): Promise<void> {
    await this.chatModel.update({ id }, { updated_at: new Date() });
  }

  async delete(id: string): Promise<void> {
    await this.chatModel.delete({ id });
  }

  async claimLegacy(userId: string): Promise<number> {
    const result = await this.chatModel
      .createQueryBuilder()
      .update()
      .set({ user_id: userId })
      .where('user_id IS NULL')
      .execute();

    return result.affected ?? 0;
  }
}

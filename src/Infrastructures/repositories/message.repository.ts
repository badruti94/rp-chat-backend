import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from 'src/Domains/entities/message.entity';
import { AbstractMessageRepository } from 'src/Domains/repositories/chat.repository';
import { MessageTypeOrmEntity } from '../entities/message.entity';

export class MessageRepository extends AbstractMessageRepository {
  constructor(
    @InjectRepository(MessageTypeOrmEntity)
    private readonly messageModel: Repository<MessageTypeOrmEntity>,
  ) {
    super();
  }

  async create(message: Message): Promise<Message> {
    const saved = await this.messageModel.save(message);
    return saved;
  }

  async getByChatId(chatId: string): Promise<Message[]> {
    const rows = await this.messageModel.find({
      where: { chat_id: chatId },
      order: { created_at: 'ASC' },
    });
    return rows as Message[];
  }

  async delete(id: string): Promise<void> {
    await this.messageModel.delete(id);
  }
}

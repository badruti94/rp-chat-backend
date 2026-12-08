import { Chat } from '../entities/chat.entity';
import { Message } from '../entities/message.entity';

export abstract class AbstractChatRepository {
  abstract create(chat: Chat): Promise<Chat>;
  abstract get(userId: string): Promise<Chat[]>;
  abstract getById(id: string): Promise<Chat | null>;
  abstract getByCharacterId(
    characterId: string,
    userId: string,
  ): Promise<Chat[]>;
  abstract touch(id: string): Promise<void>;
  abstract delete(id: string): Promise<void>;
  abstract claimLegacy(userId: string): Promise<number>;
}

export abstract class AbstractMessageRepository {
  abstract create(message: Message): Promise<Message>;
  abstract getByChatId(chatId: string): Promise<Message[]>;
  abstract delete(id: string): Promise<void>;
}

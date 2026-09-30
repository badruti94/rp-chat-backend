import { MemoryNote } from '../entities/memory-note.entity';

export abstract class AbstractMemoryNoteRepository {
  abstract create(note: MemoryNote): Promise<MemoryNote>;
  abstract getByChatId(chatId: string): Promise<MemoryNote[]>;
  abstract getByCharacterId(characterId: string): Promise<MemoryNote[]>;
}

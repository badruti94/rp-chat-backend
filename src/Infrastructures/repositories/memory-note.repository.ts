import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MemoryNote } from 'src/Domains/entities/memory-note.entity';
import { AbstractMemoryNoteRepository } from 'src/Domains/repositories/memory-note.repository';
import { MemoryNoteTypeOrmEntity } from '../entities/memory-note.entity';

export class MemoryNoteRepository extends AbstractMemoryNoteRepository {
  constructor(
    @InjectRepository(MemoryNoteTypeOrmEntity)
    private readonly noteModel: Repository<MemoryNoteTypeOrmEntity>,
  ) {
    super();
  }

  async create(note: MemoryNote): Promise<MemoryNote> {
    return await this.noteModel.save(note);
  }

  async createMany(notes: MemoryNote[]): Promise<MemoryNote[]> {
    if (notes.length === 0) return [];
    return await this.noteModel.save(notes as MemoryNoteTypeOrmEntity[]);
  }

  async getByChatId(chatId: string): Promise<MemoryNote[]> {
    return await this.noteModel.find({
      where: { chat_id: chatId },
      order: { created_at: 'ASC' },
    });
  }

  async getByCharacterId(characterId: string): Promise<MemoryNote[]> {
    return await this.noteModel.find({
      where: { character_id: characterId },
      order: { created_at: 'ASC' },
    });
  }
}

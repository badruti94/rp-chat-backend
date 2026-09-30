import { NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Character } from 'src/Domains/entities/character.entity';
import { AbstractCharacterRepository } from 'src/Domains/repositories/character.repository';
import { CharacterTypeOrmEntity } from '../entities/character.entity';

export class CharacterRepository extends AbstractCharacterRepository {
  constructor(
    @InjectRepository(CharacterTypeOrmEntity)
    private readonly characterModel: Repository<CharacterTypeOrmEntity>,
  ) {
    super();
  }

  async create(character: Character): Promise<Character> {
    return await this.characterModel.save(character);
  }

  async get(): Promise<Character[]> {
    return await this.characterModel.find({ order: { name: 'ASC' } });
  }

  async getById(id: string): Promise<Character | null> {
    const character = await this.characterModel.findOneBy({ id });
    if (!character) throw new NotFoundException('karakter tidak ditemukan');
    return character;
  }

  async update(id: string, character: Character): Promise<Character | null> {
    const updated = await this.characterModel.update({ id }, character);
    if (!updated.affected)
      throw new NotFoundException('karakter tidak ditemukan');
    return await this.getById(id);
  }

  async delete(id: string): Promise<Character | null> {
    const character = await this.getById(id);

    const deleted = await this.characterModel.delete({ id });
    if (!deleted.affected)
      throw new NotFoundException('karakter tidak ditemukan');

    return character;
  }
}

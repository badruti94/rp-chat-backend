import { Injectable } from '@nestjs/common';
import { CreateCharacterDto, UpdateCharacterDto } from '../dto/character.dto';
import { AbstractCharacterRepository } from 'src/Domains/repositories/character.repository';
import { Character } from 'src/Domains/entities/character.entity';

@Injectable()
export class CharacterUseCase {
  constructor(
    private readonly characterRepository: AbstractCharacterRepository,
  ) {}

  async createCharacter(characterDto: CreateCharacterDto) {
    const character = new Character();
    Object.assign(character, characterDto);
    if (!character.age_label) character.age_label = '21 tahun';
    if (character.appearance == null) character.appearance = '';
    if (character.tags == null) character.tags = '';
    if (character.avatar_url === undefined) character.avatar_url = null;

    return await this.characterRepository.create(character);
  }

  async getAllCharacters() {
    return await this.characterRepository.get();
  }

  async getCharacterById(id: string) {
    return await this.characterRepository.getById(id);
  }

  async updateCharacter(id: string, characterDto: UpdateCharacterDto) {
    const character = new Character();
    Object.assign(character, characterDto);

    return await this.characterRepository.update(id, character);
  }

  async deleteCharacter(id: string) {
    return await this.characterRepository.delete(id);
  }
}

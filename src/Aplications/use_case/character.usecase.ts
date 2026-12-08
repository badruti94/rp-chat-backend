import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { CreateCharacterDto, UpdateCharacterDto } from '../dto/character.dto';
import { AbstractCharacterRepository } from 'src/Domains/repositories/character.repository';
import { Character } from 'src/Domains/entities/character.entity';

@Injectable()
export class CharacterUseCase {
  constructor(
    private readonly characterRepository: AbstractCharacterRepository,
  ) {}

  async createCharacter(characterDto: CreateCharacterDto, userId: string) {
    const character = new Character();
    Object.assign(character, characterDto);
    character.user_id = userId;
    if (!character.age_label) character.age_label = '21 tahun';
    if (character.appearance == null) character.appearance = '';
    if (character.tags == null) character.tags = '';
    if (character.avatar_url === undefined) character.avatar_url = null;

    const created = await this.characterRepository.create(character);
    const fresh = (await this.characterRepository.getById(
      created.id,
    )) as Character;
    return this.markOwnership(fresh, userId);
  }

  async getAllCharacters(userId: string) {
    const characters = await this.characterRepository.get();
    return characters.map((item) => this.markOwnership(item, userId));
  }

  async getCharacterById(id: string, userId: string) {
    const character = (await this.characterRepository.getById(id)) as Character;
    return this.markOwnership(character, userId);
  }

  async updateCharacter(
    id: string,
    characterDto: UpdateCharacterDto,
    userId: string,
  ) {
    await this.ensureCreator(id, userId);

    const character = new Character();
    Object.assign(character, characterDto);

    const updated = (await this.characterRepository.update(
      id,
      character,
    )) as Character;
    return this.markOwnership(updated, userId);
  }

  async deleteCharacter(id: string, userId: string) {
    await this.ensureCreator(id, userId);

    const usedByOthers = await this.characterRepository.countChatsByOtherUsers(
      id,
      userId,
    );
    if (usedByOthers > 0)
      throw new ConflictException(
        `karakter ini masih dipakai di ${usedByOthers} obrolan pengguna lain; minta mereka menghapusnya dulu`,
      );

    return await this.characterRepository.delete(id);
  }

  private async ensureCreator(id: string, userId: string) {
    const character = await this.characterRepository.getById(id);
    if (!character?.user_id)
      throw new ForbiddenException('karakter sistem tidak bisa diubah');
    if (character.user_id !== userId)
      throw new ForbiddenException('kamu bukan pembuat karakter ini');

    return character;
  }

  private markOwnership(character: Character, userId: string) {
    const data: Record<string, unknown> = { ...character };
    data.is_owner = !!data.user_id && data.user_id === userId;

    delete data.user_id;

    return data as unknown as Character;
  }
}

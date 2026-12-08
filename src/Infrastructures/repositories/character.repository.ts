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

  private readonly characterColumns = [
    'c.id AS id',
    'c.name AS name',
    'c.age_label AS age_label',
    'c.appearance AS appearance',
    'c.traits AS traits',
    'c.personality AS personality',
    'c.background_story AS background_story',
    'c.greeting AS greeting',
    'c.tags AS tags',
    'c.avatar_url AS avatar_url',
    'c.user_id AS user_id',
    'c.created_at AS created_at',
  ];

  async get(): Promise<Character[]> {
    return await this.characterModel
      .createQueryBuilder('c')
      .select(this.characterColumns)
      .addSelect(
        '(SELECT u.name FROM users u WHERE u.id = c.user_id)',
        'owner_name',
      )
      .orderBy('c.name', 'ASC')
      .getRawMany<Character>();
  }

  async getById(id: string): Promise<Character | null> {
    const character = await this.characterModel
      .createQueryBuilder('c')
      .select(this.characterColumns)
      .addSelect(
        '(SELECT u.name FROM users u WHERE u.id = c.user_id)',
        'owner_name',
      )
      .where('c.id = :id', { id })
      .getRawOne<Character>();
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

  async claimLegacy(userId: string): Promise<number> {
    const result = await this.characterModel
      .createQueryBuilder()
      .update()
      .set({ user_id: userId })
      .where('user_id IS NULL')
      .execute();

    return result.affected ?? 0;
  }

  async countChatsByOtherUsers(id: string, userId: string): Promise<number> {
    const rows = await this.characterModel.query<{ jumlah: number }[]>(
      'select count(*)::int as jumlah from chats where character_id = $1 and user_id is distinct from $2',
      [id, userId],
    );
    return rows?.[0]?.jumlah ?? 0;
  }
}

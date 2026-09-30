import { Character } from '../entities/character.entity';

export abstract class AbstractCharacterRepository {
  abstract create(character: Character): Promise<Character>;
  abstract get(): Promise<Character[]>;
  abstract getById(id: string): Promise<Character | null>;
  abstract update(id: string, character: Character): Promise<Character | null>;
  abstract delete(id: string): Promise<Character | null>;
}

import {
  CharacterResponseDto,
  CharactersResponseDto,
  CreateCharacterDto,
  UpdateCharacterDto,
} from '../character.dto';
import { Character } from 'src/Domains/entities/character.entity';

describe('Character DTO', () => {
  describe('CreateCharacterDto', () => {
    it('should create CreateCharacterDto object correctly', () => {
      // Arrange
      const payload: object = {
        name: 'Rhaen',
        age_label: '21 tahun',
        appearance: 'Mata hijau, kacamata',
        traits: 'Pendiam dan sabar',
        personality: 'Introvert',
        background_story: 'Lahir di desa kecil',
        greeting: 'Hai',
        tags: 'introvert',
        avatar_url: '/avatars/rhaen.jpg',
      };

      // Action
      const dto = new CreateCharacterDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.name).toEqual('Rhaen');
      expect(dto.age_label).toEqual('21 tahun');
      expect(dto.appearance).toEqual('Mata hijau, kacamata');
      expect(dto.traits).toEqual('Pendiam dan sabar');
      expect(dto.personality).toEqual('Introvert');
      expect(dto.background_story).toEqual('Lahir di desa kecil');
      expect(dto.greeting).toEqual('Hai');
      expect(dto.tags).toEqual('introvert');
      expect(dto.avatar_url).toEqual('/avatars/rhaen.jpg');
    });

    it('should declare every field as an own property before assignment', () => {
      // Action
      const dto = new CreateCharacterDto();

      // Assert
      expect(Object.keys(dto)).toEqual([
        'name',
        'age_label',
        'appearance',
        'traits',
        'personality',
        'background_story',
        'greeting',
        'tags',
        'avatar_url',
      ]);
    });

    it('should keep optional tags and avatar_url undefined when omitted', () => {
      // Action
      const dto = new CreateCharacterDto();

      // Assert
      expect(dto.tags).toBeUndefined();
      expect(dto.avatar_url).toBeUndefined();
    });
  });

  describe('UpdateCharacterDto', () => {
    it('should create UpdateCharacterDto object correctly', () => {
      // Arrange
      const payload: object = { name: 'Rhaen Baru', tags: 'romansa gelap' };

      // Action
      const dto = new UpdateCharacterDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.name).toEqual('Rhaen Baru');
      expect(dto.tags).toEqual('romansa gelap');
    });

    it('should allow an explicit null avatar_url', () => {
      // Action
      const dto = new UpdateCharacterDto();
      dto.avatar_url = null;

      // Assert
      expect(dto.avatar_url).toBeNull();
    });
  });

  describe('CharacterResponseDto', () => {
    it('should create CharacterResponseDto object correctly', () => {
      // Arrange
      const character = new Character();
      Object.assign(character, { id: 'uuid-1', name: 'Rhaen' });

      // Action
      const dto = new CharacterResponseDto();
      dto.message = 'Karakter berhasil ditambah';
      dto.data = character;

      // Assert
      expect(dto.message).toEqual('Karakter berhasil ditambah');
      expect(dto.data.name).toEqual('Rhaen');
    });
  });

  describe('CharactersResponseDto', () => {
    it('should hold an empty character list without failing', () => {
      // Action
      const dto = new CharactersResponseDto();
      dto.message = 'Daftar karakter berhasil didapatkan';
      dto.data = [];

      // Assert
      expect(dto.data).toEqual([]);
      expect(dto.data).toHaveLength(0);
    });
  });
});

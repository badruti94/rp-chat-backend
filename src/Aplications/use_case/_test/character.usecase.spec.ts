import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { CharacterUseCase } from '../character.usecase';
import { AbstractCharacterRepository } from 'src/Domains/repositories/character.repository';
import {
  CreateCharacterDto,
  UpdateCharacterDto,
} from 'src/Aplications/dto/character.dto';
import { Character } from 'src/Domains/entities/character.entity';

describe('CharacterUseCase', () => {
  const mockCharacterRepository = {
    create: jest.fn(),
    get: jest.fn(),
    getById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    claimLegacy: jest.fn(),
    countChatsByOtherUsers: jest.fn(),
  };

  let usecase: CharacterUseCase;
  let characterRepository: typeof mockCharacterRepository;

  const makeCharacter = (overrides: Partial<Character> = {}): Character => {
    const character = new Character();
    Object.assign(character, {
      id: 'character-1',
      name: 'Rhaen',
      age_label: '21 tahun',
      appearance: 'Mata hijau',
      user_id: 'user-1',
      ...overrides,
    });
    return character;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CharacterUseCase,
        {
          provide: AbstractCharacterRepository,
          useValue: mockCharacterRepository,
        },
      ],
    }).compile();

    usecase = module.get<CharacterUseCase>(CharacterUseCase);
    characterRepository = module.get(AbstractCharacterRepository);
  });

  describe('createCharacter', () => {
    it('should create the character and mark it as owned', async () => {
      // Arrange
      const dto: CreateCharacterDto = {
        name: 'Rhaen',
        age_label: '21 tahun',
        appearance: 'Mata hijau',
        traits: 'Pendiam',
        personality: 'Introvert',
        background_story: 'Lahir di desa kecil',
        greeting: 'Hai',
      };
      characterRepository.create.mockResolvedValue(makeCharacter());
      characterRepository.getById.mockResolvedValue(makeCharacter());

      // Action
      const result = await usecase.createCharacter(dto, 'user-1');

      // Assert
      expect(result.is_owner).toBe(true);
      expect('user_id' in result).toBe(false);
      expect(characterRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ user_id: 'user-1', name: 'Rhaen' }),
      );
    });

    it('should fill in the default age label when it is empty', async () => {
      // Arrange
      const dto: CreateCharacterDto = {
        name: 'Rhaen',
        age_label: '',
        appearance: '',
        traits: 'Pendiam',
        personality: 'Introvert',
        background_story: 'Lahir di desa kecil',
        greeting: 'Hai',
      };
      characterRepository.create.mockResolvedValue(makeCharacter());
      characterRepository.getById.mockResolvedValue(makeCharacter());

      // Action
      await usecase.createCharacter(dto, 'user-1');

      // Assert
      const args = characterRepository.create.mock.calls[0] as [Character];
      expect(args[0].age_label).toEqual('21 tahun');
      expect(args[0].avatar_url).toBeNull();
    });

    it('should propagate a create failure from the repository', async () => {
      // Arrange
      characterRepository.create.mockRejectedValue(new Error('insert gagal'));

      // Action & Assert
      await expect(
        usecase.createCharacter(
          { name: 'Rhaen' } as CreateCharacterDto,
          'user-1',
        ),
      ).rejects.toThrow('insert gagal');
    });
  });

  describe('getAllCharacters', () => {
    it('should mark ownership for every listed character', async () => {
      // Arrange
      characterRepository.get.mockResolvedValue([
        makeCharacter({ id: 'character-1' }),
        makeCharacter({ id: 'character-2', user_id: 'other-user' }),
      ]);

      // Action
      const result = await usecase.getAllCharacters('user-1');

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].is_owner).toBe(true);
      expect(result[1].is_owner).toBe(false);
    });

    it('should return an empty list when there are no characters', async () => {
      // Arrange
      characterRepository.get.mockResolvedValue([]);

      // Action
      const result = await usecase.getAllCharacters('user-1');

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('getCharacterById', () => {
    it('should return the character detail', async () => {
      // Arrange
      characterRepository.getById.mockResolvedValue(makeCharacter());

      // Action
      const result = await usecase.getCharacterById('character-1', 'user-1');

      // Assert
      expect(result.name).toEqual('Rhaen');
      expect(result.is_owner).toBe(true);
    });

    it('should return an ownerless marker when the character is missing', async () => {
      // Arrange
      characterRepository.getById.mockResolvedValue(null);

      // Action
      const result = await usecase.getCharacterById('missing', 'user-1');

      // Assert
      expect(result).toStrictEqual({ is_owner: false });
    });
  });

  describe('updateCharacter', () => {
    it('should update a character owned by the user', async () => {
      // Arrange
      const dto: UpdateCharacterDto = { name: 'Rhaen Baru' };
      characterRepository.getById.mockResolvedValue(makeCharacter());
      characterRepository.update.mockResolvedValue(
        makeCharacter({ name: 'Rhaen Baru' }),
      );

      // Action
      const result = await usecase.updateCharacter(
        'character-1',
        dto,
        'user-1',
      );

      // Assert
      expect(result.name).toEqual('Rhaen Baru');
      expect(characterRepository.update).toHaveBeenCalledWith(
        'character-1',
        expect.objectContaining({ name: 'Rhaen Baru' }),
      );
    });

    it('should forbid updating a system character', async () => {
      // Arrange
      characterRepository.getById.mockResolvedValue(
        makeCharacter({ user_id: null }),
      );

      // Action & Assert
      await expect(
        usecase.updateCharacter('character-1', {}, 'user-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('should forbid updating a character owned by someone else', async () => {
      // Arrange
      characterRepository.getById.mockResolvedValue(
        makeCharacter({ user_id: 'other-user' }),
      );

      // Action & Assert
      await expect(
        usecase.updateCharacter('character-1', {}, 'user-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(characterRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('deleteCharacter', () => {
    it('should delete a character owned by the user', async () => {
      // Arrange
      const data = makeCharacter();
      characterRepository.getById.mockResolvedValue(data);
      characterRepository.countChatsByOtherUsers.mockResolvedValue(0);
      characterRepository.delete.mockResolvedValue(data);

      // Action
      const result = await usecase.deleteCharacter('character-1', 'user-1');

      // Assert
      expect(result).toBe(data);
      expect(characterRepository.delete).toHaveBeenCalledWith('character-1');
    });

    it('should conflict when another user still uses the character', async () => {
      // Arrange
      characterRepository.getById.mockResolvedValue(makeCharacter());
      characterRepository.countChatsByOtherUsers.mockResolvedValue(2);

      // Action & Assert
      await expect(
        usecase.deleteCharacter('character-1', 'user-1'),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(characterRepository.delete).not.toHaveBeenCalled();
    });

    it('should forbid deleting a system character', async () => {
      // Arrange
      characterRepository.getById.mockResolvedValue(
        makeCharacter({ user_id: null }),
      );

      // Action & Assert
      await expect(
        usecase.deleteCharacter('character-1', 'user-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('should forbid deleting a missing character', async () => {
      // Arrange
      characterRepository.getById.mockResolvedValue(null);

      // Action & Assert
      await expect(
        usecase.deleteCharacter('missing', 'user-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });
});

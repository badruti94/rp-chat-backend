import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { CharacterController } from '../character.controller';
import { CharacterUseCase } from 'src/Aplications/use_case/character.usecase';
import {
  CreateCharacterDto,
  UpdateCharacterDto,
} from 'src/Aplications/dto/character.dto';
import { Character } from 'src/Domains/entities/character.entity';
import { JwtAuthGuard } from 'src/Interfaces/guards/jwt-auth.guard';
import type { RequestWithUser } from 'src/Commons/interface/auth';

describe('CharacterController', () => {
  const mockCharacterUseCase = {
    createCharacter: jest.fn(),
    getAllCharacters: jest.fn(),
    getCharacterById: jest.fn(),
    updateCharacter: jest.fn(),
    deleteCharacter: jest.fn(),
  };

  let controller: CharacterController;
  let usecase: typeof mockCharacterUseCase;

  const reflector = new Reflector();
  const proto = CharacterController.prototype as unknown as Record<
    string,
    (...args: never[]) => unknown
  >;

  const request = (userId: string) =>
    ({ user: { id: userId, role: 'user' } }) as unknown as RequestWithUser;

  const makeCharacter = (overrides: Partial<Character> = {}): Character => {
    const character = new Character();
    Object.assign(character, {
      id: 'character-1',
      name: 'Rhaen',
      user_id: 'user-1',
      ...overrides,
    });
    return character;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CharacterController],
      providers: [
        {
          provide: CharacterUseCase,
          useValue: mockCharacterUseCase,
        },
      ],
    }).compile();

    controller = module.get<CharacterController>(CharacterController);
    usecase = module.get(CharacterUseCase);
  });

  describe('POST /characters', () => {
    it('should return the created character envelope', async () => {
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
      const data = makeCharacter({ is_owner: true });
      usecase.createCharacter.mockResolvedValue(data);

      // Action
      const result = await controller.createCharacter(dto, request('user-1'));

      // Assert
      expect(result).toStrictEqual({
        message: 'Karakter berhasil ditambah',
        data,
      });
      expect(usecase.createCharacter).toHaveBeenCalledWith(dto, 'user-1');
    });

    it('should propagate a conflict raised by the use case', async () => {
      // Arrange
      usecase.createCharacter.mockRejectedValue(
        new ConflictException('karakter ini masih dipakai'),
      );

      // Action & Assert
      await expect(
        controller.createCharacter({} as CreateCharacterDto, request('user-1')),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('GET /characters', () => {
    it('should return the list of characters', async () => {
      // Arrange
      const data = [makeCharacter({ is_owner: true })];
      usecase.getAllCharacters.mockResolvedValue(data);

      // Action
      const result = await controller.getAllCharacters(request('user-1'));

      // Assert
      expect(result).toStrictEqual({
        message: 'Daftar karakter berhasil didapatkan',
        data,
      });
      expect(usecase.getAllCharacters).toHaveBeenCalledWith('user-1');
    });

    it('should return an empty list when the user has no characters', async () => {
      // Arrange
      usecase.getAllCharacters.mockResolvedValue([]);

      // Action
      const result = await controller.getAllCharacters(request('user-1'));

      // Assert
      expect(result.data).toEqual([]);
    });
  });

  describe('GET /characters/:id', () => {
    it('should return the character detail', async () => {
      // Arrange
      const data = makeCharacter();
      usecase.getCharacterById.mockResolvedValue(data);

      // Action
      const result = await controller.getCharacterById(
        'character-1',
        request('user-1'),
      );

      // Assert
      expect(result).toStrictEqual({
        message: 'Detail karakter berhasil didapatkan',
        data,
      });
      expect(usecase.getCharacterById).toHaveBeenCalledWith(
        'character-1',
        'user-1',
      );
    });

    it('should propagate a not found error', async () => {
      // Arrange
      usecase.getCharacterById.mockRejectedValue(
        new NotFoundException('karakter tidak ditemukan'),
      );

      // Action & Assert
      await expect(
        controller.getCharacterById('missing', request('user-1')),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('PUT /characters/:id', () => {
    it('should return the updated character envelope', async () => {
      // Arrange
      const dto: UpdateCharacterDto = { name: 'Rhaen Baru' };
      const data = makeCharacter({ name: 'Rhaen Baru' });
      usecase.updateCharacter.mockResolvedValue(data);

      // Action
      const result = await controller.updateCharacter(
        'character-1',
        dto,
        request('user-1'),
      );

      // Assert
      expect(result).toStrictEqual({
        message: 'Karakter berhasil diubah',
        data,
      });
      expect(usecase.updateCharacter).toHaveBeenCalledWith(
        'character-1',
        dto,
        'user-1',
      );
    });

    it('should propagate a forbidden error for a non owner', async () => {
      // Arrange
      usecase.updateCharacter.mockRejectedValue(
        new ForbiddenException('kamu bukan pembuat karakter ini'),
      );

      // Action & Assert
      await expect(
        controller.updateCharacter('character-1', {}, request('other-user')),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('DELETE /characters/:id', () => {
    it('should delete the character and return the envelope', async () => {
      // Arrange
      const data = makeCharacter();
      usecase.deleteCharacter.mockResolvedValue(data);

      // Action
      const result = await controller.deleteCharacter(
        'character-1',
        request('user-1'),
      );

      // Assert
      expect(result).toStrictEqual({
        message: 'Karakter berhasil dihapus',
        data,
      });
    });

    it('should propagate a conflict when another user still uses it', async () => {
      // Arrange
      usecase.deleteCharacter.mockRejectedValue(
        new ConflictException('karakter ini masih dipakai di 2 obrolan'),
      );

      // Action & Assert
      await expect(
        controller.deleteCharacter('character-1', request('user-1')),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('route metadata', () => {
    it('should protect every route with JwtAuthGuard at class level', () => {
      // Action
      const guards = reflector.get<unknown[]>(
        '__guards__',
        CharacterController,
      );

      // Assert
      expect(guards).toEqual([JwtAuthGuard]);
    });

    it('should not add a route specific throttle', () => {
      // Action & Assert
      expect(
        reflector.get<number>('THROTTLER:LIMITlong', proto.createCharacter),
      ).toBeUndefined();
      expect(
        reflector.get<number>('THROTTLER:LIMITlong', proto.getAllCharacters),
      ).toBeUndefined();
    });
  });
});

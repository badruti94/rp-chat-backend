import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { AuthUseCase } from '../auth.usecase';
import { AbstractUserRepository } from 'src/Domains/repositories/user.repository';
import { AbstractRefreshRepository } from 'src/Domains/repositories/refresh.repository';
import { AbstractCharacterRepository } from 'src/Domains/repositories/character.repository';
import { AbstractChatRepository } from 'src/Domains/repositories/chat.repository';
import { PasswordHash } from 'src/Aplications/security/password-hash';
import { User } from 'src/Domains/entities/user.entity';
import {
  ForgetPasswordDto,
  LoginDto,
  MeResponseDto,
  RefreshDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyRegisterDto,
  VerifyRegisterResponseDto,
} from 'src/Aplications/dto/auth.dto';

describe('AuthUseCase', () => {
  const mockUserRepository = {
    verifyUserByEmail: jest.fn(),
    create: jest.fn(),
    getByEmail: jest.fn(),
    getById: jest.fn(),
    updatePasswordByEmail: jest.fn(),
    countAll: jest.fn(),
  };
  const mockRefreshRepository = {
    verify: jest.fn(),
    add: jest.fn(),
    delete: jest.fn(),
    deleteByUser: jest.fn(),
    removeExpired: jest.fn(),
  };
  const mockCharacterRepository = {
    create: jest.fn(),
    get: jest.fn(),
    getById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    claimLegacy: jest.fn(),
    countChatsByOtherUsers: jest.fn(),
  };
  const mockChatRepository = {
    create: jest.fn(),
    get: jest.fn(),
    getById: jest.fn(),
    getByCharacterId: jest.fn(),
    touch: jest.fn(),
    delete: jest.fn(),
    claimLegacy: jest.fn(),
  };
  const mockPasswordHash = {
    hash: jest.fn(),
    compare: jest.fn(),
  };
  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
    decode: jest.fn(),
  };
  const mockConfigService = {
    get: jest.fn(),
  };
  const mockCacheManager = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };
  const mockClient = {
    emit: jest.fn(),
  };

  let usecase: AuthUseCase;
  let userRepository: typeof mockUserRepository;
  let refreshRepository: typeof mockRefreshRepository;
  let characterRepository: typeof mockCharacterRepository;
  let chatRepository: typeof mockChatRepository;
  let passwordHash: typeof mockPasswordHash;
  let jwtService: typeof mockJwtService;
  let configService: typeof mockConfigService;
  let cacheManager: typeof mockCacheManager;
  let client: typeof mockClient;

  const makeUser = (overrides: Partial<User> = {}): User => {
    const user = new User();
    Object.assign(user, {
      id: 'user-1',
      name: 'Galuh',
      email: 'galuh@test.id',
      password: 'hash_password',
      role: 'user',
      ...overrides,
    });
    return user;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthUseCase,
        { provide: AbstractUserRepository, useValue: mockUserRepository },
        { provide: AbstractRefreshRepository, useValue: mockRefreshRepository },
        {
          provide: AbstractCharacterRepository,
          useValue: mockCharacterRepository,
        },
        { provide: AbstractChatRepository, useValue: mockChatRepository },
        { provide: PasswordHash, useValue: mockPasswordHash },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: CACHE_MANAGER, useValue: mockCacheManager },
        { provide: 'OTP_SERVICE', useValue: mockClient },
      ],
    }).compile();

    usecase = module.get<AuthUseCase>(AuthUseCase);
    userRepository = module.get(AbstractUserRepository);
    refreshRepository = module.get(AbstractRefreshRepository);
    characterRepository = module.get(AbstractCharacterRepository);
    chatRepository = module.get(AbstractChatRepository);
    passwordHash = module.get(PasswordHash);
    jwtService = module.get(JwtService);
    configService = module.get(ConfigService);
    cacheManager = module.get(CACHE_MANAGER);
    client = module.get('OTP_SERVICE');

    configService.get.mockReturnValue('rahasia-refresh');
    jwtService.verify.mockReset();
  });

  describe('register', () => {
    it('should store the pending registration and emit an OTP', async () => {
      const registerDto: RegisterDto = {
        name: 'Galuh',
        email: 'galuh@test.id',
        password: 'password1',
      };
      cacheManager.get.mockResolvedValue(0);
      userRepository.verifyUserByEmail.mockResolvedValue(undefined);
      passwordHash.hash.mockReturnValue('hash_password');
      cacheManager.set.mockResolvedValue(undefined);
      cacheManager.del.mockResolvedValue(undefined);
      client.emit.mockReturnValue(undefined);

      // Action
      const result = await usecase.register(registerDto);

      // Assert
      expect(result).toStrictEqual({
        message: 'OTP Sent. Please check email',
      });
      expect(userRepository.verifyUserByEmail).toHaveBeenCalledWith(
        'galuh@test.id',
      );
      expect(passwordHash.hash).toHaveBeenCalledWith('password1');
      expect(cacheManager.set).toHaveBeenCalledWith(
        'otp:register:galuh@test.id',
        expect.objectContaining({ otp: expect.any(String) as string }),
        300000,
      );
      expect(client.emit).toHaveBeenCalledWith(
        'otp.email',
        expect.objectContaining({ email: 'galuh@test.id' }),
      );
    });

    it('should propagate a conflict when the email already exists', async () => {
      // Arrange
      const registerDto: RegisterDto = {
        name: 'Galuh',
        email: 'galuh@test.id',
        password: 'password1',
      };
      cacheManager.get.mockResolvedValue(0);
      userRepository.verifyUserByEmail.mockRejectedValue(
        new ConflictException('email sudah digunakan'),
      );

      // Action & Assert
      await expect(usecase.register(registerDto)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('should throttle registration when OTP is requested too often', async () => {
      // Arrange
      const registerDto: RegisterDto = {
        name: 'Galuh',
        email: 'galuh@test.id',
        password: 'password1',
      };
      cacheManager.get.mockResolvedValue(5);

      // Action & Assert
      await expect(usecase.register(registerDto)).rejects.toThrow(
        'terlalu sering',
      );
      expect(userRepository.verifyUserByEmail).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should return login information with tokens', async () => {
      // Arrange
      const loginDto: LoginDto = {
        email: 'galuh@test.id',
        password: 'password1',
      };
      const user = makeUser();
      userRepository.getByEmail.mockResolvedValue(user);
      passwordHash.compare.mockReturnValue(undefined);
      jwtService.sign.mockReturnValue('token.aiu');
      jwtService.decode.mockReturnValue({
        exp: Math.floor(Date.now() / 1000) + 3600,
      });
      refreshRepository.add.mockResolvedValue(undefined);
      refreshRepository.removeExpired.mockResolvedValue(0);

      // Action
      const result = await usecase.login(loginDto);

      // Assert
      expect(result.id).toEqual('user-1');
      expect(result.name).toEqual('Galuh');
      expect(result.token).toEqual('token.aiu');
      expect(result.refreshToken).toEqual('token.aiu');
      expect(passwordHash.compare).toHaveBeenCalledWith(
        'password1',
        'hash_password',
      );
      expect(refreshRepository.add).toHaveBeenCalled();
      expect('password' in result).toBe(false);
    });

    it('should throw when the email is unknown', async () => {
      // Arrange
      const loginDto: LoginDto = {
        email: 'unknown@test.id',
        password: 'password1',
      };
      userRepository.getByEmail.mockResolvedValue(null);

      // Action & Assert
      await expect(usecase.login(loginDto)).rejects.toBeInstanceOf(TypeError);
    });
  });

  describe('refresh', () => {
    it('should rotate the refresh token', async () => {
      // Arrange
      const refreshDto: RefreshDto = { refreshToken: 'refreshToken.aiu' };
      refreshRepository.verify.mockResolvedValue(undefined);
      jwtService.verify.mockReturnValue({ sub: 'user-1', role: 'user' });
      jwtService.sign.mockReturnValue('token.aiu');
      jwtService.decode.mockReturnValue({
        exp: Math.floor(Date.now() / 1000) + 3600,
      });
      refreshRepository.delete.mockResolvedValue(undefined);
      refreshRepository.add.mockResolvedValue(undefined);

      // Action
      const result = await usecase.refresh(refreshDto);

      // Assert
      expect(result).toStrictEqual({
        token: 'token.aiu',
        refreshToken: 'token.aiu',
      });
      expect(refreshRepository.verify).toHaveBeenCalledWith('refreshToken.aiu');
      expect(jwtService.verify.mock.invocationCallOrder[0]).toBeLessThan(
        refreshRepository.verify.mock.invocationCallOrder[0],
      );
      expect(refreshRepository.delete).toHaveBeenCalledWith('refreshToken.aiu');
    });

    it('should reject a token that is no longer stored', async () => {
      // Arrange
      const refreshDto: RefreshDto = { refreshToken: 'revoked' };
      jwtService.verify.mockReturnValue({ sub: 'user-1', role: 'user' });
      refreshRepository.verify.mockRejectedValue(
        new UnauthorizedException('Refresh token tidak ditemukan'),
      );

      // Action & Assert
      await expect(usecase.refresh(refreshDto)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(refreshRepository.verify).toHaveBeenCalledWith('revoked');
    });

    it('should propagate a database failure instead of masking it as 401', async () => {
      // Arrange
      const refreshDto: RefreshDto = { refreshToken: 'token.aiu' };
      jwtService.verify.mockReturnValue({ sub: 'user-1', role: 'user' });
      refreshRepository.verify.mockRejectedValue(new Error('db down'));

      // Action & Assert
      await expect(usecase.refresh(refreshDto)).rejects.toThrow('db down');
      await expect(usecase.refresh(refreshDto)).rejects.not.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(refreshRepository.delete).not.toHaveBeenCalled();
    });

    it('should reject a token with an invalid signature', async () => {
      // Arrange
      const refreshDto: RefreshDto = { refreshToken: 'token.aiu' };
      jwtService.verify.mockImplementation(() => {
        throw new Error('invalid signature');
      });

      // Action & Assert
      await expect(usecase.refresh(refreshDto)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(refreshRepository.verify).not.toHaveBeenCalled();
      expect(refreshRepository.delete).not.toHaveBeenCalled();
    });
  });

  describe('verifyRegister', () => {
    it('should create the user after a correct OTP', async () => {
      // Arrange
      const verifyRegisterDto: VerifyRegisterDto = {
        email: 'galuh@test.id',
        otp: '432878',
      };
      const user = makeUser();
      cacheManager.get
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce({ user, otp: '432878' });
      cacheManager.del.mockResolvedValue(undefined);
      userRepository.create.mockResolvedValue(user);
      userRepository.countAll.mockResolvedValue(2);

      // Action
      const result = await usecase.verifyRegister(verifyRegisterDto);

      // Assert
      expect(result).toBeInstanceOf(VerifyRegisterResponseDto);
      expect(result.name).toEqual('Galuh');
      expect(result.email).toEqual('galuh@test.id');
      expect(result.role).toEqual('user');
      expect(userRepository.create).toHaveBeenCalledWith(user);
    });

    it('should let the first account inherit legacy data', async () => {
      // Arrange
      const verifyRegisterDto: VerifyRegisterDto = {
        email: 'galuh@test.id',
        otp: '432878',
      };
      const user = makeUser();
      cacheManager.get
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce({ user, otp: '432878' });
      cacheManager.del.mockResolvedValue(undefined);
      userRepository.create.mockResolvedValue(user);
      userRepository.countAll.mockResolvedValue(1);
      characterRepository.claimLegacy.mockResolvedValue(3);
      chatRepository.claimLegacy.mockResolvedValue(5);

      // Action
      await usecase.verifyRegister(verifyRegisterDto);

      // Assert
      expect(characterRepository.claimLegacy).toHaveBeenCalledWith('user-1');
      expect(chatRepository.claimLegacy).toHaveBeenCalledWith('user-1');
    });

    it('should reject a wrong OTP and record the failed attempt', async () => {
      // Arrange
      const verifyRegisterDto: VerifyRegisterDto = {
        email: 'galuh@test.id',
        otp: '111111',
      };
      const user = makeUser();
      cacheManager.get
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce({ user, otp: '000000' })
        .mockResolvedValueOnce(0);
      cacheManager.set.mockResolvedValue(undefined);

      // Action & Assert
      await expect(
        usecase.verifyRegister(verifyRegisterDto),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(cacheManager.set).toHaveBeenCalled();
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should lock verification after too many failed attempts', async () => {
      // Arrange
      const verifyRegisterDto: VerifyRegisterDto = {
        email: 'galuh@test.id',
        otp: '111111',
      };
      cacheManager.get.mockResolvedValueOnce(5);

      // Action & Assert
      await expect(
        usecase.verifyRegister(verifyRegisterDto),
      ).rejects.toBeInstanceOf(HttpException);
      expect(cacheManager.get).toHaveBeenCalledWith('otp:failed:galuh@test.id');
    });

    it('should reject when no OTP has been stored', async () => {
      // Arrange
      const verifyRegisterDto: VerifyRegisterDto = {
        email: 'galuh@test.id',
        otp: '432878',
      };
      cacheManager.get
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce(0);
      cacheManager.set.mockResolvedValue(undefined);

      // Action & Assert
      await expect(
        usecase.verifyRegister(verifyRegisterDto),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('me', () => {
    it('should return the profile of the user', async () => {
      // Arrange
      userRepository.getById.mockResolvedValue(makeUser());

      // Action
      const result = await usecase.me('user-1');

      // Assert
      expect(result).toBeInstanceOf(MeResponseDto);
      expect(result.id).toEqual('user-1');
      expect(result.email).toEqual('galuh@test.id');
    });

    it('should throw when the user no longer exists', async () => {
      // Arrange
      userRepository.getById.mockResolvedValue(null);

      // Action & Assert
      await expect(usecase.me('missing')).rejects.toBeInstanceOf(TypeError);
    });
  });

  describe('requestForgotPassword', () => {
    it('should store and emit a reset OTP', async () => {
      // Arrange
      const dto: ForgetPasswordDto = { email: 'galuh@test.id' };
      cacheManager.get.mockResolvedValue(0);
      userRepository.getByEmail.mockResolvedValue(makeUser());
      cacheManager.set.mockResolvedValue(undefined);
      cacheManager.del.mockResolvedValue(undefined);
      client.emit.mockReturnValue(undefined);

      // Action
      const result = await usecase.requestForgotPassword(dto);

      // Assert
      expect(result).toStrictEqual({
        message: 'OTP Sent. Please check email',
      });
      expect(client.emit).toHaveBeenCalledWith(
        'otp.email',
        expect.objectContaining({ email: 'galuh@test.id' }),
      );
    });

    it('should throttle repeated reset OTP requests', async () => {
      // Arrange
      const dto: ForgetPasswordDto = { email: 'galuh@test.id' };
      cacheManager.get.mockResolvedValue(5);

      // Action & Assert
      await expect(usecase.requestForgotPassword(dto)).rejects.toThrow(
        'terlalu sering',
      );
    });

    it('should throw when the email is unknown', async () => {
      // Arrange
      const dto: ForgetPasswordDto = { email: 'unknown@test.id' };
      cacheManager.get.mockResolvedValue(0);
      userRepository.getByEmail.mockResolvedValue(null);

      // Action & Assert
      await expect(usecase.requestForgotPassword(dto)).rejects.toBeInstanceOf(
        TypeError,
      );
    });
  });

  describe('resetPassword', () => {
    it('should update the password after a correct OTP', async () => {
      // Arrange
      const dto: ResetPasswordDto = {
        email: 'galuh@test.id',
        otp: '432878',
        new_password: 'password2',
      };
      cacheManager.get
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce({ otp: '432878' });
      passwordHash.hash.mockReturnValue('hash_password2');
      userRepository.updatePasswordByEmail.mockResolvedValue(undefined);
      cacheManager.del.mockResolvedValue(undefined);

      // Action
      const result = await usecase.resetPassword(dto);

      // Assert
      expect(result).toStrictEqual({
        message: 'Password updated successfully',
      });
      expect(passwordHash.hash).toHaveBeenCalledWith('password2');
      expect(userRepository.updatePasswordByEmail).toHaveBeenCalledWith(
        'galuh@test.id',
        'hash_password2',
      );
    });

    it('should reject when the reset OTP has expired', async () => {
      // Arrange
      const dto: ResetPasswordDto = {
        email: 'galuh@test.id',
        otp: '432878',
        new_password: 'password2',
      };
      cacheManager.get
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(undefined);

      // Action & Assert
      await expect(usecase.resetPassword(dto)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('should reject a wrong reset OTP with a bad request', async () => {
      // Arrange
      const dto: ResetPasswordDto = {
        email: 'galuh@test.id',
        otp: '111111',
        new_password: 'password2',
      };
      cacheManager.get
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce({ otp: '000000' })
        .mockResolvedValueOnce(0);
      cacheManager.set.mockResolvedValue(undefined);

      // Action & Assert
      await expect(usecase.resetPassword(dto)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(userRepository.updatePasswordByEmail).not.toHaveBeenCalled();
    });

    it('should lock resetting after too many failed attempts', async () => {
      // Arrange
      const dto: ResetPasswordDto = {
        email: 'galuh@test.id',
        otp: '111111',
        new_password: 'password2',
      };
      cacheManager.get.mockResolvedValueOnce(5);

      // Action & Assert
      await expect(usecase.resetPassword(dto)).rejects.toBeInstanceOf(
        HttpException,
      );
    });
  });

  describe('logout', () => {
    it('should delete the refresh token', async () => {
      // Arrange
      refreshRepository.delete.mockResolvedValue(undefined);

      // Action
      const result = await usecase.logout({ refreshToken: 'refreshToken.aiu' });

      // Assert
      expect(result).toStrictEqual({ message: 'User logout successfully' });
      expect(refreshRepository.delete).toHaveBeenCalledWith('refreshToken.aiu');
    });
  });

  describe('token helpers', () => {
    it('should sign an access token with sub and role', () => {
      // Arrange
      jwtService.sign.mockReturnValue('token.aiu');

      // Action
      const token = usecase.generateToken(makeUser());

      // Assert
      expect(token).toEqual('token.aiu');
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'user-1',
        role: 'user',
      });
    });

    it('should sign a refresh token with a random jti and the refresh secret', () => {
      // Arrange
      configService.get.mockImplementation((key: string) =>
        key === 'REFRESH_TOKEN_SECRET' ? 'rahasia-refresh' : '7d',
      );
      jwtService.sign.mockReturnValue('refreshToken.aiu');

      // Action
      const token = usecase.genererateRefreshToken({
        id: 'user-1',
        role: 'user',
      });

      // Assert
      expect(token).toEqual('refreshToken.aiu');
      expect(jwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          sub: 'user-1',
          role: 'user',
          jti: expect.any(String) as string,
        }),
        expect.objectContaining({ secret: 'rahasia-refresh' }),
      );
    });

    it('should fail closed when REFRESH_TOKEN_SECRET is missing', () => {
      // Arrange
      configService.get.mockReturnValue(undefined);

      // Action & Assert
      expect(() => {
        usecase.genererateRefreshToken({ id: 'user-1', role: 'user' });
      }).toThrow('REFRESH_TOKEN_SECRET belum diisi');
    });
  });
});

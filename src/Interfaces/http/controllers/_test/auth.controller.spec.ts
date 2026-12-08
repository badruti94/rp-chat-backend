import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthController } from '../auth.controller';
import { AuthUseCase } from 'src/Aplications/use_case/auth.usecase';
import {
  ForgetPasswordDto,
  LoginDto,
  LoginResponseDto,
  MeResponseDto,
  RefreshDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyRegisterDto,
  VerifyRegisterResponseDto,
} from 'src/Aplications/dto/auth.dto';
import { JwtAuthGuard } from 'src/Interfaces/guards/jwt-auth.guard';
import type { RequestWithUser } from 'src/Commons/interface/auth';

describe('AuthController', () => {
  const mockAuthUseCase = {
    register: jest.fn(),
    verifyRegister: jest.fn(),
    login: jest.fn(),
    refresh: jest.fn(),
    me: jest.fn(),
    requestForgotPassword: jest.fn(),
    resetPassword: jest.fn(),
    logout: jest.fn(),
  };

  let controller: AuthController;
  let usecase: typeof mockAuthUseCase;

  const reflector = new Reflector();
  const proto = AuthController.prototype as unknown as Record<
    string,
    (...args: never[]) => unknown
  >;

  const request = (userId: string) =>
    ({ user: { id: userId, role: 'user' } }) as unknown as RequestWithUser;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthUseCase,
          useValue: mockAuthUseCase,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    usecase = module.get(AuthUseCase);
  });

  describe('POST /auth/register', () => {
    it('should return an OTP sent envelope', async () => {
      // Arrange
      const registerDto: RegisterDto = {
        name: 'Galuh',
        email: 'galuh@test.id',
        password: 'password1',
      };
      usecase.register.mockResolvedValue({
        message: 'OTP Sent. Please check email',
      });

      // Action
      const result = await controller.register(registerDto);

      // Assert
      expect(result).toStrictEqual({
        message: 'OTP Sent. Please check email',
        data: null,
      });
      expect(usecase.register).toHaveBeenCalledWith(registerDto);
    });

    it('should propagate a conflict raised by the use case', async () => {
      // Arrange
      const registerDto: RegisterDto = {
        name: 'Galuh',
        email: 'galuh@test.id',
        password: 'password1',
      };
      usecase.register.mockRejectedValue(
        new ConflictException('email sudah digunakan'),
      );

      // Action & Assert
      await expect(controller.register(registerDto)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('POST /auth/register/verify', () => {
    it('should return the verified user envelope', async () => {
      // Arrange
      const verifyRegister: VerifyRegisterDto = {
        email: 'galuh@test.id',
        otp: '432878',
      };
      const data = new VerifyRegisterResponseDto({
        name: 'Galuh',
        email: 'galuh@test.id',
        role: 'user',
      });
      usecase.verifyRegister.mockResolvedValue(data);

      // Action
      const result = await controller.verifyRegister(verifyRegister);

      // Assert
      expect(result).toStrictEqual({
        message: 'User berhasil registrasi',
        data,
      });
    });

    it('should propagate an unauthorized error for a wrong OTP', async () => {
      // Arrange
      usecase.verifyRegister.mockRejectedValue(
        new UnauthorizedException('wrong otp'),
      );

      // Action & Assert
      await expect(
        controller.verifyRegister({ email: 'galuh@test.id', otp: '000000' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('POST /auth/login', () => {
    it('should return token and refreshToken without leaking the password', async () => {
      // Arrange
      const loginDto: LoginDto = {
        email: 'galuh@test.id',
        password: 'password1',
      };
      const data = new LoginResponseDto({
        id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
        name: 'Galuh',
        email: 'galuh@test.id',
        role: 'user',
        token: 'token.aiu',
        refreshToken: 'refreshToken.aiu',
      });
      usecase.login.mockResolvedValue(data);

      // Action
      const result = await controller.login(loginDto);

      // Assert
      expect(result).toStrictEqual({
        message: 'User berhasil login',
        data,
      });
      expect('password' in result.data).toBe(false);
    });

    it('should propagate an unauthorized error for bad credentials', async () => {
      // Arrange
      usecase.login.mockRejectedValue(
        new UnauthorizedException('wrong password'),
      );

      // Action & Assert
      await expect(
        controller.login({ email: 'galuh@test.id', password: 'salah' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('POST /auth/refresh', () => {
    it('should return the rotated token pair', async () => {
      // Arrange
      const refreshDto: RefreshDto = { refreshToken: 'refreshToken.aiu' };
      usecase.refresh.mockResolvedValue({
        token: 'token.aiu',
        refreshToken: 'refreshToken2.aiu',
      });

      // Action
      const result = await controller.refresh(refreshDto);

      // Assert
      expect(result).toStrictEqual({
        message: 'Token baru berhasil dibuat',
        data: { token: 'token.aiu', refreshToken: 'refreshToken2.aiu' },
      });
    });

    it('should propagate an unauthorized error for a revoked token', async () => {
      // Arrange
      usecase.refresh.mockRejectedValue(
        new UnauthorizedException('Invalid refresh token'),
      );

      // Action & Assert
      await expect(
        controller.refresh({ refreshToken: 'revoked' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('GET /auth/me', () => {
    it('should return the profile of the logged in user', async () => {
      // Arrange
      const data = new MeResponseDto({
        id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
        name: 'Galuh',
        email: 'galuh@test.id',
        role: 'user',
      });
      usecase.me.mockResolvedValue(data);

      // Action
      const result = await controller.me(
        request('4600c6bd-94e1-4387-a741-d3bafb33d721'),
      );

      // Assert
      expect(result).toStrictEqual({
        message: 'Profil pengguna berhasil didapatkan',
        data,
      });
      expect(usecase.me).toHaveBeenCalledWith(
        '4600c6bd-94e1-4387-a741-d3bafb33d721',
      );
    });

    it('should propagate a not found error when the user is gone', async () => {
      // Arrange
      usecase.me.mockRejectedValue(new Error('user missing'));

      // Action & Assert
      await expect(controller.me(request('missing-id'))).rejects.toThrow(
        'user missing',
      );
    });
  });

  describe('POST /auth/forget-password', () => {
    it('should return an OTP sent envelope', async () => {
      // Arrange
      const dto: ForgetPasswordDto = { email: 'galuh@test.id' };
      usecase.requestForgotPassword.mockResolvedValue({
        message: 'OTP Sent. Please check email',
      });

      // Action
      const result = await controller.forgetPassword(dto);

      // Assert
      expect(result).toStrictEqual({
        message: 'OTP Sent. Please check email',
        data: null,
      });
    });

    it('should propagate a throttle error when OTP is requested too often', async () => {
      // Arrange
      usecase.requestForgotPassword.mockRejectedValue(
        new Error('permintaan OTP untuk email ini terlalu sering'),
      );

      // Action & Assert
      await expect(
        controller.forgetPassword({ email: 'galuh@test.id' }),
      ).rejects.toThrow('terlalu sering');
    });
  });

  describe('POST /auth/reset-password', () => {
    it('should return a password updated envelope', async () => {
      // Arrange
      const dto: ResetPasswordDto = {
        email: 'galuh@test.id',
        otp: '432878',
        new_password: 'password2',
      };
      usecase.resetPassword.mockResolvedValue({
        message: 'Password updated successfully',
      });

      // Action
      const result = await controller.resetPassword(dto);

      // Assert
      expect(result).toStrictEqual({
        message: 'Password updated successfully',
        data: null,
      });
    });

    it('should propagate a bad request for an invalid OTP', async () => {
      // Arrange
      usecase.resetPassword.mockRejectedValue(new Error('Invalid OTP'));

      // Action & Assert
      await expect(
        controller.resetPassword({
          email: 'galuh@test.id',
          otp: '000000',
          new_password: 'password2',
        }),
      ).rejects.toThrow('Invalid OTP');
    });
  });

  describe('POST /auth/logout', () => {
    it('should return a logout envelope', async () => {
      // Arrange
      usecase.logout.mockResolvedValue({
        message: 'User logout successfully',
      });

      // Action
      const result = await controller.logout({ refreshToken: 'token' });

      // Assert
      expect(result).toStrictEqual({
        message: 'User logout successfully',
        data: null,
      });
      expect(usecase.logout).toHaveBeenCalledWith({ refreshToken: 'token' });
    });
  });

  describe('route metadata', () => {
    it('should protect GET /auth/me with JwtAuthGuard', () => {
      // Action
      const guards = reflector.get<unknown[]>('__guards__', proto.me);

      // Assert
      expect(guards).toEqual([JwtAuthGuard]);
    });

    it('should leave the public auth routes unguarded', () => {
      // Action & Assert
      expect(
        reflector.get<unknown[]>('__guards__', proto.register),
      ).toBeUndefined();
      expect(
        reflector.get<unknown[]>('__guards__', proto.login),
      ).toBeUndefined();
      expect(
        reflector.get<unknown[]>('__guards__', proto.refresh),
      ).toBeUndefined();
    });

    it('should throttle register to 10 requests per 10 minutes', () => {
      // Action & Assert
      expect(reflector.get<number>('THROTTLER:LIMITlong', proto.register)).toBe(
        10,
      );
      expect(reflector.get<number>('THROTTLER:TTLlong', proto.register)).toBe(
        600000,
      );
    });

    it('should throttle register/verify to 20 requests per 10 minutes', () => {
      // Action & Assert
      expect(
        reflector.get<number>('THROTTLER:LIMITlong', proto.verifyRegister),
      ).toBe(20);
      expect(
        reflector.get<number>('THROTTLER:TTLlong', proto.verifyRegister),
      ).toBe(600000);
    });

    it('should throttle login to 20 requests per 10 minutes', () => {
      // Action & Assert
      expect(reflector.get<number>('THROTTLER:LIMITlong', proto.login)).toBe(
        20,
      );
    });

    it('should throttle refresh to 20 requests per 10 minutes', () => {
      // Action & Assert
      expect(reflector.get<number>('THROTTLER:LIMITlong', proto.refresh)).toBe(
        20,
      );
    });

    it('should throttle forget-password to 5 requests per 10 minutes', () => {
      // Action & Assert
      expect(
        reflector.get<number>('THROTTLER:LIMITlong', proto.forgetPassword),
      ).toBe(5);
    });

    it('should throttle reset-password to 10 requests per 10 minutes', () => {
      // Action & Assert
      expect(
        reflector.get<number>('THROTTLER:LIMITlong', proto.resetPassword),
      ).toBe(10);
    });

    it('should not add a route specific throttle to logout', () => {
      // Action & Assert
      expect(
        reflector.get<number>('THROTTLER:LIMITlong', proto.logout),
      ).toBeUndefined();
    });
  });
});

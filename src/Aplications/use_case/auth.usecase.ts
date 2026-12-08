import { randomUUID } from 'crypto';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { AbstractUserRepository } from 'src/Domains/repositories/user.repository';
import {
  ForgetPasswordDto,
  LoginDto,
  LoginResponseDto,
  MeResponseDto,
  RefreshDto,
  RegisterDto,
  VerifyRegisterResponseDto,
  VerifyRegisterDto,
  ResetPasswordDto,
} from '../dto/auth.dto';
import { User } from 'src/Domains/entities/user.entity';
import { PasswordHash } from '../security/password-hash';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { StringValue } from 'ms';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { generateOtp } from 'src/Commons/helpers/generator.helper';
import { ClientProxy } from '@nestjs/microservices';
import { AbstractRefreshRepository } from 'src/Domains/repositories/refresh.repository';
import { JwtPayload } from 'src/Commons/interface/auth';
import { AbstractCharacterRepository } from 'src/Domains/repositories/character.repository';
import { AbstractChatRepository } from 'src/Domains/repositories/chat.repository';

@Injectable()
export class AuthUseCase {
  private readonly logger = new Logger(AuthUseCase.name);

  constructor(
    private readonly userRepository: AbstractUserRepository,
    private readonly refreshRepository: AbstractRefreshRepository,
    private readonly characterRepository: AbstractCharacterRepository,
    private readonly chatRepository: AbstractChatRepository,
    private readonly passwordHash: PasswordHash,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @Inject('OTP_SERVICE') private readonly client: ClientProxy,
  ) {}

  private jwtSecret() {
    const secret = this.configService.get<string>('JWT_SECRET');
    if (!secret)
      throw new Error(
        'JWT_SECRET belum diisi di environment; isi .env sebelum menjalankan server',
      );

    return secret;
  }

  private refreshSecret() {
    const secret = this.configService.get<string>('REFRESH_TOKEN_SECRET');
    if (!secret)
      throw new Error(
        'REFRESH_TOKEN_SECRET belum diisi di environment; isi .env sebelum menjalankan server',
      );

    return secret;
  }

  private readonly otpMaxAttempts = 5;
  private readonly otpAttemptTtl = 15 * 60 * 1000;
  private readonly otpSendLimit = 5;
  private readonly otpSendTtl = 60 * 60 * 1000;

  private otpLockedMessage() {
    return 'terlalu banyak percobaan OTP yang salah, minta kode baru beberapa saat lagi';
  }

  private async ensureOtpNotLocked(email: string): Promise<void> {
    const count =
      Number(await this.cacheManager.get<number>(`otp:failed:${email}`)) || 0;
    if (count >= this.otpMaxAttempts)
      throw new HttpException(
        this.otpLockedMessage(),
        HttpStatus.TOO_MANY_REQUESTS,
      );
  }

  private async recordWrongOtp(email: string): Promise<void> {
    const key = `otp:failed:${email}`;
    const count = (Number(await this.cacheManager.get<number>(key)) || 0) + 1;
    await this.cacheManager.set(key, count, this.otpAttemptTtl);
    if (count >= this.otpMaxAttempts)
      throw new HttpException(
        this.otpLockedMessage(),
        HttpStatus.TOO_MANY_REQUESTS,
      );
  }

  private async clearWrongOtp(email: string): Promise<void> {
    await this.cacheManager.del(`otp:failed:${email}`);
  }

  private async countOtpSends(email: string): Promise<void> {
    const key = `otp:sent:${email}`;
    const count = (Number(await this.cacheManager.get<number>(key)) || 0) + 1;
    if (count > this.otpSendLimit)
      throw new HttpException(
        'permintaan OTP untuk email ini terlalu sering, coba lagi nanti',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    await this.cacheManager.set(key, count, this.otpSendTtl);
  }

  generateToken(user: User) {
    return this.jwtService.sign({ sub: user.id, role: user.role });
  }

  genererateRefreshToken(owner: { id: string; role: string }) {
    return this.jwtService.sign(
      { sub: owner.id, role: owner.role, jti: randomUUID() },
      {
        secret: this.refreshSecret(),
        expiresIn: this.configService.get<StringValue>(
          'REFRESH_TOKEN_EXPIRES_IN',
          '7d',
        ),
      },
    );
  }

  private refreshTokenExpiry(refreshToken: string): Date {
    const payload = this.jwtService.decode<{ exp?: number }>(refreshToken);

    if (payload?.exp) return new Date(payload.exp * 1000);
    return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  }

  async register(registerDto: RegisterDto) {
    const user = new User();
    Object.assign(user, registerDto);

    await this.countOtpSends(registerDto.email);
    await this.userRepository.verifyUserByEmail(registerDto.email);
    user.password = this.passwordHash.hash(user.password);
    user.role = 'user';

    const otp = generateOtp();
    await this.cacheManager.set(
      `otp:register:${user.email}`,
      {
        user,
        otp,
      },
      5 * 60 * 1000,
    );
    await this.clearWrongOtp(user.email);

    this.client.emit('otp.email', { email: user.email, otp });
    this.logger.log(`OTP register ${user.email}: ${otp}`);

    return { message: 'OTP Sent. Please check email' };
  }

  async login(loginDto: LoginDto) {
    const user = await this.userRepository.getByEmail(loginDto.email);
    this.passwordHash.compare(loginDto.password, user.password);

    const token = this.generateToken(user);
    const refreshToken = this.genererateRefreshToken(user);

    await this.refreshRepository.add(
      refreshToken,
      user.id,
      this.refreshTokenExpiry(refreshToken),
    );

    void this.refreshRepository.removeExpired().catch(() => undefined);

    const loginReponseDto = new LoginResponseDto({
      ...user,
      token,
      refreshToken,
    });
    return loginReponseDto;
  }

  async refresh(refreshDto: RefreshDto) {
    const oldToken = refreshDto.refreshToken;

    let payload: JwtPayload;
    try {
      payload = this.jwtService.verify(oldToken, {
        secret: this.refreshSecret(),
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Invalid refresh token';
      throw new UnauthorizedException('Invalid refresh token', errorMessage);
    }

    await this.refreshRepository.verify(oldToken);

    const token = this.jwtService.sign({
      sub: payload.sub,
      role: payload.role,
    });

    await this.refreshRepository.delete(oldToken);

    const refreshToken = this.genererateRefreshToken({
      id: payload.sub,
      role: payload.role,
    });
    await this.refreshRepository.add(
      refreshToken,
      payload.sub,
      this.refreshTokenExpiry(refreshToken),
    );

    return { token, refreshToken };
  }

  async verifyRegister(verifyRegisterDto: VerifyRegisterDto) {
    await this.ensureOtpNotLocked(verifyRegisterDto.email);

    const data = await this.cacheManager.get<{ user: User; otp: string }>(
      `otp:register:${verifyRegisterDto.email}`,
    );
    if (data?.otp !== verifyRegisterDto.otp) {
      await this.recordWrongOtp(verifyRegisterDto.email);
      throw new UnauthorizedException('wrong otp');
    }
    await this.cacheManager.del(`otp:register:${verifyRegisterDto.email}`);
    await this.clearWrongOtp(verifyRegisterDto.email);

    const user = await this.userRepository.create(data.user);

    const totalUser = await this.userRepository.countAll();
    if (totalUser === 1) {
      const character = await this.characterRepository.claimLegacy(user.id);
      const chat = await this.chatRepository.claimLegacy(user.id);
      this.logger.log(
        `Akun pertama ${user.email} mewarisi ${character} karakter dan ${chat} obrolan lama`,
      );
    }

    return new VerifyRegisterResponseDto(user);
  }

  async me(userId: string) {
    const user = await this.userRepository.getById(userId);
    return new MeResponseDto(user);
  }

  async requestForgotPassword(forgetPasswordDto: ForgetPasswordDto) {
    await this.countOtpSends(forgetPasswordDto.email);

    const user = await this.userRepository.getByEmail(forgetPasswordDto.email);
    const otp = generateOtp();
    await this.cacheManager.set(
      `otp:forgot:${user.email}`,
      { otp },
      5 * 60 * 1000,
    );
    await this.clearWrongOtp(user.email);

    this.client.emit('otp.email', { email: user.email, otp });
    this.logger.log(`OTP reset password ${user.email}: ${otp}`);

    return { message: 'OTP Sent. Please check email' };
  }

  async resetPassword(resetPassword: ResetPasswordDto) {
    await this.ensureOtpNotLocked(resetPassword.email);

    const data = await this.cacheManager.get<{ otp: string }>(
      `otp:forgot:${resetPassword.email}`,
    );
    if (!data) throw new UnauthorizedException('OTP expired or invalid');

    if (data.otp !== resetPassword.otp) {
      await this.recordWrongOtp(resetPassword.email);
      throw new BadRequestException('Invalid OTP');
    }

    const passwordHash = this.passwordHash.hash(resetPassword.new_password);
    await this.userRepository.updatePasswordByEmail(
      resetPassword.email,
      passwordHash,
    );
    await this.cacheManager.del(`otp:forgot:${resetPassword.email}`);
    await this.clearWrongOtp(resetPassword.email);

    return { message: 'Password updated successfully' };
  }

  async logout(refreshDto: RefreshDto) {
    await this.refreshRepository.delete(refreshDto.refreshToken);

    return { message: 'User logout successfully' };
  }
}

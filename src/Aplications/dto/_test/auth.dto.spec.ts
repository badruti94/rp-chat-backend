import {
  ForgetPasswordDto,
  HttpOkLoginResponseDto,
  HttpOkRefreshResponseDto,
  HttpOkVerifyRegisterResponseDto,
  LoginDto,
  LoginResponseDto,
  MeResponseDto,
  RefreshDto,
  RefreshResponseDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyRegisterDto,
  VerifyRegisterResponseDto,
} from '../auth.dto';

describe('Auth DTO', () => {
  describe('RegisterDto', () => {
    it('should create RegisterDto object correctly', () => {
      // Arrange
      const payload: object = {
        name: 'Galuh',
        email: 'galuh@test.id',
        password: 'password1',
      };

      // Action
      const dto = new RegisterDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.name).toEqual('Galuh');
      expect(dto.email).toEqual('galuh@test.id');
      expect(dto.password).toEqual('password1');
    });

    it('should declare every field as an own property before assignment', () => {
      // Action
      const dto = new RegisterDto();

      // Assert
      expect(Object.keys(dto)).toEqual(['name', 'email', 'password']);
      expect(dto.name).toBeUndefined();
    });
  });

  describe('LoginDto', () => {
    it('should create LoginDto object correctly', () => {
      // Arrange
      const payload: object = {
        email: 'galuh@test.id',
        password: 'password1',
      };

      // Action
      const dto = new LoginDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.email).toEqual('galuh@test.id');
      expect(dto.password).toEqual('password1');
    });
  });

  describe('RefreshDto', () => {
    it('should create RefreshDto object correctly', () => {
      // Arrange
      const payload: object = { refreshToken: 'refreshToken.aiu' };

      // Action
      const dto = new RefreshDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.refreshToken).toEqual('refreshToken.aiu');
    });
  });

  describe('VerifyRegisterDto', () => {
    it('should create VerifyRegisterDto object correctly', () => {
      // Arrange
      const payload: object = { email: 'galuh@test.id', otp: '432878' };

      // Action
      const dto = new VerifyRegisterDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.email).toEqual('galuh@test.id');
      expect(dto.otp).toEqual('432878');
    });
  });

  describe('ForgetPasswordDto', () => {
    it('should create ForgetPasswordDto object correctly', () => {
      // Arrange
      const payload: object = { email: 'galuh@test.id' };

      // Action
      const dto = new ForgetPasswordDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.email).toEqual('galuh@test.id');
    });
  });

  describe('ResetPasswordDto', () => {
    it('should create ResetPasswordDto object correctly', () => {
      // Arrange
      const payload: object = {
        email: 'galuh@test.id',
        otp: '432878',
        new_password: 'password2',
      };

      // Action
      const dto = new ResetPasswordDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.email).toEqual('galuh@test.id');
      expect(dto.otp).toEqual('432878');
      expect(dto.new_password).toEqual('password2');
    });
  });

  describe('LoginResponseDto', () => {
    it('should copy every known field from payload', () => {
      // Arrange
      const payload = {
        id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
        name: 'Galuh',
        email: 'galuh@test.id',
        role: 'user',
        token: 'token.aiu',
        refreshToken: 'refreshToken.aiu',
      };

      // Action
      const dto = new LoginResponseDto(payload);

      // Assert
      expect(dto.id).toEqual(payload.id);
      expect(dto.name).toEqual(payload.name);
      expect(dto.email).toEqual(payload.email);
      expect(dto.role).toEqual(payload.role);
      expect(dto.token).toEqual(payload.token);
      expect(dto.refreshToken).toEqual(payload.refreshToken);
    });

    it('should never leak the password into the response object', () => {
      // Arrange
      const payload = {
        id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
        name: 'Galuh',
        email: 'galuh@test.id',
        role: 'user',
        token: 'token.aiu',
        refreshToken: 'refreshToken.aiu',
        password: 'rahasia',
      };

      // Action
      const dto = new LoginResponseDto(payload);

      // Assert
      expect(Object.keys(dto)).toEqual([
        'id',
        'name',
        'email',
        'role',
        'token',
        'refreshToken',
      ]);
      expect('password' in dto).toBe(false);
    });
  });

  describe('VerifyRegisterResponseDto', () => {
    it('should create VerifyRegisterResponseDto object correctly', () => {
      // Arrange
      const payload: VerifyRegisterResponseDto = {
        name: 'Galuh',
        email: 'galuh@test.id',
        role: 'user',
      };

      // Action
      const dto = new VerifyRegisterResponseDto(payload);

      // Assert
      expect(dto.name).toEqual(payload.name);
      expect(dto.email).toEqual(payload.email);
      expect(dto.role).toEqual(payload.role);
    });

    it('should not expose any password field', () => {
      // Arrange
      const payload: VerifyRegisterResponseDto = {
        name: 'Galuh',
        email: 'galuh@test.id',
        role: 'user',
      };

      // Action
      const dto = new VerifyRegisterResponseDto(payload);

      // Assert
      expect(Object.keys(dto)).toEqual(['name', 'email', 'role']);
    });
  });

  describe('MeResponseDto', () => {
    it('should create MeResponseDto object correctly', () => {
      // Arrange
      const payload: MeResponseDto = {
        id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
        name: 'Galuh',
        email: 'galuh@test.id',
        role: 'user',
      };

      // Action
      const dto = new MeResponseDto(payload);

      // Assert
      expect(dto.id).toEqual(payload.id);
      expect(dto.name).toEqual(payload.name);
      expect(dto.email).toEqual(payload.email);
      expect(dto.role).toEqual(payload.role);
      expect('password' in dto).toBe(false);
    });
  });

  describe('RefreshResponseDto', () => {
    it('should create RefreshResponseDto object correctly', () => {
      // Arrange
      const payload: object = {
        token: 'token.aiu',
        refreshToken: 'refreshToken.aiu',
      };

      // Action
      const dto = new RefreshResponseDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.token).toEqual('token.aiu');
      expect(dto.refreshToken).toEqual('refreshToken.aiu');
    });
  });

  describe('HttpOk envelope DTOs', () => {
    it('should create HttpOkLoginResponseDto object correctly', () => {
      // Arrange & Action
      const dto = new HttpOkLoginResponseDto();
      dto.message = 'User berhasil login';
      dto.data = new LoginResponseDto({
        id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
        name: 'Galuh',
        email: 'galuh@test.id',
        role: 'user',
        token: 'token.aiu',
        refreshToken: 'refreshToken.aiu',
      });

      // Assert
      expect(dto.message).toEqual('User berhasil login');
      expect(dto.data.token).toEqual('token.aiu');
    });

    it('should create HttpOkVerifyRegisterResponseDto object correctly', () => {
      // Arrange & Action
      const dto = new HttpOkVerifyRegisterResponseDto();
      dto.message = 'User berhasil registrasi';
      dto.data = new VerifyRegisterResponseDto({
        name: 'Galuh',
        email: 'galuh@test.id',
        role: 'user',
      });

      // Assert
      expect(dto.message).toEqual('User berhasil registrasi');
      expect(dto.data.role).toEqual('user');
    });

    it('should create HttpOkRefreshResponseDto object correctly', () => {
      // Arrange & Action
      const dto = new HttpOkRefreshResponseDto();
      dto.message = 'Token baru berhasil dibuat';
      dto.data = { token: 'token.aiu', refreshToken: 'refreshToken.aiu' };

      // Assert
      expect(dto.message).toEqual('Token baru berhasil dibuat');
      expect(dto.data.refreshToken).toEqual('refreshToken.aiu');
    });
  });
});

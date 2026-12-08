import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ description: 'Nama Pengguna', example: 'Galuh' })
  name: string;

  @ApiProperty({ description: 'Email Pengguna', example: 'galuh@test.id' })
  email: string;

  @ApiProperty({ description: 'Password Pengguna', example: 'password1' })
  password: string;
}

export class LoginDto {
  @ApiProperty({ description: 'Email Pengguna', example: 'galuh@test.id' })
  email: string;

  @ApiProperty({ description: 'Password Pengguna', example: 'password1' })
  password: string;
}

export class RefreshDto {
  @ApiProperty({
    description: 'Token untuk mendapatkan token akses tanpa login ulang',
    example: 'eyJhbG...GXXU',
  })
  refreshToken: string;
}

export class VerifyRegisterDto {
  @ApiProperty({ description: 'Email Pengguna', example: 'galuh@test.id' })
  email: string;

  @ApiProperty({ description: 'OTP pendaftaran', example: '432878' })
  otp: string;
}

export class ForgetPasswordDto {
  @ApiProperty({ description: 'Email Pengguna', example: 'galuh@test.id' })
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ description: 'Email Pengguna', example: 'galuh@test.id' })
  email: string;

  @ApiProperty({ description: 'OTP reset password', example: '432878' })
  otp: string;

  @ApiProperty({
    description: 'Password Pengguna yang baru',
    example: 'password2',
  })
  new_password: string;
}

export class LoginResponseDto {
  id: string;
  name: string;
  email: string;
  role: string;
  token: string;
  refreshToken: string;

  constructor(payload: LoginResponseDto) {
    this.id = payload.id;
    this.name = payload.name;
    this.email = payload.email;
    this.role = payload.role;
    this.token = payload.token;
    this.refreshToken = payload.refreshToken;
  }
}

export class VerifyRegisterResponseDto {
  name: string;
  email: string;
  role: string;

  constructor(payload: VerifyRegisterResponseDto) {
    this.name = payload.name;
    this.email = payload.email;
    this.role = payload.role;
  }
}

export class MeResponseDto {
  id: string;
  name: string;
  email: string;
  role: string;

  constructor(payload: MeResponseDto) {
    this.id = payload.id;
    this.name = payload.name;
    this.email = payload.email;
    this.role = payload.role;
  }
}

export class RefreshResponseDto {
  token: string;
  refreshToken: string;
}

export class HttpOkVerifyRegisterResponseDto {
  @ApiProperty({ example: 'User berhasil registrasi' })
  message: string;

  @ApiProperty({
    example: { name: 'Galuh', email: 'galuh@test.id', role: 'user' },
  })
  data: VerifyRegisterResponseDto;
}

export class HttpOkLoginResponseDto {
  @ApiProperty({ example: 'User berhasil login' })
  message: string;

  @ApiProperty({
    example: {
      id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
      name: 'Galuh',
      email: 'galuh@test.id',
      role: 'user',
      token: 'eyJhbG...D2H8',
      refreshToken: 'eyJhbG...GXXU',
    },
  })
  data: LoginResponseDto;
}

export class HttpOkRefreshResponseDto {
  @ApiProperty({ example: 'Token baru berhasil dibuat' })
  message: string;

  @ApiProperty({
    example: {
      token:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEuInJvbGUiOiJhZG1pbiIsIalhdCI6MTc4NzgxMjD3MCwiZXhwIjoxNzg3ODE2MjcwfQ.MX2Xf8UR4BGmhWh2u2J-6JlzYlMROWjsYq_JOHSD2H8',
      refreshToken:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsInJvbGUiOiJhZG1pbiIsImlhdAI6MTc4NzhuMjczNSwiZXhwIjoxNzh4NDE3NTM1fQ.9liwKyjOj1Aa1muzf3niWicpywd7TFiUNIoWLn0GXXU',
    },
  })
  data: RefreshResponseDto;
}

import { ExtractJwt, Strategy } from 'passport-jwt';
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from 'src/Commons/interface/auth';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: (() => {
        const secret = configService.get<string>('JWT_SECRET');
        if (!secret)
          throw new Error(
            'JWT_SECRET belum diisi di environment; isi .env sebelum menjalankan server',
          );
        return secret;
      })(),
    });
  }

  validate(payload: JwtPayload): unknown {
    return {
      id: payload.sub,
      role: payload.role,
    };
  }
}

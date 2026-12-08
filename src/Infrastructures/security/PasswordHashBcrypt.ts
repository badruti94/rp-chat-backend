import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PasswordHash } from 'src/Aplications/security/password-hash';

@Injectable()
export class PasswordHashBcrypt extends PasswordHash {
  hash(password: string, saltRound: number = 10): string {
    return bcrypt.hashSync(password, saltRound);
  }

  compare(password: string, hashPassword: string): void {
    const result = bcrypt.compareSync(password, hashPassword);
    if (!result) throw new UnauthorizedException('invalid credentials');
  }
}

import { User } from '../entities/user.entity';

export abstract class AbstractUserRepository {
  abstract verifyUserByEmail(email: string): Promise<void>;
  abstract create(user: User): Promise<User>;
  abstract getByEmail(email: string): Promise<User>;
  abstract getById(id: string): Promise<User>;
  abstract updatePasswordByEmail(
    email: string,
    passwordHash: string,
  ): Promise<void>;
  abstract countAll(): Promise<number>;
}

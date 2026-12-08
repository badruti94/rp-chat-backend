import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AbstractUserRepository } from 'src/Domains/repositories/user.repository';
import { UserTypeOrmEntity } from '../entities/user.entity';
import { Repository } from 'typeorm';
import { User } from 'src/Domains/entities/user.entity';

@Injectable()
export class UserRepository extends AbstractUserRepository {
  constructor(
    @InjectRepository(UserTypeOrmEntity)
    private readonly userModel: Repository<UserTypeOrmEntity>,
  ) {
    super();
  }

  async verifyUserByEmail(email: string): Promise<void> {
    const user = await this.userModel.findOneBy({ email });
    if (user) throw new ConflictException('Email tidak tersedia');
  }

  async create(user: User): Promise<User> {
    const userEntity = new UserTypeOrmEntity();
    Object.assign(userEntity, user);

    const saved = await this.userModel.save(userEntity);
    return Object.assign(new User(), saved);
  }

  async getByEmail(email: string): Promise<User> {
    const userEntity = await this.userModel.findOneBy({ email });
    if (!userEntity) throw new NotFoundException('Email tidak ditemukan');

    return Object.assign(new User(), userEntity);
  }

  async getById(id: string): Promise<User> {
    const userEntity = await this.userModel.findOneBy({ id });
    if (!userEntity) throw new NotFoundException('User tidak ditemukan');

    return Object.assign(new User(), userEntity);
  }

  async updatePasswordByEmail(
    email: string,
    passwordHash: string,
  ): Promise<void> {
    const user = new User();
    user.password = passwordHash;

    const updated = await this.userModel.update({ email }, user);
    if (!updated.affected) throw new Error('password gagal diperbarui');
  }

  async countAll(): Promise<number> {
    return await this.userModel.count();
  }
}

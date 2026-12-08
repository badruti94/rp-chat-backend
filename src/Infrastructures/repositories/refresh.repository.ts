import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AbstractRefreshRepository } from 'src/Domains/repositories/refresh.repository';
import { RefreshTypeOrmEntity } from '../entities/refresh.entity';
import { Repository } from 'typeorm';
import { createHash } from 'crypto';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class RefreshRepository extends AbstractRefreshRepository {
  constructor(
    @InjectRepository(RefreshTypeOrmEntity)
    private readonly refreshModel: Repository<RefreshTypeOrmEntity>,
  ) {
    super();
  }

  async verify(refreshToken: string): Promise<void> {
    const result = await this.refreshModel.findOne({
      where: [
        { refresh_token: hashToken(refreshToken) },
        { refresh_token: refreshToken },
      ],
    });

    if (!result)
      throw new UnauthorizedException('Refresh token tidak ditemukan');
  }

  async add(
    refreshToken: string,
    userId: string,
    expiredAt?: Date,
  ): Promise<void> {
    const refresh = new RefreshTypeOrmEntity();
    refresh.refresh_token = hashToken(refreshToken);
    refresh.user_id = userId;
    refresh.expired_at = expiredAt ?? null;

    await this.refreshModel.save(refresh);
  }

  async delete(refreshToken: string): Promise<void> {
    await this.refreshModel.delete({ refresh_token: hashToken(refreshToken) });
    await this.refreshModel.delete({ refresh_token: refreshToken });
  }

  async deleteByUser(userId: string): Promise<void> {
    await this.refreshModel.delete({ user_id: userId });
  }

  async removeExpired(): Promise<number> {
    const result = await this.refreshModel
      .createQueryBuilder()
      .delete()
      .from(RefreshTypeOrmEntity)
      .where('expired_at IS NOT NULL AND expired_at < now()')
      .execute();

    return result.affected ?? 0;
  }
}

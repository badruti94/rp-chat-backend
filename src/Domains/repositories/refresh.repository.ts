export abstract class AbstractRefreshRepository {
  abstract verify(refreshToken: string): Promise<void>;
  abstract add(
    refreshToken: string,
    userId: string,
    expiredAt?: Date,
  ): Promise<void>;
  abstract delete(refreshToken: string): Promise<void>;
  abstract deleteByUser(userId: string): Promise<void>;
  abstract removeExpired(): Promise<number>;
}

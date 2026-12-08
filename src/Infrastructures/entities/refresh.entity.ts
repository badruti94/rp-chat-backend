import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('refresh_token')
export class RefreshTypeOrmEntity {
  @PrimaryColumn({ type: 'text' })
  refresh_token: string;

  @Column('uuid')
  user_id: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  expired_at: Date | null;
}

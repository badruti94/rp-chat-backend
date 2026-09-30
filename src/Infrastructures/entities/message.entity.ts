import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('messages')
export class MessageTypeOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  chat_id: string;

  @Column()
  role: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ default: 'text' })
  kind: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}

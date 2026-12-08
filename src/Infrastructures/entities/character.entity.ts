import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('characters')
export class CharacterTypeOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ default: '21 tahun' })
  age_label: string;

  @Column({ type: 'text', default: '' })
  appearance: string;

  @Column({ type: 'text' })
  traits: string;

  @Column({ type: 'text' })
  personality: string;

  @Column({ type: 'text' })
  background_story: string;

  @Column({ type: 'text' })
  greeting: string;

  @Column({ type: 'text', default: '' })
  tags: string;

  @Column({ type: 'text', nullable: true })
  avatar_url: string | null;

  @Column({ type: 'uuid', nullable: true })
  user_id: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}

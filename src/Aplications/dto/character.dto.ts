import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Character } from 'src/Domains/entities/character.entity';

export class CreateCharacterDto {
  @ApiProperty({ example: 'Rhaen' })
  name: string;

  @ApiProperty({ example: '21 tahun' })
  age_label: string;

  @ApiProperty({ example: 'Mata hijau, kacamata, rambut jahe keriting' })
  appearance: string;

  @ApiProperty()
  traits: string;

  @ApiProperty()
  personality: string;

  @ApiProperty()
  background_story: string;

  @ApiProperty()
  greeting: string;

  @ApiPropertyOptional({ example: 'introvert, romansa gelap' })
  tags?: string;

  @ApiPropertyOptional({ nullable: true })
  avatar_url?: string | null;
}

export class UpdateCharacterDto implements Partial<CreateCharacterDto> {
  @ApiPropertyOptional()
  name?: string;

  @ApiPropertyOptional()
  age_label?: string;

  @ApiPropertyOptional()
  appearance?: string;

  @ApiPropertyOptional()
  traits?: string;

  @ApiPropertyOptional()
  personality?: string;

  @ApiPropertyOptional()
  background_story?: string;

  @ApiPropertyOptional()
  greeting?: string;

  @ApiPropertyOptional()
  tags?: string;

  @ApiPropertyOptional({ nullable: true })
  avatar_url?: string | null;
}

export class CharacterResponseDto {
  @ApiProperty({ example: 'Karakter berhasil ditambah' })
  message: string;

  @ApiProperty()
  data: Character;
}

export class CharactersResponseDto {
  @ApiProperty({ example: 'Daftar karakter berhasil didapatkan' })
  message: string;

  @ApiProperty({ type: [Character] })
  data: Character[];
}

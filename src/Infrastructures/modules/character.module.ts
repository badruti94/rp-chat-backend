import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CharacterTypeOrmEntity } from '../entities/character.entity';
import { CharacterController } from 'src/Interfaces/http/controllers/character.controller';
import { AbstractCharacterRepository } from 'src/Domains/repositories/character.repository';
import { CharacterRepository } from '../repositories/character.repository';
import { CharacterUseCase } from 'src/Aplications/use_case/character.usecase';

@Module({
  imports: [TypeOrmModule.forFeature([CharacterTypeOrmEntity])],
  controllers: [CharacterController],
  providers: [
    {
      provide: AbstractCharacterRepository,
      useClass: CharacterRepository,
    },
    CharacterUseCase,
  ],
  exports: [AbstractCharacterRepository],
})
export class CharacterModule {}

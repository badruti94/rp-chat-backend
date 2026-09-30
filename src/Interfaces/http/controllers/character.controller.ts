import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UsePipes,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { HttpOkDto } from 'src/Aplications/dto';
import {
  CharacterResponseDto,
  CharactersResponseDto,
  CreateCharacterDto,
  UpdateCharacterDto,
} from 'src/Aplications/dto/character.dto';
import { CharacterUseCase } from 'src/Aplications/use_case/character.usecase';
import { Character } from 'src/Domains/entities/character.entity';
import { ZodValidationPipe } from 'src/Interfaces/pipes/zod-validation.pipe';
import { IdParamsSchema } from 'src/Interfaces/validations';
import {
  createCharacterSchema,
  updateCharacterSchema,
} from 'src/Interfaces/validations/character.validation';

@ApiTags('Character')
@Controller('characters')
export class CharacterController {
  constructor(private readonly characterUseCase: CharacterUseCase) {}

  @Post()
  @ApiOperation({ summary: 'Menambah karakter' })
  @ApiCreatedResponse({ type: CharacterResponseDto })
  @ApiBadRequestResponse({ description: 'Validasi gagal' })
  @ApiInternalServerErrorResponse({ description: 'Ada kesalahan di server' })
  @UsePipes(new ZodValidationPipe(createCharacterSchema))
  async createCharacter(@Body() characterDto: CreateCharacterDto) {
    const data = await this.characterUseCase.createCharacter(characterDto);
    const responseOk: HttpOkDto<Character> = {
      message: 'Karakter berhasil ditambah',
      data,
    };
    return responseOk;
  }

  @Get()
  @ApiOperation({ summary: 'Melihat daftar karakter' })
  @ApiOkResponse({ type: CharactersResponseDto })
  async getAllCharacters() {
    const data = await this.characterUseCase.getAllCharacters();
    const responseOk: HttpOkDto<Character[]> = {
      message: 'Daftar karakter berhasil didapatkan',
      data,
    };
    return responseOk;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Melihat detail karakter' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ type: CharacterResponseDto })
  @ApiNotFoundResponse({ description: 'Data tidak ditemukan' })
  async getCharacterById(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
  ) {
    const data = await this.characterUseCase.getCharacterById(id);
    const responseOk: HttpOkDto<Character | null> = {
      message: 'Detail karakter berhasil didapatkan',
      data,
    };
    return responseOk;
  }

  @Put(':id')
  @ApiOperation({ summary: 'Mengubah karakter' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ type: CharacterResponseDto })
  @ApiBadRequestResponse({ description: 'Validasi gagal' })
  @ApiNotFoundResponse({ description: 'Data tidak ditemukan' })
  async updateCharacter(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
    @Body(new ZodValidationPipe(updateCharacterSchema))
    characterDto: UpdateCharacterDto,
  ) {
    const data = await this.characterUseCase.updateCharacter(id, characterDto);
    const responseOk: HttpOkDto<Character | null> = {
      message: 'Karakter berhasil diubah',
      data,
    };
    return responseOk;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Menghapus karakter' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ type: CharacterResponseDto })
  @ApiNotFoundResponse({ description: 'Data tidak ditemukan' })
  async deleteCharacter(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
  ) {
    const data = await this.characterUseCase.deleteCharacter(id);
    const responseOk: HttpOkDto<Character | null> = {
      message: 'Karakter berhasil dihapus',
      data,
    };
    return responseOk;
  }
}

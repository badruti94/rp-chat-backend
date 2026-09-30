import { Body, Controller, Get, Param, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { HttpOkDto } from 'src/Aplications/dto';
import {
  ChatDetailDto,
  ChatDetailResponseDto,
  ChatResponseDto,
  ChatsResponseDto,
  CreateChatDto,
  CreateMessageDto,
  ImagePromptRequestDto,
  MemoriesResponseDto,
  MessageResponseDto,
  MessagesResponseDto,
  ReplyChatDto,
} from 'src/Aplications/dto/chat.dto';
import { ChatUseCase } from 'src/Aplications/use_case/chat.usecase';
import { Chat } from 'src/Domains/entities/chat.entity';
import { Message } from 'src/Domains/entities/message.entity';
import { MemoryNote } from 'src/Domains/entities/memory-note.entity';
import { ZodValidationPipe } from 'src/Interfaces/pipes/zod-validation.pipe';
import { IdParamsSchema } from 'src/Interfaces/validations';
import {
  createChatSchema,
  createMessageSchema,
  imagePromptSchema,
  replyChatSchema,
} from 'src/Interfaces/validations/chat.validation';

@ApiTags('Chat')
@Controller('chats')
export class ChatController {
  constructor(private readonly chatUseCase: ChatUseCase) {}

  @Post()
  @ApiOperation({
    summary: 'Membuat thread chat (greeting karakter ikut masuk)',
  })
  @ApiCreatedResponse({ type: ChatResponseDto })
  @ApiBadRequestResponse({ description: 'Validasi gagal' })
  @ApiNotFoundResponse({ description: 'Karakter tidak ditemukan' })
  async createChat(
    @Body(new ZodValidationPipe(createChatSchema)) dto: CreateChatDto,
  ) {
    const data = await this.chatUseCase.createChat(dto);
    const responseOk: HttpOkDto<Chat> = {
      message: 'Chat berhasil dibuat',
      data,
    };
    return responseOk;
  }

  @Get()
  @ApiOperation({ summary: 'Daftar chat' })
  @ApiQuery({ name: 'character_id', required: false })
  @ApiOkResponse({ type: ChatsResponseDto })
  async getAllChats(@Query('character_id') characterId?: string) {
    const data = characterId
      ? await this.chatUseCase.getChatsByCharacter(
          new ZodValidationPipe(IdParamsSchema).transform(characterId),
        )
      : await this.chatUseCase.getAllChats();
    const responseOk: HttpOkDto<Chat[]> = {
      message: 'Daftar chat berhasil didapatkan',
      data,
    };
    return responseOk;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail chat plus riwayat pesan' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ type: ChatDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Chat tidak ditemukan' })
  async getChatDetail(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
  ) {
    const data = await this.chatUseCase.getChatDetail(id);
    const responseOk: HttpOkDto<ChatDetailDto> = {
      message: 'Detail chat berhasil didapatkan',
      data: data as ChatDetailDto,
    };
    return responseOk;
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Riwayat pesan' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ type: MessagesResponseDto })
  async getMessages(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
  ) {
    const data = await this.chatUseCase.getMessages(id);
    const responseOk: HttpOkDto<Message[]> = {
      message: 'Riwayat pesan berhasil didapatkan',
      data,
    };
    return responseOk;
  }

  @Get(':id/memories')
  @ApiOperation({ summary: 'Catatan memori thread ini' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ type: MemoriesResponseDto })
  async getMemories(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
  ) {
    const data = await this.chatUseCase.getMemories(id);
    const responseOk: HttpOkDto<MemoryNote[]> = {
      message: 'Catatan memori berhasil didapatkan',
      data,
    };
    return responseOk;
  }

  @Post(':id/memories')
  @ApiOperation({ summary: 'Ekstrak memori dari riwayat yang sudah ada' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ type: MemoriesResponseDto })
  @ApiNotFoundResponse({ description: 'Chat tidak ditemukan' })
  async extractMemories(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
  ) {
    const data = await this.chatUseCase.extractMemoriesForChat(id);
    const responseOk: HttpOkDto<MemoryNote[]> = {
      message: 'Catatan memori berhasil diekstrak',
      data,
    };
    return responseOk;
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Append pesan tanpa AI' })
  @ApiParam({ name: 'id' })
  @ApiCreatedResponse({ type: MessageResponseDto })
  @ApiBadRequestResponse({ description: 'Validasi gagal' })
  @ApiNotFoundResponse({ description: 'Chat tidak ditemukan' })
  async appendMessage(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
    @Body(new ZodValidationPipe(createMessageSchema)) dto: CreateMessageDto,
  ) {
    const data = await this.chatUseCase.appendMessage(id, dto);
    const responseOk: HttpOkDto<Message> = {
      message: 'Pesan berhasil disimpan',
      data,
    };
    return responseOk;
  }

  @Post(':id/reply')
  @ApiOperation({
    summary: 'Kirim pesan user, stream balasan AI (SSE, tanpa filter)',
  })
  @ApiParam({ name: 'id' })
  @ApiBadRequestResponse({ description: 'Validasi gagal' })
  @ApiNotFoundResponse({ description: 'Chat tidak ditemukan' })
  async reply(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
    @Body(new ZodValidationPipe(replyChatSchema)) dto: ReplyChatDto,
    @Res() res: Response,
  ) {
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      for await (const token of this.chatUseCase.streamReply(id, dto.content)) {
        res.write(`data: ${JSON.stringify({ token })}\n\n`);
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal stream 9Router';
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
    }

    res.end();
  }

  @Post(':id/image-prompt')
  @ApiOperation({
    summary: 'Buat prompt gambar (teks, bukan file) dari scene + appearance',
  })
  @ApiParam({ name: 'id' })
  @ApiCreatedResponse({ type: MessageResponseDto })
  @ApiNotFoundResponse({ description: 'Chat tidak ditemukan' })
  async createImagePrompt(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
    @Body(new ZodValidationPipe(imagePromptSchema)) dto: ImagePromptRequestDto,
  ) {
    const data = await this.chatUseCase.createImagePrompt(id, dto);
    const responseOk: HttpOkDto<Message | null> = {
      message: 'Prompt gambar berhasil dibuat',
      data,
    };
    return responseOk;
  }
}

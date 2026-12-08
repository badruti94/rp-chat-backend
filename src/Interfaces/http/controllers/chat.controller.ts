import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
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
import type { RequestWithUser } from 'src/Commons/interface/auth';
import { Chat } from 'src/Domains/entities/chat.entity';
import { Message } from 'src/Domains/entities/message.entity';
import { MemoryNote } from 'src/Domains/entities/memory-note.entity';
import { JwtAuthGuard } from 'src/Interfaces/guards/jwt-auth.guard';
import { ZodValidationPipe } from 'src/Interfaces/pipes/zod-validation.pipe';
import { IdParamsSchema } from 'src/Interfaces/validations';
import {
  createChatSchema,
  createMessageSchema,
  imagePromptSchema,
  replyChatSchema,
} from 'src/Interfaces/validations/chat.validation';

function streamLimitMs(): number {
  const value = Number(process.env.CHAT_STREAM_TIMEOUT_MS);
  return Number.isFinite(value) && value > 0 ? value : 300000;
}

@ApiTags('Chat')
@ApiBearerAuth('JWT-auth')
@ApiUnauthorizedResponse({ description: 'Token tidak ada atau tidak sah' })
@Controller('chats')
@UseGuards(JwtAuthGuard)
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
    @Request() request: RequestWithUser,
  ) {
    const userId = request.user?.id as string;
    const data = await this.chatUseCase.createChat(dto, userId);
    const responseOk: HttpOkDto<Chat> = {
      message: 'Chat berhasil dibuat',
      data,
    };
    return responseOk;
  }

  @Get()
  @ApiOperation({ summary: 'Daftar chat milik pengguna yang login' })
  @ApiQuery({ name: 'character_id', required: false })
  @ApiOkResponse({ type: ChatsResponseDto })
  async getAllChats(
    @Query('character_id') characterId: string | undefined,
    @Request() request: RequestWithUser,
  ) {
    const userId = request.user?.id as string;
    const data = characterId
      ? await this.chatUseCase.getChatsByCharacter(
          new ZodValidationPipe(IdParamsSchema).transform(characterId),
          userId,
        )
      : await this.chatUseCase.getAllChats(userId);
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
    @Request() request: RequestWithUser,
  ) {
    const userId = request.user?.id as string;
    const data = await this.chatUseCase.getChatDetail(id, userId);
    const responseOk: HttpOkDto<ChatDetailDto> = {
      message: 'Detail chat berhasil didapatkan',
      data,
    };
    return responseOk;
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Riwayat pesan' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ type: MessagesResponseDto })
  async getMessages(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
    @Request() request: RequestWithUser,
  ) {
    const userId = request.user?.id as string;
    const data = await this.chatUseCase.getMessages(id, userId);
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
    @Request() request: RequestWithUser,
  ) {
    const userId = request.user?.id as string;
    const data = await this.chatUseCase.getMemories(id, userId);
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
    @Request() request: RequestWithUser,
  ) {
    const userId = request.user?.id as string;
    const data = await this.chatUseCase.extractMemoriesForChat(id, userId);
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
    @Request() request: RequestWithUser,
  ) {
    const userId = request.user?.id as string;
    const data = await this.chatUseCase.appendMessage(id, dto, userId);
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
    @Request() request: RequestWithUser,
    @Res() res: Response,
  ) {
    const userId = request.user?.id as string;

    await this.chatUseCase.ensureChatOwned(id, userId);

    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const abortController = new AbortController();
    let clientDisconnected = false;
    const onClientDisconnect = () => {
      clientDisconnected = true;
      if (!abortController.signal.aborted) abortController.abort();
    };
    res.on('close', onClientDisconnect);

    const write = (payload: unknown) => {
      if (clientDisconnected || res.writableEnded) return;
      try {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      } catch {
        onClientDisconnect();
      }
    };

    const limitMs = streamLimitMs();
    const streamTimer = setTimeout(() => {
      write({
        error: `balasan melebihi batas waktu ${limitMs / 1000} detik`,
      });
      abortController.abort();
    }, limitMs);

    const heartbeat = setInterval(() => {
      if (clientDisconnected || res.writableEnded) return;
      try {
        res.write(': ping\n\n');
      } catch {
        onClientDisconnect();
      }
    }, 15000);

    let finished = false;
    try {
      for await (const token of this.chatUseCase.streamReply(
        id,
        dto.content,
        userId,
        abortController.signal,
      )) {
        write({ token });
      }
      finished = true;
      write({ done: true });
    } catch (error) {
      const aborted = error instanceof Error && error.name === 'AbortError';
      if (!aborted) {
        const message =
          error instanceof Error ? error.message : 'Gagal stream 9Router';
        write({ error: message });
      }
    } finally {
      clearTimeout(streamTimer);
      clearInterval(heartbeat);
      res.off('close', onClientDisconnect);
      if (!res.writableEnded) res.end();
    }

    if (finished) {
      void this.chatUseCase.trimMemory(id, userId);
    }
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
    @Request() request: RequestWithUser,
  ) {
    const userId = request.user?.id as string;
    const data = await this.chatUseCase.createImagePrompt(id, dto, userId);
    const responseOk: HttpOkDto<Message | null> = {
      message: 'Prompt gambar berhasil dibuat',
      data,
    };
    return responseOk;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Hapus obrolan beserta pesan dan memorinya' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ description: 'Obrolan berhasil dihapus' })
  @ApiNotFoundResponse({ description: 'Chat tidak ditemukan' })
  async deleteChat(
    @Param('id', new ZodValidationPipe(IdParamsSchema)) id: string,
    @Request() request: RequestWithUser,
  ) {
    const userId = request.user?.id as string;
    await this.chatUseCase.deleteChat(id, userId);
    const responseOk: HttpOkDto<null> = {
      message: 'Chat berhasil dihapus',
      data: null,
    };
    return responseOk;
  }
}

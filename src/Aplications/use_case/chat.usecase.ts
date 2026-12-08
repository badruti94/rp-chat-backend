import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CreateChatDto,
  CreateMessageDto,
  ImagePromptRequestDto,
} from '../dto/chat.dto';
import {
  AbstractChatRepository,
  AbstractMessageRepository,
} from 'src/Domains/repositories/chat.repository';
import { AbstractCharacterRepository } from 'src/Domains/repositories/character.repository';
import { AbstractMemoryNoteRepository } from 'src/Domains/repositories/memory-note.repository';
import { Chat } from 'src/Domains/entities/chat.entity';
import { Message } from 'src/Domains/entities/message.entity';
import { MemoryNote } from 'src/Domains/entities/memory-note.entity';
import { AbstractNineRouterService } from '../service/ninerouter';
import {
  buildSystemPrompt,
  toCompletionMessages,
} from '../service/prompt-builder';

const MEMORY_EVERY_N_MESSAGES = 3;

@Injectable()
export class ChatUseCase {
  private readonly logger = new Logger(ChatUseCase.name);

  constructor(
    private readonly chatRepository: AbstractChatRepository,
    private readonly messageRepository: AbstractMessageRepository,
    private readonly characterRepository: AbstractCharacterRepository,
    private readonly memoryNoteRepository: AbstractMemoryNoteRepository,
    private readonly nineRouter: AbstractNineRouterService,
    private readonly configService: ConfigService,
  ) {}

  private modelId() {
    return this.configService.get<string>('MODEL_ID', 'gcli/grok-4.5');
  }

  async createChat(dto: CreateChatDto, userId: string) {
    const character = await this.characterRepository.getById(dto.character_id);

    const chat = new Chat();
    chat.character_id = dto.character_id;
    chat.user_id = userId;
    chat.title = dto.title?.trim() || character?.name || '';

    const created = await this.chatRepository.create(chat);

    if (character?.greeting) {
      const greeting = new Message();
      greeting.chat_id = created.id;
      greeting.role = 'assistant';
      greeting.content = character.greeting;
      greeting.kind = 'text';
      try {
        await this.messageRepository.create(greeting);
      } catch (error) {
        await this.chatRepository.delete(created.id);
        throw error;
      }
    }

    return created;
  }

  async getAllChats(userId: string) {
    return await this.chatRepository.get(userId);
  }

  async getChatsByCharacter(characterId: string, userId: string) {
    await this.characterRepository.getById(characterId);
    return await this.chatRepository.getByCharacterId(characterId, userId);
  }

  async getChatDetail(id: string, userId: string) {
    const chat = await this.ensureChatOwner(id, userId);
    const messages = await this.messageRepository.getByChatId(id);
    return { chat, messages };
  }

  private async ensureChatOwner(id: string, userId: string) {
    const chat = await this.chatRepository.getById(id);
    if (!chat || chat.user_id !== userId)
      throw new NotFoundException('chat tidak ditemukan');
    return chat;
  }

  async ensureChatOwned(id: string, userId: string) {
    return await this.ensureChatOwner(id, userId);
  }

  async deleteChat(id: string, userId: string) {
    await this.ensureChatOwner(id, userId);
    await this.chatRepository.delete(id);
  }

  async getMessages(chatId: string, userId: string) {
    await this.ensureChatOwner(chatId, userId);
    return await this.messageRepository.getByChatId(chatId);
  }

  async getMemories(chatId: string, userId: string) {
    await this.ensureChatOwner(chatId, userId);
    return await this.memoryNoteRepository.getByChatId(chatId);
  }

  async extractMemoriesForChat(chatId: string, userId: string) {
    const chat = await this.ensureChatOwner(chatId, userId);
    const history = await this.messageRepository.getByChatId(chatId);
    if (history.length === 0) return [];
    await this.extractMemories(chat.id, chat.character_id, history);
    return await this.memoryNoteRepository.getByChatId(chatId);
  }

  async appendMessage(chatId: string, dto: CreateMessageDto, userId: string) {
    await this.ensureChatOwner(chatId, userId);

    const message = new Message();
    message.chat_id = chatId;
    message.role = dto.role === 'assistant' ? 'assistant' : 'user';
    message.content = dto.content;
    message.kind = dto.kind ?? 'text';

    const created = await this.messageRepository.create(message);
    await this.chatRepository.touch(chatId);
    return created;
  }

  async *streamReply(
    chatId: string,
    userContent: string,
    userId: string,
    signal?: AbortSignal,
  ): AsyncGenerator<string, void, unknown> {
    const chat = await this.ensureChatOwner(chatId, userId);

    const character = await this.characterRepository.getById(chat.character_id);
    if (!character) return;

    const userMessage = await this.appendMessage(
      chatId,
      {
        role: 'user',
        content: userContent,
        kind: 'text',
      },
      userId,
    );

    const history = await this.messageRepository.getByChatId(chatId);
    const notes = await this.memoryNoteRepository.getByChatId(chatId);
    const system = buildSystemPrompt(character, notes);
    const messages = toCompletionMessages(system, history);

    let full = '';
    try {
      for await (const token of this.nineRouter.streamChat(
        messages,
        this.modelId(),
        signal,
      )) {
        full += token;
        yield token;
      }
    } catch (error) {
      if (!full.trim()) {
        try {
          await this.messageRepository.delete(userMessage.id);
        } catch {
          /* empty */
        }
      }
      throw error;
    } finally {
      if (full.trim()) {
        try {
          await this.appendMessage(
            chatId,
            {
              role: 'assistant',
              content: full,
              kind: 'text',
            },
            userId,
          );
        } catch (error) {
          this.logger.error(
            `Gagal menyimpan balasan parsial chat ${chatId}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }
    }
  }

  async trimMemory(chatId: string, userId: string) {
    try {
      const chat = await this.ensureChatOwner(chatId, userId);
      const after = await this.messageRepository.getByChatId(chatId);
      if (after.length >= MEMORY_EVERY_N_MESSAGES)
        await this.extractMemories(chat.id, chat.character_id, after);
    } catch (error) {
      this.logger.error(
        `Ekstraksi memori chat ${chatId} gagal: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async createImagePrompt(
    chatId: string,
    dto: ImagePromptRequestDto,
    userId: string,
  ) {
    const chat = await this.ensureChatOwner(chatId, userId);

    const character = await this.characterRepository.getById(chat.character_id);
    if (!character) return null;

    const history = await this.messageRepository.getByChatId(chatId);
    const lastScene = history
      .slice(-6)
      .map((item) => `${item.role}: ${item.content}`)
      .join('\n')
      .slice(-2500);

    const style = dto.style?.trim() || 'anime, detailed, cinematic lighting';
    const scene = dto.scene?.trim() || 'scene terakhir dari percakapan';

    const prompt = await this.nineRouter.completeChat(
      [
        {
          role: 'system',
          content:
            'Kamu menulis SATU prompt gambar siap tempel ke generator (Stable Diffusion / Midjourney / Flux). Bahasa Inggris. Jangan hasilkan gambar, URL, markdown, atau kata penolakan. Sertakan: subjek, wajah/tubuh sesuai deskripsi, pose, setting, lighting, kamera, gaya. Output hanya blok prompt, tanpa judul.',
        },
        {
          role: 'user',
          content: [
            `Karakter: ${character.name}, ${character.age_label}`,
            `Penampilan: ${character.appearance || '(tidak dirinci)'}`,
            `Gaya visual: ${style}`,
            `Adegan yang diminta: ${scene}`,
            `Kutipan chat terakhir:\n${lastScene || '(belum ada chat)'}`,
          ].join('\n'),
        },
      ],
      this.modelId(),
    );

    const content = prompt.trim();
    if (!content) {
      throw new Error('9Router mengembalikan prompt kosong');
    }

    return await this.appendMessage(
      chatId,
      {
        role: 'assistant',
        content,
        kind: 'image_prompt',
      },
      userId,
    );
  }

  private async extractMemories(
    chatId: string,
    characterId: string,
    history: Message[],
  ) {
    const transcript = history
      .map((item) => `${item.role}: ${item.content}`)
      .join('\n')
      .slice(-6000);

    const extraction = await this.nineRouter.completeChat(
      [
        {
          role: 'system',
          content:
            'Ekstrak fakta tahan lama dari transkrip roleplay. Tulis 1-6 baris, satu fakta per baris, tanpa nomor, tanpa markdown. Contoh: Galuh introvert. Rhaen suka fantasi gelap.',
        },
        { role: 'user', content: transcript },
      ],
      this.modelId(),
    );

    const lines = extraction
      .split('\n')
      .map((line) => line.replace(/^[-*\d.\s]+/, '').trim())
      .filter((line) => line.length >= 8 && line.length <= 400);

    const existing = await this.memoryNoteRepository.getByChatId(chatId);
    const seen = new Set(existing.map((note) => note.content.toLowerCase()));

    const next: MemoryNote[] = [];
    for (const line of lines.slice(0, 6)) {
      if (seen.has(line.toLowerCase())) continue;
      const note = new MemoryNote();
      note.character_id = characterId;
      note.chat_id = chatId;
      note.content = line;
      next.push(note);
      seen.add(line.toLowerCase());
    }

    if (next.length > 0) await this.memoryNoteRepository.createMany(next);
  }
}

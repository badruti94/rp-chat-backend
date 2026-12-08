import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Response } from 'express';
import { ChatController } from '../chat.controller';
import { ChatUseCase } from 'src/Aplications/use_case/chat.usecase';
import {
  CreateChatDto,
  CreateMessageDto,
  ImagePromptRequestDto,
  ReplyChatDto,
} from 'src/Aplications/dto/chat.dto';
import { Chat } from 'src/Domains/entities/chat.entity';
import { Message } from 'src/Domains/entities/message.entity';
import { MemoryNote } from 'src/Domains/entities/memory-note.entity';
import { JwtAuthGuard } from 'src/Interfaces/guards/jwt-auth.guard';
import type { RequestWithUser } from 'src/Commons/interface/auth';

const CHAT_ID = '4600c6bd-94e1-4387-a741-d3bafb33d721';
const CHARACTER_ID = '8b0c6bd9-94e1-4387-a741-d3bafb33d722';

describe('ChatController', () => {
  const mockChatUseCase = {
    createChat: jest.fn(),
    getAllChats: jest.fn(),
    getChatsByCharacter: jest.fn(),
    getChatDetail: jest.fn(),
    getMessages: jest.fn(),
    getMemories: jest.fn(),
    extractMemoriesForChat: jest.fn(),
    appendMessage: jest.fn(),
    streamReply: jest.fn(),
    ensureChatOwned: jest.fn(),
    deleteChat: jest.fn(),
    createImagePrompt: jest.fn(),
    trimMemory: jest.fn(),
  };

  let controller: ChatController;
  let usecase: typeof mockChatUseCase;

  const reflector = new Reflector();
  const proto = ChatController.prototype as unknown as Record<
    string,
    (...args: never[]) => unknown
  >;

  const request = (userId: string) =>
    ({ user: { id: userId, role: 'user' } }) as unknown as RequestWithUser;

  const makeChat = (overrides: Partial<Chat> = {}): Chat => {
    const chat = new Chat();
    Object.assign(chat, {
      id: CHAT_ID,
      character_id: CHARACTER_ID,
      user_id: 'user-1',
      title: 'Obrolan',
      ...overrides,
    });
    return chat;
  };
  const makeMessage = (overrides: Partial<Message> = {}): Message => {
    const message = new Message();
    Object.assign(message, {
      id: 'msg-1',
      chat_id: CHAT_ID,
      role: 'assistant',
      content: 'Hai',
      kind: 'text',
      ...overrides,
    });
    return message;
  };

  const makeResponse = () => ({
    status: jest.fn(),
    setHeader: jest.fn(),
    flushHeaders: jest.fn(),
    on: jest.fn(),
    off: jest.fn(),
    write: jest.fn(),
    end: jest.fn(),
    writableEnded: false,
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        {
          provide: ChatUseCase,
          useValue: mockChatUseCase,
        },
      ],
    }).compile();

    controller = module.get<ChatController>(ChatController);
    usecase = module.get(ChatUseCase);
  });

  describe('POST /chats', () => {
    it('should return the created chat envelope', async () => {
      // Arrange
      const dto: CreateChatDto = { character_id: CHARACTER_ID };
      const data = makeChat();
      usecase.createChat.mockResolvedValue(data);

      // Action
      const result = await controller.createChat(dto, request('user-1'));

      // Assert
      expect(result).toStrictEqual({ message: 'Chat berhasil dibuat', data });
      expect(usecase.createChat).toHaveBeenCalledWith(dto, 'user-1');
    });

    it('should propagate a not found error', async () => {
      // Arrange
      usecase.createChat.mockRejectedValue(
        new NotFoundException('chat tidak ditemukan'),
      );

      // Action & Assert
      await expect(
        controller.createChat(
          { character_id: CHARACTER_ID },
          request('user-1'),
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('GET /chats', () => {
    it('should return every chat when no character filter is given', async () => {
      // Arrange
      const data = [makeChat()];
      usecase.getAllChats.mockResolvedValue(data);

      // Action
      const result = await controller.getAllChats(undefined, request('user-1'));

      // Assert
      expect(result).toStrictEqual({
        message: 'Daftar chat berhasil didapatkan',
        data,
      });
      expect(usecase.getAllChats).toHaveBeenCalledWith('user-1');
      expect(usecase.getChatsByCharacter).not.toHaveBeenCalled();
    });

    it('should filter by character when a valid uuid is given', async () => {
      // Arrange
      usecase.getChatsByCharacter.mockResolvedValue([]);

      // Action
      await controller.getAllChats(CHARACTER_ID, request('user-1'));

      // Assert
      expect(usecase.getChatsByCharacter).toHaveBeenCalledWith(
        CHARACTER_ID,
        'user-1',
      );
      expect(usecase.getAllChats).not.toHaveBeenCalled();
    });

    it('should reject a character_id that is not a uuid', async () => {
      // Action & Assert
      await expect(
        controller.getAllChats('not-a-uuid', request('user-1')),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('GET /chats/:id', () => {
    it('should return the chat detail envelope', async () => {
      // Arrange
      const data = { chat: makeChat(), messages: [makeMessage()] };
      usecase.getChatDetail.mockResolvedValue(data);

      // Action
      const result = await controller.getChatDetail(CHAT_ID, request('user-1'));

      // Assert
      expect(result).toStrictEqual({
        message: 'Detail chat berhasil didapatkan',
        data,
      });
    });

    it('should propagate a not found error', async () => {
      // Arrange
      usecase.getChatDetail.mockRejectedValue(
        new NotFoundException('chat tidak ditemukan'),
      );

      // Action & Assert
      await expect(
        controller.getChatDetail(CHAT_ID, request('user-1')),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('GET /chats/:id/messages', () => {
    it('should return the message history envelope', async () => {
      // Arrange
      const data = [makeMessage()];
      usecase.getMessages.mockResolvedValue(data);

      // Action
      const result = await controller.getMessages(CHAT_ID, request('user-1'));

      // Assert
      expect(result).toStrictEqual({
        message: 'Riwayat pesan berhasil didapatkan',
        data,
      });
    });
  });

  describe('GET /chats/:id/memories', () => {
    it('should return the memories envelope', async () => {
      // Arrange
      const note = new MemoryNote();
      Object.assign(note, { id: 'note-1', content: 'Galuh introvert' });
      usecase.getMemories.mockResolvedValue([note]);

      // Action
      const result = await controller.getMemories(CHAT_ID, request('user-1'));

      // Assert
      expect(result).toStrictEqual({
        message: 'Catatan memori berhasil didapatkan',
        data: [note],
      });
    });
  });

  describe('POST /chats/:id/memories', () => {
    it('should return the extracted memories', async () => {
      // Arrange
      usecase.extractMemoriesForChat.mockResolvedValue([]);

      // Action
      const result = await controller.extractMemories(
        CHAT_ID,
        request('user-1'),
      );

      // Assert
      expect(result).toStrictEqual({
        message: 'Catatan memori berhasil diekstrak',
        data: [],
      });
    });
  });

  describe('POST /chats/:id/messages', () => {
    it('should append the message and return its envelope', async () => {
      // Arrange
      const dto: CreateMessageDto = { role: 'user', content: 'halo' };
      const data = makeMessage({ role: 'user', content: 'halo' });
      usecase.appendMessage.mockResolvedValue(data);

      // Action
      const result = await controller.appendMessage(
        CHAT_ID,
        dto,
        request('user-1'),
      );

      // Assert
      expect(result).toStrictEqual({
        message: 'Pesan berhasil disimpan',
        data,
      });
      expect(usecase.appendMessage).toHaveBeenCalledWith(
        CHAT_ID,
        dto,
        'user-1',
      );
    });

    it('should propagate a not found error', async () => {
      // Arrange
      usecase.appendMessage.mockRejectedValue(
        new NotFoundException('chat tidak ditemukan'),
      );

      // Action & Assert
      await expect(
        controller.appendMessage(
          CHAT_ID,
          { content: 'halo' } as CreateMessageDto,
          request('user-1'),
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('POST /chats/:id/image-prompt', () => {
    it('should return the image prompt message envelope', async () => {
      // Arrange
      const dto: ImagePromptRequestDto = { style: 'anime' };
      const data = makeMessage({ kind: 'image_prompt' });
      usecase.createImagePrompt.mockResolvedValue(data);

      // Action
      const result = await controller.createImagePrompt(
        CHAT_ID,
        dto,
        request('user-1'),
      );

      // Assert
      expect(result).toStrictEqual({
        message: 'Prompt gambar berhasil dibuat',
        data,
      });
    });

    it('should propagate a not found error', async () => {
      // Arrange
      usecase.createImagePrompt.mockRejectedValue(
        new NotFoundException('chat tidak ditemukan'),
      );

      // Action & Assert
      await expect(
        controller.createImagePrompt(CHAT_ID, {}, request('user-1')),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('DELETE /chats/:id', () => {
    it('should return the delete envelope', async () => {
      // Arrange
      usecase.deleteChat.mockResolvedValue(undefined);

      // Action
      const result = await controller.deleteChat(CHAT_ID, request('user-1'));

      // Assert
      expect(result).toStrictEqual({
        message: 'Chat berhasil dihapus',
        data: null,
      });
      expect(usecase.deleteChat).toHaveBeenCalledWith(CHAT_ID, 'user-1');
    });
  });

  describe('POST /chats/:id/reply (SSE)', () => {
    it('should stream tokens and a done frame, then end the response', async () => {
      // Arrange
      const dto: ReplyChatDto = { content: 'halo' };
      const res = makeResponse();
      usecase.ensureChatOwned.mockResolvedValue(makeChat());
      function* stream() {
        yield 'Hi';
      }
      usecase.streamReply.mockReturnValue(stream());
      usecase.trimMemory.mockResolvedValue(undefined);

      // Action
      await controller.reply(
        CHAT_ID,
        dto,
        request('user-1'),
        res as unknown as Response,
      );

      // Assert
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'text/event-stream',
      );
      expect(res.write).toHaveBeenCalledWith('data: {"token":"Hi"}\n\n');
      expect(res.write).toHaveBeenCalledWith('data: {"done":true}\n\n');
      expect(res.end).toHaveBeenCalled();
      expect(usecase.ensureChatOwned).toHaveBeenCalledWith(CHAT_ID, 'user-1');
      expect(usecase.trimMemory).toHaveBeenCalledWith(CHAT_ID, 'user-1');
    });

    it('should answer 404 before any stream header when the chat is not owned', async () => {
      // Arrange
      const res = makeResponse();
      usecase.ensureChatOwned.mockRejectedValue(
        new NotFoundException('chat tidak ditemukan'),
      );

      // Action & Assert
      await expect(
        controller.reply(
          CHAT_ID,
          { content: 'halo' },
          request('user-1'),
          res as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(res.status).not.toHaveBeenCalled();
      expect(res.write).not.toHaveBeenCalled();
    });

    it('should send an error frame when the stream fails', async () => {
      // Arrange
      const res = makeResponse();
      usecase.ensureChatOwned.mockResolvedValue(makeChat());
      usecase.streamReply.mockImplementation(() => {
        throw new Error('upstream down');
      });

      // Action
      await controller.reply(
        CHAT_ID,
        { content: 'halo' },
        request('user-1'),
        res as unknown as Response,
      );

      // Assert
      expect(res.write).toHaveBeenCalledWith(
        'data: {"error":"upstream down"}\n\n',
      );
      expect(res.end).toHaveBeenCalled();
      expect(usecase.trimMemory).not.toHaveBeenCalled();
    });
  });

  describe('route metadata', () => {
    it('should protect every route with JwtAuthGuard at class level', () => {
      // Action
      const guards = reflector.get<unknown[]>('__guards__', ChatController);

      // Assert
      expect(guards).toEqual([JwtAuthGuard]);
    });

    it('should not add a route specific throttle', () => {
      // Action & Assert
      expect(
        reflector.get<number>('THROTTLER:LIMITlong', proto.reply),
      ).toBeUndefined();
    });
  });
});

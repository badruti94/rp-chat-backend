import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Logger, NotFoundException } from '@nestjs/common';
import { ChatUseCase } from '../chat.usecase';
import {
  AbstractChatRepository,
  AbstractMessageRepository,
} from 'src/Domains/repositories/chat.repository';
import { AbstractCharacterRepository } from 'src/Domains/repositories/character.repository';
import { AbstractMemoryNoteRepository } from 'src/Domains/repositories/memory-note.repository';
import { AbstractNineRouterService } from 'src/Aplications/service/ninerouter';
import { Chat } from 'src/Domains/entities/chat.entity';
import { Character } from 'src/Domains/entities/character.entity';
import { Message } from 'src/Domains/entities/message.entity';
import { MemoryNote } from 'src/Domains/entities/memory-note.entity';

describe('ChatUseCase', () => {
  const mockChatRepository = {
    create: jest.fn(),
    get: jest.fn(),
    getById: jest.fn(),
    getByCharacterId: jest.fn(),
    touch: jest.fn(),
    delete: jest.fn(),
    claimLegacy: jest.fn(),
  };
  const mockMessageRepository = {
    create: jest.fn(),
    getByChatId: jest.fn(),
    delete: jest.fn(),
  };
  const mockCharacterRepository = {
    create: jest.fn(),
    get: jest.fn(),
    getById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    claimLegacy: jest.fn(),
    countChatsByOtherUsers: jest.fn(),
  };
  const mockMemoryNoteRepository = {
    create: jest.fn(),
    createMany: jest.fn(),
    getByChatId: jest.fn(),
    getByCharacterId: jest.fn(),
  };
  const mockNineRouter = {
    listModels: jest.fn(),
    streamChat: jest.fn(),
    completeChat: jest.fn(),
  };
  const mockConfigService = {
    get: jest.fn(),
  };

  let usecase: ChatUseCase;
  let chatRepository: typeof mockChatRepository;
  let messageRepository: typeof mockMessageRepository;
  let characterRepository: typeof mockCharacterRepository;
  let memoryNoteRepository: typeof mockMemoryNoteRepository;
  let nineRouter: typeof mockNineRouter;

  const makeChat = (overrides: Partial<Chat> = {}): Chat => {
    const chat = new Chat();
    Object.assign(chat, {
      id: 'chat-1',
      character_id: 'character-1',
      user_id: 'user-1',
      title: 'Obrolan',
      ...overrides,
    });
    return chat;
  };
  const makeCharacter = (overrides: Partial<Character> = {}): Character => {
    const character = new Character();
    Object.assign(character, {
      id: 'character-1',
      name: 'Rhaen',
      age_label: '21 tahun',
      appearance: 'Mata hijau',
      greeting: 'Hai',
      ...overrides,
    });
    return character;
  };
  const makeMessage = (overrides: Partial<Message> = {}): Message => {
    const message = new Message();
    Object.assign(message, {
      id: 'msg-1',
      chat_id: 'chat-1',
      role: 'user',
      content: 'halo',
      kind: 'text',
      ...overrides,
    });
    return message;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatUseCase,
        { provide: AbstractChatRepository, useValue: mockChatRepository },
        {
          provide: AbstractMessageRepository,
          useValue: mockMessageRepository,
        },
        {
          provide: AbstractCharacterRepository,
          useValue: mockCharacterRepository,
        },
        {
          provide: AbstractMemoryNoteRepository,
          useValue: mockMemoryNoteRepository,
        },
        { provide: AbstractNineRouterService, useValue: mockNineRouter },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    usecase = module.get<ChatUseCase>(ChatUseCase);
    chatRepository = module.get(AbstractChatRepository);
    messageRepository = module.get(AbstractMessageRepository);
    characterRepository = module.get(AbstractCharacterRepository);
    memoryNoteRepository = module.get(AbstractMemoryNoteRepository);
    nineRouter = module.get(AbstractNineRouterService);

    mockConfigService.get.mockReturnValue('model-x');
  });

  describe('createChat', () => {
    it('should create the chat and seed the greeting message', async () => {
      // Arrange
      chatRepository.create.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(
        makeCharacter({ greeting: 'Hai' }),
      );
      messageRepository.create.mockResolvedValue(makeMessage());

      // Action
      const result = await usecase.createChat(
        { character_id: 'character-1' },
        'user-1',
      );

      // Assert
      expect(result.id).toEqual('chat-1');
      expect(chatRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          character_id: 'character-1',
          user_id: 'user-1',
          title: 'Rhaen',
        }),
      );
      expect(messageRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          chat_id: 'chat-1',
          role: 'assistant',
          content: 'Hai',
          kind: 'text',
        }),
      );
    });

    it('should trim the provided title', async () => {
      // Arrange
      chatRepository.create.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(makeCharacter());
      messageRepository.create.mockResolvedValue(makeMessage());

      // Action
      await usecase.createChat(
        { character_id: 'character-1', title: '   Judul   ' },
        'user-1',
      );

      // Assert
      const args = chatRepository.create.mock.calls[0] as [Chat];
      expect(args[0].title).toEqual('Judul');
    });

    it('should not seed a greeting when the character has none', async () => {
      // Arrange
      chatRepository.create.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(
        makeCharacter({ greeting: '' }),
      );

      // Action
      await usecase.createChat({ character_id: 'character-1' }, 'user-1');

      // Assert
      expect(messageRepository.create).not.toHaveBeenCalled();
    });

    it('should fall back to an empty title when the character is missing', async () => {
      // Arrange
      chatRepository.create.mockResolvedValue(makeChat({ title: '' }));
      characterRepository.getById.mockResolvedValue(null);

      // Action
      await usecase.createChat({ character_id: 'missing' }, 'user-1');

      // Assert
      const args = chatRepository.create.mock.calls[0] as [Chat];
      expect(args[0].title).toEqual('');
    });

    it('should roll back the chat when the greeting fails', async () => {
      // Arrange
      chatRepository.create.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(makeCharacter());
      messageRepository.create.mockRejectedValue(new Error('insert gagal'));

      // Action & Assert
      await expect(
        usecase.createChat({ character_id: 'character-1' }, 'user-1'),
      ).rejects.toThrow('insert gagal');
      expect(chatRepository.delete).toHaveBeenCalledWith('chat-1');
    });
  });

  describe('list queries', () => {
    it('should return the chats of the user', async () => {
      // Arrange
      chatRepository.get.mockResolvedValue([makeChat()]);

      // Action
      const result = await usecase.getAllChats('user-1');

      // Assert
      expect(result).toHaveLength(1);
      expect(chatRepository.get).toHaveBeenCalledWith('user-1');
    });

    it('should return an empty list when the user has no chats', async () => {
      // Arrange
      chatRepository.get.mockResolvedValue([]);

      // Action
      const result = await usecase.getAllChats('user-1');

      // Assert
      expect(result).toEqual([]);
    });

    it('should return the chats of a character', async () => {
      // Arrange
      characterRepository.getById.mockResolvedValue(makeCharacter());
      chatRepository.getByCharacterId.mockResolvedValue([makeChat()]);

      // Action
      const result = await usecase.getChatsByCharacter('character-1', 'user-1');

      // Assert
      expect(result).toHaveLength(1);
      expect(chatRepository.getByCharacterId).toHaveBeenCalledWith(
        'character-1',
        'user-1',
      );
    });
  });

  describe('getChatDetail', () => {
    it('should return the chat with its messages', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      messageRepository.getByChatId.mockResolvedValue([makeMessage()]);

      // Action
      const result = await usecase.getChatDetail('chat-1', 'user-1');

      // Assert
      expect(result.chat.id).toEqual('chat-1');
      expect(result.messages).toHaveLength(1);
    });

    it('should throw not found when the chat does not exist', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(null);

      // Action & Assert
      await expect(
        usecase.getChatDetail('missing', 'user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('should throw not found when the chat belongs to another user', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(
        makeChat({ user_id: 'other-user' }),
      );

      // Action & Assert
      await expect(
        usecase.getChatDetail('chat-1', 'user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('ensureChatOwned', () => {
    it('should return the chat when owned by the user', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());

      // Action
      const result = await usecase.ensureChatOwned('chat-1', 'user-1');

      // Assert
      expect(result.id).toEqual('chat-1');
    });

    it('should throw not found when the chat belongs to another user', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(
        makeChat({ user_id: 'other-user' }),
      );

      // Action & Assert
      await expect(
        usecase.ensureChatOwned('chat-1', 'user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('deleteChat', () => {
    it('should delete a chat owned by the user', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      chatRepository.delete.mockResolvedValue(undefined);

      // Action
      await usecase.deleteChat('chat-1', 'user-1');

      // Assert
      expect(chatRepository.delete).toHaveBeenCalledWith('chat-1');
    });

    it('should not delete a chat owned by someone else', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(null);

      // Action & Assert
      await expect(
        usecase.deleteChat('chat-1', 'user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(chatRepository.delete).not.toHaveBeenCalled();
    });
  });

  describe('getMessages', () => {
    it('should return the messages of an owned chat', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      messageRepository.getByChatId.mockResolvedValue([
        makeMessage(),
        makeMessage({ id: 'msg-2', role: 'assistant' }),
      ]);

      // Action
      const result = await usecase.getMessages('chat-1', 'user-1');

      // Assert
      expect(result).toHaveLength(2);
    });

    it('should throw not found for a chat owned by another user', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(
        makeChat({ user_id: 'other-user' }),
      );

      // Action & Assert
      await expect(
        usecase.getMessages('chat-1', 'user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(messageRepository.getByChatId).not.toHaveBeenCalled();
    });
  });

  describe('getMemories', () => {
    it('should return the memories of an owned chat', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      const note = new MemoryNote();
      Object.assign(note, { id: 'note-1', content: 'Galuh introvert' });
      memoryNoteRepository.getByChatId.mockResolvedValue([note]);

      // Action
      const result = await usecase.getMemories('chat-1', 'user-1');

      // Assert
      expect(result).toHaveLength(1);
    });

    it('should throw not found for a chat owned by another user', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(null);

      // Action & Assert
      await expect(
        usecase.getMemories('chat-1', 'user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('appendMessage', () => {
    it('should map an assistant message to the assistant role', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      messageRepository.create.mockResolvedValue(makeMessage());
      chatRepository.touch.mockResolvedValue(undefined);

      // Action
      await usecase.appendMessage(
        'chat-1',
        { role: 'assistant', content: 'halo' },
        'user-1',
      );

      // Assert
      const args = messageRepository.create.mock.calls[0] as [Message];
      expect(args[0].role).toEqual('assistant');
      expect(args[0].kind).toEqual('text');
      expect(chatRepository.touch).toHaveBeenCalledWith('chat-1');
    });

    it('should downgrade any other role to user', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      messageRepository.create.mockResolvedValue(makeMessage());
      chatRepository.touch.mockResolvedValue(undefined);

      // Action
      await usecase.appendMessage(
        'chat-1',
        { role: 'system', content: 'halo', kind: 'image_prompt' },
        'user-1',
      );

      // Assert
      const args = messageRepository.create.mock.calls[0] as [Message];
      expect(args[0].role).toEqual('user');
      expect(args[0].kind).toEqual('image_prompt');
    });

    it('should refuse to append to a chat owned by another user', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(null);

      // Action & Assert
      await expect(
        usecase.appendMessage(
          'chat-1',
          { role: 'user', content: 'halo' },
          'user-1',
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(messageRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('streamReply', () => {
    it('should stream tokens and store the full reply', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(makeCharacter());
      messageRepository.create.mockResolvedValue(makeMessage());
      messageRepository.getByChatId.mockResolvedValue([]);
      memoryNoteRepository.getByChatId.mockResolvedValue([]);
      function* stream() {
        yield 'Ha';
        yield 'i';
      }
      nineRouter.streamChat.mockReturnValue(stream());

      // Action
      const tokens: string[] = [];
      for await (const token of usecase.streamReply(
        'chat-1',
        'halo',
        'user-1',
      )) {
        tokens.push(token);
      }

      // Assert
      expect(tokens).toEqual(['Ha', 'i']);
      expect(messageRepository.create).toHaveBeenCalledTimes(2);
      expect(nineRouter.streamChat).toHaveBeenCalled();
    });

    it('should stop early when the character no longer exists', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(null);

      // Action
      const tokens: string[] = [];
      for await (const token of usecase.streamReply(
        'chat-1',
        'halo',
        'user-1',
      )) {
        tokens.push(token);
      }

      // Assert
      expect(tokens).toEqual([]);
      expect(nineRouter.streamChat).not.toHaveBeenCalled();
    });

    it('should drop the user message when the stream fails before a token', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(makeCharacter());
      messageRepository.create.mockResolvedValue(makeMessage());
      messageRepository.getByChatId.mockResolvedValue([]);
      memoryNoteRepository.getByChatId.mockResolvedValue([]);
      nineRouter.streamChat.mockImplementation(() => {
        throw new Error('upstream down');
      });

      // Action & Assert
      const drain = async () => {
        const tokens: string[] = [];
        for await (const token of usecase.streamReply(
          'chat-1',
          'halo',
          'user-1',
        )) {
          tokens.push(token);
        }
        return tokens;
      };
      await expect(drain()).rejects.toThrow('upstream down');
      expect(messageRepository.delete).toHaveBeenCalledWith('msg-1');
      expect(messageRepository.create).toHaveBeenCalledTimes(1);
    });

    it('should keep the partial reply when the stream breaks midway', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(makeCharacter());
      messageRepository.create.mockResolvedValue(makeMessage());
      messageRepository.getByChatId.mockResolvedValue([]);
      memoryNoteRepository.getByChatId.mockResolvedValue([]);
      function* partial() {
        yield 'Ha';
        throw new Error('putus');
      }
      nineRouter.streamChat.mockReturnValue(partial());

      // Action & Assert
      const drain = async () => {
        const tokens: string[] = [];
        for await (const token of usecase.streamReply(
          'chat-1',
          'halo',
          'user-1',
        )) {
          tokens.push(token);
        }
        return tokens;
      };
      await expect(drain()).rejects.toThrow('putus');
      expect(messageRepository.delete).not.toHaveBeenCalled();
      expect(messageRepository.create).toHaveBeenCalledTimes(2);
    });

    it('should refuse to stream for a chat owned by another user', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(
        makeChat({ user_id: 'other-user' }),
      );

      // Action & Assert
      const drain = async () => {
        for await (const token of usecase.streamReply(
          'chat-1',
          'halo',
          'user-1',
        )) {
          void token;
        }
      };
      await expect(drain()).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('extractMemoriesForChat', () => {
    it('should extract and store new memory notes', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      messageRepository.getByChatId.mockResolvedValue([
        makeMessage(),
        makeMessage({ id: 'msg-2' }),
        makeMessage({ id: 'msg-3' }),
      ]);
      nineRouter.completeChat.mockResolvedValue(
        'Galuh seorang introvert\nRhaen suka fantasi gelap',
      );
      memoryNoteRepository.getByChatId.mockResolvedValue([]);

      // Action
      const result = await usecase.extractMemoriesForChat('chat-1', 'user-1');

      // Assert
      expect(result).toEqual([]);
      expect(nineRouter.completeChat).toHaveBeenCalled();
      const args = memoryNoteRepository.createMany.mock.calls[0] as [
        MemoryNote[],
      ];
      expect(args[0]).toHaveLength(2);
    });

    it('should return an empty list without calling the model for an empty chat', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      messageRepository.getByChatId.mockResolvedValue([]);

      // Action
      const result = await usecase.extractMemoriesForChat('chat-1', 'user-1');

      // Assert
      expect(result).toEqual([]);
      expect(nineRouter.completeChat).not.toHaveBeenCalled();
    });

    it('should skip memory notes that already exist', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      messageRepository.getByChatId.mockResolvedValue([
        makeMessage(),
        makeMessage({ id: 'msg-2' }),
        makeMessage({ id: 'msg-3' }),
      ]);
      nineRouter.completeChat.mockResolvedValue('Galuh seorang introvert');
      const existing = new MemoryNote();
      Object.assign(existing, {
        id: 'note-1',
        content: 'galuh seorang introvert',
      });
      memoryNoteRepository.getByChatId.mockResolvedValue([existing]);

      // Action
      await usecase.extractMemoriesForChat('chat-1', 'user-1');

      // Assert
      expect(memoryNoteRepository.createMany).not.toHaveBeenCalled();
    });
  });

  describe('rapikanMemori', () => {
    it('should extract memories once the history is long enough', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      messageRepository.getByChatId.mockResolvedValue([
        makeMessage(),
        makeMessage({ id: 'msg-2' }),
        makeMessage({ id: 'msg-3' }),
      ]);
      nineRouter.completeChat.mockResolvedValue('Galuh seorang introvert');
      memoryNoteRepository.getByChatId.mockResolvedValue([]);

      // Action
      await usecase.trimMemory('chat-1', 'user-1');

      // Assert
      expect(nineRouter.completeChat).toHaveBeenCalled();
    });

    it('should do nothing while the history is still short', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      messageRepository.getByChatId.mockResolvedValue([makeMessage()]);

      // Action
      await usecase.trimMemory('chat-1', 'user-1');

      // Assert
      expect(nineRouter.completeChat).not.toHaveBeenCalled();
    });

    it('should swallow errors so the request is not affected', async () => {
      // Arrange
      chatRepository.getById.mockRejectedValue(new Error('db down'));
      const loggerError = jest
        .spyOn(Logger.prototype, 'error')
        .mockImplementation((): void => undefined);

      // Action & Assert
      await expect(
        usecase.trimMemory('chat-1', 'user-1'),
      ).resolves.toBeUndefined();
      expect(loggerError).toHaveBeenCalledWith(
        expect.stringContaining('Ekstraksi memori chat chat-1 gagal: db down'),
      );

      loggerError.mockRestore();
    });
  });

  describe('createImagePrompt', () => {
    it('should ask the model and store the image prompt message', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(makeCharacter());
      messageRepository.getByChatId.mockResolvedValue([]);
      nineRouter.completeChat.mockResolvedValue('anime prompt of Rhaen');
      messageRepository.create.mockResolvedValue(
        makeMessage({ role: 'assistant', kind: 'image_prompt' }),
      );

      // Action
      const result = await usecase.createImagePrompt('chat-1', {}, 'user-1');

      // Assert
      expect(result).toEqual(expect.objectContaining({ kind: 'image_prompt' }));
      const args = nineRouter.completeChat.mock.calls[0] as [
        { role: string }[],
        string,
      ];
      expect(args[0][0].role).toEqual('system');
      expect(messageRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'image_prompt' }),
      );
    });

    it('should return null when the character is missing', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(null);

      // Action
      const result = await usecase.createImagePrompt('chat-1', {}, 'user-1');

      // Assert
      expect(result).toBeNull();
      expect(nineRouter.completeChat).not.toHaveBeenCalled();
    });

    it('should throw when the model returns an empty prompt', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(makeChat());
      characterRepository.getById.mockResolvedValue(makeCharacter());
      messageRepository.getByChatId.mockResolvedValue([]);
      nineRouter.completeChat.mockResolvedValue('   ');

      // Action & Assert
      await expect(
        usecase.createImagePrompt('chat-1', {}, 'user-1'),
      ).rejects.toThrow('9Router mengembalikan prompt kosong');
      expect(messageRepository.create).not.toHaveBeenCalled();
    });

    it('should refuse a chat owned by another user', async () => {
      // Arrange
      chatRepository.getById.mockResolvedValue(null);

      // Action & Assert
      await expect(
        usecase.createImagePrompt('chat-1', {}, 'user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});

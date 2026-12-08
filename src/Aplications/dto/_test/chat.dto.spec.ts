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
} from '../chat.dto';
import { Chat } from 'src/Domains/entities/chat.entity';
import { Message } from 'src/Domains/entities/message.entity';
import { MemoryNote } from 'src/Domains/entities/memory-note.entity';

describe('Chat DTO', () => {
  describe('CreateChatDto', () => {
    it('should create CreateChatDto object correctly', () => {
      // Arrange
      const payload: object = {
        character_id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
        title: 'Obrolan pertama',
      };

      // Action
      const dto = new CreateChatDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.character_id).toEqual('4600c6bd-94e1-4387-a741-d3bafb33d721');
      expect(dto.title).toEqual('Obrolan pertama');
    });

    it('should keep optional title undefined when omitted', () => {
      // Action
      const dto = new CreateChatDto();

      // Assert
      expect(Object.keys(dto)).toEqual(['character_id', 'title']);
      expect(dto.title).toBeUndefined();
    });
  });

  describe('CreateMessageDto', () => {
    it('should create CreateMessageDto object correctly', () => {
      // Arrange
      const payload: object = {
        role: 'assistant',
        content: 'Hai, apa kabar?',
        kind: 'image_prompt',
      };

      // Action
      const dto = new CreateMessageDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.role).toEqual('assistant');
      expect(dto.content).toEqual('Hai, apa kabar?');
      expect(dto.kind).toEqual('image_prompt');
    });

    it('should keep optional kind undefined when omitted', () => {
      // Action
      const dto = new CreateMessageDto();

      // Assert
      expect(dto.kind).toBeUndefined();
      expect(dto.role).toBeUndefined();
    });
  });

  describe('ReplyChatDto', () => {
    it('should create ReplyChatDto object correctly', () => {
      // Arrange
      const payload: object = { content: 'Hai. Kamu ngga suka acara ini ya.' };

      // Action
      const dto = new ReplyChatDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.content).toEqual('Hai. Kamu ngga suka acara ini ya.');
    });
  });

  describe('ImagePromptRequestDto', () => {
    it('should create ImagePromptRequestDto object correctly', () => {
      // Arrange
      const payload: object = { style: 'anime', scene: 'di tepi kasur' };

      // Action
      const dto = new ImagePromptRequestDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.style).toEqual('anime');
      expect(dto.scene).toEqual('di tepi kasur');
    });

    it('should keep both fields optional', () => {
      // Action
      const dto = new ImagePromptRequestDto();

      // Assert
      expect(dto.style).toBeUndefined();
      expect(dto.scene).toBeUndefined();
    });
  });

  describe('ChatResponseDto', () => {
    it('should create ChatResponseDto object correctly', () => {
      // Arrange
      const chat = new Chat();
      Object.assign(chat, { id: 'chat-1', title: 'Obrolan' });

      // Action
      const dto = new ChatResponseDto();
      dto.message = 'Chat berhasil dibuat';
      dto.data = chat;

      // Assert
      expect(dto.data.id).toEqual('chat-1');
      expect(dto.data.title).toEqual('Obrolan');
    });
  });

  describe('ChatsResponseDto', () => {
    it('should hold an empty chat list without failing', () => {
      // Action
      const dto = new ChatsResponseDto();
      dto.message = 'Daftar chat berhasil didapatkan';
      dto.data = [];

      // Assert
      expect(dto.data).toHaveLength(0);
    });
  });

  describe('ChatDetailDto', () => {
    it('should carry a chat and its messages', () => {
      // Arrange
      const chat = new Chat();
      Object.assign(chat, { id: 'chat-1' });
      const message = new Message();
      Object.assign(message, { id: 'msg-1', chat_id: 'chat-1' });

      // Action
      const dto: ChatDetailDto = { chat, messages: [message] };

      // Assert
      expect(dto.chat.id).toEqual('chat-1');
      expect(dto.messages).toHaveLength(1);
    });
  });

  describe('ChatDetailResponseDto', () => {
    it('should create ChatDetailResponseDto object correctly', () => {
      // Arrange
      const chat = new Chat();
      Object.assign(chat, { id: 'chat-1' });

      // Action
      const dto = new ChatDetailResponseDto();
      dto.message = 'Detail chat berhasil didapatkan';
      dto.data = { chat, messages: [] };

      // Assert
      expect(dto.data.chat.id).toEqual('chat-1');
      expect(dto.data.messages).toEqual([]);
    });
  });

  describe('MessagesResponseDto', () => {
    it('should hold an empty message list without failing', () => {
      // Action
      const dto = new MessagesResponseDto();
      dto.message = 'Riwayat pesan berhasil didapatkan';
      dto.data = [];

      // Assert
      expect(dto.data).toHaveLength(0);
    });
  });

  describe('MessageResponseDto', () => {
    it('should create MessageResponseDto object correctly', () => {
      // Arrange
      const message = new Message();
      Object.assign(message, { id: 'msg-1', role: 'assistant' });

      // Action
      const dto = new MessageResponseDto();
      dto.message = 'Pesan berhasil disimpan';
      dto.data = message;

      // Assert
      expect(dto.data.role).toEqual('assistant');
    });
  });

  describe('MemoriesResponseDto', () => {
    it('should create MemoriesResponseDto object correctly', () => {
      // Arrange
      const note = new MemoryNote();
      Object.assign(note, { id: 'note-1', content: 'Galuh introvert' });

      // Action
      const dto = new MemoriesResponseDto();
      dto.message = 'Catatan memori berhasil didapatkan';
      dto.data = [note];

      // Assert
      expect(dto.data[0].content).toEqual('Galuh introvert');
    });
  });
});

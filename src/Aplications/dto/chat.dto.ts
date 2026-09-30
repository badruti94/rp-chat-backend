import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Chat } from 'src/Domains/entities/chat.entity';
import { Message } from 'src/Domains/entities/message.entity';
import { MemoryNote } from 'src/Domains/entities/memory-note.entity';

export class CreateChatDto {
  @ApiProperty()
  character_id: string;

  @ApiPropertyOptional({ example: '' })
  title?: string;
}

export class CreateMessageDto {
  @ApiProperty({ enum: ['user', 'assistant', 'system'] })
  role: 'user' | 'assistant' | 'system';

  @ApiProperty()
  content: string;

  @ApiPropertyOptional({ enum: ['text', 'image_prompt'], default: 'text' })
  kind?: 'text' | 'image_prompt';
}

export class ReplyChatDto {
  @ApiProperty({ example: 'Hai. Kamu ngga suka acara ini ya.' })
  content: string;
}

export class ImagePromptRequestDto {
  @ApiPropertyOptional({ example: 'anime' })
  style?: string;

  @ApiPropertyOptional({
    example: 'di tepi kasur, sweater longgar, baca buku',
  })
  scene?: string;
}

export class ChatResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty()
  data: Chat;
}

export class ChatsResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: [Chat] })
  data: Chat[];
}

export class ChatDetailDto {
  chat: Chat;
  messages: Message[];
}

export class ChatDetailResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty()
  data: ChatDetailDto;
}

export class MessagesResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: [Message] })
  data: Message[];
}

export class MessageResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty()
  data: Message;
}

export class MemoriesResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty({ type: [MemoryNote] })
  data: MemoryNote[];
}

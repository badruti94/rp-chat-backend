import { Character } from 'src/Domains/entities/character.entity';
import { MemoryNote } from 'src/Domains/entities/memory-note.entity';
import { Message } from 'src/Domains/entities/message.entity';
import { ChatCompletionMessage } from './ninerouter';

export function buildSystemPrompt(
  character: Character,
  memoryNotes: MemoryNote[] = [],
): string {
  const memories = memoryNotes.map((note) => `- ${note.content}`).join('\n');

  return [
    `Kamu adalah ${character.name}, ${character.age_label}.`,
    'Roleplay sebagai karakter ini. Balas dalam bahasa Indonesia kecuali karakter secara alami campur bahasa lain.',
    'Jangan keluar dari karakter.',
    'Tulis narasi aksi dalam *asterisk* seperti roleplay, lalu dialog biasa.',
    'Lawan bicara bernama Galuh, kecuali pesan user memakai nama lain.',
    '',
    'Sifat:',
    character.traits,
    '',
    'Kepribadian:',
    character.personality,
    '',
    'Latar belakang:',
    character.background_story,
    '',
    'Penampilan:',
    character.appearance || '(tidak dirinci)',
    '',
    memories ? `Catatan memori yang harus kamu ingat:\n${memories}` : '',
  ]
    .filter((block) => block !== '')
    .join('\n');
}

export function toCompletionMessages(
  system: string,
  history: Message[],
): ChatCompletionMessage[] {
  const messages: ChatCompletionMessage[] = [
    { role: 'system', content: system },
  ];

  for (const item of history) {
    if (item.role === 'system') continue;
    if (item.role !== 'user' && item.role !== 'assistant') continue;
    messages.push({
      role: item.role,
      content: item.content,
    });
  }

  return messages;
}

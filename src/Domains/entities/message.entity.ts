export class Message {
  public readonly id: string;
  chat_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  kind: 'text' | 'image_prompt';
  created_at: Date;
}

import z from 'zod/v3';

export const createChatSchema = z.object({
  character_id: z.string().uuid(),
  title: z.string().optional(),
});

export const createMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().min(1),
  kind: z.enum(['text', 'image_prompt']).optional(),
});

export const replyChatSchema = z.object({
  content: z.string().min(1),
});

export const imagePromptSchema = z.object({
  style: z.string().optional(),
  scene: z.string().optional(),
});

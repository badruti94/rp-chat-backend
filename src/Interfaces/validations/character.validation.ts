import z from 'zod/v3';

export const createCharacterSchema = z.object({
  name: z.string().min(1),
  age_label: z.string().min(1).default('21 tahun'),
  appearance: z.string().default(''),
  traits: z.string().min(150),
  personality: z.string().min(400),
  background_story: z.string().min(400),
  greeting: z.string().min(1),
  tags: z.string().default(''),
  avatar_url: z
    .string()
    .max(2048)
    .refine((url) => /^(https?:\/\/|\/)/i.test(url), {
      message: 'avatar_url harus URL http/https atau path yang diawali "/"',
    })
    .nullable()
    .optional(),
});

export const updateCharacterSchema = createCharacterSchema.partial();

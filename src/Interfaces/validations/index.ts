import z from 'zod/v3';

export const IdParamsSchema = z.string().uuid();

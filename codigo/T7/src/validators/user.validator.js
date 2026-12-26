import { z } from 'zod';
import { objectIdSchema } from './track.validator.js';

export const validatorChangeRole = z.object({
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    role: z.enum(['user', 'admin'], { message: 'Rol no válido' })
  })
});

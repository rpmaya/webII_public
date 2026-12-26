import { z } from 'zod';

export const validatorRegister = z.object({
  body: z.object({
    name: z.string()
      .trim()
      .min(3, 'Mínimo 3 caracteres')
      .max(99, 'Máximo 99 caracteres'),
    email: z.string()
      .trim()
      .toLowerCase()
      .email('Email no válido'),
    password: z.string()
      .min(8, 'Mínimo 8 caracteres')
      .max(16, 'Máximo 16 caracteres'),
    age: z.number()
      .int('Debe ser un número entero')
      .min(0, 'Edad no puede ser negativa')
      .max(120, 'Edad no válida')
      .optional()
  })
});

export const validatorLogin = z.object({
  body: z.object({
    email: z.string()
      .trim()
      .toLowerCase()
      .email('Email no válido'),
    password: z.string()
      .min(8, 'Mínimo 8 caracteres')
      .max(16, 'Máximo 16 caracteres')
  })
});

export const validatorUpdateMe = z.object({
  body: z.object({
    name: z.string()
      .trim()
      .min(3, 'Mínimo 3 caracteres')
      .max(99, 'Máximo 99 caracteres')
      .optional(),
    age: z.number()
      .int('Debe ser un número entero')
      .min(0, 'Edad no puede ser negativa')
      .max(120, 'Edad no válida')
      .optional()
  }).refine(
    (data) => Object.keys(data).length > 0,
    { message: 'Debe enviar al menos un campo' }
  )
});

export const validatorChangePassword = z.object({
  body: z.object({
    currentPassword: z.string()
      .min(1, 'La contraseña actual es requerida'),
    newPassword: z.string()
      .min(8, 'Mínimo 8 caracteres')
      .max(16, 'Máximo 16 caracteres')
  })
});

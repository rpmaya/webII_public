/**
 * T6: Schemas de Zod para Notes
 *
 * Son la primera barrera: rechazan la petición antes de llegar al controlador.
 * Las validaciones del modelo de Mongoose siguen ahí como segunda barrera.
 */

import { z } from 'zod';
import { COLORS } from '../models/note.model.js';

// ObjectId de MongoDB
const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'ID no válido');

// Campos de una nota. trim va antes de min: un título de solo espacios no vale
const noteFields = {
  title: z
    .string({ message: 'El título es requerido y debe ser un texto' })
    .trim()
    .min(1, 'El título no puede estar vacío')
    .max(100, 'El título no puede exceder 100 caracteres'),
  content: z
    .string({ message: 'El contenido debe ser un texto' })
    .trim()
    .max(5000, 'El contenido no puede exceder 5000 caracteres')
    .optional(),
  color: z
    .enum(COLORS, { message: `El color debe ser uno de: ${COLORS.join(', ')}` })
    .optional(),
  pinned: z
    .boolean({ message: 'pinned debe ser true o false' })
    .optional()
};

// Los valores por defecto (color, pinned) los pone el modelo: si estuvieran aquí,
// al actualizar solo el título se perdería el color de la nota
const noteBodySchema = z.object(noteFields, {
  message: 'Debe enviar los datos de la nota en JSON'
});

// Crear nota
export const createNoteSchema = z.object({
  body: noteBodySchema
});

// Actualizar nota (todos los campos opcionales, pero al menos uno)
export const updateNoteSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: noteBodySchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    { message: 'Debe enviar al menos un campo' }
  )
});

// Rutas que solo reciben el ID
export const noteIdSchema = z.object({
  params: z.object({ id: objectIdSchema })
});

// Buscar notas
export const searchNotesSchema = z.object({
  query: z.object({
    q: z
      .string({ message: 'Debe indicar un término de búsqueda en q' })
      .trim()
      .min(2, 'El término de búsqueda debe tener al menos 2 caracteres')
  })
});

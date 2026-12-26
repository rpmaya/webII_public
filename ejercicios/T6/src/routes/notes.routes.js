/**
 * T6: Rutas de Notes
 */

import { Router } from 'express';
import * as controller from '../controllers/notes.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createNoteSchema,
  updateNoteSchema,
  noteIdSchema,
  searchNotesSchema
} from '../schemas/note.schema.js';

const router = Router();

// Rutas especiales (antes de /:id)
router.get('/trash', controller.getTrash);
router.get('/search', validate(searchNotesSchema), controller.searchNotes);
router.delete('/trash/empty', controller.emptyTrash);

// CRUD
router.get('/', controller.getNotes);
router.get('/:id', validate(noteIdSchema), controller.getNote);
router.post('/', validate(createNoteSchema), controller.createNote);
router.put('/:id', validate(updateNoteSchema), controller.updateNote);
router.delete('/:id', validate(noteIdSchema), controller.deleteNote);

// Soft delete operations
router.post('/:id/restore', validate(noteIdSchema), controller.restoreNote);
router.delete('/:id/permanent', validate(noteIdSchema), controller.permanentDeleteNote);

export default router;

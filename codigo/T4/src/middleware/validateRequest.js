/**
 * Middleware de validación con Zod
 */

import { ZodError } from 'zod';

export const validate = (schema) => async (req, res, next) => {
  try {
    // result = datos ya validados y transformados (trim, coerce, default...)
    // y sin las claves que el schema no declara
    const result = await schema.parseAsync({
      body: req.body,
      query: req.query,
      params: req.params
    });
    
    if (result.body !== undefined) req.body = result.body;
    if (result.params !== undefined) req.params = result.params;
    // En Express 5 req.query es de solo lectura: lo validado va aparte
    req.validated = result; // el controlador lee req.validated.query
    next();
  } catch (error) {
    if (error instanceof ZodError) {
      const errores = error.issues.map(err => ({
        campo: err.path.slice(1).join('.') || err.path[0],
        mensaje: err.message
      }));
      
      return res.status(400).json({
        error: 'Error de validación',
        detalles: errores
      });
    }
    next(error);
  }
};

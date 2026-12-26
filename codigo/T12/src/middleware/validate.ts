// src/middleware/validate.ts
// Middleware de validación con Zod

import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema, ZodError } from 'zod';

type ValidationTarget = 'body' | 'query' | 'params';

// En Express 5 `req.query` es de solo lectura: no se puede sustituir por la
// versión validada. `body` y `params` sí se reasignan; la query validada se
// deja en `req.validated.query`, que es de donde la lee el controlador
// (el tipo de `req.validated` se declara en src/types/express.d.ts).
const guardar = (req: Request, target: ValidationTarget, data: unknown): void => {
  if (target === 'body') {
    req.body = data;
  } else if (target === 'params') {
    req.params = data as typeof req.params;
  } else {
    req.validated = { ...req.validated, query: data };
  }
};

const responderError = (res: Response, error: ZodError): void => {
  res.status(400).json({
    success: false,
    error: 'Validation error',
    details: error.issues.map(e => ({
      field: e.path.join('.'),
      message: e.message
    }))
  });
};

// Lee la query ya validada, con su tipo. Vuelve a pasarla por el esquema: es
// barato e idempotente, y evita un cast (`as`) en cada controlador.
export const validatedQuery = <T extends ZodSchema>(req: Request, schema: T): z.infer<T> => {
  return schema.parse(req.validated?.query ?? req.query);
};

// Middleware genérico de validación
export const validate = <T extends ZodSchema>(
  schema: T,
  target: ValidationTarget = 'body'
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      guardar(req, target, schema.parse(req[target]));
      next();
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        responderError(res, error);
        return;
      }
      next(error);
    }
  };
};

// Validar múltiples targets
export const validateRequest = <
  TBody extends ZodSchema = ZodSchema,
  TQuery extends ZodSchema = ZodSchema,
  TParams extends ZodSchema = ZodSchema
>(schemas: {
  body?: TBody;
  query?: TQuery;
  params?: TParams;
}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (schemas.body) guardar(req, 'body', schemas.body.parse(req.body));
      if (schemas.query) guardar(req, 'query', schemas.query.parse(req.query));
      if (schemas.params) guardar(req, 'params', schemas.params.parse(req.params));
      next();
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        responderError(res, error);
        return;
      }
      next(error);
    }
  };
};

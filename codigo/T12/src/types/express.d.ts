// src/types/express.d.ts
// Extensión del tipo Request de Express (declaration merging)

declare global {
  namespace Express {
    interface Request {
      // Datos ya validados por el middleware `validate`. En Express 5 `req.query`
      // es de solo lectura, así que la query validada (con sus conversiones y
      // valores por defecto) se guarda aquí.
      validated?: {
        query?: unknown;
      };
    }
  }
}

export {};

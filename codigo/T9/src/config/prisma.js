// src/config/prisma.js
// Singleton del cliente Prisma

import { PrismaClient } from '@prisma/client';

// Crear una única instancia
const basePrisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development'
    ? ['query', 'info', 'warn', 'error']
    : ['error']
});

// Extensión para logging de queries (opcional)
// Sustituye al antiguo middleware prisma.$use(), eliminado en Prisma 6.14
const prisma = basePrisma.$extends({
  query: {
    async $allOperations({ model, operation, args, query }) {
      const before = Date.now();
      const result = await query(args);
      const after = Date.now();

      console.log(`Query ${model ?? 'raw'}.${operation} took ${after - before}ms`);
      return result;
    }
  }
});

export default prisma;

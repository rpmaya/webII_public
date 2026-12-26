// prisma/seed.js
// Datos de ejemplo. Es idempotente: se puede ejecutar varias veces sin duplicar nada.
// Uso: npx prisma db seed

import prisma from '../src/config/prisma.js';

async function main() {
  // upsert con update vacío: crea el registro solo si no existe (el where usa un campo @unique)
  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: { email: 'admin@example.com', name: 'Admin', role: 'ADMIN' }
  });

  await prisma.user.upsert({
    where: { email: 'carlos@example.com' },
    update: {},
    create: { email: 'carlos@example.com', name: 'Carlos', role: 'USER' }
  });

  // createMany + skipDuplicates: salta las filas que ya existen
  await prisma.tag.createMany({
    data: [{ name: 'nodejs' }, { name: 'prisma' }],
    skipDuplicates: true
  });

  // El perfil y los posts van dentro del create: un post no tiene campo @unique con el que
  // comprobar si ya existe, así que solo se crean la primera vez, junto con su autora.
  await prisma.user.upsert({
    where: { email: 'ana@example.com' },
    update: {},
    create: {
      email: 'ana@example.com',
      name: 'Ana',
      role: 'AUTHOR',
      profile: { create: { bio: 'Escribo sobre Node.js' } },
      posts: {
        create: [
          {
            title: 'Primeros pasos con Prisma',
            content: 'Un schema, una migración y a consultar.',
            status: 'PUBLISHED',
            tags: { connect: [{ name: 'nodejs' }, { name: 'prisma' }] }
          },
          { title: 'Borrador sin publicar', status: 'DRAFT' }
        ]
      }
    }
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

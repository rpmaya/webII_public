# T11 - Deploy y DevOps

Ejemplos de configuración para Docker, docker-compose y CI/CD.

## Estructura

```
codigo/T11/
├── src/
│   ├── config/
│   │   └── index.js           # Variables de entorno
│   ├── routes/
│   │   ├── health.routes.js   # Health checks
│   │   └── health.routes.test.js
│   └── app.js                 # Servidor Express
├── .github/
│   └── workflows/
│       └── ci.yml             # GitHub Actions
├── eslint.config.js           # Reglas del linter
├── Dockerfile
├── docker-compose.yml
├── nginx.conf                 # Reverse proxy (perfil `production`)
├── .dockerignore
├── package-lock.json          # Lo necesita `npm ci` (Dockerfile y CI)
└── package.json
```

## Lo mismo que ejecuta el pipeline

```bash
npm ci
npm run lint
npm test
```

## Uso con Docker

```bash
# Construir imagen
docker build -t mi-api .

# Ejecutar contenedor (en producción la app exige DATABASE_URL y JWT_SECRET)
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://usuario:clave@host:5432/mydb \
  -e JWT_SECRET=un-secreto-largo-de-al-menos-32-caracteres \
  mi-api

# Con Docker Compose
docker compose up -d

# Con Docker Compose y nginx delante, en http://localhost
docker compose --profile production up -d
```

## Conceptos demostrados

- Dockerfile multi-stage
- Docker Compose con múltiples servicios
- Variables de entorno
- Health checks
- GitHub Actions CI/CD
- Buenas prácticas de containerización

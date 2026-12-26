# T11 - Deploy y DevOps

Ejemplos de configuración para Docker, docker-compose y CI/CD.

## Estructura

```
codigo/T11/
├── src/
│   ├── config/
│   │   └── index.js           # Variables de entorno
│   ├── routes/
│   │   └── health.routes.js   # Health checks
│   └── app.js                 # Servidor Express
├── .github/
│   └── workflows/
│       └── ci.yml             # GitHub Actions
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
└── package.json
```

## Uso con Docker

```bash
# Generar package-lock.json (lo necesita el `npm ci` del Dockerfile)
npm install

# Construir imagen
docker build -t mi-api .

# Ejecutar contenedor (en producción la app exige DATABASE_URL y JWT_SECRET)
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://usuario:clave@host:5432/mydb \
  -e JWT_SECRET=un-secreto-largo-de-al-menos-32-caracteres \
  mi-api

# Con Docker Compose
docker compose up -d
```

## Conceptos demostrados

- Dockerfile multi-stage
- Docker Compose con múltiples servicios
- Variables de entorno
- Health checks
- GitHub Actions CI/CD
- Buenas prácticas de containerización

import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import morganBody from 'morgan-body';
import routes from './routes/index.js';
import swaggerSpecs from './docs/swagger.js';
import { loggerStream } from './utils/handleLogger.js';
import { notFound, errorHandler } from './middleware/error.middleware.js';

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Logger para Slack (solo errores del servidor: 5xx)
morganBody(app, {
  noColors: true,
  skip: (req, res) => res.statusCode < 500,
  filterParameters: ['password'], // nunca enviar contraseñas al log ni a Slack
  stream: loggerStream
});

// Swagger Docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecs));

// Routes
app.use('/api', routes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling
app.use(notFound);
app.use(errorHandler);

// Se exporta sin listen(): el servidor se arranca en index.js
// y los tests usan la app directamente con Supertest
export default app;

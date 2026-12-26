import app from './app.js';
import dbConnect from './config/db.js';

const PORT = process.env.PORT || 3000;

dbConnect().then(() => {
  // Express 5: si el puerto está ocupado, listen() no lanza; avisa por el callback
  app.listen(PORT, (error) => {
    if (error) throw error;
    console.log(`🚀 Servidor en http://localhost:${PORT}`);
    console.log(`📚 Docs en http://localhost:${PORT}/api-docs`);
  });
});

import mongoose from 'mongoose';
import dbConnect from '../src/config/db.js';

// Conecta a la base de datos de test (DB_URI_TEST)
export const connectTestDb = async () => {
  // Seguro: sin NODE_ENV=test, dbConnect() abriría la base de datos real
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Los tests deben ejecutarse con NODE_ENV=test');
  }
  await dbConnect();
};

// Vacía la base de datos de test y cierra la conexión
export const closeTestDb = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

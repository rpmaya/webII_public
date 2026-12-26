import mongoose from 'mongoose';

// En los tests (Jest define NODE_ENV=test) se usa otra base de datos
const DB_URI = process.env.NODE_ENV === 'test'
  ? process.env.DB_URI_TEST
  : process.env.DB_URI;

const dbConnect = async () => {
  try {
    await mongoose.connect(DB_URI);
    console.log('✅ Conectado a MongoDB');
  } catch (error) {
    console.error('❌ Error conectando a MongoDB:', error.message);
    process.exit(1);
  }
};

export default dbConnect;

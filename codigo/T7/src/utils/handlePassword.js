import bcryptjs from 'bcryptjs';

/**
 * Calcula el hash de una contraseña
 * @param {string} clearPassword - Contraseña en texto plano
 * @returns {Promise<string>} - Hash de la contraseña
 */
export const encrypt = async (clearPassword) => {
  // 10 = "salt rounds" (factor de coste): bcrypt genera un salt aleatorio
  // y repite el cálculo 2^10 veces. Más alto = más seguro pero más lento
  const hash = await bcryptjs.hash(clearPassword, 10);
  return hash;
};

/**
 * Compara contraseña con su hash
 * @param {string} clearPassword - Contraseña en texto plano
 * @param {string} hashedPassword - Hash almacenado en BD
 * @returns {Promise<boolean>} - true si coinciden
 */
export const compare = async (clearPassword, hashedPassword) => {
  const result = await bcryptjs.compare(clearPassword, hashedPassword);
  return result;
};

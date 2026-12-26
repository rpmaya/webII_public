// src/utils/validated.js
// Valida los datos de cada evento. Son entrada externa, igual que req.body, pero aquí no hay un
// errorHandler como el de Express: un error sin capturar en un handler termina el proceso.

export const validated = (schema, handler) => async (data, callback) => {
  // El cliente puede no pedir confirmación
  const reply = typeof callback === 'function' ? callback : () => {};

  const result = schema.safeParse(data);
  if (!result.success) {
    return reply({ success: false, message: 'Datos no válidos' });
  }

  try {
    await handler(result.data, reply);
  } catch (error) {
    console.error(error);
    reply({ success: false, message: 'Error interno' });
  }
};

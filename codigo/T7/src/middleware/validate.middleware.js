/**
 * Middleware de validación con Zod
 */
export const validate = (schema) => (req, res, next) => {
  try {
    const result = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params
    });

    // Usar los datos ya validados (con trim/toLowerCase/default aplicados
    // y sin las claves que el esquema no declara)
    if (result.body !== undefined) req.body = result.body;
    if (result.params !== undefined) req.params = result.params;
    req.validated = result;   // en Express 5 req.query es de solo lectura: el controlador lee req.validated.query
    next();
  } catch (error) {
    const errors = error.issues.map(e => ({
      field: e.path.join('.'),
      message: e.message
    }));
    
    res.status(400).json({
      error: true,
      message: 'Error de validación',
      details: errors
    });
  }
};

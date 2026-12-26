/**
 * T6: Middleware de Validación con Zod
 */

/**
 * Valida body, query y params con un schema
 */
export const validate = (schema) => (req, res, next) => {
  try {
    // result = datos ya validados y transformados
    const result = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params
    });

    if (result.body !== undefined) req.body = result.body;
    if (result.params !== undefined) req.params = result.params;
    // En Express 5 req.query es de solo lectura: lo validado va aparte
    req.validated = result; // el controlador lee req.validated.query
    next();
  } catch (error) {
    // La respuesta 400 la construye errorHandler, que ya sabe tratar un ZodError
    next(error);
  }
};

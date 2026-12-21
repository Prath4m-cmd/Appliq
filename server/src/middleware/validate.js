import { ApiError } from '../utils/ApiError.js';

/** One message per field (the first failing rule) keeps form errors readable. */
export function zodDetails(error) {
  const seen = new Set();
  const details = [];
  for (const i of error.issues) {
    const field = i.path.join('.') || undefined;
    if (field && seen.has(field)) continue;
    if (field) seen.add(field);
    details.push({ field, message: i.message });
  }
  return details;
}

/** validate({ params, query, body }) -> parsed values on req.valid.{params,query,body} */
export const validate = (schemas) => (req, _res, next) => {
  req.valid = {};
  for (const key of ['params', 'query', 'body']) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key] ?? {});
    if (!result.success) return next(new ApiError(400, 'Validation failed', 'VALIDATION_ERROR', zodDetails(result.error)));
    req.valid[key] = result.data;
  }
  next();
};

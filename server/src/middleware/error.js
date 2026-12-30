import { HttpError } from '../utils/httpError.js';

export function notFound(req, res, next) {
  next(new HttpError(404, 'Route not found'));
}

// Express recognises error handlers by their four parameters.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body is not valid JSON' } });
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: { message: error.message, fields: error.fields } });
  }
  if (error.expose && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: { message: error.message, fields: error.fields } });
  }
  console.error(error);
  return res.status(500).json({ error: { message: 'Something went wrong' } });
}

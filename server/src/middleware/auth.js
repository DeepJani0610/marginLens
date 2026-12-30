import { findSessionUser } from '../services/auth.service.js';
import { HttpError } from '../utils/httpError.js';

// The business comes from the database, never from the request.
export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  const user = scheme === 'Bearer' && token ? await findSessionUser(token) : null;
  if (!user) throw new HttpError(401, 'Please log in to continue');
  req.user = user;
  next();
}

import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { login, me, register } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../utils/schemas.js';

export function authRoutes({ attemptLimit }) {
  const router = Router();
  const limitFailures = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: attemptLimit,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { message: 'Too many attempts. Try again in 15 minutes.' } },
  });
  router.post('/register', limitFailures, validate(registerSchema), register);
  router.post('/login', limitFailures, validate(loginSchema), login);
  router.get('/me', requireAuth, me);
  return router;
}

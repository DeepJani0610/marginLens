import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { generate, read } from '../controllers/insight.controller.js';
import { requireAuth } from '../middleware/auth.js';

export function insightRoutes() {
  const router = Router();
  router.use(requireAuth);
  router.get('/', read);
  // Each request can cost money, so every business gets a fair share.
  router.post('/', rateLimit({
    windowMs: 60 * 60_000,
    limit: 30,
    keyGenerator: (req) => req.user.businessId,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { message: 'You have asked for many insights this hour. Try again later.' } },
  }), generate);
  return router;
}

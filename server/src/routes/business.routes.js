import { Router } from 'express';
import { update } from '../controllers/business.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { businessSchema } from '../utils/schemas.js';

export function businessRoutes() {
  const router = Router();
  router.put('/', requireAuth, validate(businessSchema), update);
  return router;
}

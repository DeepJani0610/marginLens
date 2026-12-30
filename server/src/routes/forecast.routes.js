import { Router } from 'express';
import { list } from '../controllers/forecast.controller.js';
import { requireAuth } from '../middleware/auth.js';

export function forecastRoutes() {
  const router = Router();
  router.get('/', requireAuth, list);
  return router;
}

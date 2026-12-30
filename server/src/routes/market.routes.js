import { Router } from 'express';
import { current, history } from '../controllers/market.controller.js';
import { requireAuth } from '../middleware/auth.js';

export function marketRoutes() {
  const router = Router();
  router.use(requireAuth);
  router.get('/', current);
  router.get('/history', history);
  return router;
}

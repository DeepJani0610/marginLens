import { Router } from 'express';
import { getOne, list } from '../controllers/margin.controller.js';
import { requireAuth } from '../middleware/auth.js';

export function marginRoutes() {
  const router = Router();
  router.use(requireAuth);
  router.get('/', list);
  router.get('/:productId', getOne);
  return router;
}

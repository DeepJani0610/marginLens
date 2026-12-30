import { Router } from 'express';
import { create, list, remove, update } from '../controllers/product.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { productSchema } from '../utils/schemas.js';

export function productRoutes() {
  const router = Router();
  router.use(requireAuth);
  router.get('/', list);
  router.post('/', validate(productSchema), create);
  router.put('/:id', validate(productSchema), update);
  router.delete('/:id', remove);
  return router;
}

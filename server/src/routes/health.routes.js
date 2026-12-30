import { Router } from 'express';
import { createHealthController } from '../controllers/health.controller.js';

export function healthRoutes(checkDatabase) {
  const router = Router();
  router.get('/', createHealthController(checkDatabase));
  return router;
}

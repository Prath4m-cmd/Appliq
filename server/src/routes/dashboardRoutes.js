import { Router } from 'express';
import * as c from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';

const router = Router();
router.use(requireAuth);
router.get('/stats', h(c.stats));
router.get('/recent', h(c.recent));
export default router;

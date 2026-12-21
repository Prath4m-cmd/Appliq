import { Router } from 'express';
import applicationRoutes from './applicationRoutes.js';
import authRoutes from './authRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';

const router = Router();
router.use('/auth', authRoutes);
router.use('/applications', applicationRoutes);
router.use('/dashboard', dashboardRoutes);
export default router;

import { Router } from 'express';
import applicationRoutes from './applicationRoutes.js';
import authRoutes from './authRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import resumeRoutes from './resumeRoutes.js';

const router = Router();
router.use('/auth', authRoutes);
router.use('/applications', applicationRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/resumes', resumeRoutes);


export default router;

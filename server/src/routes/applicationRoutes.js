import { Router } from 'express';
import * as c from '../controllers/applicationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { createApplicationSchema, listApplicationsQuerySchema, updateApplicationSchema } from '../validators/applicationValidators.js';
import { idParamSchema } from '../validators/common.js';

const router = Router();
router.use(requireAuth);
router.get('/', validate({ query: listApplicationsQuerySchema }), h(c.list));
router.post('/', validate({ body: createApplicationSchema }), h(c.create));
router.get('/:id', validate({ params: idParamSchema }), h(c.getOne));
router.put('/:id', validate({ params: idParamSchema, body: updateApplicationSchema }), h(c.update));
router.delete('/:id', validate({ params: idParamSchema }), h(c.remove));
router.get('/:id/events', validate({ params: idParamSchema }), h(c.events));
export default router;

import { Router } from 'express';
import * as c from '../controllers/resumeController.js';
import { requireAuth } from '../middleware/auth.js';
import { resumeUpload } from '../middleware/resumeUpload.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';

const router = Router();

router.use(requireAuth);

router.get('/', h(c.list));

router.post(
  '/',
  resumeUpload.single('resume'),
  h(c.upload),
);

router.get(
  '/:id/access',
  validate({ params: idParamSchema }),
  h(c.getAccess),
);

router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  h(c.remove),
);



export default router;
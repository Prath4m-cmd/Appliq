import * as service from '../services/resumeService.js';
import { ok } from '../utils/response.js';

export async function upload(req, res) {
  const resume = await service.createResume(
    req.file,
    req.user._id,
    req.body.displayName,
  );

  ok(res, { resume }, 201);
}

export async function list(req, res) {
  const resumes = await service.listResumes(req.user._id);

  ok(res, { resumes });
}

export async function remove(req, res) {
  const result = await service.deleteResume(
    req.user._id,
    req.valid.params.id,
  );

  ok(res, result);
}

export async function getAccess(req, res) {
  const access = await service.getResumeAccess(
    req.user._id,
    req.valid.params.id,
  );

  ok(res, { access });
}
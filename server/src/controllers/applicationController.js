import * as service from '../services/applicationService.js';
import { ok } from '../utils/response.js';

export async function list(req, res) {
  const { items, pagination } = await service.listApplications(req.user._id, req.valid.query);
  ok(res, items, 200, { pagination });
}

export async function getOne(req, res) {
  ok(res, { application: await service.getApplication(req.user._id, req.valid.params.id) });
}

export async function create(req, res) {
  ok(res, { application: await service.createApplication(req.user._id, req.valid.body) }, 201);
}

export async function update(req, res) {
  ok(res, { application: await service.updateApplication(req.user._id, req.valid.params.id, req.valid.body) });
}

export async function remove(req, res) {
  await service.deleteApplication(req.user._id, req.valid.params.id);
  ok(res, { message: 'Application deleted' });
}

export async function events(req, res) {
  ok(res, { events: await service.listEvents(req.user._id, req.valid.params.id) });
}

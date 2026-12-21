import * as service from '../services/dashboardService.js';
import { ok } from '../utils/response.js';

export async function stats(req, res) {
  ok(res, await service.getStats(req.user._id));
}

export async function recent(req, res) {
  ok(res, await service.getRecent(req.user._id));
}

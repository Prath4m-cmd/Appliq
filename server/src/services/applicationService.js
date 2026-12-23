import { Application } from '../models/Application.js';
import { ApplicationEvent } from '../models/ApplicationEvent.js';
import { ApiError } from '../utils/ApiError.js';
import { checkTransition, diffTrackedFields } from '../utils/applicationRules.js';
import { escapeRegex } from '../utils/text.js';
import { Resume } from '../models/Resume.js';

const notFound = () => new ApiError(404, 'Application not found', 'APPLICATION_NOT_FOUND');

async function validateResumeOwnership(userId, resumeId) {
  if (!resumeId) return;

  const resume = await Resume.findOne({
    _id: resumeId,
    userId,
  });

  if (!resume) {
    throw new ApiError(
      404,
      'Resume not found',
      'RESUME_NOT_FOUND',
    );
  }
}

/** Ownership is enforced in the query itself: every lookup includes userId. */
async function findOwned(userId, id) {
  const app = await Application.findOne({ _id: id, userId });
  if (!app) throw notFound();
  return app;
}

export async function listApplications(userId, { page, limit, q, status, sortBy, sortOrder }) {
  const filter = { userId };
  if (status.length) filter.status = { $in: status };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ company: rx }, { role: rx }, { location: rx }];
  }
  const dir = sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortBy]: dir, _id: dir }; // _id tiebreaker keeps pagination stable

  const [items, total] = await Promise.all([
    Application.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Application.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export const getApplication = (userId, id) => findOwned(userId, id);

export async function createApplication(userId, input, { source = 'Manual' } = {}) {
  await validateResumeOwnership(userId, input.resumeId);
  const app = await Application.create({ ...input, userId, source });
  await ApplicationEvent.create({
    userId,
    applicationId: app._id,
    eventType: 'created',
    newStatus: app.status,
    description: `Application created for ${app.role} at ${app.company}`,
  });
  return app;
}

export async function updateApplication(userId, id, input) {
  const app = await findOwned(userId, id);
  if (input.resumeId !== undefined) {
    await validateResumeOwnership(userId, input.resumeId);
  }

  const { status: nextStatus, ...rest } = input;

  let statusChange = null;
  if (nextStatus !== undefined && nextStatus !== app.status) {
    const check = checkTransition(app.status, nextStatus);
    if (!check.ok) throw new ApiError(409, check.reason, 'INVALID_STATUS_TRANSITION');
    statusChange = { from: app.status, to: nextStatus };
  }

  const changedLabels = diffTrackedFields(app, rest);
  Object.assign(app, rest);
  if (statusChange) app.status = statusChange.to;
  await app.save();

  if (statusChange) {
    await ApplicationEvent.create({
      userId,
      applicationId: app._id,
      eventType: 'status_changed',
      previousStatus: statusChange.from,
      newStatus: statusChange.to,
      description: `Status changed from ${statusChange.from} to ${statusChange.to}`,
    });
  }
  if (changedLabels.length) {
    await ApplicationEvent.create({
      userId,
      applicationId: app._id,
      eventType: 'updated',
      description: `Updated ${changedLabels.join(', ')}`,
    });
  }
  return app;
}

export async function deleteApplication(userId, id) {
  const app = await Application.findOneAndDelete({ _id: id, userId });
  if (!app) throw notFound();
  await ApplicationEvent.deleteMany({ applicationId: app._id, userId });
}

export async function listEvents(userId, id) {
  await findOwned(userId, id);
  return ApplicationEvent.find({ applicationId: id, userId }).sort({ eventDate: -1, _id: -1 }).limit(200);
}

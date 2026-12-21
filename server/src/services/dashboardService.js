import { Application } from '../models/Application.js';
import { ApplicationEvent } from '../models/ApplicationEvent.js';
import { STATUSES } from '../utils/constants.js';
import { activityStartDate, buildActivitySeries } from '../utils/activity.js';

const ACTIVITY_DAYS = 30;

export async function getStats(userId) {
  const [grouped, activityRows] = await Promise.all([
    Application.aggregate([{ $match: { userId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Application.aggregate([
      { $match: { userId, appliedDate: { $gte: activityStartDate(ACTIVITY_DAYS) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$appliedDate', timezone: 'UTC' } }, count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(grouped.map((g) => [g._id, g.count]));
  const byStatus = STATUSES.map((status) => ({ status, count: countMap.get(status) || 0 }));
  const get = (s) => countMap.get(s) || 0;

  return {
    total: byStatus.reduce((sum, s) => sum + s.count, 0),
    counts: {
      applied: get('Applied'),
      underReview: get('Under Review'),
      assessment: get('Assessment'),
      interview: get('Interview'),
      offer: get('Offer'),
      rejected: get('Rejected'),
      withdrawn: get('Withdrawn'),
    },
    byStatus,
    activity: buildActivitySeries(activityRows, ACTIVITY_DAYS),
  };
}

export async function getRecent(userId) {
  const [applications, events] = await Promise.all([
    Application.find({ userId }).sort({ createdAt: -1, _id: -1 }).limit(5),
    ApplicationEvent.find({ userId }).sort({ eventDate: -1, _id: -1 }).limit(8),
  ]);

  const ids = [...new Set(events.map((e) => e.applicationId.toString()))];
  const apps = await Application.find({ _id: { $in: ids }, userId }).select('company role');
  const appMap = new Map(apps.map((a) => [a._id.toString(), { id: a._id.toString(), company: a.company, role: a.role }]));

  return {
    applications,
    activity: events.map((e) => ({ ...e.toJSON(), application: appMap.get(e.applicationId.toString()) || null })),
  };
}

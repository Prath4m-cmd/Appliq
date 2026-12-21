import { ArrowRightLeft, Briefcase, PencilLine, PlusCircle, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ApplicationFormModal from '../components/applications/ApplicationFormModal.jsx';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import { EmptyState, ErrorState, Skeleton } from '../components/common/States.jsx';
import ActivityChart from '../components/dashboard/ActivityChart.jsx';
import StatCard from '../components/dashboard/StatCard.jsx';
import StatusChart from '../components/dashboard/StatusChart.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDashboardRecent, useDashboardStats } from '../hooks/useApplications.js';
import { formatAppliedDate, formatRelative } from '../utils/format.js';

const eventIcon = { created: PlusCircle, status_changed: ArrowRightLeft, updated: PencilLine };

export default function DashboardPage() {
  const { user } = useAuth();
  const [adding, setAdding] = useState(false);
  const stats = useDashboardStats();
  const recent = useDashboardRecent();
  const s = stats.data;
  const loading = stats.isLoading;
  const empty = s && s.total === 0;

  const cards = [
    { label: 'Total', value: s?.total, highlight: true },
    { label: 'Applied', value: s?.counts.applied, dot: 'bg-sky-400' },
    { label: 'Under Review', value: s?.counts.underReview, dot: 'bg-amber-400' },
    { label: 'Assessments', value: s?.counts.assessment, dot: 'bg-teal-400' },
    { label: 'Interviews', value: s?.counts.interview, dot: 'bg-violet-400' },
    { label: 'Offers', value: s?.counts.offer, dot: 'bg-emerald-400' },
    { label: 'Rejections', value: s?.counts.rejected, dot: 'bg-rose-400' },
  ];

  const addButton = <Button icon={Plus} onClick={() => setAdding(true)}>Add application</Button>;

  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome back, ${user?.name?.split(' ')[0]}. Here’s where your search stands.`} actions={addButton} />

      {stats.isError ? (
        <Card><ErrorState message={stats.error.userMessage} onRetry={stats.refetch} /></Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
            {cards.map((c) => <StatCard key={c.label} {...c} loading={loading} />)}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <Card title="Status distribution" className="lg:col-span-2">
              {loading ? <Skeleton className="m-5 h-44" /> : empty ? (
                <EmptyState icon={Briefcase} title="No applications yet" description="Add your first application to see how your search is distributed." action={addButton} />
              ) : <StatusChart data={s.byStatus} total={s.total} />}
            </Card>
            <Card title="Applications per day · last 30 days" className="lg:col-span-3">
              {loading ? <Skeleton className="m-5 h-44" /> : empty ? (
                <EmptyState title="Nothing to chart yet" description="Your daily application activity will show up here." />
              ) : <ActivityChart data={s.activity} />}
            </Card>
          </div>
        </>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Recent applications" action={<Link to="/applications" className="text-[13px] font-medium text-accent hover:underline">View all</Link>}>
          {recent.isLoading ? <div className="space-y-3 p-5"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
            : recent.isError ? <ErrorState message={recent.error.userMessage} onRetry={recent.refetch} />
            : recent.data.applications.length === 0 ? <EmptyState icon={Briefcase} title="No recent applications" description="Applications you add will appear here." />
            : (
              <ul className="divide-y divide-line">
                {recent.data.applications.map((a) => (
                  <li key={a.id}>
                    <Link to={`/applications/${a.id}`} className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-raised/60">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{a.company}</p>
                        <p className="truncate text-[13px] text-muted">{a.role} · applied {formatAppliedDate(a.appliedDate)}</p>
                      </div>
                      <StatusBadge status={a.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
        </Card>

        <Card title="Recent activity">
          {recent.isLoading ? <div className="space-y-3 p-5"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
            : recent.isError ? <ErrorState message={recent.error.userMessage} onRetry={recent.refetch} />
            : recent.data.activity.length === 0 ? <EmptyState title="No activity yet" description="Status changes and edits will be logged here." />
            : (
              <ul className="divide-y divide-line">
                {recent.data.activity.map((e) => {
                  const Icon = eventIcon[e.eventType] || PencilLine;
                  return (
                    <li key={e.id} className="flex items-start gap-3 px-5 py-3">
                      <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-line-strong bg-raised text-muted"><Icon size={14} /></div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-ink">{e.description}</p>
                        <p className="truncate text-xs text-faint">
                          {e.application ? <Link to={`/applications/${e.application.id}`} className="hover:text-muted hover:underline">{e.application.company} · {e.application.role}</Link> : 'Application'}
                          {' · '}{formatRelative(e.eventDate)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
        </Card>
      </div>

      <ApplicationFormModal open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

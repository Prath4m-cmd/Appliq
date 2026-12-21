import { Plus, Search, SearchX, Table2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ApplicationFormModal from '../components/applications/ApplicationFormModal.jsx';
import ApplicationsList from '../components/applications/ApplicationsList.jsx';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import Pagination from '../components/common/Pagination.jsx';
import { EmptyState, ErrorState, Skeleton } from '../components/common/States.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApplications, useDeleteApplication } from '../hooks/useApplications.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { STATUSES } from '../utils/constants.js';

const LIMIT = 10;
const SORTS = {
  'updated-desc': { label: 'Last updated', sortBy: 'updatedAt', sortOrder: 'desc' },
  'applied-desc': { label: 'Newest applied', sortBy: 'appliedDate', sortOrder: 'desc' },
  'applied-asc': { label: 'Oldest applied', sortBy: 'appliedDate', sortOrder: 'asc' },
  'company-asc': { label: 'Company A–Z', sortBy: 'company', sortOrder: 'asc' },
  'company-desc': { label: 'Company Z–A', sortBy: 'company', sortOrder: 'desc' },
  'role-asc': { label: 'Role A–Z', sortBy: 'role', sortOrder: 'asc' },
};

export default function ApplicationsPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const sortKey = SORTS[params.get('sort')] ? params.get('sort') : 'updated-desc';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const urlQ = params.get('q') || '';

  const [search, setSearch] = useState(urlQ);
  const debounced = useDebounce(search);
  const [formApp, setFormApp] = useState(undefined); // undefined=closed, null=new, object=edit
  const [toDelete, setToDelete] = useState(null);
  const del = useDeleteApplication();

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '', ...changes }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  // Push the debounced search into the URL (resets to page 1).
  useEffect(() => { if (debounced.trim() !== urlQ) update({ q: debounced.trim() }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [debounced]);

  const { sortBy, sortOrder } = SORTS[sortKey];
  const query = useApplications({ page, limit: LIMIT, q: urlQ, status, sortBy, sortOrder });
  const items = query.data?.items ?? [];
  const pagination = query.data?.pagination;
  const filtered = !!(urlQ || status);

  async function confirmDelete() {
    try {
      await del.mutateAsync(toDelete.id);
      toast.success('Application deleted');
      setToDelete(null);
      if (items.length === 1 && page > 1) update({ page: String(page - 1) });
    } catch (err) {
      toast.error(err.userMessage);
    }
  }

  const clearFilters = () => { setSearch(''); setParams({}, { replace: true }); };
  const chip = (active) => `shrink-0 rounded-full border px-3 py-1 text-[13px] transition-colors ${active ? 'border-accent/50 bg-accent/15 text-ink' : 'border-line-strong text-muted hover:text-ink'}`;

  return (
    <>
      <PageHeader title="Applications" description="Search, filter and manage every application." actions={<Button icon={Plus} onClick={() => setFormApp(null)}>Add application</Button>} />

      <Card>
        <div className="space-y-3 border-b border-line p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company, role or location" aria-label="Search applications" maxLength={100}
                className="h-9 w-full rounded-lg border border-line-strong bg-canvas pl-9 pr-9 text-sm text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" />
              {search && <button onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-faint hover:text-ink"><X size={15} /></button>}
            </div>
            <select value={sortKey} onChange={(e) => update({ sort: e.target.value === 'updated-desc' ? '' : e.target.value })} aria-label="Sort applications"
              className="h-9 rounded-lg border border-line-strong bg-canvas px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent">
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5" role="group" aria-label="Filter by status">
            <button className={chip(!status)} onClick={() => update({ status: '' })} aria-pressed={!status}>All</button>
            {STATUSES.map((s) => <button key={s} className={chip(status === s)} onClick={() => update({ status: s })} aria-pressed={status === s}>{s}</button>)}
          </div>
        </div>

        {query.isLoading ? (
          <div className="space-y-3 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : query.isError ? (
          <ErrorState message={query.error.userMessage} onRetry={query.refetch} />
        ) : items.length === 0 ? (
          filtered ? (
            <EmptyState icon={SearchX} title="No matching applications" description="Try a different search term or status filter." action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>} />
          ) : (
            <EmptyState icon={Table2} title="No applications yet" description="Add your first application to start tracking your job search." action={<Button icon={Plus} onClick={() => setFormApp(null)}>Add application</Button>} />
          )
        ) : (
          <div className={query.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
            <ApplicationsList items={items} onEdit={setFormApp} onDelete={setToDelete} />
            <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} limit={pagination.limit} onChange={(p) => update({ page: p > 1 ? String(p) : '' })} />
          </div>
        )}
      </Card>

      <ApplicationFormModal open={formApp !== undefined} application={formApp || undefined} onClose={() => setFormApp(undefined)} />
      <ConfirmDialog open={!!toDelete} danger title="Delete application?" confirmLabel="Delete" loading={del.isPending} onCancel={() => setToDelete(null)} onConfirm={confirmDelete}
        message={toDelete ? `This permanently deletes your application for ${toDelete.role} at ${toDelete.company}, including its activity history. This can’t be undone.` : ''} />
    </>
  );
}

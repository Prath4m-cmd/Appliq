import { Columns3, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ApplicationFormModal from '../components/applications/ApplicationFormModal.jsx';
import KanbanBoard from '../components/applications/KanbanBoard.jsx';
import Button from '../components/common/Button.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import { EmptyState, ErrorState, Spinner } from '../components/common/States.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApplications, useUpdateApplication } from '../hooks/useApplications.js';
import { checkTransition } from '../utils/statusRules.js';

const BOARD_LIMIT = 200;

export default function PipelinePage() {
  const toast = useToast();
  const query = useApplications({ page: 1, limit: BOARD_LIMIT, sortBy: 'updatedAt', sortOrder: 'desc' });
  const update = useUpdateApplication();
  const [pending, setPending] = useState(null); // { app, to }
  const [adding, setAdding] = useState(false);

  const all = query.data?.items ?? [];
  const total = query.data?.pagination.total ?? 0;
  const withdrawn = all.filter((a) => a.status === 'Withdrawn').length;
  const board = all.filter((a) => a.status !== 'Withdrawn');

  // Validate first (cheap, immediate feedback), then ask for confirmation before writing.
  function requestMove(app, to) {
    const check = checkTransition(app.status, to);
    if (!check.ok) {
      if (to !== app.status) toast.error(check.reason);
      return;
    }
    setPending({ app, to });
  }

  async function confirmMove() {
    try {
      await update.mutateAsync({ id: pending.app.id, data: { status: pending.to } });
      toast.success(`Moved ${pending.app.company} to ${pending.to}`);
    } catch (err) {
      toast.error(err.userMessage);
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <PageHeader title="Pipeline" description="Drag a card to another column, or use “Move to…”. Every move is saved and logged in the timeline." actions={<Button icon={Plus} onClick={() => setAdding(true)}>Add application</Button>} />

      {query.isLoading ? <Spinner label="Loading pipeline…" />
        : query.isError ? <ErrorState message={query.error.userMessage} onRetry={query.refetch} />
        : total === 0 ? <EmptyState icon={Columns3} title="Your pipeline is empty" description="Add an application and it will show up in the Applied column." action={<Button icon={Plus} onClick={() => setAdding(true)}>Add application</Button>} className="rounded-xl border border-line bg-surface" />
        : (
          <>
            <KanbanBoard applications={board} onRequestMove={requestMove} />
            <div className="mt-3 space-y-1 text-[13px] text-faint">
              {withdrawn > 0 && <p>{withdrawn} withdrawn application{withdrawn > 1 ? 's are' : ' is'} not shown on the board. <Link to="/applications?status=Withdrawn" className="text-accent hover:underline">View withdrawn</Link></p>}
              {total > BOARD_LIMIT && <p>Showing your {BOARD_LIMIT} most recently updated applications. Use the Applications page to see the rest.</p>}
            </div>
          </>
        )}

      <ConfirmDialog
        open={!!pending}
        title="Change application status?"
        confirmLabel={`Move to ${pending?.to ?? ''}`}
        loading={update.isPending}
        onCancel={() => setPending(null)}
        onConfirm={confirmMove}
        message={pending ? `Move ${pending.app.role} at ${pending.app.company} from ${pending.app.status} to ${pending.to}? This will be recorded in its timeline.` : ''}
      />
      <ApplicationFormModal open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

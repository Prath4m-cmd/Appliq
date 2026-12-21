import { ArrowRightLeft, PencilLine, PlusCircle } from 'lucide-react';
import { formatDateTime } from '../../utils/format.js';
import { EmptyState } from '../common/States.jsx';
import { History } from 'lucide-react';

const icons = { created: PlusCircle, status_changed: ArrowRightLeft, updated: PencilLine };

export default function Timeline({ events }) {
  if (!events?.length) return <EmptyState icon={History} title="No activity yet" description="Changes to this application will appear here." />;
  return (
    <ol className="px-5 py-4">
      {events.map((e, i) => {
        const Icon = icons[e.eventType] || PencilLine;
        return (
          <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
            {i < events.length - 1 && <span className="absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-px bg-line" aria-hidden="true" />}
            <div className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border border-line-strong bg-raised text-muted"><Icon size={14} /></div>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm text-ink">{e.description}</p>
              <time dateTime={e.eventDate} className="text-xs text-faint">{formatDateTime(e.eventDate)}</time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

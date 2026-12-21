import { GripVertical, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PIPELINE_STATUSES, STATUS_STYLES } from '../../utils/constants.js';
import { formatAppliedDate } from '../../utils/format.js';
import { allowedStatuses } from '../../utils/statusRules.js';

function Card({ app, onRequestMove, onDragStart, onDragEnd, dragging }) {
  const options = allowedStatuses(app.status).filter((s) => s !== app.status && PIPELINE_STATUSES.includes(s));
  return (
    <li
      draggable
      onDragStart={(e) => { e.dataTransfer.setData('text/plain', app.id); e.dataTransfer.effectAllowed = 'move'; onDragStart(app); }}
      onDragEnd={onDragEnd}
      className={`group rounded-lg border border-line bg-raised p-3 transition-colors hover:border-line-strong ${dragging ? 'opacity-40' : ''}`}
    >
      <div className="flex items-start gap-1.5">
        <GripVertical size={14} className="mt-0.5 hidden shrink-0 cursor-grab text-faint sm:block" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <Link to={`/applications/${app.id}`} className="block truncate text-sm font-medium text-ink hover:text-accent">{app.company}</Link>
          <p className="truncate text-[13px] text-muted">{app.role}</p>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-faint">
            <span className="flex min-w-0 items-center gap-1">{app.location && <><MapPin size={11} className="shrink-0" /><span className="truncate">{app.location}</span></>}</span>
            <span className="shrink-0">{formatAppliedDate(app.appliedDate)}</span>
          </div>
        </div>
      </div>
      <label className="sr-only" htmlFor={`move-${app.id}`}>Move {app.company} to another stage</label>
      <select
        id={`move-${app.id}`}
        value=""
        onChange={(e) => e.target.value && onRequestMove(app, e.target.value)}
        className="mt-2.5 h-7 w-full rounded-md border border-line-strong bg-canvas px-2 text-xs text-muted focus:border-accent focus:outline-none"
      >
        <option value="">Move to…</option>
        {options.map((s) => <option key={s} value={s}>{s}</option>)}
        {app.status !== 'Withdrawn' && app.status !== 'Rejected' && <option value="Withdrawn">Withdrawn</option>}
      </select>
    </li>
  );
}

export default function KanbanBoard({ applications, onRequestMove }) {
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);

  const byStatus = Object.fromEntries(PIPELINE_STATUSES.map((s) => [s, applications.filter((a) => a.status === s)]));

  function drop(e, status) {
    e.preventDefault();
    const app = dragging;
    setOver(null);
    setDragging(null);
    if (app) onRequestMove(app, status);
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      <div className="grid min-w-[1180px] grid-cols-6 gap-3 xl:min-w-0">
        {PIPELINE_STATUSES.map((status) => (
          <section
            key={status}
            aria-label={`${status} column`}
            onDragOver={(e) => { if (dragging) { e.preventDefault(); setOver(status); } }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null); }}
            onDrop={(e) => drop(e, status)}
            className={`flex min-h-[320px] flex-col rounded-xl border bg-surface transition-colors ${over === status ? 'border-accent/60 bg-accent/5' : 'border-line'}`}
          >
            <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
              <h2 className="flex items-center gap-2 text-[13px] font-semibold text-ink"><span className={`size-2 rounded-full ${STATUS_STYLES[status].dot}`} />{status}</h2>
              <span className="rounded-full bg-raised px-2 py-0.5 text-xs tabular-nums text-muted">{byStatus[status].length}</span>
            </header>
            <ul className="flex-1 space-y-2 p-2.5">
              {byStatus[status].map((app) => (
                <Card key={app.id} app={app} dragging={dragging?.id === app.id} onRequestMove={onRequestMove} onDragStart={setDragging} onDragEnd={() => { setDragging(null); setOver(null); }} />
              ))}
              {byStatus[status].length === 0 && <li className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-xs text-faint">No applications</li>}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

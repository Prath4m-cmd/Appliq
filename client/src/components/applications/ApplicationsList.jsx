import { ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge.jsx';
import { formatAppliedDate, formatDate } from '../../utils/format.js';

function Actions({ app, onEdit, onDelete }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <button onClick={() => onEdit(app)} aria-label={`Edit ${app.role} at ${app.company}`} className="rounded-md p-1.5 text-faint hover:bg-raised hover:text-ink"><Pencil size={15} /></button>
      <button onClick={() => onDelete(app)} aria-label={`Delete ${app.role} at ${app.company}`} className="rounded-md p-1.5 text-faint hover:bg-danger/10 hover:text-danger"><Trash2 size={15} /></button>
    </div>
  );
}

export default function ApplicationsList({ items, onEdit, onDelete }) {
  return (
    <>
      {/* Desktop / tablet table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-[13px] text-muted">
              {['Company', 'Role', 'Location', 'Type', 'Applied', 'Status', 'Updated', ''].map((h) => <th key={h || 'actions'} scope="col" className="whitespace-nowrap px-4 py-2.5 font-medium">{h}{!h && <span className="sr-only">Actions</span>}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((a) => (
              <tr key={a.id} className="transition-colors hover:bg-raised/50">
                <td className="max-w-[200px] px-4 py-3"><Link to={`/applications/${a.id}`} className="block truncate font-medium text-ink hover:text-accent">{a.company}</Link></td>
                <td className="max-w-[220px] truncate px-4 py-3 text-ink">{a.role}</td>
                <td className="max-w-[160px] truncate px-4 py-3 text-muted">{a.location || '—'}</td>
                <td className="whitespace-nowrap px-4 py-3 text-muted">{a.employmentType}</td>
                <td className="whitespace-nowrap px-4 py-3 text-muted">{formatAppliedDate(a.appliedDate)}</td>
                <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(a.updatedAt)}</td>
                <td className="px-4 py-3"><Actions app={a} onEdit={onEdit} onDelete={onDelete} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="divide-y divide-line md:hidden">
        {items.map((a) => (
          <li key={a.id} className="space-y-2 px-4 py-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link to={`/applications/${a.id}`} className="block truncate font-medium text-ink">{a.company}</Link>
                <p className="truncate text-[13px] text-muted">{a.role}</p>
              </div>
              <StatusBadge status={a.status} />
            </div>
            <p className="text-xs text-faint">{[a.location, a.employmentType, `Applied ${formatAppliedDate(a.appliedDate)}`].filter(Boolean).join(' · ')}</p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-faint">Updated {formatDate(a.updatedAt)}</span>
              <div className="flex items-center gap-1">
                {a.jobUrl && /^https?:\/\//i.test(a.jobUrl) && <a href={a.jobUrl} target="_blank" rel="noopener noreferrer" aria-label="Open job posting" className="rounded-md p-1.5 text-faint hover:text-ink"><ExternalLink size={15} /></a>}
                <Actions app={a} onEdit={onEdit} onDelete={onDelete} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

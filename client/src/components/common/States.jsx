import { CircleAlert, Loader2 } from 'lucide-react';
import Button from './Button.jsx';

export function Spinner({ label = 'Loading…', className = '' }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-2 py-16 text-sm text-muted ${className}`}>
      <Loader2 size={18} className="animate-spin" /> {label}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong.', onRetry, className = '' }) {
  return (
    <div role="alert" className={`flex flex-col items-center gap-3 px-6 py-14 text-center ${className}`}>
      <CircleAlert size={22} className="text-danger" />
      <p className="max-w-sm text-sm text-muted">{message}</p>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center gap-2 px-6 py-12 text-center ${className}`}>
      {Icon && <div className="mb-1 flex size-10 items-center justify-center rounded-lg border border-line-strong bg-raised text-muted"><Icon size={19} /></div>}
      <h3 className="text-sm font-medium text-ink">{title}</h3>
      {description && <p className="max-w-xs text-[13px] text-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-md bg-raised ${className}`} />;

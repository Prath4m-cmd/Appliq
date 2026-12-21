import { STATUS_STYLES } from '../../utils/constants.js';

export default function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.Withdrawn;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.badge}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}

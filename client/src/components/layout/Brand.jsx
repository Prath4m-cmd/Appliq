import { Target } from 'lucide-react';

export default function Brand({ className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="flex size-8 items-center justify-center rounded-lg bg-accent text-white"><Target size={18} strokeWidth={2.4} /></div>
      <span className="text-[15px] font-semibold tracking-tight text-ink">ApplyTrack</span>
    </div>
  );
}

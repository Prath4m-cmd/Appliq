import Brand from '../components/layout/Brand.jsx';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-4 py-10">
      <Brand className="mb-8" />
      <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-6 shadow-xl shadow-black/30 sm:p-7">
        <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-muted">{subtitle}</p>
        {children}
      </div>
      <p className="mt-5 text-sm text-muted">{footer}</p>
      <p className="mt-8 text-xs text-faint">Your Intelligent Job Search Companion</p>
    </div>
  );
}

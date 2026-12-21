import { forwardRef, useId } from 'react';

const control = 'w-full rounded-lg border bg-canvas px-3 text-sm text-ink placeholder:text-faint transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent disabled:opacity-60';

function Wrapper({ label, error, hint, id, children }) {
  return (
    <div>
      {label && <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-muted">{label}</label>}
      {children}
      {error ? <p id={`${id}-err`} className="mt-1.5 text-xs text-danger">{error}</p> : hint ? <p className="mt-1.5 text-xs text-faint">{hint}</p> : null}
    </div>
  );
}

export const Input = forwardRef(function Input({ label, error, hint, className = '', ...props }, ref) {
  const id = useId();
  return (
    <Wrapper label={label} error={error} hint={hint} id={id}>
      <input ref={ref} id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={`${control} h-9 ${error ? 'border-danger' : 'border-line-strong'} ${className}`} {...props} />
    </Wrapper>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, hint, rows = 4, className = '', ...props }, ref) {
  const id = useId();
  return (
    <Wrapper label={label} error={error} hint={hint} id={id}>
      <textarea ref={ref} id={id} rows={rows} aria-invalid={!!error} className={`${control} resize-y py-2 ${error ? 'border-danger' : 'border-line-strong'} ${className}`} {...props} />
    </Wrapper>
  );
});

export const Select = forwardRef(function Select({ label, error, hint, options, className = '', ...props }, ref) {
  const id = useId();
  return (
    <Wrapper label={label} error={error} hint={hint} id={id}>
      <select ref={ref} id={id} className={`${control} h-9 ${error ? 'border-danger' : 'border-line-strong'} ${className}`} {...props}>
        {options.map((o) => {
          const opt = typeof o === 'string' ? { value: o, label: o } : o;
          return <option key={opt.value} value={opt.value}>{opt.label}</option>;
        })}
      </select>
    </Wrapper>
  );
});

import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';

export const cx = (...c) => c.filter(Boolean).join(' ');

export function Button({ kind = 'plain', className, ...p }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 font-medium whitespace-nowrap transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-40',
        { ink: 'bg-ink text-sheet hover:opacity-90', plain: 'border border-line bg-sheet hover:bg-raised', quiet: 'text-mute hover:bg-raised hover:text-ink', danger: 'text-red hover:bg-red/8' }[kind],
        className,
      )}
      {...p}
    />
  );
}

export const Sheet = ({ as: As = 'section', className, ...p }) => <As className={cx('rounded-3xl bg-sheet shadow-sheet', className)} {...p} />;

export function PageTitle({ title, sub, children }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="font-display text-[34px] leading-[1.1] font-semibold tracking-[-0.02em]">{title}</h1>
        {sub && <p className="mt-1.5 text-base text-mute">{sub}</p>}
      </div>
      <div className="flex max-w-full flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}

export function Field({ label, hint, className, children }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-mute">{hint}</span>}
    </label>
  );
}
const box = 'w-full rounded-xl border border-line bg-sheet px-3.5 transition placeholder:text-faint hover:border-faint focus:border-pen focus:outline-2 focus:-outline-offset-1 focus:outline-pen';
export const Input = ({ className, ...p }) => <input className={cx(box, 'h-11', className)} {...p} />;
export const Textarea = ({ className, ...p }) => <textarea className={cx(box, 'resize-none py-2.5 leading-relaxed', className)} {...p} />;
export const Select = ({ className, ...p }) => <select className={cx(box, 'h-11 pr-8', className)} {...p} />;

export function Tabs({ value, onChange, options, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex max-w-full overflow-x-auto rounded-xl bg-ink/5 p-1 dark:bg-ink/8">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cx('h-8 shrink-0 rounded-lg px-3.5 font-medium whitespace-nowrap transition', value === o.value ? 'bg-sheet shadow-[0_1px_3px_rgb(18_21_28/.14)]' : 'text-mute hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// The browser's own <dialog>: focus stays inside and Escape closes it.
export function Drawer({ title, onClose, children }) {
  const ref = useRef();
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}
      className="drawer m-0 ml-auto h-dvh max-h-none w-[440px] max-w-full bg-transparent p-3 text-ink backdrop:bg-ink/25 dark:backdrop:bg-black/50">
      <div className="flex h-full flex-col rounded-3xl bg-sheet shadow-sheet">
        <header className="flex items-center justify-between px-7 pt-6 pb-4">
          <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
          <button type="button" onClick={() => ref.current.close()} aria-label="Close" className="grid size-9 place-items-center rounded-full text-mute hover:bg-raised hover:text-ink"><X className="size-5" /></button>
        </header>
        <div className="flex-1 overflow-y-auto px-7 pb-7">{children}</div>
      </div>
    </dialog>
  );
}

export function Spark({ data, color = 'var(--ink)', w = 72, h = 26, className }) {
  if (data.length < 2) return <span style={{ width: w }} />;
  const lo = Math.min(...data), range = Math.max(...data) - lo || 1;
  const pts = data.map((v, i) => [4 + (i * (w - 8)) / (data.length - 1), h - 4 - ((v - lo) / range) * (h - 8)]);
  return (
    <svg width={w} height={h} className={cx('shrink-0', className)} aria-hidden="true">
      <polyline points={pts.map((p) => p.join()).join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts.at(-1)[0]} cy={pts.at(-1)[1]} r="3" fill={color} />
    </svg>
  );
}

export const STATUS = {
  present: { label: 'Present', dot: 'bg-ink/20' },
  late: { label: 'Late', dot: 'bg-amber' },
  absent: { label: 'Absent', dot: 'bg-red' },
};
export const Dots = ({ days }) => (
  <span className="flex gap-1" title={`Last ${days.length} days`}>
    {days.map((s, i) => <i key={i} className={cx('size-1.5 rounded-full', STATUS[s]?.dot ?? 'border border-line')} />)}
  </span>
);

// Loading and errors look the same on every page.
export function Load({ query, children }) {
  if (query.isPending) return <div className="grid h-[60vh] place-items-center" role="status" aria-label="Loading"><i className="size-7 animate-spin rounded-full border-[3px] border-line border-t-ink" /></div>;
  if (query.isError) {
    return (
      <div className="grid h-[60vh] place-content-center justify-items-center gap-4 text-center">
        <p className="font-display text-xl font-semibold">{query.error.message}</p>
        <Button onClick={() => query.refetch()}>Try again</Button>
      </div>
    );
  }
  return children(query.data);
}
export const Empty = ({ title, children }) => (
  <div className="grid justify-items-center gap-1.5 px-6 py-16 text-center">
    <p className="font-display text-xl font-semibold">{title}</p>
    <p className="max-w-sm text-mute">{children}</p>
  </div>
);

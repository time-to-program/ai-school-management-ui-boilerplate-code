import { useEffect, useState } from 'react';
import { clock, minutesNow, periodAt, PERIODS, subjectStyle } from '../lib/school.js';
import { cx } from './ui.jsx';

const START = 510, END = 896;
const at = (m) => ((m - START) / (END - START)) * 100;

export function useClock() {
  const [now, setNow] = useState(minutesNow);
  useEffect(() => {
    const t = setInterval(() => setNow(minutesNow()), 10_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

// One row per class (or day), one block per lesson, and a line for right now.
// row.when: 0 = today (the default), -1 = already over, 1 = still to come
export default function DayBoard({ rows, label, onPick, height = 36 }) {
  const now = useClock();
  const live = now >= START && now < END;
  const period = live && periodAt(now);
  const oneDay = rows.every((r) => !r.when); // the line only makes sense when every row is today
  return (
    <div className="relative [--label:116px]">
      <div className="relative ml-(--label) h-8 text-sm text-mute">
        {PERIODS.map((p) => <span key={p.n} className={cx('absolute whitespace-nowrap', period?.n === p.n && 'font-semibold text-ink', live && oneDay && Math.abs(now - p.from) < 34 && 'invisible')} style={{ left: `${at(p.from)}%` }}>{clock(p.from)}</span>)}
        <span className="absolute -translate-x-1/2" style={{ left: `${at(765)}%` }}>Lunch</span>
      </div>
      {live && oneDay && (
        <div className="pointer-events-none absolute inset-y-0 right-0 left-(--label)">
          <div className="absolute inset-y-0" style={{ left: `${at(now)}%` }}>
            <span className="absolute -top-0.5 z-10 -translate-x-1/2 rounded-full bg-ink px-2.5 py-0.5 text-sm font-semibold text-sheet">{clock(now)}</span>
            <i className="absolute top-6 -bottom-2 w-0.5 -translate-x-1/2 rounded-full bg-ink" />
          </div>
        </div>
      )}
      <div className="relative grid gap-[5px]">
        {rows.map((row, r) => {
          const when = row.when ?? 0;
          return (
            <div key={row.id} className="flex items-center" style={{ height }}>
              <div className="w-(--label) shrink-0 pr-4">{label(row)}</div>
              <div className="relative h-full flex-1">
                {PERIODS.map((p, i) => {
                  const lesson = row.lessons.find((l) => l.period === p.n);
                  const over = when < 0 || (when === 0 && now >= p.to);
                  const on = when === 0 && period?.n === p.n;
                  const place = { left: `${at(p.from)}%`, width: `${at(p.to) - at(p.from)}%` };
                  if (!lesson) return <div key={p.n} className="absolute inset-y-0 rounded-xl border border-dashed border-line bg-sheet" style={place} />;
                  const Tag = onPick ? 'button' : 'div';
                  return (
                    <Tag key={p.n} onClick={onPick && (() => onPick(row, lesson))} type={onPick && 'button'} title={`${lesson.title ?? lesson.subject}, ${lesson.room}`}
                      className={cx('subject grow @container absolute inset-y-0 flex flex-col justify-center overflow-hidden rounded-xl px-3 text-left leading-tight', over && 'is-over', on && 'is-live')}
                      style={{ ...place, ...subjectStyle(lesson.color ?? lesson.subject), '--i': r * 2 + i }}>
                      {on && <i className="absolute inset-y-0 left-0 bg-black/18" style={{ width: `${((now - p.from) / (p.to - p.from)) * 100}%` }} />}
                      <span className="relative flex items-baseline gap-2"><b className="truncate font-semibold">{lesson.title ?? lesson.subject}</b><span className="ml-auto hidden truncate text-sm opacity-75 @min-[150px]:block">{lesson.room}</span></span>
                    </Tag>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

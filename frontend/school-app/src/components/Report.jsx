import { Crest } from './Layout.jsx';
import { cx, Spark } from './ui.jsx';
import { letter, shortDay, subjectStyle, SUBJECTS } from '../lib/school.js';

const color = (from) => SUBJECTS[from] ?? 'var(--mute)';

// The report card itself, as a sheet of paper. Teachers, students and the printer all use this one.
export default function Report({ data, comment, writing, active, onActive, children }) {
  const { student, attendance, subjects, average } = data;
  const shown = comment ?? data.comment;
  const row = (from) => ({
    onMouseEnter: () => onActive?.(from), onMouseLeave: () => onActive?.(null),
    className: cx('-mx-3 rounded-xl px-3 transition-colors duration-200', active === from && 'bg-[color-mix(in_oklab,var(--s)_12%,var(--sheet))]'),
  });
  return (
    <article className="report rounded-[10px] bg-sheet px-12 py-11 shadow-sheet max-sm:px-6 max-sm:py-7 print:p-0 print:shadow-none">
      <header className="flex items-start justify-between gap-6 border-b-2 border-ink pb-6">
        <div>
          <p className="text-mute">Report card, {data.term} term</p>
          <h2 className="mt-1 font-display text-[38px] leading-[1.05] font-semibold tracking-[-0.02em]">{student.name}</h2>
          <p className="mt-1.5 text-mute">Class {student.class.name}</p>
        </div>
        <div className="text-right"><span className="inline-block"><Crest size={46} /></span><p className="mt-1.5 font-display font-semibold">Fernhill School</p></div>
      </header>

      <div className="mt-5 grid gap-0.5">
        {subjects.map((s) => (
          <div key={s.subject} {...row(s.subject)} style={subjectStyle(s.subject)}>
            <div className="flex h-12 items-center gap-4">
              <i className="subject-dot ml-0.5 size-2.5 rounded-full" />
              <span className="flex-1 text-base font-medium">{s.subject}</span>
              <Spark data={s.marks} color="var(--s)" w={96} h={30} className="max-sm:hidden" />
              <span className={cx('w-14 text-right', s.change > 0 ? 'text-green' : s.change < 0 ? 'text-red' : 'text-mute')}>{s.change > 0 ? `+${s.change}` : s.change < 0 ? `−${-s.change}` : '0'}</span>
              <span className="w-10 text-right text-mute">{s.average}</span>
              <b className="w-8 text-right font-display text-2xl font-semibold">{s.letter}</b>
            </div>
          </div>
        ))}
        <div className="flex h-12 items-center gap-4 border-t border-line pl-0.5"><i className="size-2.5" /><span className="flex-1 text-base font-semibold">Average</span><span className="w-10 text-right text-mute">{average}</span><b className="w-8 text-right font-display text-2xl font-semibold">{letter(average)}</b></div>
        <div {...row('Attendance')} style={{ '--s': 'var(--mute)' }}><p className="px-0.5 py-2.5 text-mute">In class <b className="font-semibold text-ink">{attendance.present + attendance.late} of {attendance.total}</b> days, late {attendance.late}, absent {attendance.absent}</p></div>
      </div>

      <section className="mt-5 border-t border-line pt-6">
        <h3 className="font-display text-lg font-semibold">From your teacher</h3>
        {children ?? (
          <p className="mt-2.5 min-h-[136px] text-[17px] leading-[1.75]" aria-live={writing ? 'polite' : undefined} aria-busy={writing}>
            {shown.map((c, i) => (
              <span key={i} tabIndex={onActive ? 0 : undefined} onMouseEnter={() => onActive?.(c.from)} onMouseLeave={() => onActive?.(null)} onFocus={() => onActive?.(c.from)} onBlur={() => onActive?.(null)}
                className={cx('sentence rounded-[4px] decoration-2 underline-offset-[5px] transition-colors duration-200', onActive && 'underline', active === c.from && 'bg-[color-mix(in_oklab,var(--s)_14%,var(--sheet))]')}
                style={{ '--s': color(c.from), textDecorationColor: `color-mix(in oklab, ${color(c.from)} 55%, transparent)` }}>{`${c.text.trimEnd()} `}</span>
            ))}
            {writing && <i className="caret" />}
            {!shown.length && !writing && <span className="text-mute">No comment yet.</span>}
          </p>
        )}
      </section>
      <footer className="mt-6 flex min-h-12 items-end justify-between text-mute">
        {data.approvedBy && !writing ? <><span><span className="block font-signature text-[30px] leading-none text-ink">{data.approvedBy}</span><span className="mt-1.5 block text-sm">{data.approvedBy}</span></span><span className="text-sm">{shortDay(data.approvedAt.slice(0, 10))}</span></> : <span className="text-sm">Not signed yet</span>}
      </footer>
    </article>
  );
}

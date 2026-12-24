import { useQuery } from '@tanstack/react-query';
import { Armchair, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import Avatar from '../components/Avatar.jsx';
import { Button, cx, Dots, Empty, Load, PageTitle, Tabs } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { first, isoDay, longDay } from '../lib/school.js';
import { useSave } from '../lib/session.jsx';

const NEXT = { null: 'present', present: 'late', late: 'absent', absent: 'present' };
const DESK = {
  null: 'border-transparent bg-sheet/45 dark:bg-ink/5',
  present: 'border-transparent bg-sheet shadow-sheet dark:bg-[#232835]',
  late: 'border-amber bg-[color-mix(in_oklab,var(--amber)_10%,var(--sheet))]',
  absent: 'border-red bg-[color-mix(in_oklab,var(--red)_7%,var(--sheet))]',
};
const move = (day, step) => {
  const d = new Date(`${day}T12:00:00`);
  do d.setDate(d.getDate() + step); while ([0, 6].includes(d.getDay()));
  return isoDay(d);
};

export default function Attendance() {
  const { classId } = useParams();
  const classes = useQuery({ queryKey: ['classes'], queryFn: () => api.get('/classes') });
  return (
    <Load query={classes}>
      {(list) => {
        if (!list.length) return <Empty title="No classes yet">Classes show up here once you're on the timetable.</Empty>;
        if (!classId) return <Navigate to={`/attendance/${(list.find((c) => c.name === '8B') ?? list[0]).id}`} replace />;
        return <Room key={classId} classId={classId} classes={list} />;
      }}
    </Load>
  );
}

function Room({ classId, classes }) {
  const navigate = useNavigate();
  const [day, setDay] = useState(null); // null = today
  const query = useQuery({ queryKey: ['attendance', classId, day], queryFn: () => api.get(`/attendance/${classId}${day ? `?day=${day}` : ''}`), placeholderData: (old) => old });
  return (
    <Load query={query}>
      {(data) => (
        <>
          <PageTitle title={`Class ${data.class.name}`} sub={`${longDay(data.day)}${data.class.room ? ` in ${data.class.room}` : ''}`}>
            <Tabs label="Class" value={classId} onChange={(id) => navigate(`/attendance/${id}`)} options={classes.map((c) => ({ value: c.id, label: c.name }))} />
            <span className="ml-2 flex">
              <Button aria-label="Day before" className="w-10 rounded-r-none px-0!" onClick={() => setDay(move(data.day, -1))}><ChevronLeft className="size-5" /></Button>
              <Button aria-label="Next day" className="-ml-px w-10 rounded-l-none px-0!" disabled={data.today} onClick={() => setDay(move(data.day, 1))}><ChevronRight className="size-5" /></Button>
            </span>
          </PageTitle>
          <Plan key={`${data.day}-${data.savedAt}`} data={data} classId={classId} />
        </>
      )}
    </Load>
  );
}

function Plan({ data, classId }) {
  const [marks, setMarks] = useState(() => Object.fromEntries(data.students.map((s) => [s.id, s.status])));
  const [seating, setSeating] = useState(false);
  const [held, setHeld] = useState(null);
  const refresh = ['attendance', 'today', 'students'];
  const save = useSave(() => api.put(`/attendance/${classId}`, { day: data.day, marks: Object.entries(marks).map(([student, status]) => ({ student, status })) }), { done: `Attendance saved for ${data.class.name}`, refresh });
  const swap = useSave((input) => api.put(`/classes/${classId}/seats`, input), { refresh: ['attendance'] });

  const seats = Array.from({ length: 24 }, (_, i) => data.students.find((s) => s.seat === i));
  const count = (status) => Object.values(marks).filter((m) => m === status).length;
  const left = data.students.filter((s) => !marks[s.id]).length;
  const changed = data.students.some((s) => marks[s.id] !== s.status);
  const rest = () => setMarks((m) => Object.fromEntries(Object.entries(m).map(([id, v]) => [id, v ?? 'present'])));

  useEffect(() => { if (!seating) setHeld(null); }, [seating]);
  const press = (student, seat) => {
    if (!seating) { if (student) setMarks((m) => ({ ...m, [student.id]: NEXT[m[student.id]] })); return; }
    if (!held) { if (student) setHeld(student.id); return; }
    if (held !== student?.id) swap.mutate({ student: held, seat });
    setHeld(null);
  };

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_296px]">
      <section aria-label="Seating plan" className="rounded-[32px] bg-[color-mix(in_oklab,var(--color-sky)_42%,var(--canvas))] p-7 dark:bg-ink/5">
        <div className="mx-auto mb-8 grid h-9 w-[46%] place-items-center rounded-b-2xl bg-[#21493d] text-sm font-medium text-white/80 -mt-7 dark:bg-[#1c3f35]">{seating ? 'Pick a student, then a seat' : 'Whiteboard'}</div>
        <div className="grid gap-x-3 gap-y-4 max-lg:grid-cols-4 max-sm:grid-cols-3 lg:grid-cols-[1fr_1fr_8px_1fr_1fr_8px_1fr_1fr]">
          {seats.map((s, i) => {
            const status = s ? marks[s.id] : null;
            return (
              <button key={i} type="button" onClick={() => press(s, i)} disabled={!s && !seating} style={{ '--i': (i % 6) + Math.floor(i / 6) * 2, '--col': (i % 6) + 1 + Math.floor((i % 6) / 2) }}
                aria-label={s ? (seating ? `Move ${s.name}` : `${s.name}: ${status ?? 'not marked'}`) : `Empty seat ${i + 1}`}
                className={cx('rise relative flex h-[138px] lg:[grid-column:var(--col)] flex-col items-center justify-center rounded-[22px] border-2 transition duration-200 active:scale-[.96]', s ? DESK[seating ? 'present' : status] : 'border-dashed border-line', held === s?.id && s && 'border-pen! ring-4 ring-pen/15')}>
                {s ? (
                  <>
                    <span className={cx('transition duration-300', !seating && status === 'absent' && 'opacity-30 grayscale', !seating && !status && 'opacity-60')}><Avatar id={s.portrait} size={54} /></span>
                    <b className={cx('mt-2 leading-tight font-semibold', !seating && status === 'absent' && 'text-mute')}>{first(s.name)}</b>
                    <span className="mt-1.5 flex h-4 items-center text-sm leading-none font-semibold">
                      {!seating && status === 'late' ? <span className="text-amber">Late</span> : !seating && status === 'absent' ? <span className="text-red">Absent</span> : <Dots days={s.week} />}
                    </span>
                  </>
                ) : <span className="text-sm text-mute">Empty</span>}
              </button>
            );
          })}
        </div>
      </section>

      <aside className="sticky top-4 paper rounded-[32px] bg-sun p-6 text-poster">
        <p className="font-display text-[56px] leading-none font-semibold tracking-[-0.03em]">{count('present') + count('late')}<span className="text-[26px] tracking-normal text-poster/50"> / {data.students.length}</span></p>
        <p className="mt-1.5">in class</p>
        <div className="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-poster/12">
          {[['present', 'bg-poster'], ['late', 'bg-white'], ['absent', 'bg-red']].map(([s, color]) => <i key={s} className={cx('h-full transition-[width] duration-500', color)} style={{ width: `${(count(s) / data.students.length) * 100}%` }} />)}
        </div>
        <dl className="mt-5 grid gap-2.5">
          {[['Present', count('present'), 'bg-poster'], ['Late', count('late'), 'bg-white'], ['Absent', count('absent'), 'bg-red'], ['Not marked', left, 'border-2 border-dashed border-poster/45']].map(([label, n, dot]) => (
            <div key={label} className="flex items-center gap-2.5"><i className={cx('size-2.5 rounded-full', dot)} /><dt className="flex-1">{label}</dt><dd className="font-semibold">{n}</dd></div>
          ))}
        </dl>
        <div className="mt-6 grid gap-2">
          {left > 0 && <Button onClick={rest} className="w-full">Mark {left === data.students.length ? 'everyone' : `other ${left}`} present</Button>}
          <Button kind="ink" className="h-11 w-full bg-poster! text-white!" disabled={left > 0 || !changed || save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save attendance'}</Button>
          <Button kind="quiet" className="w-full text-poster! hover:bg-white/40!" onClick={() => setSeating(!seating)}><Armchair className="size-[18px]" />{seating ? 'Done moving seats' : 'Change seats'}</Button>
        </div>
        <p className="mt-4 text-sm">{data.savedBy ? `Saved by ${data.savedBy}` : 'Tap a desk to switch between present, late and absent.'}</p>
      </aside>
    </div>
  );
}

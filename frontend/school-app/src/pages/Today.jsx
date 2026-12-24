import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import Avatar from '../components/Avatar.jsx';
import Calendar from '../components/Calendar.jsx';
import { Bars, Bubbles, Gauge } from '../components/charts.jsx';
import DayBoard, { useClock } from '../components/DayBoard.jsx';
import Scene from '../components/Scene.jsx';
import { cx, Load, Sheet } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { clock, first, periodAt, PERIODS, plural, SUBJECTS } from '../lib/school.js';
import { useMe } from '../lib/session.jsx';

const NTH = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];
function moment(now) {
  const p = periodAt(now);
  if (p) return `${NTH[p.n]} period runs until ${clock(p.to)}.`;
  const next = PERIODS.find((q) => q.from > now);
  if (!next) return 'Lessons are over for today.';
  return next.n === 1 ? 'Lessons start at 8:30.' : `${next.n === 5 ? 'Lunch' : 'Break'} until ${clock(next.from)}.`;
}
export const greeting = (now) => (now < 720 ? 'Good morning' : now < 1020 ? 'Good afternoon' : 'Good evening');

export default function Today() {
  const { data: me } = useMe();
  const query = useQuery({ queryKey: ['today'], queryFn: () => api.get('/today') });
  const now = useClock();
  const navigate = useNavigate();
  return (
    <Load query={query}>
      {(d) => {
        const missing = d.classes.filter((c) => !c.registered);
        const known = d.present + d.late + d.absent;
        return (
          <div className="grid gap-4 xl:grid-cols-[repeat(12,minmax(0,1fr))]">
            {/* hero */}
            <section className="relative overflow-hidden rounded-[32px] bg-cobalt p-7 text-white xl:col-span-6">
              <Scene people={[1, 14, 5, 34]} className="w-[54%] max-sm:hidden" />
              <div className="relative flex h-full min-h-[184px] flex-col items-start">
                <h1 className="max-w-[340px] font-display text-[40px] leading-[1.02] font-semibold tracking-[-0.025em]">{greeting(now)}, {first(me.name)}</h1>
                <p className="mt-3 max-w-[270px] text-[16px] leading-snug text-white/85">{moment(now)}</p>
                {missing.length > 0
                  ? <Link to={`/attendance/${missing[0].id}`} className="mt-auto inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 font-semibold text-poster transition hover:bg-sun">{plural(missing.length, 'class', 'classes')} without attendance <ArrowUpRight className="size-[18px]" /></Link>
                  : <p className="mt-auto inline-flex h-11 items-center gap-2 rounded-full bg-white/15 px-5 font-semibold"><Check className="size-[18px]" />Attendance is complete</p>}
              </div>
            </section>

            {/* who is here */}
            <section className="flex flex-col rounded-[32px] bg-sun p-5 px-6 text-poster xl:col-span-3">
              <h2 className="font-display text-xl font-semibold">In school today</h2>
              <div className="mx-auto mt-auto w-full max-w-[216px]"><Gauge present={d.present} late={d.late} absent={d.absent}><b className="block font-display text-[42px] leading-none font-semibold tracking-[-0.03em]">{known ? Math.round(((d.present + d.late) / known) * 100) : 0}%</b></Gauge></div>
              <p className="mt-3 flex justify-between font-medium"><span><b className="font-semibold">{d.present}</b> here</span><span><b className="font-semibold">{d.late}</b> late</span><span className="text-[#a3121b]"><b className="font-semibold">{d.absent}</b> absent</span></p>
            </section>

            {/* everyone */}
            <section className="flex flex-col rounded-[32px] bg-mint p-5 px-6 text-poster xl:col-span-3">
              <div className="flex items-start justify-between"><h2 className="font-display text-xl font-semibold">Students</h2><Link to="/students" aria-label="All students" className="grid size-10 place-items-center rounded-full bg-poster text-white transition hover:rotate-45"><ArrowUpRight className="size-5" /></Link></div>
              <p className="font-display text-[56px] leading-none font-semibold tracking-[-0.035em]">{d.students}</p>
              <p className="mt-1 font-medium">with {plural(d.teachers, 'teacher')} in {plural(d.classes.length, 'class', 'classes')}</p>
              <div className="mt-auto flex pt-3">{d.classes.flatMap((c) => c.faces).slice(0, 9).map((id, i) => <span key={i} className="-ml-2.5 rounded-full border-[3px] border-mint first:ml-0"><Avatar id={id} size={38} className="block" /></span>)}</div>
            </section>

            {/* the day */}
            <Sheet className="overflow-x-auto p-5 pb-4 max-lg:[&>*]:min-w-[640px] xl:col-span-9">
              <DayBoard rows={d.classes} onPick={(row) => navigate(`/attendance/${row.id}`)}
                label={(row) => <Link to={`/attendance/${row.id}`} title={row.registered ? 'Attendance taken' : 'Attendance not taken'} className="flex items-center gap-2.5"><b className="font-display text-lg font-semibold">{row.name}</b><i className={cx('grid size-5 place-items-center rounded-full', row.registered ? 'bg-mint text-poster' : 'bg-red text-white')}>{row.registered ? <Check className="size-3" strokeWidth={3.500} /> : <b className="text-[13px] leading-none font-bold not-italic">!</b>}</i></Link>} />
            </Sheet>
            <Calendar className="xl:col-span-3 xl:row-span-2" upcoming={4} />

            {/* term, subjects, people */}
            <Sheet className="p-5 px-6 xl:col-span-3">
              <h2 className="mb-3 font-display text-xl font-semibold">Students away</h2>
              <Bubbles days={d.attendance} />
            </Sheet>
            <Sheet className="flex flex-col p-5 px-6 xl:col-span-3">
              <h2 className="mb-3 font-display text-xl font-semibold">Averages by subject</h2>
              <div className="mt-auto"><Bars items={d.subjects.map((s) => ({ label: s.subject === 'Geography' ? 'Geo' : s.subject, value: s.average, color: SUBJECTS[s.subject] }))} /></div>
            </Sheet>
            <section className="rounded-[32px] bg-rose p-5 px-6 pb-2 text-poster xl:col-span-3">
              <h2 className="mb-2 font-display text-xl font-semibold">Worth a conversation</h2>
              <ul className="-mx-2.5">
                {d.attention.slice(0, 3).map((s, i) => (
                  <li key={s.id} className="rise" style={{ '--i': i + 8 }}>
                    <Link to={`/students/${s.id}`} className="flex items-center gap-3 rounded-2xl px-2.5 py-1.5 transition hover:bg-white/50">
                      <span className="rounded-full border-[3px] border-white"><Avatar id={s.portrait} size={40} className="block" /></span>
                      <span className="min-w-0 flex-1 leading-tight"><b className="flex items-center justify-between gap-2 font-semibold">{s.name}<span className="text-poster/60">{s.class.name}</span></b><span className="block truncate text-sm text-poster/75">{s.concern.text}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        );
      }}
    </Load>
  );
}

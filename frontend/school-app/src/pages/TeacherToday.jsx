import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import Avatar from '../components/Avatar.jsx';
import Calendar from '../components/Calendar.jsx';
import { Bars } from '../components/charts.jsx';
import DayBoard, { useClock } from '../components/DayBoard.jsx';
import Scene from '../components/Scene.jsx';
import WorkCard from '../components/WorkCard.jsx';
import { cx, Load, Sheet } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { clock, DAYS, first, periodAt, PERIODS, plural, SUBJECTS, weekdayToday } from '../lib/school.js';
import { useMe } from '../lib/session.jsx';

export default function TeacherToday() {
  const { data: me } = useMe();
  const now = useClock();
  const navigate = useNavigate();
  const today = weekdayToday();
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: () => api.get('/classes/lessons') });
  const work = useQuery({ queryKey: ['assignments'], queryFn: () => api.get('/assignments') });
  const about = useQuery({ queryKey: ['today', 'teacher'], queryFn: () => api.get('/today/teacher') });
  return (
    <Load query={lessons}>
      {(list) => {
        const mine = list.filter((l) => l.day === today).sort((a, b) => a.period - b.period);
        const p = periodAt(now);
        const current = p && mine.find((l) => l.period === p.n);
        const next = mine.find((l) => PERIODS[l.period - 1].from > now);
        const focus = current ?? next;
        const groups = [...new Set(list.map((l) => l.class.name))].sort(); // one colour per class, as they all have the same subject
        const tint = (name) => Object.keys(SUBJECTS)[groups.indexOf(name) % 7];
        const rows = DAYS.map((name, i) => ({ id: name, name, when: Math.sign(i + 1 - today), lessons: list.filter((l) => l.day === i + 1).map((l) => ({ ...l, title: l.class.name, color: tint(l.class.name) })) }));
        const classes = about.data?.classes ?? [];
        const faces = classes.find((c) => c.name === (focus?.class.name ?? groups[0]))?.faces ?? [];
        const waiting = (work.data ?? []).map((a) => ({ ...a, left: Math.max(0, a.handedIn - a.marked) })).filter((a) => a.left);
        const open = (work.data ?? []).filter((a) => !a.overdue).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4);
        return (
          <div className="grid gap-4 [&>*]:min-w-0 max-xl:items-start xl:grid-cols-[2fr_1fr]">
            <div className="grid grid-rows-[auto_auto_1fr] gap-4 [&>*]:min-w-0 max-lg:grid-rows-none lg:grid-cols-[1.7fr_1fr]">
              <section className="relative overflow-hidden rounded-[32px] bg-forest p-7 text-white">
                {faces.length > 0 && <Scene people={faces.slice(2, 6)} className="w-[62%] max-sm:hidden" />}
                <div className="relative flex min-h-[184px] flex-col items-start">
                  <h1 className="max-w-[250px] font-display text-[40px] leading-[1.02] font-semibold tracking-[-0.025em]">{current ? `You're with ${current.class.name}` : next ? `${next.class.name} is next` : `All done, ${first(me.name)}`}</h1>
                  <p className="mt-3 max-w-[210px] text-[16px] leading-snug text-white/85">{current ? `${me.subject} in ${current.room} until ${clock(p.to)}` : next ? `${me.subject} in ${next.room} at ${clock(PERIODS[next.period - 1].from)}` : `${plural(mine.length, 'lesson')} taught today`}</p>
                  {focus && <Link to={`/attendance/${focus.class._id}`} className="mt-auto inline-flex h-11 items-center gap-2 rounded-full bg-sun px-5 font-semibold text-poster transition hover:bg-white">Take attendance <ArrowRight className="size-[18px]" /></Link>}
                </div>
              </section>

              <section className="relative flex flex-col overflow-hidden rounded-[32px] bg-sun p-6 text-poster">
                <h2 className="font-display text-xl font-semibold">Waiting to be marked</h2>
                <p className="mt-1 font-display text-[64px] leading-none font-semibold tracking-[-0.035em]">{waiting.reduce((n, a) => n + a.left, 0)}</p>
                <Papers />
                {waiting[0] && <Link to={`/assignments/${waiting.at(-1).id}`} className="mt-auto inline-flex h-11 items-center gap-2 self-start rounded-full bg-poster px-5 font-semibold text-white transition hover:bg-cobalt">Start with {waiting.at(-1).class.name} <ArrowUpRight className="size-[18px]" /></Link>}
              </section>

              <Sheet className="overflow-x-auto p-5 pb-4 max-lg:[&>*]:min-w-[620px] lg:col-span-2">
                <DayBoard rows={rows} onPick={(row, l) => navigate(`/attendance/${l.class._id}`)} label={(r) => <span className={cx('font-display text-lg', r.when === 0 ? '-ml-3 rounded-full bg-ink px-3 py-0.5 font-semibold text-sheet' : 'text-mute')}>{r.name}</span>} />
              </Sheet>

              <Sheet className="flex flex-col p-5 px-6 lg:col-span-2">
                <h2 className="mb-3 font-display text-xl font-semibold">Handed in so far</h2>
                {open.length ? (
                  <ul className="grid flex-1 grid-cols-2 gap-3 md:grid-cols-4">
                    {open.map((a, i) => <li key={a.id} className="min-w-0"><WorkCard a={a} color={tint(a.class.name)} i={i + 6} /></li>)}
                  </ul>
                ) : <p className="text-mute">Nothing is open right now. <Link to="/assignments" className="font-semibold text-ink underline underline-offset-4">Set an assignment</Link></p>}
              </Sheet>
            </div>

            <div className="grid gap-4 [&>*]:min-w-0 md:max-xl:grid-cols-2 xl:grid-rows-[auto_auto_1fr]">
              <Sheet className="p-5 px-6">
                <h2 className="mb-3 font-display text-xl font-semibold">{me.subject} averages</h2>
                <Bars height={176} items={classes.filter((c) => c.average != null).map((c) => ({ label: c.name, value: c.average, color: SUBJECTS[tint(c.name)] }))} />
              </Sheet>
              <section className="rounded-[32px] bg-rose p-5 px-6 pb-3 text-poster">
                <h2 className="mb-1.5 font-display text-xl font-semibold">Worth a conversation</h2>
                <ul className="-mx-2.5">
                  {(about.data?.attention ?? []).slice(0, 3).map((s, i) => (
                    <li key={s.id} className="rise" style={{ '--i': i + 6 }}>
                      <Link to={`/students/${s.id}`} className="flex items-center gap-3 rounded-2xl px-2.5 py-1.5 transition hover:bg-white/50">
                        <span className="rounded-full border-[3px] border-white"><Avatar id={s.portrait} size={40} className="block" /></span>
                        <span className="min-w-0 flex-1 leading-tight"><b className="flex items-center justify-between gap-2 font-semibold">{s.name}<span className="text-poster/60">{s.class.name}</span></b><span className="block truncate text-sm text-poster/75">{s.concern.text}</span></span>
                      </Link>
                    </li>
                  ))}
                  {about.data?.attention.length === 0 && <li className="px-2.5 pb-3">Everyone is doing fine.</li>}
                </ul>
              </section>
              <Calendar upcoming={0} />
            </div>
          </div>
        );
      }}
    </Load>
  );
}

const Papers = () => (
  <svg viewBox="0 0 150 170" className="pointer-events-none absolute -right-5 -bottom-7 w-[150px]" aria-hidden="true">
    <rect x="42" y="26" width="92" height="124" rx="10" fill="#ff7a59" transform="rotate(14 88 88)" />
    <rect x="34" y="28" width="92" height="124" rx="10" fill="#8ce0bf" transform="rotate(4 80 90)" />
    <g transform="rotate(-7 72 92)"><rect x="26" y="32" width="92" height="124" rx="10" fill="#fff" /><path d="M40 78h62M40 94h62M40 110h44" stroke="#c9d1de" strokeWidth="5" strokeLinecap="round" /><path d="M41 53l7 8 14-16" fill="none" stroke="#2b50f0" strokeWidth="5.500" strokeLinecap="round" strokeLinejoin="round" /></g>
  </svg>
);

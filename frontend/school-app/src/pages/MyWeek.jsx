import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import Calendar from '../components/Calendar.jsx';
import { Petals, Ring } from '../components/charts.jsx';
import { useClock } from '../components/DayBoard.jsx';
import Scene from '../components/Scene.jsx';
import { cx, Load, Sheet } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { clock, DAYS, due, first, letter, longDay, periodAt, PERIODS, plural, SUBJECTS, subjectStyle, weekdayToday } from '../lib/school.js';
import { useMe } from '../lib/session.jsx';

const DOT = { present: 'bg-poster', late: 'bg-white', absent: 'bg-red' };

export default function MyWeek() {
  const { data: me } = useMe();
  const now = useClock();
  const today = weekdayToday();
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: () => api.get('/classes/lessons') });
  const work = useQuery({ queryKey: ['assignments'], queryFn: () => api.get('/assignments') });
  const mine = useQuery({ queryKey: ['student', me.id], queryFn: () => api.get(`/students/${me.id}`) });
  return (
    <Load query={lessons}>
      {(list) => {
        const p = periodAt(now);
        const current = p && list.find((l) => l.day === today && l.period === p.n);
        const next = list.filter((l) => l.day === today).sort((a, b) => a.period - b.period).find((l) => PERIODS[l.period - 1].from > now);
        const all = work.data ?? [];
        const open = all.filter((a) => !a.mine?.handedInAt && a.mine?.score == null && !a.overdue).sort((a, b) => a.due.localeCompare(b.due));
        const marked = all.filter((a) => a.mine?.score != null).slice(0, 3);
        const here = mine.data?.attendance;
        return (
          <div className="grid gap-4 [&>*]:min-w-0 max-xl:items-start xl:grid-cols-[2fr_1fr]">
            <div className="grid gap-4 [&>*]:min-w-0 lg:grid-cols-[1.7fr_1fr]">
              <section className="relative overflow-hidden rounded-[32px] bg-sun p-7 text-poster">
                <Scene people={[me.portrait]} disc="#2b50f0" className="w-[62%] max-sm:hidden" />
                <div className="relative flex min-h-[184px] flex-col items-start">
                  <h1 className="font-display text-[46px] leading-none font-semibold tracking-[-0.03em]">Hi {first(me.name)}</h1>
                  <p className="mt-3 max-w-[210px] text-[16px] leading-snug">{current ? `${current.subject} until ${clock(p.to)}` : next ? `Next is ${next.subject} at ${clock(PERIODS[next.period - 1].from)}` : 'No more lessons today'}</p>
                  {current && next && <p className="mt-auto rounded-full bg-poster px-5 py-2.5 font-semibold text-white">Then {next.subject}, {next.room}</p>}
                </div>
              </section>

              <section className="flex flex-col rounded-[32px] bg-mint p-6 text-poster">
                <h2 className="font-display text-xl font-semibold">Attendance</h2>
                {here && (
                  <>
                    <div className="my-auto flex items-center gap-4 py-3">
                      <Ring value={here.total ? (here.present + here.late) / here.total : 0} size={98} stroke={13}><b className="font-display text-[24px] font-semibold">{here.total ? Math.round(((here.present + here.late) / here.total) * 100) : 0}%</b></Ring>
                      <p className="leading-snug font-medium">{here.absent ? `${plural(here.absent, 'day')} away` : 'Never away'}<br />{here.late ? `${plural(here.late, 'time')} late` : 'Never late'}</p>
                    </div>
                    <div className="flex gap-[5px]" aria-hidden="true">{here.days.slice(-20).map((d) => <i key={d.day} title={`${longDay(d.day)}: ${d.status}`} className={cx('h-5 flex-1 rounded-full', DOT[d.status])} />)}</div>
                  </>
                )}
              </section>

              <Sheet className="overflow-x-auto p-5 py-4 lg:col-span-2">
                <div className="grid min-w-[560px] grid-cols-[52px_repeat(5,minmax(0,1fr))] gap-[5px]">
                  <span />
                  {DAYS.map((d, i) => <span key={d} className={cx('mb-1 justify-self-start font-display text-lg', i + 1 === today ? 'rounded-full bg-ink px-3 font-semibold text-sheet' : 'px-3 text-mute')}>{d}</span>)}
                  {PERIODS.map((q) => (
                    <div key={q.n} className="contents">
                      <span className={cx('self-center text-sm text-mute', [3, 5].includes(q.n) && 'mt-2')}>{clock(q.from)}</span>
                      {DAYS.map((d, i) => {
                        const l = list.find((x) => x.day === i + 1 && x.period === q.n);
                        const gap = [3, 5].includes(q.n) && 'mt-2'; // break and lunch
                        if (!l) return <span key={d} className={cx('h-[33px] rounded-xl border border-dashed border-line', gap)} />;
                        const over = i + 1 < today || (i + 1 === today && now >= q.to);
                        return (
                          <div key={d} className={cx('subject rise flex h-[33px] items-center justify-between gap-2 rounded-xl px-3', over && 'is-over', l === current && 'is-live', gap)} style={{ ...subjectStyle(l.subject), '--i': i * 2 + q.n }}>
                            <b className="truncate font-semibold">{l.subject}</b><span className="shrink-0 text-sm opacity-75 max-lg:hidden">{l.room}</span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </Sheet>

              <div className="grid gap-4 [&>*]:min-w-0 md:grid-cols-2 lg:col-span-2">
                <section className="rounded-[32px] bg-cobalt p-4 px-6 text-white">
                  <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-xl font-semibold">To hand in</h2><Link to="/assignments" aria-label="All assignments" className="grid size-9 place-items-center rounded-full bg-white text-poster transition hover:rotate-45"><ArrowUpRight className="size-[18px]" /></Link></div>
                  <ul className="-mx-2.5">
                    {open.slice(0, 3).map((a, i) => (
                      <li key={a.id} className="rise" style={{ '--i': i + 8 }}><Link to="/assignments" className="flex items-center gap-3 rounded-2xl px-2.5 py-1 transition hover:bg-white/15">
                        <b className="grid size-9 shrink-0 place-items-center rounded-xl bg-white font-display text-lg font-semibold" style={{ color: SUBJECTS[a.subject] }}>{a.subject[0]}</b>
                        <span className="min-w-0 leading-tight"><b className="block truncate font-semibold">{a.title}</b><span className="text-sm text-white/80">{due(a.due)}</span></span>
                      </Link></li>
                    ))}
                    {work.data && !open.length && <li className="px-2.5">Nothing. Enjoy the evening.</li>}
                  </ul>
                </section>
                <Sheet className="flex flex-col rounded-[32px] p-4 px-6 pb-5">
                  <h2 className="mt-1 mb-3 font-display text-xl font-semibold">Latest marks</h2>
                  <ul className="grid flex-1 grid-cols-3 gap-2.5">
                    {marked.map((a, i) => (
                      <li key={a.id} className="rise flex flex-col justify-between rounded-2xl p-3 text-white" style={{ background: SUBJECTS[a.subject], '--i': i + 9 }}>
                        <span className="flex items-baseline justify-between"><b className="font-display text-[34px] leading-none font-semibold">{letter(Math.round((a.mine.score / a.outOf) * 100))}</b><span className="text-sm">{a.mine.score}/{a.outOf}</span></span>
                        <span className="mt-3 truncate font-semibold" title={a.title}>{a.subject}</span>
                      </li>
                    ))}
                  </ul>
                </Sheet>
              </div>
            </div>

            <div className="grid gap-4 [&>*]:min-w-0 md:max-xl:grid-cols-2 xl:grid-rows-[auto_1fr]">
              <Sheet className="p-5 px-6">
                <h2 className="font-display text-xl font-semibold">Your subjects</h2>
                {mine.data?.subjects.length > 0 && (
                  <div className="grid grid-cols-[1.35fr_1fr] items-center gap-4">
                    <Petals subjects={mine.data.subjects} average={mine.data.average} />
                    <ul className="grid gap-2">{mine.data.subjects.map((s) => <li key={s.subject} className="flex items-center gap-2.5" style={subjectStyle(s.subject)}><i className="subject-dot size-2.5 rounded-full" /><span className="flex-1">{s.subject}</span><b className="font-semibold">{s.average}</b></li>)}</ul>
                  </div>
                )}
              </Sheet>
              <Calendar upcoming={4} />
            </div>
          </div>
        );
      }}
    </Load>
  );
}

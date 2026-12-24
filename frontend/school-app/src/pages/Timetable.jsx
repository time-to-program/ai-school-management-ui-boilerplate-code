import { useQuery } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Button, cx, Drawer, Empty, Field, Input, Load, PageTitle, Select, Sheet, Tabs } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { clock, DAYS, first, PERIODS, plural, subjectStyle } from '../lib/school.js';
import { useSave } from '../lib/session.jsx';

export default function Timetable() {
  const [picked, setPicked] = useState(null);
  const [slot, setSlot] = useState(null);
  const [adding, setAdding] = useState(false);
  const classes = useQuery({ queryKey: ['classes'], queryFn: () => api.get('/classes') });
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: () => api.get('/classes/lessons') });
  const remove = useSave((id) => api.delete(`/classes/lessons/${id}`), { done: 'Lesson removed', refresh: ['lessons', 'today', 'teachers'] });
  return (
    <Load query={classes}>
      {(list) => {
        const group = list.find((c) => c.id === picked) ?? list.at(-1);
        return (
          <>
            <PageTitle title="Timetable" sub={group && `Class ${group.name}, ${plural(group.students, 'student')}${group.homeroom ? `, homeroom with ${group.homeroom.name}` : ''}`}>
              {group && <Tabs label="Class" value={group.id} onChange={setPicked} options={list.map((c) => ({ value: c.id, label: c.name }))} />}
              <Button onClick={() => setAdding(true)}><Plus className="size-[18px]" />Add class</Button>
            </PageTitle>
            {!group ? <Sheet><Empty title="No classes yet">Add a class to start its timetable.</Empty></Sheet> : (
              <Sheet className="p-6">
                <Load query={lessons}>
                  {(all) => (
                    <div key={group.id} className="grid grid-cols-[92px_repeat(5,minmax(0,1fr))] gap-2">
                      <span />{DAYS.map((d) => <span key={d} className="pb-1 pl-1 font-display text-lg font-semibold">{d}</span>)}
                      {PERIODS.map((p) => (
                        <div key={p.n} className="contents">
                          <span className="pt-3 leading-tight"><b className="block font-semibold">Period {p.n}</b><span className="text-sm text-mute">{clock(p.from)}</span></span>
                          {DAYS.map((d, i) => {
                            const l = all.find((x) => x.class?._id === group.id && x.day === i + 1 && x.period === p.n);
                            if (!l) return <button key={d} type="button" onClick={() => setSlot({ day: i + 1, period: p.n })} aria-label={`Add a lesson on ${d}, period ${p.n}`} className="grid h-[88px] place-items-center rounded-2xl border-2 border-dashed border-line text-faint transition hover:border-pen hover:text-pen"><Plus className="size-5" /></button>;
                            return (
                              <div key={d} className="subject rise group relative flex h-[88px] flex-col justify-center rounded-2xl px-4 leading-tight" style={{ ...subjectStyle(l.subject), '--i': i * 2 + p.n }}>
                                <b className="truncate text-base font-semibold">{l.subject}</b><span className="mt-1 truncate opacity-75">{l.teacher?.name}</span><span className="truncate text-sm opacity-75">{l.room}</span>
                                <button type="button" aria-label={`Remove ${l.subject} on ${d}, period ${p.n}`} onClick={() => remove.mutate(l.id)} className="absolute top-2 right-2 grid size-7 place-items-center rounded-full opacity-0 transition group-hover:opacity-100 hover:bg-sheet focus-visible:opacity-100"><X className="size-4" /></button>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  )}
                </Load>
              </Sheet>
            )}
            {slot && <LessonForm group={group} slot={slot} lessons={lessons.data} onClose={() => setSlot(null)} />}
            {adding && <ClassForm onClose={() => setAdding(false)} onDone={setPicked} />}
          </>
        );
      }}
    </Load>
  );
}

function LessonForm({ group, slot, lessons, onClose }) {
  const teachers = useQuery({ queryKey: ['teachers'], queryFn: () => api.get('/teachers') });
  const busy = new Map(lessons.filter((l) => l.day === slot.day && l.period === slot.period).map((l) => [l.teacher?._id, l.class?.name]));
  const save = useSave((form) => {
    const f = Object.fromEntries(new FormData(form));
    const teacher = teachers.data.find((t) => t.id === f.teacher);
    return api.post('/classes/lessons', { ...slot, class: group.id, teacher: f.teacher, subject: teacher.subject, room: f.room });
  }, { done: 'Lesson added', refresh: ['lessons', 'today', 'teachers'], onSuccess: onClose });
  const p = PERIODS[slot.period - 1];
  return (
    <Drawer title={`${group.name}, ${DAYS[slot.day - 1]}`} onClose={onClose}>
      <p className="mb-6 text-mute">Period {slot.period}, {clock(p.from)} to {clock(p.to)}</p>
      <Load query={teachers}>
        {(list) => (
          <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); save.mutate(e.currentTarget); }}>
            <fieldset><legend className="mb-1.5 font-medium">Teacher</legend>
              <div className="grid gap-1.5">
                {list.map((t) => (
                  <label key={t.id} className={cx('flex h-12 items-center gap-3 rounded-xl border border-line px-3.5 transition has-checked:border-pen has-checked:shadow-[inset_0_0_0_1px_var(--pen)]', busy.has(t.id) ? 'opacity-45' : 'cursor-pointer hover:bg-raised')} style={subjectStyle(t.subject)}>
                    <input type="radio" name="teacher" value={t.id} required disabled={busy.has(t.id)} className="sr-only" /><i className="subject-dot size-2.5 rounded-full" /><b className="font-semibold">{t.subject}</b><span className="ml-auto text-mute">{busy.has(t.id) ? `${first(t.name)} is with ${busy.get(t.id)}` : t.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Room"><Input name="room" required maxLength={30} defaultValue={group.room} /></Field>
            <Button type="submit" kind="ink" className="h-11" disabled={save.isPending}>Add lesson</Button>
          </form>
        )}
      </Load>
    </Drawer>
  );
}

function ClassForm({ onClose, onDone }) {
  const teachers = useQuery({ queryKey: ['teachers'], queryFn: () => api.get('/teachers') });
  const save = useSave((form) => { const f = Object.fromEntries(new FormData(form)); return api.post('/classes', { ...f, homeroom: f.homeroom || null }); }, { done: 'Class added', refresh: ['classes', 'today'], onSuccess: (d) => { onDone(d.id); onClose(); } });
  return (
    <Drawer title="Add a class" onClose={onClose}>
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); save.mutate(e.currentTarget); }}>
        <Field label="Name"><Input name="name" required maxLength={20} placeholder="9A" /></Field>
        <Field label="Room"><Input name="room" maxLength={30} placeholder="Room 12" /></Field>
        <Field label="Homeroom teacher"><Select name="homeroom"><option value="">Choose later</option>{teachers.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
        <Button type="submit" kind="ink" className="h-11" disabled={save.isPending}>Add class</Button>
      </form>
    </Drawer>
  );
}

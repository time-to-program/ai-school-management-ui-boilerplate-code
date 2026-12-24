import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api.js';
import { due, isoDay } from '../lib/school.js';
import { useMe, useSave } from '../lib/session.jsx';
import { Button, cx, Drawer, Field, Input, Select, Sheet } from './ui.jsx';

const KIND = { event: 'bg-pen', exam: 'bg-red', holiday: 'bg-[#0a9b72]' };

export default function Calendar({ className, upcoming = 3 }) {
  const { data: me } = useMe();
  const { data: events = [] } = useQuery({ queryKey: ['events'], queryFn: () => api.get('/events') });
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1, 12); });
  const [adding, setAdding] = useState(null);
  const remove = useSave((id) => api.delete(`/events/${id}`), { done: 'Event removed', refresh: ['events'] });
  const go = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1, 12));
  const today = isoDay();
  const offset = (month.getDay() + 6) % 7;
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + length) / 7) * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - offset + 1, 12));
  const next = events.filter((e) => e.day >= today).slice(0, upcoming);
  return (
    <Sheet className={cx('flex flex-col p-5', className)}>
      <header className="mb-2.5 flex items-center">
        <h2 className="flex-1 font-display text-xl font-semibold">{month.toLocaleDateString('en-US', { month: 'long' })} <span className="font-normal text-mute">{month.getFullYear()}</span></h2>
        {[[-1, ChevronLeft, 'Month before'], [1, ChevronRight, 'Next month']].map(([n, Icon, label]) => <button key={n} type="button" aria-label={label} onClick={() => go(n)} className="grid size-8 place-items-center rounded-full text-mute transition hover:bg-raised hover:text-ink"><Icon className="size-[18px]" /></button>)}
        {me.role === 'admin' && <button type="button" aria-label="Add an event" onClick={() => setAdding(today)} className="ml-1 grid size-8 place-items-center rounded-full bg-ink text-sheet transition hover:opacity-85"><Plus className="size-[18px]" /></button>}
      </header>
      <div className="grid grid-cols-7 text-center">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="pb-1 text-sm text-faint">{d}</span>)}
        {cells.map((d) => {
          const day = isoDay(d), mine = events.filter((e) => e.day === day), out = d.getMonth() !== month.getMonth(), rest = [0, 6].includes(d.getDay());
          return (
            <span key={day} title={mine.map((e) => e.title).join(', ') || undefined} className={cx('relative mx-auto grid size-[33px] place-items-center rounded-xl font-medium', out ? 'text-faint/50' : rest ? 'text-faint' : '', day === today && 'bg-sun font-semibold text-poster!')}>
              {d.getDate()}
              {mine.length > 0 && !out && <i className={cx('absolute bottom-[3px] h-1 w-3 rounded-full', KIND[mine[0].kind], day === today && 'bg-poster!')} />}
            </span>
          );
        })}
      </div>
      {upcoming > 0 && <ul className="mt-auto grid gap-2 border-t border-line pt-3.5">
        {next.map((e) => (
          <li key={e.id} className="group flex items-center gap-3">
            <i className={cx('h-9 w-1 rounded-full', KIND[e.kind])} />
            <span className="min-w-0 flex-1 leading-tight"><b className="block truncate font-semibold">{e.title}</b><span className="text-sm text-mute">{due(e.day).replace(/^Due /, '').replace(/^./, (c) => c.toUpperCase())}{e.time && `, ${e.time}`}</span></span>
            {me.role === 'admin' && <button type="button" aria-label={`Remove ${e.title}`} onClick={() => remove.mutate(e.id)} className="grid size-7 place-items-center rounded-full text-mute opacity-0 transition group-hover:opacity-100 hover:bg-raised focus-visible:opacity-100"><X className="size-4" /></button>}
          </li>
        ))}
        {!next.length && <li className="text-mute">Nothing planned yet.</li>}
      </ul>}
      {adding && <NewEvent day={adding} onClose={() => setAdding(null)} />}
    </Sheet>
  );
}

function NewEvent({ day, onClose }) {
  const save = useSave((form) => api.post('/events', Object.fromEntries(new FormData(form))), { done: 'Event added', refresh: ['events'], onSuccess: onClose });
  return (
    <Drawer title="Add an event" onClose={onClose}>
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); save.mutate(e.currentTarget); }}>
        <Field label="What is it?"><Input name="title" required minLength={2} maxLength={80} placeholder="Sports day" /></Field>
        <div className="grid grid-cols-2 gap-4"><Field label="Day"><Input name="day" type="date" required defaultValue={day} /></Field><Field label="Time"><Input name="time" maxLength={20} placeholder="9:00 AM" /></Field></div>
        <Field label="Kind"><Select name="kind"><option value="event">Event</option><option value="exam">Exam</option><option value="holiday">No school</option></Select></Field>
        <Button type="submit" kind="ink" className="h-11" disabled={save.isPending}>Add event</Button>
      </form>
    </Drawer>
  );
}

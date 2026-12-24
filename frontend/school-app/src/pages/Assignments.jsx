import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import WorkCard from '../components/WorkCard.jsx';
import { Button, cx, Drawer, Empty, Field, Input, Load, PageTitle, Select, Sheet, Textarea } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { due, isoDay, SUBJECTS } from '../lib/school.js';
import { useSave } from '../lib/session.jsx';

// one colour per class
const tint = (list, a) => Object.keys(SUBJECTS)[[...new Set(list.map((x) => x.class.name))].sort().indexOf(a.class.name) % 7];

export default function Assignments() {
  const [open, setOpen] = useState(false);
  const query = useQuery({ queryKey: ['assignments'], queryFn: () => api.get('/assignments') });
  return (
    <>
      <PageTitle title="Assignments" sub="Set work, collect it and give marks"><Button kind="ink" onClick={() => setOpen(true)}><Plus className="size-[18px]" />New assignment</Button></PageTitle>
      <Load query={query}>
        {(list) => (list.length ? [['Open now', list.filter((a) => !a.overdue).reverse()], ['Finished', list.filter((a) => a.overdue)]].map(([title, items]) => items.length > 0 && (
          <section key={title} className="mb-8">
            <h2 className="mb-3 font-display text-xl font-semibold">{title}</h2>
            {title === 'Open now' ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{items.map((a, i) => <li key={a.id} className="h-[176px] min-w-0"><WorkCard a={a} color={tint(list, a)} i={i} /></li>)}</ul> : <Sheet className="p-2">
              {items.map((a) => (
                <Link key={a.id} to={`/assignments/${a.id}`} className="flex items-center gap-5 rounded-2xl px-4 py-3 transition hover:bg-raised">
                  <b className="w-10 font-display text-xl font-semibold">{a.class.name}</b>
                  <span className="min-w-0 flex-1 leading-snug"><b className="block truncate text-base font-semibold">{a.title}</b><span className="text-mute">{due(a.due)}, out of {a.outOf}</span></span>
                  <span className="w-40 text-mute">{a.handedIn} of {a.students} handed in</span>
                  <span className={cx('w-36 text-right font-medium', a.marked >= a.handedIn ? 'text-mute' : 'text-pen')}>{a.marked >= a.handedIn && a.marked > 0 ? 'All marked' : a.handedIn > a.marked ? `${a.handedIn - a.marked} to mark` : 'Nothing to mark'}</span>
                </Link>
              ))}
            </Sheet>}
          </section>
        )) : <Sheet><Empty title="No assignments yet">Set your first one and your class will see it right away.</Empty></Sheet>)}
      </Load>
      {open && <NewAssignment onClose={() => setOpen(false)} />}
    </>
  );
}

function NewAssignment({ onClose }) {
  const classes = useQuery({ queryKey: ['classes'], queryFn: () => api.get('/classes') });
  const save = useSave((form) => { const f = Object.fromEntries(new FormData(form)); return api.post('/assignments', { ...f, outOf: Number(f.outOf) }); }, { done: 'Assignment set', refresh: ['assignments'], onSuccess: onClose });
  const week = new Date(Date.now() + 7 * 86400000);
  return (
    <Drawer title="New assignment" onClose={onClose}>
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); save.mutate(e.currentTarget); }}>
        <Field label="Class"><Select name="class">{classes.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Title"><Input name="title" required minLength={2} maxLength={120} placeholder="Graphs worksheet" /></Field>
        <Field label="What should they do?"><Textarea name="details" rows={5} maxLength={2000} /></Field>
        <div className="grid grid-cols-2 gap-4"><Field label="Due"><Input name="due" type="date" required min={isoDay()} defaultValue={isoDay(week)} /></Field><Field label="Out of"><Input name="outOf" type="number" required min={1} max={100} defaultValue={100} /></Field></div>
        <Button type="submit" kind="ink" className="h-11" disabled={save.isPending}>Set assignment</Button>
      </form>
    </Drawer>
  );
}

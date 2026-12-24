import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, cx, Drawer, Empty, Load, PageTitle, Sheet, Tabs, Textarea } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { due, letter, lowerFirst, shortDay, subjectStyle } from '../lib/school.js';
import { useSave } from '../lib/session.jsx';

const state = (a) => (a.mine?.score != null ? 'marked' : a.mine?.handedInAt ? 'in' : 'todo');

export default function MyWork() {
  const [tab, setTab] = useState('todo');
  const [open, setOpen] = useState(null);
  const query = useQuery({ queryKey: ['assignments'], queryFn: () => api.get('/assignments') });
  const count = (s) => query.data?.filter((a) => state(a) === s).length ?? 0;
  return (
    <div className="mx-auto max-w-[900px]">
      <PageTitle title="Assignments" sub={query.data && (count('todo') ? `${count('todo')} left to hand in` : 'You are all caught up')}><Tabs label="Show" value={tab} onChange={setTab} options={[{ value: 'todo', label: 'To do' }, { value: 'in', label: 'Handed in' }, { value: 'marked', label: 'Marked' }]} /></PageTitle>
      <Load query={query}>
        {(list) => {
          const items = list.filter((a) => state(a) === tab);
          if (tab === 'todo') items.reverse();
          if (!items.length) return <Sheet><Empty title="Nothing here">{tab === 'todo' ? 'You have handed in everything.' : 'Your work shows up here later.'}</Empty></Sheet>;
          return (
            <div className="grid gap-3">
              {items.map((a, i) => {
                const pct = a.mine?.score == null ? null : Math.round((a.mine.score / a.outOf) * 100);
                return (
                  <Sheet as="article" key={a.id} className="rise flex items-center gap-5 p-5 max-sm:flex-wrap max-sm:gap-3" style={{ ...subjectStyle(a.subject), '--i': i }}>
                    <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-(--s) font-display text-2xl font-semibold text-white">{pct == null ? a.subject[0] : letter(pct)}</span>
                    <div className="min-w-0 flex-1 leading-snug"><h2 className="truncate text-lg font-semibold">{a.title}</h2><p className={cx(tab === 'todo' && a.overdue ? 'text-red' : 'text-mute')}>{a.subject}, {tab === 'in' ? `handed in ${shortDay(a.mine.handedInAt.slice(0, 10))}` : lowerFirst(due(a.due))}</p>{a.mine?.feedback && <p className="mt-1">{a.mine.feedback}</p>}</div>
                    {pct != null ? <p className="text-lg text-mute"><b className="font-semibold text-ink">{a.mine.score}</b> / {a.outOf}</p> : <Button kind={tab === 'todo' ? 'ink' : 'plain'} onClick={() => setOpen(a)}>{tab === 'todo' ? 'Hand in' : 'Change answer'}</Button>}
                  </Sheet>
                );
              })}
            </div>
          );
        }}
      </Load>
      {open && <HandIn a={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function HandIn({ a, onClose }) {
  const save = useSave((form) => api.post(`/assignments/${a.id}/hand-in`, Object.fromEntries(new FormData(form))), { done: `${a.title} is handed in`, refresh: ['assignments'], onSuccess: onClose });
  return (
    <Drawer title={a.title} onClose={onClose}>
      <p className="mb-5 text-mute">{a.subject}, {lowerFirst(due(a.due))}</p>
      {a.details && <p className="mb-6 leading-relaxed">{a.details}</p>}
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.mutate(e.currentTarget); }}>
        <Textarea name="answer" aria-label="Your answer" required rows={12} maxLength={5000} defaultValue={a.mine?.answer} placeholder="Write your answer" />
        <Button type="submit" kind="ink" className="h-11" disabled={save.isPending}>Hand in</Button>
      </form>
    </Drawer>
  );
}

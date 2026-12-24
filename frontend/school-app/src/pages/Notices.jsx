import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import Avatar from '../components/Avatar.jsx';
import { Button, cx, Drawer, Empty, Field, Input, Load, PageTitle, Select, Sheet, Textarea } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { shortDay } from '../lib/school.js';
import { useMe, useSave } from '../lib/session.jsx';

const useNotices = () => useQuery({ queryKey: ['notices'], queryFn: () => api.get('/notices') });
const audience = (n) => (n.audience === 'class' ? `Class ${n.class?.name}` : n.audience === 'teachers' ? 'Teachers' : 'Everyone');

export function NoticeList({ limit }) {
  return (
    <Load query={useNotices()}>
      {(list) => (list.length ? <ul className="grid gap-4">{list.slice(0, limit).map((n) => <li key={n.id} className="leading-snug"><b className="font-semibold">{n.title}</b><p className="mt-0.5 line-clamp-2 text-mute">{n.body}</p></li>)}</ul> : <p className="text-mute">No notices right now.</p>)}
    </Load>
  );
}

const PAPER = { everyone: 'bg-sun', teachers: 'bg-sky', class: 'bg-mint' };

export default function Notices() {
  const { data: me } = useMe();
  const query = useNotices();
  const [open, setOpen] = useState(false);
  const remove = useSave((id) => api.delete(`/notices/${id}`), { done: 'Notice deleted', refresh: ['notices'] });
  return (
    <div>
      <PageTitle title="Notices" sub="News from the school and your classes">{me.role !== 'student' && <Button kind="ink" onClick={() => setOpen(true)}><Plus className="size-[18px]" />Write a notice</Button>}</PageTitle>
      <Load query={query}>
        {(list) => (list.length ? (
          <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.map((n, i) => (
              <article key={n.id} className={cx('rise flex min-h-[290px] flex-col rounded-[32px] p-7 text-poster', PAPER[n.audience])} style={{ '--i': i }}>
                <div className="flex items-start justify-between"><span className="rounded-full bg-poster px-3.5 py-1 font-semibold text-white">{audience(n)}</span>
                  {(n.mine || me.role === 'admin') && <button type="button" aria-label={`Delete ${n.title}`} className="-mt-1 -mr-2 grid size-9 place-items-center rounded-full transition hover:bg-white/50" onClick={() => window.confirm(`Delete "${n.title}"?`) && remove.mutate(n.id)}><Trash2 className="size-[18px]" /></button>}</div>
                <h2 className="mt-5 font-display text-[28px] leading-[1.1] font-semibold tracking-[-0.02em]">{n.title}</h2>
                <p className="mt-2.5 text-base leading-relaxed whitespace-pre-line">{n.body}</p>
                <p className="mt-auto flex items-center gap-3 pt-6"><span className="rounded-full border-[3px] border-white"><Avatar id={n.author?.portrait ?? 0} size={40} className="block" /></span><span className="leading-tight"><b className="block font-semibold">{n.author?.name ?? 'Former staff'}</b><span className="text-sm">{shortDay(n.at.slice(0, 10))}</span></span></p>
              </article>
            ))}
          </div>
        ) : <Sheet><Empty title="No notices yet">When the school shares news, you'll find it here.</Empty></Sheet>)}
      </Load>
      {open && <NewNotice me={me} onClose={() => setOpen(false)} />}
    </div>
  );
}

function NewNotice({ me, onClose }) {
  const classes = useQuery({ queryKey: ['classes'], queryFn: () => api.get('/classes') });
  const save = useSave((e) => {
    const { to, ...rest } = Object.fromEntries(new FormData(e));
    return api.post('/notices', { ...rest, ...(['everyone', 'teachers'].includes(to) ? { audience: to } : { audience: 'class', class: to }) });
  }, { done: 'Notice published', refresh: ['notices'], onSuccess: onClose });
  return (
    <Drawer title="Write a notice" onClose={onClose}>
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); save.mutate(e.currentTarget); }}>
        <Field label="Who is it for?"><Select name="to">{me.role === 'admin' && <><option value="everyone">Everyone</option><option value="teachers">Teachers</option></>}{classes.data?.map((c) => <option key={c.id} value={c.id}>Class {c.name}</option>)}</Select></Field>
        <Field label="Title"><Input name="title" required maxLength={120} /></Field>
        <Field label="Message"><Textarea name="body" required rows={6} maxLength={2000} /></Field>
        <Button type="submit" kind="ink" className="h-11" disabled={save.isPending}>Publish notice</Button>
      </form>
    </Drawer>
  );
}

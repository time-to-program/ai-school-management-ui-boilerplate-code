import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import Avatar from '../components/Avatar.jsx';
import { Button, cx, Input, Load, PageTitle, Sheet } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { due, letter, lowerFirst } from '../lib/school.js';
import { useSave } from '../lib/session.jsx';

export default function Marks() {
  const { id } = useParams();
  const query = useQuery({ queryKey: ['marks', id], queryFn: () => api.get(`/assignments/${id}/marks`) });
  return <Load query={query}>{(a) => <MarkSheet key={query.dataUpdatedAt} a={a} />}</Load>;
}

function MarkSheet({ a }) {
  const navigate = useNavigate();
  const [scores, setScores] = useState({});
  const [open, setOpen] = useState(null);
  const value = (s) => scores[s.id] ?? (s.score == null ? '' : String(s.score));
  const wrong = (v) => v !== '' && !(Number(v) >= 0 && Number(v) <= a.outOf);
  const changes = a.students.filter((s) => scores[s.id] !== undefined && value(s) !== (s.score == null ? '' : String(s.score)));
  const save = useSave(() => api.put(`/assignments/${a.id}/marks`, { marks: changes.map((s) => ({ student: s.id, score: value(s) === '' ? null : Number(value(s)), feedback: s.feedback })) }), { done: 'Marks saved', refresh: ['marks', 'assignments', 'students', 'student', 'report'] });
  const remove = useSave(() => api.delete(`/assignments/${a.id}`), { done: 'Assignment deleted', refresh: ['assignments'], onSuccess: () => navigate('/assignments') });
  const done = a.students.map(value).filter((v) => v !== '' && !wrong(v)).map((v) => (Number(v) / a.outOf) * 100);
  const average = done.length ? Math.round(done.reduce((x, y) => x + y, 0) / done.length) : null;
  const next = (e) => { // Enter jumps to the next student, like a spreadsheet
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const all = [...document.querySelectorAll('[data-score]')];
    all[all.indexOf(e.currentTarget) + 1]?.focus();
  };
  return (
    <>
      <Link to="/assignments" className="mb-4 inline-flex items-center gap-1.5 font-medium text-mute hover:text-ink"><ArrowLeft className="size-4" />Assignments</Link>
      <PageTitle title={a.title} sub={`Class ${a.class.name}, ${lowerFirst(due(a.due))}, out of ${a.outOf}`}>
        <Button kind="danger" onClick={() => window.confirm(`Delete "${a.title}" and its marks?`) && remove.mutate()}><Trash2 className="size-[18px]" />Delete</Button>
        <Button kind="ink" disabled={!changes.length || changes.some((s) => wrong(value(s))) || save.isPending} onClick={() => save.mutate()}>{changes.length ? `Save ${changes.length} ${changes.length === 1 ? 'mark' : 'marks'}` : 'Save marks'}</Button>
      </PageTitle>
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_296px]">
        <Sheet className="p-2">
          {a.students.map((s) => {
            const v = value(s), bad = wrong(v), pct = v === '' || bad ? null : Math.round((Number(v) / a.outOf) * 100);
            return (
              <div key={s.id} className="rounded-2xl transition-colors focus-within:bg-raised hover:bg-raised">
                <div className="flex items-center gap-4 px-4 py-2">
                  <Avatar id={s.portrait} size={38} /><b className="w-44 truncate font-semibold">{s.name}</b>
                  <span className="flex-1 text-mute">{s.answer ? <button type="button" className="font-medium text-pen" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)}>{open === s.id ? 'Hide answer' : 'Read answer'}</button> : s.handedInAt ? 'Handed in on paper' : 'Not handed in'}</span>
                  <i className="h-1.5 w-32 overflow-hidden rounded-full bg-ink/8"><i className={cx('block h-full rounded-full transition-[width] duration-500', pct < 60 ? 'bg-red' : 'bg-ink')} style={{ width: `${pct ?? 0}%` }} /></i>
                  <b className="w-6 text-center font-display text-xl font-semibold">{pct == null ? '' : letter(pct)}</b>
                  <Input data-score inputMode="numeric" aria-label={`Mark for ${s.name}`} aria-invalid={bad} value={v} onKeyDown={next} onFocus={(e) => e.target.select()} onChange={(e) => setScores({ ...scores, [s.id]: e.target.value.replace(/[^\d.]/g, '') })} className={cx('h-10! w-20! text-center font-semibold', bad && 'border-red! text-red')} />
                </div>
                {open === s.id && <p className="mr-4 ml-[74px] pb-4 leading-relaxed whitespace-pre-line">{s.answer}</p>}
              </div>
            );
          })}
        </Sheet>
        <Sheet as="aside" className="sticky top-8 p-6">
          <p className="font-display text-[56px] leading-none font-semibold tracking-[-0.03em]">{average ?? '–'}{average != null && <span className="text-[26px] text-faint">%</span>}</p>
          <p className="mt-1.5 text-mute">class average</p>
          <div className="mt-6 grid gap-2">
            {['A', 'B', 'C', 'D', 'F'].map((g) => { const n = done.filter((p) => letter(Math.round(p)) === g).length; return <div key={g} className="flex items-center gap-3"><b className="w-4 font-display text-lg font-semibold">{g}</b><i className="h-6 flex-1"><i className={cx('block h-full rounded-lg transition-[width] duration-500', g === 'F' || g === 'D' ? 'bg-red/70' : 'bg-ink/75')} style={{ width: `${(n / a.students.length) * 100}%` }} /></i><span className="w-5 text-right text-mute">{n}</span></div>; })}
          </div>
          <p className="mt-6 border-t border-line pt-4 text-mute">{done.length} of {a.students.length} marked. Press Enter to move down the list.</p>
        </Sheet>
      </div>
    </>
  );
}

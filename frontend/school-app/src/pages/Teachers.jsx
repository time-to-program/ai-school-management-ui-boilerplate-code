import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import Avatar from '../components/Avatar.jsx';
import { Button, Drawer, Field, Input, Load, PageTitle, Select } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { plural, subjectStyle, SUBJECTS } from '../lib/school.js';
import { useSave } from '../lib/session.jsx';

export default function Teachers() {
  const [open, setOpen] = useState(null);
  const query = useQuery({ queryKey: ['teachers'], queryFn: () => api.get('/teachers') });
  return (
    <>
      <PageTitle title="Teachers" sub={query.data && plural(query.data.length, 'teacher')}><Button kind="ink" onClick={() => setOpen({})}><Plus className="size-[18px]" />Add teacher</Button></PageTitle>
      <Load query={query}>
        {(list) => (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-4">
            {list.map((t, i) => (
              <button type="button" key={t.id} onClick={() => setOpen(t)} className="group rise relative h-[262px] overflow-hidden rounded-[32px] bg-(--s) p-6 text-left text-white transition duration-300 hover:-translate-y-1" style={{ ...subjectStyle(t.subject), '--i': i }}>
                <i className="absolute -right-10 -bottom-16 size-[230px] rounded-full bg-white/25 transition duration-500 group-hover:scale-110" />
                <span className="absolute -right-3 -bottom-10 transition duration-500 group-hover:-translate-y-1.5"><Avatar id={t.portrait} bare size={190} className="block" /></span>
                <span className="relative flex h-full max-w-[62%] flex-col">
                  <span className="font-medium text-white/85">{t.subject}</span>
                  <h2 className="mt-1 font-display text-[28px] leading-[1.05] font-semibold tracking-[-0.02em]">{t.name}</h2>
                  <span className="mt-auto leading-snug text-white/90">{t.homeroom && <b className="block font-semibold">Homeroom {t.homeroom}</b>}{plural(t.lessons, 'lesson')} a week</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </Load>
      {open && <TeacherForm teacher={open.id ? open : null} onClose={() => setOpen(null)} />}
    </>
  );
}

function TeacherForm({ teacher, onClose }) {
  const [created, setCreated] = useState(null);
  const refresh = ['teachers', 'lessons', 'today', 'classes'];
  const save = useSave((form) => { const body = Object.fromEntries(new FormData(form)); return teacher ? api.put(`/teachers/${teacher.id}`, body) : api.post('/teachers', body); }, { done: teacher ? 'Changes saved' : 'Teacher added', refresh, onSuccess: (d) => (teacher ? onClose() : setCreated(d)) });
  const remove = useSave(() => api.delete(`/teachers/${teacher.id}`), { done: 'Teacher removed', refresh, onSuccess: onClose });
  if (created) return <Drawer title="Teacher added" onClose={onClose}><p className="text-mute">Give them this password. It's shown only once.</p><p className="mt-4 rounded-2xl bg-raised px-5 py-4 text-lg font-semibold select-all">{created.password}</p><Button kind="ink" className="mt-5 h-11 w-full" onClick={onClose}>Done</Button></Drawer>;
  return (
    <Drawer title={teacher ? 'Edit teacher' : 'Add a teacher'} onClose={onClose}>
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); save.mutate(e.currentTarget); }}>
        <Field label="Full name"><Input name="name" required minLength={2} maxLength={80} defaultValue={teacher?.name} /></Field>
        <Field label="School email"><Input name="email" type="email" required defaultValue={teacher?.email} placeholder="name@fernhill.test" /></Field>
        <Field label="Subject"><Select name="subject" defaultValue={teacher?.subject}>{Object.keys(SUBJECTS).map((s) => <option key={s}>{s}</option>)}</Select></Field>
        <Button type="submit" kind="ink" className="h-11" disabled={save.isPending}>{teacher ? 'Save changes' : 'Add teacher'}</Button>
        {teacher && <Button kind="danger" onClick={() => window.confirm(`Remove ${teacher.name}?`) && remove.mutate()}>Remove teacher</Button>}
      </form>
    </Drawer>
  );
}

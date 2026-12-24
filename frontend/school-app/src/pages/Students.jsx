import { useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import Avatar from '../components/Avatar.jsx';
import { Button, Dots, Drawer, Empty, Field, Input, Load, PageTitle, Select, Sheet, Tabs } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { letter, plural } from '../lib/school.js';
import { useMe, useSave } from '../lib/session.jsx';

export default function Students() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const [group, setGroup] = useState('all');
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const students = useQuery({ queryKey: ['students'], queryFn: () => api.get('/students') });
  const classes = useQuery({ queryKey: ['classes'], queryFn: () => api.get('/classes') });
  const shown = useMemo(() => students.data?.filter((s) => (group === 'all' || s.class?._id === group) && s.name.toLowerCase().includes(text.trim().toLowerCase())) ?? [], [students.data, group, text]);
  const days = (s) => s.attendance.days.map((d) => d.status);
  return (
    <>
      <PageTitle title={me.role === 'admin' ? 'Students' : 'My students'} sub={students.data && plural(shown.length, 'student')}>
        <Tabs label="Class" value={group} onChange={setGroup} options={[{ value: 'all', label: 'All' }, ...(classes.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} />
        <span className="relative ml-1"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-faint" /><Input type="search" aria-label="Filter by name" placeholder="Filter by name" value={text} onChange={(e) => setText(e.target.value)} className="h-10! w-48 pl-9" /></span>
        {me.role === 'admin' && <Button kind="ink" onClick={() => setOpen(true)}><Plus className="size-[18px]" />Add student</Button>}
      </PageTitle>
      <Load query={students}>
        {() => (
          <Sheet className="overflow-x-auto p-2">
            {shown.length ? (
              <table className="w-full min-w-[820px] text-left">
                <thead className="text-sm text-mute"><tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:font-medium"><th>Name</th><th>Class</th><th>Last 10 days</th><th className="text-right">Average</th><th>To talk about</th></tr></thead>
                <tbody>
                  {shown.slice(0, 200).map((s) => (
                    <tr key={s.id} onClick={() => navigate(`/students/${s.id}`)} className="group cursor-pointer [&>td]:px-4 [&>td]:py-2 [&>td]:transition-colors hover:[&>td]:bg-raised [&>td:first-child]:rounded-l-2xl [&>td:last-child]:rounded-r-2xl">
                      <td><a href={`/students/${s.id}`} onClick={(e) => e.preventDefault()} className="flex items-center gap-3 font-semibold"><Avatar id={s.portrait} size={38} />{s.name}</a></td>
                      <td className="font-display text-lg text-mute">{s.class?.name}</td>
                      <td><Dots days={days(s)} /></td>
                      <td className="text-right"><b className="font-display text-lg font-semibold">{letter(s.average)}</b> <span className="inline-block w-7 text-mute">{s.average ?? ''}</span></td>
                      <td>{s.concerns[0] && <span className="rounded-full bg-rose px-3 py-1 font-medium text-poster">{s.concerns[0].text}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <Empty title="Nobody found">Try another name or class.</Empty>}
          </Sheet>
        )}
      </Load>
      {open && <StudentForm classes={classes.data ?? []} onClose={() => setOpen(false)} />}
    </>
  );
}

export function StudentForm({ student, classes, onClose }) {
  const [created, setCreated] = useState(null);
  const save = useSave((form) => {
    const f = Object.fromEntries(new FormData(form));
    const body = { name: f.name, email: f.email, class: f.class, guardian: { name: f.guardian, phone: f.phone } };
    return student ? api.put(`/students/${student.id}`, body) : api.post('/students', body);
  }, { done: student ? 'Changes saved' : 'Student added', refresh: ['students', 'student', 'classes', 'today', 'attendance'], onSuccess: (data) => (student ? onClose() : setCreated(data)) });
  if (created) {
    return (
      <Drawer title="Student added" onClose={onClose}>
        <p className="text-mute">Give them this password. It's shown only once.</p>
        <p className="mt-4 rounded-2xl bg-raised px-5 py-4 text-lg font-semibold select-all">{created.password}</p>
        <Button kind="ink" className="mt-5 h-11 w-full" onClick={onClose}>Done</Button>
      </Drawer>
    );
  }
  return (
    <Drawer title={student ? 'Edit student' : 'Add a student'} onClose={onClose}>
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); save.mutate(e.currentTarget); }}>
        <Field label="Full name"><Input name="name" required minLength={2} maxLength={80} defaultValue={student?.name} /></Field>
        <Field label="School email"><Input name="email" type="email" required defaultValue={student?.email} placeholder="name@fernhill.test" /></Field>
        <Field label="Class" hint="They get the first free seat."><Select name="class" defaultValue={student?.class?._id}>{classes.map((c) => <option key={c.id} value={c.id} disabled={c.students >= 24 && c.id !== student?.class?._id}>{c.name} ({c.students} of 24)</option>)}</Select></Field>
        <Field label="Parent or guardian"><Input name="guardian" maxLength={80} defaultValue={student?.guardian?.name} /></Field>
        <Field label="Their phone"><Input name="phone" type="tel" maxLength={30} defaultValue={student?.guardian?.phone} placeholder="+1 512 555 0100" /></Field>
        <Button type="submit" kind="ink" className="h-11" disabled={save.isPending}>{student ? 'Save changes' : 'Add student'}</Button>
      </form>
    </Drawer>
  );
}

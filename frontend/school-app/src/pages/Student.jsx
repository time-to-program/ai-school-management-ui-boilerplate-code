import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, FileText, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import Avatar from '../components/Avatar.jsx';
import { Button, cx, Load, Sheet } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { first, letter, longDay, subjectStyle } from '../lib/school.js';
import { useMe, useSave } from '../lib/session.jsx';
import { StudentForm } from './Students.jsx';

const CELL = { present: 'bg-ink/12', late: 'bg-amber', absent: 'bg-red' };

export default function Student() {
  const { id } = useParams();
  const { data: me } = useMe();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const query = useQuery({ queryKey: ['student', id], queryFn: () => api.get(`/students/${id}`) });
  const classes = useQuery({ queryKey: ['classes'], queryFn: () => api.get('/classes') });
  const remove = useSave(() => api.delete(`/students/${id}`), { done: 'Student removed', refresh: ['students', 'classes', 'today'], onSuccess: () => navigate('/students') });
  return (
    <Load query={query}>
      {(s) => {
        const { days, present, late, absent, total } = s.attendance;
        return (
          <>
            <Link to="/students" className="mb-4 inline-flex items-center gap-1.5 font-medium text-mute hover:text-ink"><ArrowLeft className="size-4" />Students</Link>
            <header className="paper relative mb-4 overflow-hidden rounded-[32px] bg-sky p-7 text-poster">
              <i className="absolute -bottom-24 left-6 size-[230px] rounded-full bg-sun max-md:hidden" />
              <span className="rise absolute -bottom-9 left-10 max-md:hidden"><Avatar id={s.portrait} bare size={186} className="block" /></span>
              <div className="relative flex min-h-[132px] flex-wrap items-start gap-3 md:pl-[250px]">
                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-[42px] leading-tight font-semibold tracking-[-0.025em]">{s.name}</h1>
                  <p className="mt-0.5 text-base">Class {s.class?.name}, {s.email}</p>
                  {s.guardian?.name && <p className="text-base">{s.guardian.name}, {s.guardian.phone}</p>}
                  {s.concerns.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{s.concerns.map((c) => <li key={c.kind} className="rounded-full bg-rose px-3.5 py-1 font-semibold">{c.text}</li>)}</ul>}
                </div>
                {me.role === 'admin' && <><Button kind="danger" onClick={() => window.confirm(`Remove ${s.name}? Their marks and attendance are deleted too.`) && remove.mutate()}><Trash2 className="size-[18px]" />Remove</Button><Button onClick={() => setEditing(true)}><Pencil className="size-4" />Edit</Button></>}
                <Button kind="ink" className="bg-poster! text-white!" onClick={() => navigate(`/reports/${s.class._id}/${s.id}`)}><FileText className="size-[18px]" />Report card</Button>
              </div>
            </header>
            <div className="grid items-start gap-4 lg:grid-cols-[1.25fr_1fr]">
              <Sheet className="p-6">
                <h2 className="mb-5 font-display text-xl font-semibold">Marks this term</h2>
                {s.subjects.length ? <Marks subjects={s.subjects} /> : <p className="text-mute">Nothing has been marked yet.</p>}
              </Sheet>
              <Sheet className="p-6">
                <h2 className="font-display text-xl font-semibold">Attendance</h2>
                <p className="mt-1 mb-5 text-mute">{first(s.name)} was in class {present + late} of {total} days, late {late} and absent {absent}.</p>
                <div className="grid grid-flow-col grid-rows-5 gap-1.5">
                  {days.map((d, i) => <i key={d.day} title={`${longDay(d.day)}: ${d.status}`} className={cx('rise block h-7 rounded-[7px]', CELL[d.status])} style={{ '--i': Math.floor(i / 5) }} />)}
                </div>
                <div className="mt-4 flex gap-5 text-sm text-mute">{[['In class', 'present'], ['Late', 'late'], ['Absent', 'absent']].map(([label, k]) => <span key={k} className="flex items-center gap-2"><i className={cx('size-3 rounded-[4px]', CELL[k])} />{label}</span>)}</div>
              </Sheet>
            </div>
            {editing && <StudentForm student={s} classes={classes.data ?? []} onClose={() => setEditing(false)} />}
          </>
        );
      }}
    </Load>
  );
}

// Every subject from its first mark to its latest one, on the same 40–100 scale so they can be compared.
function Marks({ subjects }) {
  const x = (v) => `${Math.max(0, Math.min(100, ((v - 40) / 60) * 100))}%`;
  return (
    <div>
      <div className="relative mb-2 ml-28 mr-16 h-5 text-sm text-mute">{[40, 60, 80, 100].map((v) => <span key={v} className="absolute -translate-x-1/2" style={{ left: x(v) }}>{v}</span>)}</div>
      {subjects.map((s) => {
        const from = s.marks[0], to = s.marks.at(-1);
        return (
          <div key={s.subject} className="flex h-[52px] items-center" style={subjectStyle(s.subject)}>
            <span className="w-28 font-medium">{s.subject}</span>
            <div className="relative h-full flex-1">
              {[40, 60, 80, 100].map((v) => <i key={v} className="absolute inset-y-0 w-px bg-line" style={{ left: x(v) }} />)}
              <i className="subject-dot absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full opacity-35" style={{ left: x(Math.min(from, to)), width: `calc(${x(Math.max(from, to))} - ${x(Math.min(from, to))})` }} />
              <i className="absolute top-1/2 size-3 -translate-1/2 rounded-full border-2 border-(--s) bg-sheet" style={{ left: x(from) }} title={`First: ${from}`} />
              <i className="subject-dot absolute top-1/2 size-4 -translate-1/2 rounded-full" style={{ left: x(to) }} title={`Latest: ${to}`} />
            </div>
            <span className="w-16 text-right"><b className="font-display text-xl font-semibold">{letter(s.average)}</b> <span className="text-mute">{s.average}</span></span>
          </div>
        );
      })}
      <p className="mt-3 flex gap-6 text-sm text-mute"><span className="flex items-center gap-2"><i className="size-3 rounded-full border-2 border-faint" />First mark</span><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-faint" />Latest mark</span></p>
    </div>
  );
}

import { useQuery } from '@tanstack/react-query';
import { Bell, BookOpenCheck, CalendarDays, ClipboardCheck, FileText, GraduationCap, House, LogOut, Megaphone, Moon, Search, Sun, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { api } from '../lib/api.js';
import { clock } from '../lib/school.js';
import { useMe } from '../lib/session.jsx';
import Avatar from './Avatar.jsx';
import { useClock } from './DayBoard.jsx';
import { cx } from './ui.jsx';

const NAV = {
  admin: [['/', 'Today', House], ['/students', 'Students', GraduationCap], ['/teachers', 'Teachers', Users], ['/timetable', 'Timetable', CalendarDays], ['/attendance', 'Attendance', ClipboardCheck], ['/reports', 'Reports', FileText], ['/notices', 'Notices', Megaphone]],
  teacher: [['/', 'Today', House], ['/attendance', 'Attendance', ClipboardCheck], ['/assignments', 'Assignments', BookOpenCheck], ['/reports', 'Reports', FileText], ['/students', 'Students', GraduationCap], ['/notices', 'Notices', Megaphone]],
  student: [['/', 'My week', House], ['/assignments', 'Assignments', BookOpenCheck], ['/report', 'Report card', FileText], ['/notices', 'Notices', Megaphone]],
};

export const Crest = ({ size = 34, fill = 'var(--ink)', line = 'var(--sheet)' }) => (
  <svg viewBox="0 0 34 34" width={size} height={size} aria-hidden="true">
    <path d="M17 1.500 31 5.500v12.500c0 7.500-6 12-14 14.500C9 30 3 25.500 3 18V5.500z" fill={fill} />
    <path d="M17 26V11.500M17 15c-1-3.200-3.800-4.800-7.500-4.800 0 3.700 3 5.800 7.500 5.800zM17 20.500c1-3.200 3.800-4.800 7.500-4.800 0 3.700-3 5.800-7.500 5.800z" stroke={line} strokeWidth="1.800" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function ThemeButton({ className }) {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const flip = () => {
    const next = !dark;
    const apply = () => document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
    setDark(next);
    if (document.startViewTransition) document.startViewTransition(apply); else apply();
  };
  return <button type="button" onClick={flip} aria-label={dark ? 'Use light theme' : 'Use dark theme'} className={cx('grid size-10 place-items-center rounded-full text-mute transition hover:bg-ink/6 hover:text-ink', className)}>{dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}</button>;
}

export default function Layout() {
  const { data: me } = useMe();
  const leave = async () => {
    await api.post('/auth/logout');
    window.location.assign('/'); // a full page load, so nothing from this account stays in memory
  };
  return (
    <div className="flex min-h-dvh max-md:flex-col print:block">
      <aside className="sticky top-0 z-30 shrink-0 p-3 md:h-dvh md:pr-0 max-md:p-2 print:hidden">
        <nav aria-label="Main" className="flex h-full w-[92px] flex-col items-center gap-1 rounded-[28px] bg-rail py-5 text-white max-md:w-full max-md:flex-row max-md:overflow-x-auto max-md:rounded-3xl max-md:px-3 max-md:py-2">
          <span className="mb-4 rounded-2xl max-md:mr-2 max-md:mb-0"><Crest size={42} fill="var(--color-sun)" line="var(--color-poster)" /></span>
          {NAV[me.role].map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} className="group flex w-full shrink-0 flex-col items-center gap-1 py-1 text-[12.500px] font-medium max-md:w-auto max-md:px-2">
              {({ isActive }) => (
                <>
                  <span className={cx('grid h-9 w-14 place-items-center rounded-[14px] transition duration-300', isActive ? 'bg-sun text-poster' : 'text-white/60 group-hover:bg-white/10 group-hover:text-white')}><Icon className="size-5" strokeWidth={2} /></span>
                  <span className={cx('whitespace-nowrap', isActive ? 'text-white' : 'text-white/60')}>{label}</span>
                </>
              )}
            </NavLink>
          ))}
          <button type="button" onClick={leave} aria-label="Sign out" className="mt-auto grid h-9 w-14 shrink-0 place-items-center rounded-[14px] text-white/60 transition hover:bg-white/10 hover:text-white max-md:mt-0 max-md:ml-auto"><LogOut className="size-5" /></button>
        </nav>
      </aside>
      <div className="min-w-0 flex-1 px-5 pb-6 max-md:px-3 print:p-0">
        <div className="mx-auto max-w-[1480px]">
          <TopBar me={me} />
          <main><Outlet /></main>
        </div>
      </div>
    </div>
  );
}

function TopBar({ me }) {
  const now = useClock();
  const { data: notices = [] } = useQuery({ queryKey: ['notices'], queryFn: () => api.get('/notices') });
  return (
    <header className="flex h-[74px] items-center gap-3 print:hidden">
      <p className="mr-auto font-display text-lg font-semibold tracking-tight whitespace-nowrap">Fernhill School<span className="ml-3 font-sans text-[15px] font-normal tracking-normal text-mute max-lg:hidden">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, {clock(now)}</span></p>
      {me.role !== 'student' && <Finder />}
      <ThemeButton className="bg-sheet max-sm:hidden" />
      <Link to="/notices" aria-label={`Notices, ${notices.length}`} className="relative grid size-10 place-items-center rounded-full bg-sheet text-mute transition hover:text-ink"><Bell className="size-[18px]" />{notices.length > 0 && <i className="absolute -top-0.5 -right-0.5 grid size-[18px] place-items-center rounded-full bg-red text-[11px] font-semibold text-white not-italic">{notices.length}</i>}</Link>
      <span className="flex items-center gap-2.5 rounded-full bg-sheet py-1 pr-4 pl-1 max-sm:pr-1"><Avatar id={me.portrait} size={36} /><span className="leading-tight max-sm:hidden"><b className="block font-semibold">{me.name}</b><span className="block text-[13px] text-mute">{me.role === 'student' ? `Class ${me.class?.name}` : me.role === 'teacher' ? `${me.subject} teacher` : 'Principal'}</span></span></span>
    </header>
  );
}

// Jump to any student from anywhere. "/" puts the cursor here.
function Finder() {
  const navigate = useNavigate();
  const box = useRef();
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);
  const { data = [] } = useQuery({ queryKey: ['students'], queryFn: () => api.get('/students'), enabled: text.length > 0 });
  const hits = text.trim() ? data.filter((s) => s.name.toLowerCase().includes(text.trim().toLowerCase())).slice(0, 6) : [];
  useEffect(() => {
    const key = (e) => { if (e.key === '/' && !e.target.closest('input, textarea, select, dialog')) { e.preventDefault(); box.current.focus(); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  const open = (s) => { setText(''); box.current.blur(); navigate(`/students/${s.id}`); };
  const keys = (e) => {
    if (e.key === 'Escape') { setText(''); box.current.blur(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((n) => (n + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1)); }
    if (e.key === 'Enter' && hits[at]) open(hits[at]);
  };
  return (
    <div className="relative max-md:hidden">
      <Search className="pointer-events-none absolute top-3 left-4 size-4 text-faint" />
      <input ref={box} role="combobox" aria-expanded={hits.length > 0} aria-controls="found" aria-label="Find a student anywhere" value={text} onChange={(e) => { setText(e.target.value); setAt(0); }} onKeyDown={keys} placeholder="Find a student" className="h-10 w-64 rounded-full bg-sheet pr-10 pl-10 outline-pen placeholder:text-faint" />
      <kbd className="absolute top-2 right-2.5 grid size-6 place-items-center rounded-lg border border-line font-sans text-sm text-mute">/</kbd>
      {hits.length > 0 && (
        <ul id="found" role="listbox" className="rise absolute top-12 right-0 z-40 w-80 rounded-3xl border border-line bg-sheet p-2 shadow-sheet">
          {hits.map((s, i) => <li key={s.id} role="option" aria-selected={i === at} onMouseEnter={() => setAt(i)} onMouseDown={(e) => { e.preventDefault(); open(s); }} className={cx('flex cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2', i === at && 'bg-raised')}><Avatar id={s.portrait} size={36} /><b className="flex-1 truncate font-semibold">{s.name}</b><span className="text-mute">{s.class?.name}</span></li>)}
        </ul>
      )}
    </div>
  );
}

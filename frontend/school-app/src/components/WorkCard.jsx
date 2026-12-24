import { Link } from 'react-router';
import { due, SUBJECTS } from '../lib/school.js';
import { Ring } from './charts.jsx';

// One open assignment. The ring fills up as work comes in.
export default function WorkCard({ a, color, i = 0 }) {
  const left = Math.max(0, a.handedIn - a.marked);
  return (
    <Link to={`/assignments/${a.id}`} aria-label={`${a.class.name} ${a.title}`} style={{ '--s': SUBJECTS[color], '--i': i }} className="subject rise flex h-full min-w-0 flex-col justify-between gap-3 rounded-3xl p-4 transition hover:brightness-[.97]">
      <span className="flex items-center justify-between">
        <b className="font-display text-[26px] leading-none font-semibold">{a.class.name}</b>
        <Ring value={a.students ? a.handedIn / a.students : 0} size={54} stroke={7} color="var(--s)" track="color-mix(in oklab, var(--s) 20%, transparent)"><b className="font-semibold">{a.handedIn}</b></Ring>
      </span>
      <span className="min-w-0 leading-tight"><b className="block truncate font-semibold text-ink">{a.title}</b><span className="flex justify-between gap-2 text-sm"><span>{due(a.due)}</span>{left > 0 && <span>{left} to mark</span>}</span></span>
    </Link>
  );
}

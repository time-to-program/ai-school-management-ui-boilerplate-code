import { letter, longDay, shortDay, SUBJECTS } from '../lib/school.js';

const point = (cx0, cy0, r, deg) => [cx0 + r * Math.cos((deg * Math.PI) / 180), cy0 + r * Math.sin((deg * Math.PI) / 180)];

// Half a clock face: one tick per 2.5% of students, coloured by where they are.
export function Gauge({ present, late, absent, children }) {
  const total = present + late + absent || 1;
  const N = 41;
  return (
    <div className="relative">
      <svg viewBox="0 0 220 116" className="block w-full" role="img" aria-label={`${present} present, ${late} late, ${absent} absent`}>
        {Array.from({ length: N }, (_, i) => {
          const share = (i + 0.5) / N;
          const away = Math.max(absent ? 1 / N : 0, absent / total), tardy = Math.max(late ? 1 / N : 0, late / total);
          const color = share > 1 - away ? '#d5343c' : share > 1 - away - tardy ? '#fff' : '#12151c';
          const deg = 180 + (i * 180) / (N - 1);
          const [x1, y1] = point(110, 108, 76, deg), [x2, y2] = point(110, 108, 102, deg);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="4.600" strokeLinecap="round" className="rise" style={{ '--i': i / 2 }} />;
        })}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">{children}</div>
    </div>
  );
}

// Weeks across, weekdays down. A bigger dot means more students were away.
export function Bubbles({ days }) {
  const most = Math.max(...days.map((d) => d.away), 1);
  const first = (new Date(`${days[0].day}T12:00`).getDay() + 6) % 7;
  const weeks = Math.ceil((days.length + first) / 5);
  const W = 330, H = 124, left = 34, stepX = (W - left) / weeks, stepY = H / 5;
  return (
    <svg viewBox={`0 0 ${W} ${H + 20}`} className="block w-full" role="img" aria-label="Students away on each day of the term">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => <text key={d} x="0" y={i * stepY + stepY / 2 + 4} fontSize="12.500" fill="var(--mute)">{d}</text>)}
      {days.map((d, i) => {
        const col = Math.floor((i + first) / 5), row = (i + first) % 5;
        const r = 1.800 + Math.sqrt(d.away / most) * 9.200;
        const x = left + col * stepX + stepX / 2;
        return (
          <g key={d.day}>
            <circle cx={x} cy={row * stepY + stepY / 2} r={r} className="pop" fill={d.away === most ? 'var(--red)' : 'var(--pen)'} opacity={d.away === most ? 1 : 0.28 + (d.away / most) * 0.72} style={{ '--i': i }}><title>{`${longDay(d.day)}: ${d.away} away`}</title></circle>
            {row === 0 && col % 3 === 0 && col < weeks - 1 && <text x={x} y={H + 16} fontSize="12.500" textAnchor="middle" fill="var(--mute)">{shortDay(d.day)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

// Thick poster bars, one per subject or class.
export function Bars({ items, height = 150, onPick }) {
  // start a little below the lowest value, so the differences are easy to see
  const low = Math.min(...items.map((i) => i.value)) - 20, high = Math.max(...items.map((i) => i.value)) + 1;
  return (
    <div className="flex items-end gap-2.5" style={{ height }}>
      {items.map((it, i) => {
        const Tag = onPick ? 'button' : 'div';
        return (
          <Tag key={it.label} type={onPick && 'button'} onClick={onPick && (() => onPick(it))} className="group flex h-full min-w-0 flex-1 flex-col justify-end text-left" style={{ '--s': it.color, '--i': i }}>
            <div className="flex min-h-0 flex-1 flex-col justify-end"><div className="tall flex flex-col justify-between overflow-hidden rounded-2xl bg-(--s) p-2.5 text-white transition group-hover:brightness-110" style={{ height: `${((it.value - low) / (high - low)) * 100}%` }}>
              <b className="font-display text-[26px] leading-none font-semibold">{letter(it.value)}</b>
              <span className="font-semibold max-xl:text-sm">{it.value}</span>
            </div></div>
            <span className="mt-2 truncate text-center text-sm font-medium text-mute">{it.label}</span>
          </Tag>
        );
      })}
    </div>
  );
}

// A flower of subjects: longer petals are better averages.
export function Petals({ subjects, average }) {
  const n = subjects.length;
  return (
    <svg viewBox="0 0 260 236" className="block w-full" role="img" aria-label={subjects.map((s) => `${s.subject} ${s.average}`).join(', ')}>
      {[50, 78, 106].map((r) => <circle key={r} cx="130" cy="118" r={r} fill="none" stroke="var(--line)" strokeWidth="1.500" strokeDasharray="2 6" strokeLinecap="round" />)}
      {subjects.map((s, i) => {
        const deg = -90 + (i * 360) / n;
        const long = 48 + Math.max(0, (s.average - 40) / 60) * 60;
        const [tx, ty] = point(130, 118, long - 19, deg);
        return (
          <g key={s.subject}>
            <g transform={`rotate(${deg + 90} 130 118)`}><rect x={130 - 23} y={118 - long} width="46" height={long - 8} rx="23" fill={SUBJECTS[s.subject]} className="pop" style={{ '--i': i * 9 }} /></g>
            <text x={tx} y={ty + 6} textAnchor="middle" fontSize="17" fontWeight="650" fill="#fff" className="font-display">{s.letter}</text>
          </g>
        );
      })}
      <circle cx="130" cy="118" r="30" fill="var(--sheet)" /><circle cx="130" cy="118" r="25" fill="var(--ink)" />
      <text x="130" y="124.500" textAnchor="middle" fontSize="18" fontWeight="650" fill="var(--sheet)" className="font-display">{average}</text>
    </svg>
  );
}

export function Ring({ value, size = 104, stroke = 13, color = 'var(--color-poster)', track = 'rgb(18 21 28 / .14)', children }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * value} ${c}`} className="transition-[stroke-dasharray] duration-700" />
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}

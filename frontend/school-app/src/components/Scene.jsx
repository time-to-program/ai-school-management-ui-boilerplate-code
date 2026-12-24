import Avatar from './Avatar.jsx';
import { cx } from './ui.jsx';

// The illustration in every hero: drawn people in front of cut-paper shapes.
const SPOTS = [{ x: -1, size: 158, y: -52 }, { x: 22, size: 192, y: -40 }, { x: 50, size: 164, y: -58 }, { x: 70, size: 184, y: -34 }];

export default function Scene({ people, disc = '#ffc933', className }) {
  const solo = people.length === 1; // one person gets the whole stage
  return (
    <div className={cx('pointer-events-none absolute inset-y-0 right-0', className)} aria-hidden="true">
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMaxYMax meet" className="absolute inset-0 size-full overflow-visible">
        <circle cx="250" cy="176" r="128" fill={disc} />
        <path d="M-34 240a78 78 0 0 1 156 0z" fill="#ffb3d4" />
        <path d="M400-60v148a98 98 0 0 1-98-98v-50z" fill="#8ce0bf" />
        <path d="M28 104c20-44 58-66 108-62" fill="none" stroke="currentColor" strokeWidth="2.500" strokeDasharray="2 9" strokeLinecap="round" />
        <path d="M144 26l42 6-30 24-3-13z" fill="#fff" /><path d="M186 32l-33 11 3 13z" fill="#c9d4fb" />
        <g transform="rotate(20 372 120)"><path d="M362 84h20v66h-20z" fill="#ff7a59" /><path d="M362 150h20l-10 24z" fill="#fde3c8" /><path d="M368.500 165.500h7l-3.500 8.500z" fill="#12151c" /><path d="M362 73h20v11h-20z" fill="#ffb3d4" /></g>
      </svg>
      {solo
        ? <span className="rise absolute left-1/2 -translate-x-[34%]" style={{ bottom: -34, '--i': 4 }}><Avatar id={people[0]} bare size={262} className="block" /></span>
        : people.slice(0, 4).map((id, i) => <span key={i} className="rise absolute" style={{ left: `${SPOTS[i].x}%`, bottom: SPOTS[i].y, zIndex: (i + 1) % 2, '--i': 4 + i * 2 }}><Avatar id={id} bare size={SPOTS[i].size} className="block" /></span>)}
    </div>
  );
}

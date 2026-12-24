export const SUBJECTS = {
  Maths: '#2b50f0', Science: '#0a9b72', English: '#e0474c', History: '#c98309',
  Art: '#d13d8b', Geography: '#1593c4', PE: '#6f9410',
};
export const subjectStyle = (name) => ({ '--s': SUBJECTS[name] ?? 'var(--faint)' });

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const PERIODS = [
  { n: 1, from: 510, to: 560 }, { n: 2, from: 565, to: 615 }, { n: 3, from: 635, to: 685 },
  { n: 4, from: 690, to: 740 }, { n: 5, from: 790, to: 840 }, { n: 6, from: 845, to: 895 },
]; // minutes after midnight
export const clock = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`;

// VITE_CLOCK=11:01 freezes the time, handy for a demo in the evening
const frozen = import.meta.env.VITE_CLOCK?.split(':').map(Number);
export function minutesNow() {
  if (frozen) return frozen[0] * 60 + frozen[1];
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}
export const weekdayToday = () => { const d = new Date().getDay(); return d >= 1 && d <= 5 ? d : 5; };
export const periodAt = (m) => PERIODS.find((p) => m >= p.from && m < p.to);

const at = (day) => new Date(`${day}T12:00:00`);
export const longDay = (day) => at(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
export const shortDay = (day) => at(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function due(day) {
  const n = Math.round((at(day) - at(isoDay())) / 86400000);
  if (n === 0) return 'Due today';
  if (n === 1) return 'Due tomorrow';
  if (n > 1 && n < 7) return `Due ${at(day).toLocaleDateString('en-US', { weekday: 'long' })}`;
  return `${n < 0 ? 'Was due' : 'Due'} ${shortDay(day)}`;
}
export const lowerFirst = (s) => s[0].toLowerCase() + s.slice(1);
export const letter = (s) => (s == null ? '–' : s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : s >= 60 ? 'D' : 'F');
export const first = (name) => name.split(' ')[0];
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

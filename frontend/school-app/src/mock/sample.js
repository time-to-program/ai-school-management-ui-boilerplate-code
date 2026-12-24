import data from './data.json';

// A pretend server: it answers with saved examples, and forgets everything you change.
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const problem = (status, message) => Object.assign(new Error(message), { status });
const role = () => sessionStorage.getItem('sample-role');

export async function sample(method, path, body) {
  await wait(180);
  if (path === '/auth/login') {
    const found = Object.keys(data).find((r) => data[r]['/auth/me'].email === body.email.toLowerCase());
    if (!found || body.password !== 'fernhill-demo') throw problem(401, 'Wrong email or password');
    sessionStorage.setItem('sample-role', found);
    return data[found]['/auth/me'];
  }
  if (path === '/auth/logout') return void sessionStorage.removeItem('sample-role');
  const mine = data[role()];
  if (!mine) throw problem(401, 'Please sign in');
  if (method !== 'GET') return method === 'POST' ? { id: 'sample', password: 'fernhill-sample' } : null;

  const [url, query] = path.split('?');
  const answer = mine[url] ?? similar(mine, url);
  if (!answer) throw problem(404, 'There is no sample for this page');
  return query?.startsWith('day=') ? { ...answer, day: query.slice(4), today: false } : answer;
}

// Not every student has a saved example. Borrow one, and put the right name on it.
function similar(mine, url) {
  const [, kind, id] = url.split('/');
  const student = mine['/students']?.find((s) => s.id === id);
  const [, example] = Object.entries(mine).find(([key]) => new RegExp(`^/${kind}/[0-9a-f]{24}$`).test(key)) ?? [];
  if (!student || !example) return null;
  if (kind === 'reports') return { ...example, student: { ...example.student, id, name: student.name, portrait: student.portrait, class: student.class } };
  return { ...example, ...student, attendance: example.attendance };
}

export async function streamComment(studentId, tone, { onPiece, signal }) {
  const { student, subjects } = await sample('GET', `/reports/${studentId}`);
  const name = student.name.split(' ')[0];
  const best = [...subjects].sort((a, b) => b.average - a.average)[0].subject;
  const lines = [
    [best, `${name} has done some of the best work of the term in ${best}.`],
    ['Attendance', `${name} comes to class well prepared.`],
    ['Homework', 'This is only a sample. The real comment comes from the backend.'],
  ];
  for (const [from, text] of lines) {
    for (const word of text.match(/\S+\s*/g)) {
      await wait(70);
      if (signal?.aborted) throw new DOMException('Stopped', 'AbortError');
      onPiece({ from, text: word });
    }
  }
}

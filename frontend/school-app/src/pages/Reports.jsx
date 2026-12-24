import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, PenLine, RotateCcw, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Navigate, NavLink, useNavigate, useParams } from 'react-router';
import Avatar from '../components/Avatar.jsx';
import Report from '../components/Report.jsx';
import { Button, cx, Empty, Load, PageTitle, Sheet, Tabs, Textarea } from '../components/ui.jsx';
import { api, streamComment } from '../lib/api.js';
import { first, plural } from '../lib/school.js';
import { useSave, useToast } from '../lib/session.jsx';

const TONES = [{ value: 'warm', label: 'Warm' }, { value: 'direct', label: 'Direct' }, { value: 'short', label: 'Short' }];

export default function Reports() {
  const { classId } = useParams();
  const classes = useQuery({ queryKey: ['classes'], queryFn: () => api.get('/classes') });
  return (
    <Load query={classes}>
      {(list) => {
        if (!list.length) return <Empty title="No classes yet">Report cards show up here once you teach a class.</Empty>;
        if (!classId) return <Navigate to={`/reports/${(list.find((c) => c.name === '8B') ?? list[0]).id}`} replace />;
        return <ClassReports key={classId} classId={classId} classes={list} />;
      }}
    </Load>
  );
}

function ClassReports({ classId, classes }) {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const query = useQuery({ queryKey: ['reports', classId], queryFn: () => api.get(`/reports/class/${classId}`) });
  return (
    <Load query={query}>
      {(students) => {
        if (!students.length) return <Empty title="Nobody in this class yet">Add students first.</Empty>;
        if (!studentId) return <Navigate to={`/reports/${classId}/${(students.find((s) => s.status !== 'approved') ?? students[0]).id}`} replace />;
        const done = students.filter((s) => s.status === 'approved').length;
        const index = students.findIndex((s) => s.id === studentId);
        const next = [...students.slice(index + 1), ...students.slice(0, index)].find((s) => s.status !== 'approved');
        return (
          <>
            <PageTitle title="Report cards" sub={done === students.length ? `All ${done} are approved` : `${done} of ${students.length} approved`}>
              <Tabs label="Class" value={classId} onChange={(id) => navigate(`/reports/${id}`)} options={classes.map((c) => ({ value: c.id, label: c.name }))} />
            </PageTitle>
            <div className="grid items-start gap-5 lg:grid-cols-[232px_1fr]">
              <Sheet as="nav" aria-label="Students" className="sticky top-6 max-h-[calc(100dvh-140px)] overflow-y-auto p-2 max-lg:static max-lg:max-h-48">
                {students.map((s) => (
                  <NavLink key={s.id} to={`/reports/${classId}/${s.id}`} className={({ isActive }) => cx('flex h-11 items-center gap-2.5 rounded-2xl px-2 transition', isActive ? 'bg-ink/6 font-semibold' : 'hover:bg-raised')}>
                    <Avatar id={s.portrait} size={30} /><span className="flex-1 truncate">{s.name}</span>
                    {s.status === 'approved' ? <Check className="size-4 text-green" aria-label="Approved" /> : s.status === 'draft' && <i className="mr-1 size-2 rounded-full bg-amber" title="Draft" />}
                  </NavLink>
                ))}
              </Sheet>
              <Desk key={studentId} studentId={studentId} goNext={next && (() => navigate(`/reports/${classId}/${next.id}`))} nextName={next && first(next.name)} />
            </div>
          </>
        );
      }}
    </Load>
  );
}

function Desk({ studentId, goNext, nextName }) {
  const query = useQuery({ queryKey: ['report', studentId], queryFn: () => api.get(`/reports/${studentId}`) });
  return <Load query={query}>{(data) => <Editor data={data} studentId={studentId} goNext={goNext} nextName={nextName} />}</Load>;
}

function Editor({ data, studentId, goNext, nextName }) {
  const client = useQueryClient();
  const toast = useToast();
  const [tone, setTone] = useState('warm');
  const [live, setLive] = useState(null); // the comment while it's being written
  const [editing, setEditing] = useState(null);
  const [active, setActive] = useState(null);
  const job = useRef(null);
  useEffect(() => () => job.current?.abort(), []);

  const refresh = () => Promise.all([client.invalidateQueries({ queryKey: ['report', studentId] }), client.invalidateQueries({ queryKey: ['reports'] })]);
  const save = useSave((body) => api.put(`/reports/${studentId}`, body), {
    done: (b) => (b.status === 'approved' ? `${first(data.student.name)}'s report card is approved` : 'Changes saved'),
    refresh: ['report', 'reports'], onSuccess: () => setEditing(null),
  });

  const write = async () => {
    job.current = new AbortController();
    setEditing(null);
    setLive([]);
    try {
      await streamComment(studentId, tone, {
        signal: job.current.signal,
        onPiece: (p) => {
          setActive(p.from); // light up the mark this sentence is about
          setLive((c) => (c.at(-1)?.from === p.from ? [...c.slice(0, -1), { ...p, text: c.at(-1).text + p.text }] : [...c, p]));
        },
      });
      await refresh();
    } catch (e) {
      if (e.name !== 'AbortError') toast(e.message, true);
    } finally {
      setLive(null);
      setActive(null);
    }
  };

  const name = first(data.student.name);
  const has = data.comment.length > 0;
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Report data={data} comment={live} writing={Boolean(live)} active={active} onActive={setActive}>
        {editing && (
          <div className="mt-3 grid gap-2.5">
            {editing.map((c, i) => (
              <label key={i} className="grid gap-1"><span className="text-sm text-mute">{c.from}</span>
                <Textarea rows={2} maxLength={800} value={c.text} onChange={(e) => setEditing(editing.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} /></label>
            ))}
          </div>
        )}
      </Report>
      <aside className="sticky top-4 paper rounded-[32px] bg-mint p-6 text-poster">
        {editing ? (
          <div className="grid gap-2">
            <h2 className="mb-1 font-display text-xl font-semibold">Edit the comment</h2>
            <Button kind="ink" className="bg-poster! text-white! h-11" disabled={save.isPending} onClick={() => save.mutate({ comment: editing.filter((c) => c.text.trim()), status: 'draft' })}>Save changes</Button>
            <Button kind="quiet" className="text-poster! hover:bg-white/40!" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        ) : (
          <>
            <h2 className="font-display text-xl font-semibold">{live ? `Writing about ${name}` : has ? (data.status === 'approved' ? 'Approved' : 'Read it before you approve') : `Write ${name}'s comment`}</h2>
            <p className="mt-1.5">{live ? 'Each sentence uses one fact from the report.' : has ? 'Point at a sentence to see what it is based on.' : `It uses ${name}'s marks, attendance and homework, and nothing else.`}</p>
            <div className="mt-5 grid gap-2">
              {live ? <Button className="h-11" onClick={() => job.current.abort()}><Square className="size-3.5 fill-current" />Stop</Button> : (
                <>
                  <Tabs label="Tone" value={tone} onChange={setTone} options={TONES} />
                  {data.status === 'draft' && <Button kind="ink" className="bg-poster! text-white! mt-1 h-11" disabled={save.isPending} onClick={() => save.mutate({ comment: data.comment, status: 'approved' })}><Check className="size-[18px]" />Approve</Button>}
                  <Button kind={has ? 'plain' : 'ink'} className={cx('h-11', !has && 'mt-1 bg-poster! text-white!')} onClick={write}>{has ? <RotateCcw className="size-4" /> : <PenLine className="size-[18px]" />}{has ? 'Write again' : 'Write with AI'}</Button>
                  {has && <Button kind="quiet" className="text-poster! hover:bg-white/40!" onClick={() => setEditing(data.comment.map((c) => ({ ...c, text: c.text.trim() })))}>Edit by hand</Button>}
                  {data.status === 'approved' && goNext && <Button kind="ink" className="bg-poster! text-white! h-11" onClick={goNext}>Next: {nextName}</Button>}
                </>
              )}
            </div>
            {data.missing > 0 && <p className="mt-5 border-t border-poster/15 pt-4">{plural(data.missing, 'assignment')} not handed in this term.</p>}
          </>
        )}
      </aside>
    </div>
  );
}

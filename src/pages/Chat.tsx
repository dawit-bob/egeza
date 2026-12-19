import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Send, ImagePlus } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { Avatar, BackBar, Empty, StatusBadge, LangPicker } from '../components/ui';
import { ago, compressImage } from '../lib';
import type { Message } from '../types';
import { useT } from '../i18n';

export function MessageList({ threadId }: { threadId: string }) {
  const me = useMe()!;
  const users = useStore((s) => s.users);
  const all = useStore((s) => s.messages);
  const msgs = all.filter((m) => m.threadId === threadId);
  const t = useT();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs.length]);
  return (
    <div className="col" style={{ gap: 8 }}>
      {msgs.map((m: Message) => {
        if (m.senderId === 'system') return <div key={m.id} className="bubble sys">{t(m.text, m.params)}</div>;
        const mine = m.senderId === me.id;
        const u = users.find((x) => x.id === m.senderId);
        return (
          <div key={m.id} className="col" style={{ gap: 2, alignItems: mine ? 'flex-end' : 'flex-start' }}>
            {!mine && <span className="tiny muted" style={{ paddingLeft: 6 }}>{u?.name}{u?.role === 'support' ? ' 🛡️' : ''}</span>}
            <div className={`bubble ${mine ? 'me' : 'them'}`}>
              {m.image && m.image.startsWith('data:image/') && <img src={m.image} alt={t('Photo')} />}
              {m.text}
            </div>
          </div>
        );
      })}
      <div ref={end} />
    </div>
  );
}

export function Composer({ threadId, disabled }: { threadId: string; disabled?: boolean }) {
  const send = useStore((s) => s.sendMessage);
  const [text, setText] = useState('');
  const t = useT();
  const go = () => { if (!text.trim()) return; send(threadId, text.trim()); setText(''); };
  if (disabled) return null;
  return (
    <div className="composer">
      <label className="icon-btn" style={{ boxShadow: 'none', background: 'var(--primary-soft)', color: 'var(--primary-dark)' }} aria-label={t('Attach photo')}>
        <ImagePlus size={20} />
        <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f || !f.type.startsWith('image/')) return; try { send(threadId, '', await compressImage(f)); } catch { /* unreadable image */ } }} />
      </label>
      <input className="input grow" value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder={t('Message…')} aria-label={t('Message…')} />
      <button className="icon-btn" style={{ background: 'var(--primary)', color: '#fff', boxShadow: 'none' }} onClick={go} aria-label={t('Send')}><Send size={19} /></button>
    </div>
  );
}

export function Chat() {
  const { id } = useParams();
  const me = useMe()!;
  const t = useT();
  const task = useStore((s) => s.tasks.find((x) => x.id === id));
  const other = useStore((s) => s.users.find((u) => u.id === (me.id === task?.posterId ? task?.doerId : task?.posterId)));
  const isMember = !!task && (task.posterId === me.id || task.doerId === me.id);
  if (!task || !isMember || !task.doerId) return <div className="page no-tabs"><BackBar /><Empty emoji="💬" title={t('Conversation not found')} /></div>;
  return (
    <div className="page no-tabs" style={{ paddingBottom: 100 }}>
      <BackBar title={other?.name ?? t('Chat')} right={<Avatar user={other} size={36} />} />
      <Link to={`/task/${task.id}`} className="card row small" style={{ padding: 12 }}>
        <div className="grow ellipsis bold">{task.title}</div><StatusBadge status={task.status} />
      </Link>
      <MessageList threadId={`task:${task.id}`} />
      <Composer threadId={`task:${task.id}`} disabled={task.status === 'cancelled'} />
    </div>
  );
}

export function Inbox() {
  const me = useMe()!;
  const now = useNow();
  const t = useT();
  const s = useStore();
  const threads = s.tasks
    .filter((x) => x.doerId && (x.posterId === me.id || x.doerId === me.id))
    .map((x) => ({ task: x, last: [...s.messages].reverse().find((m) => m.threadId === `task:${x.id}`) }))
    .sort((a, b) => (b.last?.createdAt ?? 0) - (a.last?.createdAt ?? 0));
  const disputes = s.disputes.filter((d) => {
    const task = s.tasks.find((x) => x.id === d.taskId);
    return !!task && !d.resolved && (task.posterId === me.id || task.doerId === me.id || (me.role === 'support' && d.tier === 3));
  });
  // Opening the inbox clears message notifications
  useEffect(() => {
    if (s.notifications.some((n) => n.userId === me.id && n.kind === 'message' && !n.read)) {
      useStore.setState((st) => ({ notifications: st.notifications.map((n) => (n.userId === me.id && n.kind === 'message' ? { ...n, read: true } : n)) }));
    }
  }, [me.id, s.notifications]);
  return (
    <div className="page">
      <div className="page-head"><h1>{t('Messages')}</h1><LangPicker /></div>
      {disputes.map((d) => {
        const task = s.tasks.find((x) => x.id === d.taskId)!;
        return (
          <Link key={d.id} to={`/dispute/${d.id}`} className="card row" style={{ background: 'var(--danger-soft)' }}>
            <div className="cat-emoji" style={{ background: '#fff' }}>⚖️</div>
            <div className="grow col" style={{ gap: 2 }}><b className="ellipsis">{t('Dispute · Tier {n}', { n: d.tier })}</b><span className="small muted ellipsis">{task.title}</span></div>
          </Link>
        );
      })}
      {threads.map(({ task, last }) => {
        const other = s.users.find((u) => u.id === (task.posterId === me.id ? task.doerId : task.posterId));
        return (
          <Link key={task.id} to={`/chat/${task.id}`} className="card row">
            <Avatar user={other} size={46} />
            <div className="grow col" style={{ gap: 2, minWidth: 0 }}>
              <div className="row between"><b className="ellipsis">{other?.name}</b><span className="tiny muted">{last ? ago(last.createdAt, now, t) : ''}</span></div>
              <span className="small bold ellipsis" style={{ color: 'var(--primary-dark)' }}>{task.title}</span>
              <span className="small muted ellipsis">{last ? (last.image ? `📷 ${t('Photo')}` : t(last.text, last.params)) : t('Say selam 👋')}</span>
            </div>
          </Link>
        );
      })}
      {!threads.length && !disputes.length && <Empty emoji="💬" title={t('No conversations yet')} text={t('Chats open once an offer is accepted.')} />}
    </div>
  );
}

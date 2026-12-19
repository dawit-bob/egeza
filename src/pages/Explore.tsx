import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Search, ArrowRight, Wallet } from 'lucide-react';
import { useMe, useStore } from '../store';
import { Empty, Logo, TaskCard } from '../components/ui';
import { CATEGORIES, money } from '../lib';

export default function Explore() {
  const me = useMe()!;
  const tasks = useStore((s) => s.tasks);
  const unread = useStore((s) => s.notifications.filter((n) => n.userId === s.meId && !n.read).length);
  const [q, setQ] = useState('');
  const [catId, setCat] = useState('all');
  const [mode, setMode] = useState<'all' | 'near' | 'remote'>('all');
  const [sort, setSort] = useState<'new' | 'price' | 'due'>('new');

  const myArea = me.location.split(',')[0].toLowerCase();
  const list = useMemo(() => {
    let l = tasks.filter((t) => t.status === 'open' && t.posterId !== me.id);
    if (catId !== 'all') l = l.filter((t) => t.category === catId);
    if (mode === 'remote') l = l.filter((t) => t.remote);
    if (mode === 'near') l = l.filter((t) => !t.remote && (t.location.toLowerCase().includes(myArea) || t.location.toLowerCase().includes('addis')));
    if (q.trim()) {
      const s = q.toLowerCase();
      l = l.filter((t) => (t.title + ' ' + t.description + ' ' + t.location).toLowerCase().includes(s));
    }
    return [...l].sort((a, b) => (sort === 'price' ? b.budget - a.budget : sort === 'due' ? a.dueDate - b.dueDate : b.createdAt - a.createdAt));
  }, [tasks, me.id, catId, mode, q, sort, myArea]);

  const openValue = tasks.filter((t) => t.status === 'open').reduce((a, t) => a + t.budget, 0);

  return (
    <div className="page">
      <div className="row between">
        <Logo size={32} />
        <div className="row">
          <Link to="/wallet" className="icon-btn" aria-label="Wallet"><Wallet size={20} /></Link>
          <Link to="/notifications" className="icon-btn" aria-label="Notifications"><Bell size={20} />{unread > 0 && <span className="dot">{unread}</span>}</Link>
        </div>
      </div>

      <div>
        <p className="muted">Selam, {me.name.split(' ')[0]} 👋</p>
        <h1>What can we help with?</h1>
      </div>

      <Link to="/post" className="hero row" style={{ padding: 18 }}>
        <div className="grow col" style={{ gap: 4, position: 'relative', zIndex: 1 }}>
          <b style={{ fontSize: 17 }}>Need something done?</b>
          <span className="small muted">Post a task and get offers from trusted doers nearby.</span>
        </div>
        <div className="btn accent sm" style={{ position: 'relative', zIndex: 1 }}>Post <ArrowRight size={16} /></div>
      </Link>

      <div className="row input" style={{ padding: '0 14px' }}>
        <Search size={18} color="var(--muted)" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks, places…" style={{ border: 0, outline: 0, flex: 1, padding: '13px 0', background: 'transparent', fontSize: 16 }} />
      </div>

      <div className="chips">
        <button className={`chip ${catId === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={`chip ${catId === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.emoji} {c.label}</button>
        ))}
      </div>

      <div className="row between">
        <div className="seg" style={{ flex: 1, maxWidth: 260 }}>
          {(['all', 'near', 'remote'] as const).map((m) => (
            <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{m === 'all' ? 'All' : m === 'near' ? 'Near me' : 'Remote'}</button>
          ))}
        </div>
        <select className="chip" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort">
          <option value="new">Newest</option>
          <option value="price">Highest pay</option>
          <option value="due">Due soon</option>
        </select>
      </div>

      <div className="row between">
        <div className="section-title">{list.length} open task{list.length === 1 ? '' : 's'}</div>
        <span className="tiny muted">{money(openValue)} in escrow right now</span>
      </div>

      {list.map((t) => <TaskCard key={t.id} task={t} />)}
      {!list.length && <Empty emoji="🔍" title="No tasks match" text="Try another category or clear your search." />}
    </div>
  );
}

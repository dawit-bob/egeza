import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Search, ArrowRight, Wallet } from 'lucide-react';
import { useMe, useStore } from '../store';
import { Empty, Logo, TaskCard } from '../components/ui';
import { CATEGORIES, money } from '../lib';
import { useT } from '../i18n';

export default function Explore() {
  const me = useMe()!;
  const tasks = useStore((s) => s.tasks);
  const unread = useStore((s) => s.notifications.filter((n) => n.userId === s.meId && !n.read).length);
  const [q, setQ] = useState('');
  const [catId, setCat] = useState('all');
  const [mode, setMode] = useState<'all' | 'near' | 'remote'>('all');
  const t = useT();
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
    <div className="page wide">
      <div className="row between">
        <Logo size={32} />
        <div className="row">
          <Link to="/wallet" className="icon-btn" aria-label={t('Wallet')}><Wallet size={20} /></Link>
          <Link to="/notifications" className="icon-btn" aria-label={t('Notifications')}><Bell size={20} />{unread > 0 && <span className="dot">{unread}</span>}</Link>
        </div>
      </div>

      <div>
        <p className="muted">{t('Selam, {name} 👋', { name: me.name.split(' ')[0] })}</p>
        <h1>{t('What can we help with?')}</h1>
      </div>

      <Link to="/post" className="hero row" style={{ padding: 18 }}>
        <div className="grow col" style={{ gap: 4, position: 'relative', zIndex: 1 }}>
          <b style={{ fontSize: 17 }}>{t('Need something done?')}</b>
          <span className="small muted">{t('Post a task and get offers from trusted doers nearby.')}</span>
        </div>
        <div className="btn accent sm" style={{ position: 'relative', zIndex: 1 }}>{t('Post')} <ArrowRight size={16} /></div>
      </Link>

      <div className="row input" style={{ padding: '0 14px' }}>
        <Search size={18} color="var(--muted)" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search tasks, places…')} aria-label={t('Search tasks, places…')} style={{ border: 0, outline: 0, flex: 1, padding: '13px 0', background: 'transparent', fontSize: 16 }} />
      </div>

      <div className="chips">
        <button className={`chip ${catId === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>{t('All')}</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={`chip ${catId === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.emoji} {t(c.label)}</button>
        ))}
      </div>

      <div className="row between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div className="seg" style={{ flex: '1 1 220px', maxWidth: 340 }}>
          {(['all', 'near', 'remote'] as const).map((m) => (
            <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{t(m === 'all' ? 'All' : m === 'near' ? 'Near me' : 'Remote')}</button>
          ))}
        </div>
        <select className="chip" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label={t('Sort')}>
          <option value="new">{t('Newest')}</option>
          <option value="price">{t('Highest pay')}</option>
          <option value="due">{t('Due soon')}</option>
        </select>
      </div>

      <div className="row between">
        <div className="section-title">{t(list.length === 1 ? '{n} open task' : '{n} open tasks', { n: list.length })}</div>
        <span className="tiny muted">{t('{amount} in escrow right now', { amount: money(openValue) })}</span>
      </div>

      <div className="grid">{list.map((x) => <TaskCard key={x.id} task={x} />)}</div>
      {!list.length && <Empty emoji="🔍" title={t('No tasks match')} text={t('Try another category or clear your search.')} />}
    </div>
  );
}

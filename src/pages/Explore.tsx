import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Fragment } from 'react';
import { Bell, Search, ArrowRight, Wallet, Gift, Car, Star, Route } from 'lucide-react';
import { useMe, useStore } from '../store';
import { AdBanner, DownloadApk, Empty, Logo, StandingBanner, TaskCard } from '../components/ui';
import { CATEGORIES, money } from '../lib';
import { useT } from '../i18n';

export default function Explore() {
  const me = useMe()!;
  const tasks = useStore((s) => s.tasks);
  const users = useStore((s) => s.users);
  const trips = useStore((s) => s.trips);
  const unread = useStore((s) => s.notifications.filter((n) => n.userId === s.meId && !n.read).length);
  const [q, setQ] = useState('');
  const [catId, setCat] = useState('all');
  const [mode, setMode] = useState<'all' | 'near' | 'remote'>('all');
  const t = useT();
  const [sort, setSort] = useState<'new' | 'price' | 'due'>('new');

  const myArea = me.location.split(',')[0].toLowerCase();
  const hidden = useMemo(() => new Set(users.filter((u) => me.blocked.includes(u.id) || u.blocked.includes(me.id)).map((u) => u.id)), [users, me.blocked, me.id]);
  const list = useMemo(() => {
    let l = tasks.filter((t) => t.status === 'open' && t.posterId !== me.id && !t.tripId && !hidden.has(t.posterId));
    if (catId !== 'all') l = l.filter((t) => t.category === catId);
    if (mode === 'remote') l = l.filter((t) => t.remote);
    if (mode === 'near') l = l.filter((t) => !t.remote && (t.location.toLowerCase().includes(myArea) || t.location.toLowerCase().includes('addis')));
    if (q.trim()) {
      const s = q.toLowerCase();
      l = l.filter((t) => (t.title + ' ' + t.description + ' ' + t.location).toLowerCase().includes(s));
    }
    return [...l].sort((a, b) => (sort === 'price' ? b.budget - a.budget : sort === 'due' ? a.dueDate - b.dueDate : b.createdAt - a.createdAt));
  }, [tasks, me.id, catId, mode, q, sort, myArea, hidden]);

  const openValue = tasks.filter((t) => t.status === 'open' && (t.currency ?? 'ETB') === 'ETB').reduce((a, t) => a + t.budget, 0);
  const toRate = tasks.filter((x) => x.status === 'completed' && x.doerId && (x.posterId === me.id || x.doerId === me.id) && !x.reviewedBy.includes(me.id));
  const openTrips = trips.filter((x) => x.status === 'open' && x.userId !== me.id && !hidden.has(x.userId)).length;
  const areas = me.places.map((p) => p.area.toLowerCase()).filter((a) => a.length > 2);
  const route = areas.length ? tasks.filter((x) => x.status === 'open' && !x.tripId && x.posterId !== me.id && !hidden.has(x.posterId) && ['delivery', 'moving'].includes(x.category) && areas.some((a) => x.location.toLowerCase().includes(a))) : [];

  return (
    <div className="page wide">
      <div className="row between">
        <Logo size={32} />
        <div className="row">
          {me.role === 'member' && <Link to="/rewards" className="chip" style={{ fontWeight: 800 }} aria-label={t('Egeza points')}><Gift size={15} /> {me.points}</Link>}
          <Link to="/wallet" className="icon-btn" aria-label={t('Wallet')}><Wallet size={20} /></Link>
          <Link to="/notifications" className="icon-btn" aria-label={t('Notifications')}><Bell size={20} />{unread > 0 && <span className="dot">{unread}</span>}</Link>
        </div>
      </div>

      <div>
        <p className="muted">{t('Selam, {name} 👋', { name: me.name.split(' ')[0] })}</p>
        <h1>{t('What can we help with?')}</h1>
      </div>

      <StandingBanner />
      {toRate.length > 0 && (
        <Link to={`/task/${toRate[0].id}`} className="card row" style={{ background: 'var(--accent-soft)', border: 0 }}>
          <Star size={22} fill="#FFC107" color="#FFC107" />
          <div className="grow col" style={{ gap: 2 }}><b className="small">{t(toRate.length === 1 ? 'Rate your last task' : 'Rate your {n} recent tasks', { n: toRate.length })}</b><span className="tiny muted">{toRate[0].title}</span></div>
          <ArrowRight size={18} />
        </Link>
      )}
      <Link to="/post" className="hero row" style={{ padding: 18 }}>
        <div className="grow col" style={{ gap: 4, position: 'relative', zIndex: 1 }}>
          <b style={{ fontSize: 17 }}>{t('Need something done?')}</b>
          <span className="small muted">{t('Post a task and get offers from trusted doers nearby.')}</span>
        </div>
        <div className="btn accent sm" style={{ position: 'relative', zIndex: 1 }}>{t('Post')} <ArrowRight size={16} /></div>
      </Link>

      {me.role === 'member' && (
        <Link to="/trips" className="card row" style={{ padding: 14 }}>
          <div className="cat-emoji" style={{ color: 'var(--primary-dark)' }}><Car size={20} /></div>
          <div className="grow col" style={{ gap: 2 }}><b className="small">{t('Heading out?')}</b><span className="tiny muted">{openTrips ? t(openTrips === 1 ? '1 neighbour is heading out now. Ask them to bring something.' : '{n} neighbours are heading out now. Ask them to bring something.', { n: openTrips }) : t('Going to the shop? Offer to bring things for neighbours.')}</span></div>
          <ArrowRight size={18} color="var(--muted)" />
        </Link>
      )}

      {route.length > 0 && (<>
        <div className="section-title row" style={{ gap: 6 }}><Route size={16} /> {t('Along your route')}</div>
        <div className="grid">{route.slice(0, 4).map((x) => <TaskCard key={x.id} task={x} />)}</div>
      </>)}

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

      <div className="grid">{list.map((x, i) => <Fragment key={x.id}><TaskCard task={x} />{i === Math.min(2, list.length - 1) && <AdBanner placement="feed" />}</Fragment>)}</div>
      <div style={{ maxWidth: 420, width: '100%', margin: '8px auto 0' }}><DownloadApk compact /></div>
      {!list.length && <Empty emoji="🔍" title={t('No tasks match')} text={t('Try another category or clear your search.')} />}
    </div>
  );
}

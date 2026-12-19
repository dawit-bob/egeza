import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Search, ArrowRight, Star, Route, Plus, Car, Gift, SlidersHorizontal, ShoppingBag, Footprints, CalendarDays, Building2, Trophy, X } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { AdBanner, DownloadApk, Empty, LangPicker, Logo, Sheet, StandingBanner, TaskCard } from '../components/ui';
import { CATEGORIES, cat, money } from '../lib';
import { useT } from '../i18n';

export default function Explore() {
  const me = useMe()!;
  const tasks = useStore((s) => s.tasks);
  const users = useStore((s) => s.users);
  const trips = useStore((s) => s.trips);
  const groups = useStore((s) => s.groups);
  const items = useStore((s) => s.items);
  const unread = useStore((s) => s.notifications.filter((n) => n.userId === s.meId && !n.read).length);
  const [q, setQ] = useState('');
  const [catId, setCat] = useState('all');
  const [type, setType] = useState<'all' | 'ETB' | 'PTS' | 'FREE'>('all');
  const [mode, setMode] = useState<'all' | 'near' | 'remote'>('all');
  const [sort, setSort] = useState<'new' | 'price' | 'due'>('new');
  const [filters, setFilters] = useState(false);
  const t = useT();

  const myGroups = useMemo(() => groups.filter((g) => g.members.some((m) => m.userId === me.id && m.status === 'verified')).map((g) => g.id), [groups, me.id]);
  const hidden = useMemo(() => new Set(users.filter((u) => me.blocked.includes(u.id) || u.blocked.includes(me.id)).map((u) => u.id)), [users, me.blocked, me.id]);
  // "Near me" uses your area plus any saved places (opt-in).
  const areas = useMemo(() => [me.location.split(',')[0], ...me.places.map((p) => p.area)].map((a) => a.toLowerCase().trim()).filter((a) => a.length > 2), [me.location, me.places]);
  const visible = (x: (typeof tasks)[number]) => x.status === 'open' && x.posterId !== me.id && !x.tripId && !hidden.has(x.posterId) && (!x.groupId || myGroups.includes(x.groupId));
  const list = useMemo(() => {
    let l = tasks.filter(visible);
    if (catId !== 'all') l = l.filter((x) => x.category === catId);
    if (type !== 'all') l = l.filter((x) => (x.currency ?? 'ETB') === type);
    if (mode === 'remote') l = l.filter((x) => x.remote);
    if (mode === 'near') l = l.filter((x) => !x.remote && areas.some((a) => x.location.toLowerCase().includes(a)));
    if (q.trim()) { const s = q.toLowerCase(); l = l.filter((x) => (x.title + ' ' + x.description + ' ' + x.location).toLowerCase().includes(s)); }
    return [...l].sort((a, b) => (Number(!!b.urgent) - Number(!!a.urgent)) || (sort === 'price' ? b.budget - a.budget : sort === 'due' ? a.dueDate - b.dueDate : b.createdAt - a.createdAt));
  }, [tasks, catId, type, mode, q, sort, areas, hidden, myGroups]); // eslint-disable-line react-hooks/exhaustive-deps

  const toRate = tasks.filter((x) => x.status === 'completed' && x.doerId && (x.posterId === me.id || x.doerId === me.id) && !x.reviewedBy.includes(me.id));
  const openTrips = trips.filter((x) => x.status === 'open' && x.userId !== me.id && !hidden.has(x.userId)).length;
  const freeItems = items.filter((x) => x.status === 'available' && x.userId !== me.id && !hidden.has(x.userId) && (!x.groupId || myGroups.includes(x.groupId))).length;
  const placeAreas = me.places.map((p) => p.area.toLowerCase()).filter((a) => a.length > 2);
  const route = placeAreas.length ? tasks.filter((x) => visible(x) && ['delivery', 'moving', 'rides', 'food'].includes(x.category) && placeAreas.some((a) => x.location.toLowerCase().includes(a))) : [];
  const openValue = tasks.filter((x) => x.status === 'open' && (x.currency ?? 'ETB') === 'ETB').reduce((a, x) => a + x.budget, 0);
  const member = me.role === 'member';

  const now = useNow();
  const rides = useStore((s) => s.rides);
  const meetups = useStore((s) => s.meetups);
  const events = useStore((s) => s.events);
  const ok = (owner: string, g?: string) => owner !== me.id && !hidden.has(owner) && (!g || myGroups.includes(g));
  // One grid for every service, like a super app: icon, short name, live count.
  const services = [
    { to: '/post', icon: <Plus size={24} strokeWidth={2.6} />, label: t('Ask for help'), bg: 'var(--accent)', fg: 'var(--ink)', n: 0 },
    { to: '/rides', icon: <Car size={23} />, label: t('Rides'), bg: '#E0F7FA', fg: '#00838F', n: rides.filter((r) => r.status === 'open' && r.departAt > now && ok(r.driverId, r.groupId)).length },
    { to: '/trips', icon: <ShoppingBag size={23} />, label: t('Heading my way'), bg: '#FFF4D6', fg: '#B26A00', n: openTrips },
    { to: '/board', icon: <Gift size={23} />, label: t('Give and borrow'), bg: '#FDE8EF', fg: '#C2185B', n: freeItems },
    { to: '/buddies', icon: <Footprints size={23} />, label: t('Companions'), bg: '#E8F5E9', fg: '#2E7D32', n: meetups.filter((m) => m.status === 'open' && m.at > now && ok(m.hostId, m.groupId)).length },
    { to: '/community?tab=events', icon: <CalendarDays size={23} />, label: t('Events'), bg: '#EDE7F6', fg: '#5E35B1', n: events.filter((e) => e.status === 'upcoming' && ok(e.organizerId, e.groupId)).length },
    { to: '/groups', icon: <Building2 size={23} />, label: t('My groups'), bg: '#E3F2FD', fg: '#1565C0', n: 0 },
    { to: '/rewards', icon: <Trophy size={23} />, label: t('Rewards'), bg: '#FFF8E1', fg: '#B8860B', n: 0 },
  ];
  const urgent = list.filter((x) => x.urgent);
  const active = [catId !== 'all', mode !== 'all', sort !== 'new'].filter(Boolean).length;

  return (
    <div className="page wide home">
      <div className="row between">
        <Logo size={32} />
        <div className="row" style={{ gap: 8 }}>
          <LangPicker />
          <Link to="/notifications" className="icon-btn" aria-label={t('Notifications')}><Bell size={20} />{unread > 0 && <span className="dot">{unread}</span>}</Link>
        </div>
      </div>

      <div className="welcome-card">
        <div className="row between z1" style={{ alignItems: 'flex-start' }}>
          <div className="col" style={{ gap: 2, minWidth: 0 }}>
            <span className="small muted">{t('Selam, {name} 👋', { name: me.name.split(' ')[0] })}</span>
            <h1 style={{ margin: 0 }}>{t('What can we help with?')}</h1>
          </div>
          {member && <Link to="/rewards" className="pts-pill" aria-label={t('Egeza points')}>🎁 <b>{me.points}</b></Link>}
        </div>
        <label className="search z1">
          <Search size={18} color="var(--muted)" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search tasks, places…')} aria-label={t('Search tasks, places…')} />
          {q && <button onClick={() => setQ('')} aria-label={t('Clear')}><X size={16} /></button>}
        </label>
      </div>

      <StandingBanner />

      {member && (
        <div className="services">
          {services.map((x) => (
            <Link key={x.to} to={x.to} className="svc">
              <span className="svc-i" style={{ background: x.bg, color: x.fg }}>{x.icon}{x.n > 0 && <span className="svc-n">{x.n}</span>}</span>
              <span className="svc-l">{x.label}</span>
            </Link>
          ))}
        </div>
      )}

      <DownloadApk banner />

      {toRate.length > 0 && (
        <Link to={`/task/${toRate[0].id}`} className="card row" style={{ background: 'var(--accent-soft)', border: 0, padding: 14 }}>
          <Star size={22} fill="#FFC107" color="#FFC107" />
          <div className="grow col" style={{ gap: 2, minWidth: 0 }}><b className="small">{t(toRate.length === 1 ? 'Rate your last task' : 'Rate your {n} recent tasks', { n: toRate.length })}</b><span className="tiny muted ellipsis">{toRate[0].title}</span></div>
          <ArrowRight size={18} />
        </Link>
      )}

      {route.length > 0 && (<>
        <div className="section-title row" style={{ gap: 6 }}><Route size={16} /> {t('Along your route')}</div>
        <div className="grid">{route.slice(0, 4).map((x) => <TaskCard key={x.id} task={x} />)}</div>
      </>)}

      {urgent.length > 0 && (<>
        <div className="section-title row" style={{ gap: 6, color: '#C62828' }}>🚨 {t('Urgent near you')}</div>
        <div className="grid">{urgent.slice(0, 2).map((x) => <TaskCard key={x.id} task={x} />)}</div>
      </>)}

      <div className="feed-head">
        <h2 style={{ margin: 0 }}>{t('Help nearby')}</h2>
        <button className={`filter-btn ${active ? 'on' : ''}`} onClick={() => setFilters(true)}><SlidersHorizontal size={16} /> {t('Filters')}{active > 0 && <span className="svc-n" style={{ position: 'static' }}>{active}</span>}</button>
      </div>
      <div className="chips" style={{ marginTop: -6 }}>
        {(['all', 'ETB', 'PTS', 'FREE'] as const).map((m) => <button key={m} className={`chip ${type === m ? 'on' : ''}`} onClick={() => setType(m)}>{m === 'all' ? t('All') : m === 'ETB' ? `💵 ${t('Paid')}` : m === 'PTS' ? `🎁 ${t('Points')}` : `💛 ${t('Free favor')}`}</button>)}
        <button className={`chip ${mode === 'near' ? 'on' : ''}`} onClick={() => setMode(mode === 'near' ? 'all' : 'near')}>📍 {t('Near me')}</button>
        {catId !== 'all' && <button className="chip on" onClick={() => setCat('all')}>{cat(catId).emoji} {t(cat(catId).label)} ✕</button>}
      </div>
      <span className="tiny muted" style={{ marginTop: -8 }}>{t(list.length === 1 ? '{n} open task' : '{n} open tasks', { n: list.length })} · {t('{amount} in escrow right now', { amount: money(openValue) })}</span>

      <Sheet open={filters} onClose={() => setFilters(false)}>
        <h2>{t('Filters')}</h2>
        <div className="section-title" style={{ margin: 0 }}>{t('Category')}</div>
        <div className="cat-grid">
          <button className={`cat-opt ${catId === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}><span>✨</span>{t('All')}</button>
          {CATEGORIES.map((c) => <button key={c.id} className={`cat-opt ${catId === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}><span>{c.emoji}</span>{t(c.label)}</button>)}
        </div>
        <div className="section-title" style={{ margin: 0 }}>{t('Where')}</div>
        <div className="seg">{(['all', 'near', 'remote'] as const).map((m) => <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{t(m === 'all' ? 'Anywhere' : m === 'near' ? 'Near me' : 'Remote')}</button>)}</div>
        <div className="section-title" style={{ margin: 0 }}>{t('Sort')}</div>
        <div className="seg">{(['new', 'price', 'due'] as const).map((m) => <button key={m} className={sort === m ? 'on' : ''} onClick={() => setSort(m)}>{t(m === 'new' ? 'Newest' : m === 'price' ? 'Highest pay' : 'Due soon')}</button>)}</div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn outline grow" onClick={() => { setCat('all'); setMode('all'); setSort('new'); setType('all'); }}>{t('Reset')}</button>
          <button className="btn primary grow" onClick={() => setFilters(false)}>{t('Show {n} tasks', { n: list.length })}</button>
        </div>
      </Sheet>

      <div className="grid">{list.filter((x) => !urgent.slice(0, 2).includes(x)).map((x, i) => <Fragment key={x.id}><TaskCard task={x} />{i === Math.min(2, list.length - 1) && <AdBanner placement="feed" />}</Fragment>)}</div>
      {!list.length && <Empty emoji="🔍" title={t('No tasks match')} text={t('Try another category or clear your search.')} action={<button className="btn outline sm" onClick={() => { setCat('all'); setMode('all'); setType('all'); setQ(''); }}>{t('Clear filters')}</button>} />}
    </div>
  );
}

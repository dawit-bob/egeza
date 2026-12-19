import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Search, ArrowRight, Star, Route, Plus, Car, Gift, Users, SlidersHorizontal } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { AdBanner, DownloadApk, Empty, LangPicker, Logo, StandingBanner, TaskCard } from '../components/ui';
import { CATEGORIES, money } from '../lib';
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

  const quick = [
    { to: '/post', icon: <Plus size={22} strokeWidth={2.6} />, label: t('Ask for help'), sub: t('Paid, points or free'), bg: 'var(--accent)' },
    { to: '/trips', icon: <Car size={22} />, label: t('Heading my way'), sub: openTrips ? t('{n} going now', { n: openTrips }) : t('Pickups and drop-offs'), bg: 'var(--primary-soft)' },
    { to: '/board', icon: <Gift size={22} />, label: t('Give and borrow'), sub: freeItems ? t('{n} free items', { n: freeItems }) : t('Clothes, tools, baby items'), bg: '#FDE8EF' },
    { to: '/groups', icon: <Users size={22} />, label: t('My neighborhood'), sub: myGroups.length === 1 ? (groups.find((g) => g.id === myGroups[0])?.name ?? '') : myGroups.length ? t('{n} groups', { n: myGroups.length }) : t('Join your building'), bg: '#EDE7F6' },
  ];

  const now = useNow();
  const rides = useStore((s) => s.rides);
  const meetups = useStore((s) => s.meetups);
  const events = useStore((s) => s.events);
  const more = [
    { to: '/rides', e: '🚗', label: t('Rides'), n: rides.filter((r) => r.status === 'open' && r.departAt > now && r.driverId !== me.id && !hidden.has(r.driverId) && (!r.groupId || myGroups.includes(r.groupId))).length },
    { to: '/buddies', e: '🚶', label: t('Companions'), n: meetups.filter((m) => m.status === 'open' && m.at > now && m.hostId !== me.id && !hidden.has(m.hostId) && (!m.groupId || myGroups.includes(m.groupId))).length },
    { to: '/community?tab=events', e: '📅', label: t('Events'), n: events.filter((e) => e.status === 'upcoming' && !hidden.has(e.organizerId) && (!e.groupId || myGroups.includes(e.groupId))).length },
    { to: '/community?tab=awards', e: '🏆', label: t('Kindness Awards'), n: 0 },
    { to: '/community?tab=challenges', e: '🎯', label: t('Challenges'), n: 0 },
    { to: '/invite', e: '💌', label: t('Invite friends'), n: 0 },
  ];

  return (
    <div className="page wide">
      <div className="row between">
        <Logo size={32} />
        <div className="row" style={{ gap: 8 }}>
          <LangPicker />
          {member && <Link to="/rewards" className="chip" style={{ fontWeight: 800 }} aria-label={t('Egeza points')}>🎁 {me.points}</Link>}
          <Link to="/notifications" className="icon-btn" aria-label={t('Notifications')}><Bell size={20} />{unread > 0 && <span className="dot">{unread}</span>}</Link>
        </div>
      </div>

      <div className="col" style={{ gap: 2 }}>
        <p className="muted">{t('Selam, {name} 👋', { name: me.name.split(' ')[0] })}</p>
        <h1>{t('What can we help with?')}</h1>
      </div>

      <DownloadApk banner />

      <div className="row input" style={{ padding: '0 14px' }}>
        <Search size={18} color="var(--muted)" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search tasks, places…')} aria-label={t('Search tasks, places…')} style={{ border: 0, outline: 0, flex: 1, padding: '13px 0', background: 'transparent', fontSize: 16 }} />
        <button className="icon-btn" style={{ width: 34, height: 34 }} aria-label={t('Filters')} onClick={() => setFilters((v) => !v)}><SlidersHorizontal size={17} color={filters ? 'var(--primary-dark)' : 'var(--muted)'} /></button>
      </div>

      <StandingBanner />

      {member && (
        <div className="quick-grid">
          {quick.map((x) => (
            <Link key={x.to} to={x.to} className="quick" >
              <span className="qi" style={{ background: x.bg }}>{x.icon}</span>
              <b>{x.label}</b>
              <span className="tiny muted">{x.sub}</span>
            </Link>
          ))}
        </div>
      )}
      {member && (
        <div className="mini-row">
          {more.map((x) => (
            <Link key={x.to} to={x.to} className="mini"><span>{x.e}</span><b>{x.label}</b>{x.n ? <span className="mini-n">{x.n}</span> : null}</Link>
          ))}
        </div>
      )}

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

      <div className="chips">
        <button className={`chip ${catId === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>{t('All')}</button>
        {CATEGORIES.map((c) => <button key={c.id} className={`chip ${catId === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.emoji} {t(c.label)}</button>)}
      </div>

      <div className="seg">
        {(['all', 'ETB', 'PTS', 'FREE'] as const).map((m) => <button key={m} className={type === m ? 'on' : ''} onClick={() => setType(m)}>{t(m === 'all' ? 'All' : m === 'ETB' ? 'Paid' : m === 'PTS' ? 'Points' : 'Free favor')}</button>)}
      </div>

      {filters && (
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div className="seg" style={{ flex: '1 1 220px', maxWidth: 360 }}>
            {(['all', 'near', 'remote'] as const).map((m) => <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{t(m === 'all' ? 'Anywhere' : m === 'near' ? 'Near me' : 'Remote')}</button>)}
          </div>
          <select className="chip" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label={t('Sort')}>
            <option value="new">{t('Newest')}</option>
            <option value="price">{t('Highest pay')}</option>
            <option value="due">{t('Due soon')}</option>
          </select>
        </div>
      )}

      <div className="row between">
        <div className="section-title">{t(list.length === 1 ? '{n} open task' : '{n} open tasks', { n: list.length })}</div>
        <span className="tiny muted">{t('{amount} in escrow right now', { amount: money(openValue) })}</span>
      </div>

      <div className="grid">{list.map((x, i) => <Fragment key={x.id}><TaskCard task={x} />{i === Math.min(2, list.length - 1) && <AdBanner placement="feed" />}</Fragment>)}</div>
      {!list.length && <Empty emoji="🔍" title={t('No tasks match')} text={t('Try another category or clear your search.')} />}
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Car, MapPin, Clock, Plus } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { Avatar, BackBar, Empty, Sheet, StatusBadge, UserRating, toast } from '../components/ui';
import { useT } from '../i18n';
import { HOUR, PAYMENT_METHODS, ago, countdown, money } from '../lib';
import type { Trip } from '../types';

const blockedWith = (meBlocked: string[], other: { id: string; blocked: string[] } | undefined, meId: string) =>
  !!other && (meBlocked.includes(other.id) || other.blocked.includes(meId));

/** "I'm heading to the supermarket, does anyone need something?" */
export function Trips() {
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const mine = s.trips.filter((x) => x.userId === me.id && x.status === 'open');
  const others = s.trips.filter((x) => x.userId !== me.id && x.status === 'open' && x.leavingAt + 6 * HOUR > now && !blockedWith(me.blocked, s.users.find((u) => u.id === x.userId), me.id));
  return (
    <div className="page no-tabs">
      <BackBar title={t('Heading my way')} right={<button className="icon-btn" aria-label={t('Post a trip')} onClick={() => setOpen(true)}><Plus size={20} /></button>} />
      <p className="small muted">{t('Post where you’re going. Neighbours on your route can ask you to pick something up or drop something off. Payment is held safely in escrow.')}</p>
      <button className="hero row" style={{ padding: 16, width: '100%', textAlign: 'left' }} onClick={() => setOpen(true)}>
        <Car size={26} color="var(--primary-dark)" style={{ position: 'relative', zIndex: 1 }} />
        <div className="grow col" style={{ gap: 2, position: 'relative', zIndex: 1 }}><b>{t('I’m heading somewhere')}</b><span className="small muted">{t('Let neighbours know where you’re going')}</span></div>
      </button>
      {mine.length > 0 && <div className="section-title">{t('My trips')}</div>}
      <div className="grid">{mine.map((x) => <TripCard key={x.id} trip={x} />)}</div>
      <div className="section-title">{t('Neighbours heading your way')}</div>
      <div className="grid">{others.map((x) => <TripCard key={x.id} trip={x} />)}</div>
      {!others.length && <Empty emoji="🚶" title={t('No trips right now')} text={t('Check back later or post your own.')} />}
      <TripSheet open={open} onClose={() => setOpen(false)} onDone={(id) => nav(`/trips/${id}`)} />
    </div>
  );
}

function TripCard({ trip }: { trip: Trip }) {
  const s = useStore();
  const now = useNow();
  const t = useT();
  const u = s.users.find((x) => x.id === trip.userId);
  const reqs = s.tasks.filter((x) => x.tripId === trip.id && x.status !== 'cancelled').length;
  return (
    <Link to={`/trips/${trip.id}`} className="card col fade-in" style={{ gap: 8 }}>
      <div className="row"><Avatar user={u} size={34} /><div className="grow col" style={{ gap: 0 }}><b className="small">{u?.name}</b><span className="tiny muted">{ago(trip.createdAt, now, t)}</span></div><span className="badge b-open">{t('{n} requests', { n: reqs })}</span></div>
      <b>🛒 {t('Heading to {place}', { place: trip.destination })}</b>
      <div className="row small muted" style={{ gap: 12, flexWrap: 'wrap' }}><span><MapPin size={13} /> {t('Delivers around {area}', { area: trip.area })}</span><span><Clock size={13} /> {trip.leavingAt > now ? t('Leaves in {time}', { time: countdown(trip.leavingAt, now, t) }) : t('On the way')}</span></div>
      {trip.note && <span className="small">{trip.note}</span>}
    </Link>
  );
}

function TripSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (id: string) => void }) {
  const me = useMe()!;
  const s = useStore();
  const t = useT();
  const [dest, setDest] = useState('');
  const [area, setArea] = useState(me.location.split(',')[0]);
  const [mins, setMins] = useState(60);
  const [note, setNote] = useState('');
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('Where are you heading?')}</h2>
      {me.places.length > 0 && <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>{me.places.map((p) => <button key={p.id} className={`chip ${dest === p.label ? 'on' : ''}`} onClick={() => { setDest(p.label); setArea(p.area); }}>{p.emoji} {p.label}</button>)}</div>}
      {!me.privacy.savePlaces && <span className="tiny muted">{t('Tip: turn on saved places in Safety & privacy to pick your frequent places here.')}</span>}
      <div className="field"><label>{t('Destination')}</label><input className="input" maxLength={60} value={dest} onChange={(e) => setDest(e.target.value)} placeholder={t('e.g. Supermarket in Kazanchis')} /></div>
      <div className="field"><label>{t('I can deliver around')}</label><input className="input" maxLength={60} value={area} onChange={(e) => setArea(e.target.value)} /></div>
      <div className="field"><label>{t('Leaving in')}</label><div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>{[15, 30, 60, 120, 240].map((m) => <button key={m} className={`chip ${mins === m ? 'on' : ''}`} onClick={() => setMins(m)}>{m < 60 ? t('{n} min', { n: m }) : t('{n} h', { n: m / 60 })}</button>)}</div></div>
      <div className="field"><label>{t('Note')} <span className="muted small">({t('optional')})</span></label><textarea className="input" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Does anyone need something?')} /></div>
      <button className="btn primary block" disabled={dest.trim().length < 2 || area.trim().length < 2} onClick={() => { const r = s.createTrip(dest, area, s.now() + mins * 60000, note); if (typeof r === 'object') return toast(t(r.error)); onClose(); onDone(r); }}>{t('Post trip')}</button>
    </Sheet>
  );
}

export function TripDetail() {
  const { id } = useParams();
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const nav = useNavigate();
  const trip = s.trips.find((x) => x.id === id);
  const [ask, setAsk] = useState(false);
  const [item, setItem] = useState('');
  const [details, setDetails] = useState('');
  const [price, setPrice] = useState('150');
  const [method, setMethod] = useState('telebirr');
  const [kind, setKind] = useState<'pickup' | 'dropoff'>('pickup');
  if (!trip) return <div className="page no-tabs"><BackBar /><Empty emoji="🤷" title={t('Trip not found')} /></div>;
  const owner = s.users.find((u) => u.id === trip.userId)!;
  const mineTrip = trip.userId === me.id;
  const reqs = s.tasks.filter((x) => x.tripId === trip.id && (mineTrip || x.posterId === me.id));
  const p = Number(price) || 0;
  return (
    <div className="page no-tabs">
      <BackBar title={t('Trip')} />
      <div className="card col" style={{ gap: 8 }}>
        <Link to={`/user/${owner.id}`} className="row"><Avatar user={owner} size={40} /><div className="grow col" style={{ gap: 2 }}><b>{owner.name}</b><UserRating userId={owner.id} /></div></Link>
        <h2>🛒 {t('Heading to {place}', { place: trip.destination })}</h2>
        <span className="small muted"><MapPin size={13} /> {t('Delivers around {area}', { area: trip.area })} · <Clock size={13} /> {trip.leavingAt > now ? t('Leaves in {time}', { time: countdown(trip.leavingAt, now, t) }) : t('On the way')}</span>
        {trip.note && <p className="small">{trip.note}</p>}
        {trip.status === 'closed' && <span className="badge b-muted" style={{ alignSelf: 'flex-start' }}>{t('Closed')}</span>}
      </div>
      <div className="section-title">{mineTrip ? t('Requests') : t('My requests')}</div>
      {reqs.map((x) => { const who = s.users.find((u) => u.id === x.posterId); return (
        <div key={x.id} className="card col" style={{ gap: 8 }}>
          <div className="row"><Avatar user={who} size={30} /><b className="grow small">{x.title}</b><StatusBadge status={x.status} /></div>
          <span className="small muted">{x.tripKind === 'dropoff' ? `📦 ${t('Drop-off')}` : `🛍️ ${t('Pickup')}`} · {who?.name} · {money(x.budget)}</span>
          <div className="row" style={{ gap: 8 }}>
            <Link to={`/task/${x.id}`} className="btn outline sm grow">{t('View')}</Link>
            {mineTrip && x.status === 'open' && <button className="btn primary sm grow" onClick={() => { const r = s.acceptTripRequest(x.id); if (r.error) return toast(t(r.error)); toast(t('Accepted. Payment is secured in escrow.')); }}>{t('Accept')}</button>}
          </div>
        </div>
      ); })}
      {!reqs.length && <div className="card flat center small muted">{mineTrip ? t('No requests yet. Neighbours will see your trip.') : t('Ask {name} to bring you something.', { name: owner.name.split(' ')[0] })}</div>}
      <div className="sticky-actions">
        {mineTrip && trip.status === 'open' && <button className="btn outline grow" onClick={() => { s.closeTrip(trip.id); toast(t('Trip closed')); nav('/trips'); }}>{t('Close trip')}</button>}
        {!mineTrip && trip.status === 'open' && me.role === 'member' && <button className="btn primary grow" onClick={() => setAsk(true)}>{t('Ask for something')}</button>}
      </div>
      <Sheet open={ask} onClose={() => setAsk(false)}>
        <h2>{t('What do you need?')}</h2>
        <div className="seg">
          <button className={kind === 'pickup' ? 'on' : ''} onClick={() => setKind('pickup')}>🛍️ {t('Pick up for me')}</button>
          <button className={kind === 'dropoff' ? 'on' : ''} onClick={() => setKind('dropoff')}>📦 {t('Drop off for me')}</button>
        </div>
        <span className="tiny muted">{kind === 'pickup' ? t('They buy or collect something on the way and bring it to you.') : t('They take something from you and drop it at a place on their route.')}</span>
        <div className="field"><label>{t('Item')}</label><input className="input" maxLength={80} value={item} onChange={(e) => setItem(e.target.value)} placeholder={t('e.g. 2 kg sugar and bread')} /></div>
        <div className="field"><label>{t('Details')} <span className="muted small">({t('optional')})</span></label><textarea className="input" maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t('Brand, budget for the items, where to drop off…')} /></div>
        <div className="field"><label>{t('Amount to hold in escrow (ETB)')}</label><input className="input" inputMode="decimal" maxLength={9} value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))} /><span className="tiny muted">{t('Include the cost of the items plus a thank-you for the delivery.')}</span></div>
        <div className="col" style={{ gap: 6 }}>{PAYMENT_METHODS.map((m) => <button key={m.id} className={`option ${method === m.id ? 'on' : ''}`} onClick={() => setMethod(m.id)}><span className="radio" /><b className="grow">{t(m.label)}</b></button>)}</div>
        <button className="btn primary block" disabled={item.trim().length < 3 || p < 50} onClick={() => {
          const r = s.postTask({ title: item.trim(), description: details.trim(), category: 'delivery', location: trip.area, remote: false, dueDate: trip.leavingAt + 3 * HOUR, budget: p, paymentMethod: method, requiresPhoto: false, tripId: trip.id, tripKind: kind });
          if (typeof r === 'object') return toast(t(r.error));
          toast(t('Request sent. {amount} is held in escrow.', { amount: money(p) })); setAsk(false); setItem(''); setDetails('');
        }}>{t('Pay {amount} & ask', { amount: money(p) })}</button>
      </Sheet>
    </div>
  );
}

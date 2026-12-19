import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Car, Clock, Plus, Repeat, Users } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { Avatar, BackBar, Empty, GroupSelect, Sheet, UserRating, WhenFields, defaultWhen, toast, useCanSee, whenTs } from '../components/ui';
import { useT } from '../i18n';
import { PAYMENT_METHODS, WEEKDAYS, amt, whenLabel } from '../lib';
import type { Ride } from '../types';
import { Composer, MessageList } from './Chat';

const seatsLeft = (r: Ride) => r.seats - r.bookings.filter((b) => b.status === 'pending' || b.status === 'confirmed').reduce((a, b) => a + b.seats, 0);
const priceLabel = (r: Ride, t: ReturnType<typeof useT>) => (r.currency === 'FREE' ? `💛 ${t('Free ride')}` : t('{amount} per seat', { amount: amt(r.price, r.currency, t) }));

/** Ride sharing and carpooling: drivers offer seats, neighbours book them. */
export function Rides() {
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const nav = useNavigate();
  const canSee = useCanSee();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'find' | 'mine'>('find');
  const [q, setQ] = useState('');
  const list = s.rides.filter((r) => r.status === 'open' && r.departAt > now && r.driverId !== me.id && canSee(r.driverId, r.groupId)
    && (!q || `${r.from} ${r.to}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.departAt - b.departAt);
  const mine = s.rides.filter((r) => r.driverId === me.id || r.bookings.some((b) => b.userId === me.id && b.status !== 'declined' && b.status !== 'cancelled')).sort((a, b) => b.departAt - a.departAt);
  return (
    <div className="page no-tabs">
      <BackBar title={t('Rides and carpool')} right={me.role === 'member' ? <button className="icon-btn" aria-label={t('Offer a ride')} onClick={() => setOpen(true)}><Plus size={20} /></button> : undefined} />
      <div className="hero col" style={{ gap: 6, padding: 18 }}>
        <b className="z1" style={{ fontSize: 17 }}>{t('Share the ride, share the cost')}</b>
        <span className="small muted z1">{t('Drivers offer empty seats on trips they are already making. Riders pay a fair share through escrow, use points, or ride for free.')}</span>
        {me.role === 'member' && <button className="btn primary sm z1" style={{ alignSelf: 'flex-start', marginTop: 6 }} onClick={() => setOpen(true)}><Car size={16} /> {t('Offer a ride')}</button>}
      </div>
      <div className="seg" style={{ marginTop: 12 }}>
        <button className={tab === 'find' ? 'on' : ''} onClick={() => setTab('find')}>{t('Find a ride')}</button>
        <button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>{t('My rides')}</button>
      </div>
      {tab === 'find' && <input className="input" style={{ marginTop: 12 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Where to? e.g. Bole')} aria-label={t('Where to? e.g. Bole')} />}
      <div className="grid" style={{ marginTop: 12 }}>{(tab === 'find' ? list : mine).map((r) => <RideCard key={r.id} ride={r} />)}</div>
      {tab === 'find' && !list.length && <Empty emoji="🚗" title={t('No rides yet')} text={t('Offer one, or post a ride request from Ask for help.')} />}
      {tab === 'mine' && !mine.length && <Empty emoji="🚗" title={t('No rides yet')} />}
      <RideSheet open={open} onClose={() => setOpen(false)} onDone={(id) => nav(`/rides/${id}`)} />
    </div>
  );
}

export function RideCard({ ride }: { ride: Ride }) {
  const s = useStore();
  const t = useT();
  const u = s.users.find((x) => x.id === ride.driverId);
  const left = seatsLeft(ride);
  return (
    <Link to={`/rides/${ride.id}`} className="card col fade-in" style={{ gap: 8 }}>
      <div className="route"><span className="rdot" /><b className="ellipsis">{ride.from}</b></div>
      <div className="route"><span className="rdot end" /><b className="ellipsis">{ride.to}</b></div>
      <div className="row small muted" style={{ gap: 10, flexWrap: 'wrap' }}>
        <span><Clock size={13} /> {whenLabel(ride.departAt, t.lang)}</span>
        {ride.repeat.length > 0 && <span><Repeat size={13} /> {ride.repeat.map((d) => t(WEEKDAYS[d])).join(' ')}</span>}
      </div>
      <div className="row" style={{ gap: 8 }}>
        <Avatar user={u} size={28} /><span className="small grow ellipsis">{u?.name}</span>
        <span className={`type-badge ${ride.currency === 'FREE' ? 'type-free' : ride.currency === 'PTS' ? 'type-pts' : 'type-paid'}`}>{priceLabel(ride, t)}</span>
      </div>
      <span className="tiny muted"><Users size={12} /> {ride.status !== 'open' ? t(ride.status === 'done' ? 'Finished' : 'Cancelled') : left > 0 ? t('{n} seats left', { n: left }) : t('Full')}</span>
    </Link>
  );
}

function RideSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (id: string) => void }) {
  const me = useMe()!;
  const s = useStore();
  const t = useT();
  const [from, setFrom] = useState(me.location.split(',')[0]);
  const [to, setTo] = useState('');
  const [when, setWhen] = useState(defaultWhen(1, '08:00'));
  const [seats, setSeats] = useState(2);
  const [currency, setCurrency] = useState<Ride['currency']>('ETB');
  const [price, setPrice] = useState('50');
  const [repeat, setRepeat] = useState<number[]>([]);
  const [note, setNote] = useState('');
  const [groupId, setGroupId] = useState('');
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('Offer a ride')}</h2>
      {me.places.length > 0 && <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>{me.places.map((p) => <button key={p.id} className={`chip ${to === p.label ? 'on' : ''}`} onClick={() => setTo(p.label)}>{p.emoji} {p.label}</button>)}</div>}
      <div className="form-grid">
        <div className="field"><label>{t('From')}</label><input className="input" maxLength={60} value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div className="field"><label>{t('To')}</label><input className="input" maxLength={60} value={to} onChange={(e) => setTo(e.target.value)} placeholder={t('e.g. Bole Airport')} /></div>
      </div>
      <WhenFields value={when} onChange={setWhen} />
      <div className="field"><label>{t('Repeat (carpool)')} <span className="muted small">({t('optional')})</span></label>
        <div className="row" style={{ gap: 4, flexWrap: 'wrap' }}>{WEEKDAYS.map((d, i) => <button key={d} className={`chip ${repeat.includes(i) ? 'on' : ''}`} style={{ padding: '6px 10px' }} onClick={() => setRepeat(repeat.includes(i) ? repeat.filter((x) => x !== i) : [...repeat, i])}>{t(d)}</button>)}</div>
      </div>
      <div className="field"><label>{t('Free seats')}</label><div className="row" style={{ gap: 6 }}>{[1, 2, 3, 4].map((n) => <button key={n} className={`chip ${seats === n ? 'on' : ''}`} onClick={() => setSeats(n)}>{n}</button>)}</div></div>
      <div className="seg">
        <button className={currency === 'ETB' ? 'on' : ''} onClick={() => { setCurrency('ETB'); setPrice('50'); }}>💵 {t('Paid')}</button>
        <button className={currency === 'PTS' ? 'on' : ''} onClick={() => { setCurrency('PTS'); setPrice('20'); }}>🎁 {t('Points')}</button>
        <button className={currency === 'FREE' ? 'on' : ''} onClick={() => setCurrency('FREE')}>💛 {t('Free')}</button>
      </div>
      {currency !== 'FREE' ? (
        <div className="field"><label>{currency === 'ETB' ? t('Cost share per seat (ETB)') : t('Points per seat')}</label><input className="input" inputMode="decimal" maxLength={6} value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))} /><span className="tiny muted">{t('Cover fuel only. Egeza takes no commission on shared rides.')}</span></div>
      ) : <span className="tiny muted">{t('You earn {n} points for each neighbour you drive for free.', { n: 10 })}</span>}
      <GroupSelect value={groupId} onChange={setGroupId} />
      <div className="field"><label>{t('Note')} <span className="muted small">({t('optional')})</span></label><textarea className="input" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Car, luggage space, pickup point…')} /></div>
      <button className="btn primary block" disabled={from.trim().length < 2 || to.trim().length < 2} onClick={() => {
        const r = s.offerRide({ from, to, departAt: whenTs(when, s.clockOffset), seats, price: Number(price) || 0, currency, repeat, note, groupId });
        if (typeof r === 'object') return toast(t(r.error));
        toast(t('Ride posted')); onClose(); onDone(r);
      }}>{t('Post ride')}</button>
    </Sheet>
  );
}

export function RideDetail() {
  const { id } = useParams();
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const canSee = useCanSee();
  const [book, setBook] = useState(false);
  const [n, setN] = useState(1);
  const [method, setMethod] = useState('telebirr');
  const ride = s.rides.find((x) => x.id === id);
  if (!ride || !canSee(ride.driverId, ride.groupId)) return <div className="page no-tabs"><BackBar /><Empty emoji="🤷" title={t('Ride not found')} /></div>;
  const driver = s.users.find((u) => u.id === ride.driverId)!;
  const mine = ride.driverId === me.id;
  const myB = ride.bookings.find((b) => b.userId === me.id && (b.status === 'pending' || b.status === 'confirmed' || b.status === 'completed'));
  const left = seatsLeft(ride);
  const inChat = mine ? ride.bookings.some((b) => b.status === 'confirmed' || b.status === 'completed') : myB && myB.status !== 'pending';
  const total = ride.currency === 'FREE' ? 0 : ride.price * n;
  return (
    <div className="page no-tabs" style={{ paddingBottom: inChat ? 100 : undefined }}>
      <BackBar title={t('Ride')} />
      <div className="card col" style={{ gap: 10 }}>
        <div className="route"><span className="rdot" /><b>{ride.from}</b></div>
        <div className="route"><span className="rdot end" /><b>{ride.to}</b></div>
        <span className="small"><Clock size={13} /> {whenLabel(ride.departAt, t.lang)}{ride.repeat.length > 0 && <> · <Repeat size={13} /> {ride.repeat.map((d) => t(WEEKDAYS[d])).join(' ')}</>}</span>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <span className={`type-badge ${ride.currency === 'FREE' ? 'type-free' : ride.currency === 'PTS' ? 'type-pts' : 'type-paid'}`}>{priceLabel(ride, t)}</span>
          <span className="badge b-muted"><Users size={12} /> {left > 0 ? t('{n} seats left', { n: left }) : t('Full')}</span>
          {ride.status !== 'open' && <span className="badge b-done">{t(ride.status === 'done' ? 'Finished' : 'Cancelled')}</span>}
        </div>
        {ride.note && <p className="small" style={{ margin: 0 }}>{ride.note}</p>}
        <Link to={`/user/${driver.id}`} className="row"><Avatar user={driver} size={40} /><div className="grow col" style={{ gap: 2 }}><b>{driver.name}</b><UserRating userId={driver.id} /></div><span className="tiny muted">{t('Driver')}</span></Link>
      </div>

      {mine && (
        <>
          <div className="section-title">{t('Riders')}</div>
          {ride.bookings.filter((b) => b.status !== 'cancelled').map((b) => { const u = s.users.find((x) => x.id === b.userId); return (
            <div key={b.id} className="card row" style={{ gap: 10 }}>
              <Avatar user={u} size={34} /><div className="grow col" style={{ gap: 1, minWidth: 0 }}><b className="small">{u?.name}</b><span className="tiny muted">{t('{n} seat(s)', { n: b.seats })} · {t(b.status === 'pending' ? 'Waiting' : b.status === 'confirmed' ? 'Confirmed' : b.status === 'completed' ? 'Finished' : 'Declined')}</span></div>
              {b.status === 'pending' && ride.status === 'open' && <>
                <button className="btn outline sm" onClick={() => { const r = s.decideBooking(ride.id, b.id, false); if (r.error) toast(t(r.error)); }}>{t('Decline')}</button>
                <button className="btn primary sm" onClick={() => { const r = s.decideBooking(ride.id, b.id, true); if (r.error) return toast(t(r.error)); toast(t('Seat confirmed')); }}>{t('Confirm')}</button>
              </>}
            </div>
          ); })}
          {!ride.bookings.some((b) => b.status !== 'cancelled') && <div className="card flat center small muted">{t('No requests yet. Neighbours going your way will see your ride.')}</div>}
          {ride.status === 'open' && (
            <div className="row" style={{ gap: 8, marginTop: 12 }}>
              <button className="btn outline grow" onClick={() => { s.cancelRide(ride.id); toast(t('Ride cancelled. Riders were refunded.')); }}>{t('Cancel ride')}</button>
              <button className="btn primary grow" disabled={now < ride.departAt} onClick={() => { const r = s.completeRide(ride.id); if (r.error) return toast(t(r.error)); toast(t('Ride finished. Thank you for sharing! 💛')); }}>{t('Finish ride')}</button>
            </div>
          )}
          {ride.status === 'open' && now < ride.departAt && <p className="tiny muted center">{t('Riders’ payments are released to you when you finish the ride.')}</p>}
        </>
      )}

      {!mine && myB && (
        <div className="card col" style={{ gap: 6, marginTop: 12 }}>
          <b>{myB.status === 'pending' ? t('Waiting for the driver to confirm') : myB.status === 'confirmed' ? t('Your seat is confirmed') : t('Ride finished')}</b>
          <span className="small muted">{t('{n} seat(s)', { n: myB.seats })}{myB.paid > 0 ? ` · ${amt(myB.paid, ride.currency, t)} ${ride.currency === 'ETB' ? t('held in escrow') : ''}` : ''}</span>
          {(myB.status === 'pending' || myB.status === 'confirmed') && <button className="btn outline sm" style={{ alignSelf: 'flex-start' }} onClick={() => { const r = s.cancelBooking(ride.id, myB.id); if (r.error) return toast(t(r.error)); toast(t('Seat cancelled. You were refunded in full.')); }}>{t('Cancel my seat')}</button>}
        </div>
      )}

      {inChat && <>
        <div className="note small" style={{ marginTop: 12 }}>{t('Share your live trip with a trusted contact from Safety & privacy. Never ride if the car or driver doesn’t match the profile.')}</div>
        <div className="section-title">{t('Messages')}</div>
        <MessageList threadId={`ride:${ride.id}`} />
        <Composer threadId={`ride:${ride.id}`} disabled={ride.status === 'cancelled'} />
      </>}

      {!mine && !myB && me.role === 'member' && ride.status === 'open' && ride.departAt > now && left > 0 && (
        <div className="sticky-actions"><button className="btn primary grow" onClick={() => setBook(true)}>{t('Book a seat')}</button></div>
      )}

      <Sheet open={book} onClose={() => setBook(false)}>
        <h2>{t('Book a seat')}</h2>
        <div className="field"><label>{t('Seats')}</label><div className="row" style={{ gap: 6 }}>{Array.from({ length: Math.min(4, left) }, (_, i) => i + 1).map((k) => <button key={k} className={`chip ${n === k ? 'on' : ''}`} onClick={() => setN(k)}>{k}</button>)}</div></div>
        {ride.currency === 'ETB' && <div className="col" style={{ gap: 6 }}>{PAYMENT_METHODS.map((m) => <button key={m.id} className={`option ${method === m.id ? 'on' : ''}`} onClick={() => setMethod(m.id)}><span className="radio" /><b className="grow">{t(m.label)}</b></button>)}</div>}
        <span className="tiny muted">{ride.currency === 'FREE' ? t('This ride is free. Say thanks and rate the driver afterwards.') : t('Held safely until the ride is finished. Full refund if the driver declines or cancels, or if you cancel more than an hour before.')}</span>
        <button className="btn primary block" onClick={() => { const r = s.bookRide(ride.id, n, method); if (r.error) return toast(t(r.error)); setBook(false); toast(t('Request sent')); }}>{ride.currency === 'FREE' ? t('Request seat') : t('Pay {amount} & request', { amount: amt(total, ride.currency, t) })}</button>
      </Sheet>
    </div>
  );
}

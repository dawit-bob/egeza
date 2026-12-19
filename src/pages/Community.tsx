import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CalendarDays, Clock, MapPin, Plus, Trophy, Users } from 'lucide-react';
import { challengeProgress, useMe, useNow, useStore } from '../store';
import { Avatar, BackBar, Empty, GroupSelect, Sheet, UserRating, WhenFields, defaultWhen, toast, useCanSee, whenTs } from '../components/ui';
import { useT } from '../i18n';
import { CHALLENGE_METRICS, EVENT_KINDS, POINTS, dateLabel, monthKey, whenLabel } from '../lib';
import type { CommunityEvent } from '../types';

const evKind = (id: string) => EVENT_KINDS.find((k) => k.id === id) ?? EVENT_KINDS[2];
/** "2026-12" → "December 2026" in the current language. */
export const monthName = (m: string, lang: string) => {
  const [y, mo] = m.split('-').map(Number);
  try { return new Date(y, mo - 1, 15).toLocaleDateString(lang === 'am' ? 'am-ET' : lang === 'om' ? 'om-ET' : 'en-GB', { month: 'long', year: 'numeric' }); } catch { return m; }
};

/** Kindness Awards, sponsored challenges and community events. */
export function Community() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as 'events' | 'awards' | 'challenges') || 'events';
  return (
    <div className="page no-tabs">
      <BackBar title={t('Community')} />
      <div className="seg">
        <button className={tab === 'events' ? 'on' : ''} onClick={() => setParams({ tab: 'events' }, { replace: true })}>📅 {t('Events')}</button>
        <button className={tab === 'awards' ? 'on' : ''} onClick={() => setParams({ tab: 'awards' }, { replace: true })}>🏆 {t('Awards')}</button>
        <button className={tab === 'challenges' ? 'on' : ''} onClick={() => setParams({ tab: 'challenges' }, { replace: true })}>🎯 {t('Challenges')}</button>
      </div>
      {tab === 'events' && <Events />}
      {tab === 'awards' && <Awards />}
      {tab === 'challenges' && <Challenges />}
    </div>
  );
}

function Events() {
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const nav = useNavigate();
  const canSee = useCanSee();
  const [open, setOpen] = useState(false);
  const up = s.events.filter((e) => e.status === 'upcoming' && canSee(e.organizerId, e.groupId)).sort((a, b) => a.at - b.at);
  const past = s.events.filter((e) => e.status === 'done' && canSee(e.organizerId, e.groupId) && now - e.at < 60 * 86400000).slice(0, 5);
  return (
    <>
      <div className="hero col" style={{ gap: 6, padding: 18, marginTop: 12 }}>
        <b className="z1" style={{ fontSize: 17 }}>{t('Clean-ups, donation drives and get-togethers')}</b>
        <span className="small muted z1">{t('Join an event near you. Attendees earn {a} points and organisers {b}.', { a: POINTS.eventAttend, b: POINTS.eventHost })}</span>
        {me.role === 'member' && <button className="btn primary sm z1" style={{ alignSelf: 'flex-start', marginTop: 6 }} onClick={() => setOpen(true)}><Plus size={16} /> {t('Organise an event')}</button>}
      </div>
      <div className="section-title">{t('Coming up')}</div>
      <div className="grid">{up.map((e) => <EventCard key={e.id} e={e} />)}</div>
      {!up.length && <Empty emoji="📅" title={t('No events yet')} text={t('Organise the first one for your neighbourhood.')} />}
      {past.length > 0 && <><div className="section-title">{t('Recently')}</div><div className="grid">{past.map((e) => <EventCard key={e.id} e={e} />)}</div></>}
      <EventSheet open={open} onClose={() => setOpen(false)} onDone={(id) => nav(`/events/${id}`)} />
    </>
  );
}

function EventCard({ e }: { e: CommunityEvent }) {
  const s = useStore();
  const t = useT();
  const g = e.groupId && s.groups.find((x) => x.id === e.groupId);
  return (
    <Link to={`/events/${e.id}`} className="card row fade-in" style={{ gap: 12, alignItems: 'flex-start' }}>
      <span className="item-thumb">{evKind(e.kind).emoji}</span>
      <div className="grow col" style={{ gap: 4, minWidth: 0 }}>
        <b className="ellipsis">{e.title}</b>
        <span className="tiny muted"><CalendarDays size={11} /> {whenLabel(e.at, t.lang)}</span>
        <span className="tiny muted ellipsis"><MapPin size={11} /> {e.place}</span>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', minWidth: 0 }}><span className="badge b-open"><Users size={11} /> {t('{n} going', { n: e.attendees.length })}</span>{g && <span className="badge b-muted ellipsis" style={{ maxWidth: '100%' }}>🏢 {g.name}</span>}</div>
      </div>
    </Link>
  );
}

function EventSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (id: string) => void }) {
  const s = useStore();
  const t = useT();
  const [kind, setKind] = useState<CommunityEvent['kind']>('cleanup');
  const [title, setTitle] = useState('');
  const [about, setAbout] = useState('');
  const [place, setPlace] = useState('');
  const [when, setWhen] = useState(defaultWhen(3, '09:00'));
  const [cap, setCap] = useState(20);
  const [groupId, setGroupId] = useState('');
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('Organise an event')}</h2>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>{EVENT_KINDS.map((k) => <button key={k.id} className={`chip ${kind === k.id ? 'on' : ''}`} onClick={() => setKind(k.id)}>{k.emoji} {t(k.label)}</button>)}</div>
      <div className="field"><label>{t('Title')}</label><input className="input" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'cleanup' ? t('e.g. Saturday street clean-up') : kind === 'donation' ? t('e.g. Winter clothes drive') : t('e.g. Neighbours’ coffee morning')} /></div>
      <div className="field"><label>{t('Place')}</label><input className="input" maxLength={80} value={place} onChange={(e) => setPlace(e.target.value)} /></div>
      <WhenFields value={when} onChange={setWhen} />
      <div className="field"><label>{t('Up to how many people?')}</label><div className="row" style={{ gap: 6 }}>{[10, 20, 50, 100].map((n) => <button key={n} className={`chip ${cap === n ? 'on' : ''}`} onClick={() => setCap(n)}>{n}</button>)}</div></div>
      <GroupSelect value={groupId} onChange={setGroupId} />
      <div className="field"><label>{t('Details')} <span className="muted small">({t('optional')})</span></label><textarea className="input" maxLength={500} value={about} onChange={(e) => setAbout(e.target.value)} placeholder={t('What to bring, who it helps…')} /></div>
      <button className="btn primary block" disabled={title.trim().length < 3 || place.trim().length < 2} onClick={() => {
        const r = s.createEvent({ kind, title, about, place, at: whenTs(when, s.clockOffset), capacity: cap, groupId });
        if (typeof r === 'object') return toast(t(r.error));
        toast(t('Event created')); setTitle(''); setAbout(''); setPlace(''); onClose(); onDone(r);
      }}>{t('Create event')}</button>
    </Sheet>
  );
}

export function EventDetail() {
  const { id } = useParams();
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const canSee = useCanSee();
  const e = s.events.find((x) => x.id === id);
  if (!e || !canSee(e.organizerId, e.groupId)) return <div className="page no-tabs"><BackBar /><Empty emoji="🤷" title={t('Not found')} /></div>;
  const org = s.users.find((u) => u.id === e.organizerId)!;
  const mine = e.organizerId === me.id;
  const going = e.attendees.some((a) => a.userId === me.id);
  const started = now >= e.at;
  const g = e.groupId && s.groups.find((x) => x.id === e.groupId);
  return (
    <div className="page no-tabs">
      <BackBar title={t(evKind(e.kind).label)} />
      <div className="card col" style={{ gap: 8 }}>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}><span className="badge b-open">{evKind(e.kind).emoji} {t(evKind(e.kind).label)}</span>{g && <span className="badge b-muted">🏢 {g.name}</span>}{e.status !== 'upcoming' && <span className="badge b-done">{t(e.status === 'done' ? 'Finished' : 'Cancelled')}</span>}</div>
        <h2 style={{ margin: 0 }}>{e.title}</h2>
        <span className="small"><Clock size={13} /> {whenLabel(e.at, t.lang)}</span>
        <span className="small"><MapPin size={13} /> {e.place}</span>
        {e.about && <p className="small" style={{ margin: 0 }}>{e.about}</p>}
        <Link to={`/user/${org.id}`} className="row"><Avatar user={org} size={36} /><div className="grow col" style={{ gap: 2 }}><b className="small">{org.name}</b><UserRating userId={org.id} /></div><span className="tiny muted">{t('Organiser')}</span></Link>
      </div>
      <div className="section-title">{t('{n} going', { n: e.attendees.length })} · {t('{n} spots', { n: e.capacity })}</div>
      {mine && e.status === 'upcoming' && started && <p className="small muted">{t('Tick who came, then close the event to give them points.')}</p>}
      <div className="col" style={{ gap: 8 }}>
        {e.attendees.map((a) => { const u = s.users.find((x) => x.id === a.userId); return (
          <div key={a.userId} className="card row" style={{ gap: 10, padding: 12 }}>
            <Avatar user={u} size={30} /><b className="grow small">{u?.name}{a.userId === e.organizerId ? ` · ${t('Organiser')}` : ''}</b>
            {a.attended && <span className="badge b-done">✓ {t('Came')}</span>}
            {mine && e.status === 'upcoming' && started && a.userId !== e.organizerId && <button className={`btn sm ${a.attended ? 'outline' : 'primary'}`} onClick={() => s.markAttendance(e.id, a.userId, !a.attended)}>{a.attended ? t('Undo') : t('Came')}</button>}
          </div>
        ); })}
      </div>
      {mine && e.status === 'upcoming' && (
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <button className="btn outline grow" onClick={() => { s.cancelEvent(e.id); toast(t('Cancelled')); }}>{t('Cancel event')}</button>
          <button className="btn primary grow" disabled={!started} onClick={() => { const r = s.closeEvent(e.id); if (r.error) return toast(t(r.error)); toast(t('Event closed. Thank you for organising! 💛')); }}>{t('Close event')}</button>
        </div>
      )}
      {!mine && me.role === 'member' && e.status === 'upcoming' && (
        <div className="sticky-actions">
          {going ? <button className="btn outline grow" onClick={() => { s.rsvpEvent(e.id, false); toast(t('You’re no longer going')); }}>{t('I can’t make it')}</button>
            : <button className="btn primary grow" disabled={e.attendees.length >= e.capacity} onClick={() => { const r = s.rsvpEvent(e.id, true); if (r.error) return toast(t(r.error)); toast(t('See you there!')); }}>{t('I’m going')}</button>}
        </div>
      )}
    </div>
  );
}

function Awards() {
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const month = monthKey(now);
  const mine = s.nominations.find((n) => n.fromId === me.id && n.month === month);
  const latest = [...s.awards].sort((a, b) => b.month.localeCompare(a.month));
  const people = s.users.filter((u) => u.role === 'member' && u.id !== me.id && u.verified.id && !me.blocked.includes(u.id) && !u.blocked.includes(me.id));
  const count = s.nominations.filter((n) => n.month === month).length;
  return (
    <>
      {latest[0] && (() => { const w = s.users.find((u) => u.id === latest[0].userId); return (
        <Link to={`/user/${w?.id}`} className="trophy col" style={{ gap: 8, marginTop: 12, alignItems: 'center', textAlign: 'center' }}>
          <Trophy size={30} color="#B8860B" />
          <span className="tiny muted bold">{t('Kindness Award · {month}', { month: monthName(latest[0].month, t.lang) })}</span>
          <Avatar user={w} size={60} />
          <h2 style={{ margin: 0 }}>{w?.name}</h2>
          <span className="small">“{latest[0].citation}”</span>
        </Link>
      ); })()}
      <div className="card col" style={{ gap: 8, marginTop: 12 }}>
        <b>{t('Nominate a kind neighbour for {month}', { month: monthName(month, t.lang) })}</b>
        <span className="small muted">{t('Each member can nominate one person a month. Egeza picks a winner from the nominations, who gets {n} points and the award badge.', { n: POINTS.award })}</span>
        <span className="tiny muted">{t('{n} nominations so far this month', { n: count })}</span>
        {mine ? <div className="note small">{t('You nominated {name} this month. Thank you!', { name: s.users.find((u) => u.id === mine.toId)?.name ?? '' })}</div>
          : me.role === 'member' && <button className="btn primary" onClick={() => setOpen(true)}>🏆 {t('Nominate someone')}</button>}
      </div>
      {latest.length > 1 && <div className="section-title">{t('Past winners')}</div>}
      {latest.slice(1).map((a) => { const w = s.users.find((u) => u.id === a.userId); return (
        <div key={a.month} className="card row" style={{ gap: 10 }}><Avatar user={w} size={34} /><div className="grow col" style={{ gap: 1 }}><b className="small">{w?.name}</b><span className="tiny muted">{monthName(a.month, t.lang)}</span></div><span>🏆</span></div>
      ); })}
      <Sheet open={open} onClose={() => setOpen(false)}>
        <h2>{t('Nominate someone')}</h2>
        <div className="field"><label>{t('Who?')}</label><select className="input" value={to} onChange={(e) => setTo(e.target.value)}><option value="">{t('Choose a neighbour')}</option>{people.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
        <div className="field"><label>{t('What did they do?')}</label><textarea className="input" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('e.g. Walked my mother to the clinic every week')} /></div>
        <button className="btn primary block" disabled={!to || reason.trim().length < 10} onClick={() => { const r = s.nominate(to, reason); if (r.error) return toast(t(r.error)); setOpen(false); toast(t('Nomination sent. Thank you!')); }}>{t('Send nomination')}</button>
      </Sheet>
    </>
  );
}

function Challenges() {
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const list = s.challenges.filter((c) => c.active && now <= c.endAt + 7 * 86400000);
  return (
    <>
      <p className="small muted" style={{ marginTop: 12 }}>{t('Sponsored by local partners. Join, do the good deeds, then claim your points.')}</p>
      {list.map((c) => {
        const p = s.partners.find((x) => x.id === c.partnerId);
        const joined = c.joined.includes(me.id);
        const claimed = c.claimed.includes(me.id);
        const prog = challengeProgress(s, c, me.id);
        return (
          <div key={c.id} className="card col" style={{ gap: 8 }}>
            <div className="row between">{p ? <span className="tiny muted bold">{t('Sponsored by {name}', { name: p.name })}</span> : <span />}<span className="badge b-review">+{c.reward} {t('pts')}</span></div>
            <b>🎯 {c.title}</b>
            {c.about && <span className="small muted">{c.about}</span>}
            <span className="tiny muted">{t(CHALLENGE_METRICS[c.metric])} · {t('Ends {date}', { date: dateLabel(c.endAt, t.lang) })}</span>
            {joined && <><div className="progress-bar"><div style={{ width: `${Math.min(100, (prog / c.target) * 100)}%` }} /></div><span className="tiny bold">{t('{a} of {b} done', { a: Math.min(prog, c.target), b: c.target })}</span></>}
            {me.role === 'member' && (claimed ? <span className="badge b-done" style={{ alignSelf: 'flex-start' }}>✓ {t('Reward claimed')}</span>
              : !joined ? <button className="btn primary sm" disabled={now > c.endAt} onClick={() => { const r = s.joinChallenge(c.id); if (r.error) return toast(t(r.error)); toast(t('You joined the challenge')); }}>{t('Join challenge')}</button>
              : <button className="btn accent sm" disabled={prog < c.target} onClick={() => { const r = s.claimChallenge(c.id); if (r.error) return toast(t(r.error)); toast(t('+{n} points! 🎉', { n: c.reward })); }}>{t('Claim {n} points', { n: c.reward })}</button>)}
          </div>
        );
      })}
      {!list.length && <Empty emoji="🎯" title={t('No challenges right now')} />}
    </>
  );
}

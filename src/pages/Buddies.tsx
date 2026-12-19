import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, MapPin, Plus, Users } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { Avatar, BackBar, Empty, GroupSelect, Sheet, UserRating, WhenFields, defaultWhen, toast, useCanSee, whenTs } from '../components/ui';
import { useT } from '../i18n';
import { ACTIVITIES, whenLabel } from '../lib';
import type { Meetup } from '../types';
import { Composer, MessageList } from './Chat';

const act = (id: string) => ACTIVITIES.find((a) => a.id === id) ?? ACTIVITIES[3];

/** Companions: walking, workout and study buddies. */
export function Buddies() {
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const nav = useNavigate();
  const canSee = useCanSee();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('');
  const list = s.meetups.filter((m) => m.status === 'open' && m.at > now && canSee(m.hostId, m.groupId) && (!kind || m.activity === kind)).sort((a, b) => a.at - b.at);
  return (
    <div className="page no-tabs">
      <BackBar title={t('Companions')} right={me.role === 'member' ? <button className="icon-btn" aria-label={t('Find a buddy')} onClick={() => setOpen(true)}><Plus size={20} /></button> : undefined} />
      <div className="hero col" style={{ gap: 6, padding: 18 }}>
        <b className="z1" style={{ fontSize: 17 }}>{t('Walk, work out or study together')}</b>
        <span className="small muted z1">{t('Find verified neighbours to keep you company. Always meet in a public place.')}</span>
        {me.role === 'member' && <button className="btn primary sm z1" style={{ alignSelf: 'flex-start', marginTop: 6 }} onClick={() => setOpen(true)}><Plus size={16} /> {t('Find a buddy')}</button>}
      </div>
      <div className="chips">
        <button className={`chip ${!kind ? 'on' : ''}`} onClick={() => setKind('')}>{t('All')}</button>
        {ACTIVITIES.map((a) => <button key={a.id} className={`chip ${kind === a.id ? 'on' : ''}`} onClick={() => setKind(a.id)}>{a.emoji} {t(a.label)}</button>)}
      </div>
      <div className="grid">{list.map((m) => <MeetupCard key={m.id} m={m} />)}</div>
      {!list.length && <Empty emoji="🚶" title={t('Nothing planned yet')} text={t('Start one and neighbours can ask to join.')} />}
      <MeetupSheet open={open} onClose={() => setOpen(false)} onDone={(id) => nav(`/buddies/${id}`)} />
    </div>
  );
}

function MeetupCard({ m }: { m: Meetup }) {
  const s = useStore();
  const t = useT();
  const host = s.users.find((u) => u.id === m.hostId);
  const going = m.joiners.filter((j) => j.status === 'approved').length;
  return (
    <Link to={`/buddies/${m.id}`} className="card row fade-in" style={{ gap: 12, alignItems: 'flex-start' }}>
      <span className="item-thumb">{act(m.activity).emoji}</span>
      <div className="grow col" style={{ gap: 4, minWidth: 0 }}>
        <b className="ellipsis">{m.title}</b>
        <span className="tiny muted"><Clock size={11} /> {whenLabel(m.at, t.lang)} · <MapPin size={11} /> {m.place}</span>
        <span className="tiny muted">{host?.name.split(' ')[0]} · <Users size={11} /> {t('{a} of {b} spots taken', { a: going, b: m.spots })}</span>
      </div>
    </Link>
  );
}

function MeetupSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (id: string) => void }) {
  const s = useStore();
  const t = useT();
  const [activity, setActivity] = useState<Meetup['activity']>('walk');
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState('');
  const [when, setWhen] = useState(defaultWhen(1, '06:30'));
  const [spots, setSpots] = useState(3);
  const [note, setNote] = useState('');
  const [groupId, setGroupId] = useState('');
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('Find a buddy')}</h2>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>{ACTIVITIES.map((a) => <button key={a.id} className={`chip ${activity === a.id ? 'on' : ''}`} onClick={() => setActivity(a.id)}>{a.emoji} {t(a.label)}</button>)}</div>
      <div className="field"><label>{t('What’s the plan?')}</label><input className="input" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={activity === 'study' ? t('e.g. Exam prep for Grade 12 chemistry') : activity === 'workout' ? t('e.g. Evening jog at Meskel Square') : t('e.g. Morning walk around the neighbourhood')} /></div>
      <div className="field"><label>{t('Public meeting place')}</label><input className="input" maxLength={80} value={place} onChange={(e) => setPlace(e.target.value)} placeholder={t('e.g. Edna Mall entrance')} /></div>
      <WhenFields value={when} onChange={setWhen} />
      <div className="field"><label>{t('How many people can join?')}</label><div className="row" style={{ gap: 6 }}>{[1, 2, 3, 5, 8].map((n) => <button key={n} className={`chip ${spots === n ? 'on' : ''}`} onClick={() => setSpots(n)}>{n}</button>)}</div></div>
      <GroupSelect value={groupId} onChange={setGroupId} />
      <div className="field"><label>{t('Note')} <span className="muted small">({t('optional')})</span></label><textarea className="input" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Pace, level, what to bring…')} /></div>
      <button className="btn primary block" disabled={title.trim().length < 3 || place.trim().length < 2} onClick={() => {
        const r = s.hostMeetup({ activity, title, place, at: whenTs(when, s.clockOffset), spots, note, groupId });
        if (typeof r === 'object') return toast(t(r.error));
        toast(t('Posted. You’ll approve who joins.')); setTitle(''); setPlace(''); onClose(); onDone(r);
      }}>{t('Post')}</button>
    </Sheet>
  );
}

export function MeetupDetail() {
  const { id } = useParams();
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const canSee = useCanSee();
  const m = s.meetups.find((x) => x.id === id);
  if (!m || !canSee(m.hostId, m.groupId)) return <div className="page no-tabs"><BackBar /><Empty emoji="🤷" title={t('Not found')} /></div>;
  const host = s.users.find((u) => u.id === m.hostId)!;
  const mine = m.hostId === me.id;
  const myJ = m.joiners.find((j) => j.userId === me.id);
  const approved = m.joiners.filter((j) => j.status === 'approved');
  const inChat = mine ? approved.length > 0 : myJ?.status === 'approved';
  return (
    <div className="page no-tabs" style={{ paddingBottom: inChat ? 100 : undefined }}>
      <BackBar title={t(act(m.activity).label)} />
      <div className="card col" style={{ gap: 8 }}>
        <div className="row" style={{ gap: 6 }}><span className="badge b-open">{act(m.activity).emoji} {t(act(m.activity).label)}</span>{m.status !== 'open' && <span className="badge b-muted">{t(m.status === 'cancelled' ? 'Cancelled' : 'Finished')}</span>}</div>
        <h2 style={{ margin: 0 }}>{m.title}</h2>
        <span className="small"><Clock size={13} /> {whenLabel(m.at, t.lang)}</span>
        <span className="small"><MapPin size={13} /> {m.place}</span>
        {m.note && <p className="small" style={{ margin: 0 }}>{m.note}</p>}
        <Link to={`/user/${host.id}`} className="row"><Avatar user={host} size={38} /><div className="grow col" style={{ gap: 2 }}><b className="small">{host.name}</b><UserRating userId={host.id} /></div><span className="tiny muted">{t('Host')}</span></Link>
        <div className="row" style={{ gap: 4 }}>{approved.map((j) => <Avatar key={j.userId} user={s.users.find((u) => u.id === j.userId)} size={28} />)}<span className="small muted">{t('{a} of {b} spots taken', { a: approved.length, b: m.spots })}</span></div>
      </div>
      <div className="note small" style={{ marginTop: 12 }}>{t('Meet in a public place, tell someone where you’re going, and use SOS if you ever feel unsafe.')}</div>

      {mine && m.status === 'open' && (
        <>
          <div className="section-title">{t('Requests to join')}</div>
          {m.joiners.filter((j) => j.status === 'pending').map((j) => { const u = s.users.find((x) => x.id === j.userId); return (
            <div key={j.userId} className="card row" style={{ gap: 10 }}>
              <Avatar user={u} size={34} /><div className="grow col" style={{ gap: 1 }}><b className="small">{u?.name}</b><UserRating userId={j.userId} /></div>
              <button className="btn outline sm" onClick={() => s.decideJoin(m.id, j.userId, false)}>{t('Decline')}</button>
              <button className="btn primary sm" onClick={() => { const r = s.decideJoin(m.id, j.userId, true); if (r.error) toast(t(r.error)); }}>{t('Approve')}</button>
            </div>
          ); })}
          {!m.joiners.some((j) => j.status === 'pending') && <div className="card flat center small muted">{t('No new requests.')}</div>}
          <button className="btn ghost block" style={{ marginTop: 12 }} onClick={() => { s.cancelMeetup(m.id); toast(t('Cancelled')); }}>{t('Cancel plan')}</button>
        </>
      )}

      {inChat && <>
        <div className="section-title">{t('Messages')}</div>
        <MessageList threadId={`meet:${m.id}`} />
        <Composer threadId={`meet:${m.id}`} disabled={m.status !== 'open'} />
      </>}

      {!mine && me.role === 'member' && m.status === 'open' && m.at > now && (
        !myJ || myJ.status === 'declined' ? (
          <div className="sticky-actions"><button className="btn primary grow" disabled={myJ?.status === 'declined'} onClick={() => { const r = s.joinMeetup(m.id); if (r.error) return toast(t(r.error)); toast(t('Request sent')); }}>{t('Ask to join')}</button></div>
        ) : (
          <div className="card row" style={{ marginTop: 12 }}><span className="grow small bold">{myJ.status === 'pending' ? t('Waiting for the host to approve') : t('You’re in! See you there.')}</span><button className="btn outline sm" onClick={() => { s.leaveMeetup(m.id); toast(t('You left')); }}>{t('Leave')}</button></div>
        )
      )}
    </div>
  );
}

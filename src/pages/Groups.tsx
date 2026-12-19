import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Building2, Home, MapPin, ShieldCheck, Users } from 'lucide-react';
import { useMe, useStore } from '../store';
import { Avatar, BackBar, Empty, Sheet, TaskCard, toast } from '../components/ui';
import { useT } from '../i18n';
import type { Group } from '../types';
import { ItemCard } from './Board';

const myStatus = (g: Group, userId: string) => g.members.find((m) => m.userId === userId)?.status;

/** Building and neighbourhood groups, verified by address. */
export function Groups() {
  const me = useMe()!;
  const groups = useStore((s) => s.groups);
  const t = useT();
  const mine = groups.filter((g) => myStatus(g, me.id) === 'verified' || myStatus(g, me.id) === 'pending');
  const others = groups.filter((g) => !mine.includes(g));
  return (
    <div className="page no-tabs">
      <BackBar title={t('My neighborhood')} />
      <div className="hero col" style={{ gap: 6, padding: 18 }}>
        <b style={{ position: 'relative', zIndex: 1, fontSize: 17 }}>{t('Your building and neighborhood, in one place')}</b>
        <span className="small muted" style={{ position: 'relative', zIndex: 1 }}>{t('Join with your apartment or house number. Egeza checks your address before you can see group-only tasks and items.')}</span>
      </div>
      {mine.length > 0 && <div className="section-title">{t('My groups')}</div>}
      <div className="grid">{mine.map((g) => <GroupCard key={g.id} g={g} />)}</div>
      <div className="section-title">{mine.length ? t('More groups') : t('Groups near you')}</div>
      <div className="grid">{others.map((g) => <GroupCard key={g.id} g={g} />)}</div>
      {!groups.length && <Empty emoji="🏘️" title={t('No groups yet')} />}
      <p className="tiny muted center" style={{ marginTop: 12 }}>{t('Can’t find your building? Ask Egeza support to add it.')}</p>
    </div>
  );
}

function GroupCard({ g }: { g: Group }) {
  const me = useMe()!;
  const t = useT();
  const st = myStatus(g, me.id);
  const n = g.members.filter((m) => m.status === 'verified').length;
  const Icon = g.kind === 'building' ? Building2 : Home;
  return (
    <Link to={`/groups/${g.id}`} className="card row fade-in" style={{ gap: 12 }}>
      <span className="qi" style={{ background: g.kind === 'building' ? 'var(--primary-soft)' : '#FFF4D6' }}><Icon size={22} /></span>
      <div className="grow col" style={{ gap: 2, minWidth: 0 }}>
        <b className="ellipsis">{g.name}</b>
        <span className="tiny muted"><MapPin size={12} /> {g.area} · {n === 1 ? t('1 neighbour') : t('{n} neighbours', { n })}</span>
      </div>
      {st === 'verified' && <span className="badge b-done">{t('Member')}</span>}
      {st === 'pending' && <span className="badge b-progress">{t('Pending')}</span>}
    </Link>
  );
}

export function GroupDetail() {
  const { id } = useParams();
  const me = useMe()!;
  const s = useStore();
  const t = useT();
  const [join, setJoin] = useState(false);
  const [unit, setUnit] = useState('');
  const g = s.groups.find((x) => x.id === id);
  if (!g) return <div className="page no-tabs"><BackBar /><Empty emoji="🤷" title={t('Group not found')} /></div>;
  const st = myStatus(g, me.id);
  const members = g.members.filter((m) => m.status === 'verified');
  const tasks = s.tasks.filter((x) => x.groupId === g.id && x.status === 'open');
  const items = s.items.filter((x) => x.groupId === g.id && x.status !== 'done');
  return (
    <div className="page no-tabs">
      <BackBar title={g.name} />
      <div className="card col" style={{ gap: 8 }}>
        <div className="row" style={{ gap: 8 }}>
          <span className="badge b-open">{g.kind === 'building' ? t('Building') : t('Neighborhood')}</span>
          <span className="small muted"><MapPin size={13} /> {g.area}</span>
        </div>
        {g.about && <p className="small" style={{ margin: 0 }}>{g.about}</p>}
        <div className="row" style={{ gap: 6 }}>
          {members.slice(0, 6).map((m) => <Avatar key={m.userId} user={s.users.find((u) => u.id === m.userId)} size={30} />)}
          <span className="small muted"><Users size={13} /> {members.length === 1 ? t('1 neighbour') : t('{n} neighbours', { n: members.length })}</span>
        </div>
        {st === 'verified' && <div className="row small" style={{ gap: 6, color: 'var(--primary-dark)', fontWeight: 800 }}><ShieldCheck size={15} /> {t('Address verified')}</div>}
        {st === 'pending' && <div className="note small">{t('Waiting for Egeza to check your address. This usually takes less than a day.')}</div>}
        {st === 'rejected' && <div className="note small">{t('We could not verify your address. You can try again with the correct number.')}</div>}
        {me.role === 'member' && (!st || st === 'rejected') && <button className="btn primary block" onClick={() => setJoin(true)}>{t('Join this group')}</button>}
      </div>
      {st === 'verified' ? (
        <>
          <div className="row" style={{ gap: 8, marginTop: 12 }}>
            <Link to={`/post?group=${g.id}`} className="btn primary grow">{t('Ask the group')}</Link>
            <Link to={`/board?new=1&group=${g.id}`} className="btn outline grow">{t('Share an item')}</Link>
          </div>
          <div className="section-title">{t('Group tasks')}</div>
          <div className="grid">{tasks.map((x) => <TaskCard key={x.id} task={x} />)}</div>
          {!tasks.length && <div className="card flat center small muted">{t('No open requests in this group.')}</div>}
          <div className="section-title">{t('Shared in this group')}</div>
          <div className="grid">{items.map((x) => <ItemCard key={x.id} item={x} />)}</div>
          {!items.length && <div className="card flat center small muted">{t('Nothing shared yet.')}</div>}
          <button className="btn ghost block" style={{ marginTop: 16 }} onClick={() => { s.leaveGroup(g.id); toast(t('You left the group')); }}>{t('Leave group')}</button>
        </>
      ) : (
        <div className="card flat center small muted" style={{ marginTop: 12 }}>🔒 {t('Group tasks and items are only visible to verified members.')}</div>
      )}
      <Sheet open={join} onClose={() => setJoin(false)}>
        <h2>{t('Join {group}', { group: g.name })}</h2>
        <p className="small muted">{t('Enter your apartment or house number. Egeza checks it against your Fayda address before you join. Other members only see your first name.')}</p>
        <div className="field"><label>{g.kind === 'building' ? t('Apartment number') : t('House number or street')}</label><input className="input" maxLength={40} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder={g.kind === 'building' ? t('e.g. C-12') : t('e.g. House 214')} /></div>
        <button className="btn primary block" disabled={!unit.trim()} onClick={() => { const r = s.joinGroup(g.id, unit); if (r.error) return toast(t(r.error)); setJoin(false); toast(t('Request sent. We’ll let you know once your address is checked.')); }}>{t('Send request')}</button>
      </Sheet>
    </div>
  );
}

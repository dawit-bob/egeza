import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMe, useNow, useStore, standing } from '../store';
import { Avatar, BackBar, Empty, Sheet, Switch, toast } from '../components/ui';
import { useT } from '../i18n';
import { CHALLENGE_METRICS, POINTS, ago, money } from '../lib';
import type { Ad, Challenge, Charity, Coupon, Partner } from '../types';
import { monthName } from './Community';

type Tab = 'overview' | 'reports' | 'appeals' | 'disputes' | 'groups' | 'members' | 'points' | 'board' | 'care' | 'awards' | 'challenges' | 'events' | 'partners' | 'coupons' | 'charities' | 'ads';

export default function Admin() {
  const me = useMe()!;
  const t = useT();
  const s = useStore();
  const [tab, setTab] = useState<Tab>('overview');
  if (me.role !== 'admin') return <div className="page no-tabs"><BackBar /><Empty emoji="🔒" title={t('Admins only')} /></div>;
  const openReports = s.reports.filter((r) => r.status === 'open').length;
  const pendingAppeals = s.sanctions.filter((x) => x.appeal?.status === 'pending').length;
  const openDisputes = s.disputes.filter((d) => !d.resolved).length;
  const pendingMembers = s.groups.reduce((a, g) => a + g.members.filter((m) => m.status === 'pending').length, 0);
  const tabs: [Tab, string, number?][] = [['overview', 'Overview'], ['reports', 'Reports', openReports], ['appeals', 'Appeals', pendingAppeals], ['disputes', 'Disputes', openDisputes], ['groups', 'Groups', pendingMembers], ['members', 'Members'], ['care', 'Care checks', s.users.filter((u) => u.careCheck?.status === 'pending').length], ['awards', 'Awards'], ['challenges', 'Challenges'], ['events', 'Events'], ['points', 'Points'], ['board', 'Give and borrow'], ['partners', 'Partners'], ['coupons', 'Coupons'], ['charities', 'Charities'], ['ads', 'Ads & banners']];
  return (
    <div className="page no-tabs wide">
      <BackBar title={t('Admin panel')} />
      <div className="admin-tabs">{tabs.map(([k, l, n]) => <button key={k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{t(l)}{n ? ` (${n})` : ''}</button>)}</div>
      {tab === 'overview' && <Overview />}
      {tab === 'reports' && <Reports />}
      {tab === 'appeals' && <Appeals />}
      {tab === 'members' && <Members />}
      {tab === 'disputes' && <Disputes />}
      {tab === 'groups' && <Groups />}
      {tab === 'points' && <Points />}
      {tab === 'board' && <BoardAdmin />}
      {tab === 'care' && <CareChecks />}
      {tab === 'awards' && <AwardsAdmin />}
      {tab === 'challenges' && <ChallengesAdmin />}
      {tab === 'events' && <EventsAdmin />}
      {tab === 'partners' && <Partners />}
      {tab === 'coupons' && <Coupons />}
      {tab === 'charities' && <Charities />}
      {tab === 'ads' && <Ads />}
    </div>
  );
}

function Overview() {
  const s = useStore();
  const t = useT();
  const fees = -s.transactions.filter((x) => x.type === 'fee').reduce((a, x) => a + x.amount, 0);
  const donated = (name: string) => -s.pointsLog.filter((x) => x.label === 'Donated to {name}' && x.params?.name === name).reduce((a, x) => a + x.amount, 0);
  const stats: [string, string | number][] = [
    ['Members', s.users.filter((u) => u.role === 'member').length],
    ['Fayda-verified', s.users.filter((u) => u.role === 'member' && u.verified.id).length],
    ['Open tasks', s.tasks.filter((x) => x.status === 'open').length],
    ['Commission earned', money(fees)],
    ['Points in circulation', s.users.reduce((a, u) => a + u.points, 0)],
    ['Coupons redeemed', s.redemptions.length],
  ];
  return (
    <>
      <div className="grid">{stats.map(([k, v]) => <div key={k} className="stat"><div className="tiny muted bold">{t(k)}</div><div className="v">{v}</div></div>)}</div>
      <div className="section-title">{t('Points donated')}</div>
      {s.charities.map((c) => <div key={c.id} className="card row small"><b className="grow">{c.name}</b><span>{t('{n} pts', { n: donated(c.name) })}</span></div>)}
    </>
  );
}

function Reports() {
  const s = useStore();
  const t = useT();
  const now = useNow();
  const list = [...s.reports].sort((a, b) => Number(a.status !== 'open') - Number(b.status !== 'open') || b.createdAt - a.createdAt);
  return (
    <>
      <p className="small muted">{t('Taking action moves the person one step up the ladder: warning, then 7-day suspension, then permanent ban.')}</p>
      {list.map((r) => {
        const target = s.users.find((u) => u.id === r.targetId);
        const from = s.users.find((u) => u.id === r.reporterId);
        const st = standing(s.sanctions, r.targetId, now);
        return (
          <div key={r.id} className="card col" style={{ gap: 8 }}>
            <div className="row"><Avatar user={target} size={34} /><div className="grow col" style={{ gap: 0 }}><b className="small">{target?.name}</b><span className="tiny muted">{t('Reported by {name}', { name: from?.name ?? '' })} · {ago(r.createdAt, now, t)}</span></div><span className="badge b-muted">{t(st.level === 'ok' ? 'Good standing' : st.level === 'warning' ? 'Warning' : st.level === 'suspended' ? 'Suspended' : 'Banned')}</span></div>
            <b className="small">{t(r.reason)}</b>
            <p className="small">{r.details}</p>
            {r.taskId && <Link className="tiny bold" style={{ color: 'var(--primary-dark)' }} to={`/task/${r.taskId}`}>{t('View task')}</Link>}
            {r.status === 'open' ? (
              <div className="row" style={{ gap: 8 }}>
                <button className="btn outline sm grow" onClick={() => { s.resolveReport(r.id, 'dismiss'); toast(t('Report dismissed')); }}>{t('Dismiss')}</button>
                <button className="btn danger sm grow" onClick={() => { s.resolveReport(r.id, 'sanction'); toast(t('Action taken')); }}>{t('Take action')}</button>
              </div>
            ) : <span className="badge b-done" style={{ alignSelf: 'flex-start' }}>{t(r.status === 'actioned' ? 'Action taken' : 'Dismissed')}</span>}
          </div>
        );
      })}
      {!list.length && <Empty emoji="🕊️" title={t('No reports')} />}
    </>
  );
}

function Appeals() {
  const s = useStore();
  const t = useT();
  const [note, setNote] = useState<Record<string, string>>({});
  const list = s.sanctions.filter((x) => x.appeal);
  return (
    <>
      {list.map((x) => {
        const u = s.users.find((y) => y.id === x.userId);
        return (
          <div key={x.id} className="card col" style={{ gap: 8 }}>
            <div className="row"><Avatar user={u} size={32} /><b className="grow small">{u?.name}</b><span className="badge b-review">{t(x.level === 'warning' ? 'Warning' : x.level === 'suspension' ? 'Suspension' : 'Ban')}</span></div>
            <span className="small"><b>{t('Reason')}:</b> {t(x.reason)}</span>
            <span className="small"><b>{t('Appeal')}:</b> {x.appeal!.text}</span>
            {x.appeal!.status === 'pending' ? (<>
              <input className="input" maxLength={500} placeholder={t('Note to the member (optional)')} value={note[x.id] ?? ''} onChange={(e) => setNote({ ...note, [x.id]: e.target.value })} />
              <div className="row" style={{ gap: 8 }}>
                <button className="btn outline sm grow" onClick={() => s.decideAppeal(x.id, false, note[x.id] ?? '')}>{t('Uphold')}</button>
                <button className="btn primary sm grow" onClick={() => s.decideAppeal(x.id, true, note[x.id] ?? '')}>{t('Overturn')}</button>
              </div>
            </>) : <span className="badge b-done" style={{ alignSelf: 'flex-start' }}>{t(x.appeal!.status)}</span>}
          </div>
        );
      })}
      {!list.length && <Empty emoji="📭" title={t('No appeals')} />}
    </>
  );
}

function Members() {
  const s = useStore();
  const t = useT();
  const now = useNow();
  const [target, setTarget] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  return (
    <>
      {s.users.filter((u) => u.role === 'member').map((u) => {
        const st = standing(s.sanctions, u.id, now);
        const pen = s.reviews.filter((r) => r.kind === 'penalty' && r.toId === u.id).length;
        return (
          <div key={u.id} className="card row">
            <Avatar user={u} size={36} />
            <div className="grow col" style={{ gap: 1, minWidth: 0 }}><b className="small ellipsis">{u.name}</b><span className="tiny muted">{u.verified.id ? t('Fayda verified') : t('ID not verified')} · {t('{n} pts', { n: u.points })}{pen ? ` · ${t('{n} cancellation penalties', { n: pen })}` : ''}</span></div>
            <span className={`badge ${st.level === 'ok' ? 'b-done' : 'b-dispute'}`}>{t(st.level === 'ok' ? 'Good standing' : st.level === 'warning' ? 'Warning' : st.level === 'suspended' ? 'Suspended' : 'Banned')}</span>
            {st.level !== 'banned' && <button className="btn danger sm" onClick={() => { setTarget(u.id); setReason(''); }}>{t('Sanction')}</button>}
          </div>
        );
      })}
      <Sheet open={!!target} onClose={() => setTarget(null)}>
        <h2>{t('Next step for {name}', { name: s.users.find((u) => u.id === target)?.name ?? '' })}</h2>
        <p className="small muted">{t('Taking action moves the person one step up the ladder: warning, then 7-day suspension, then permanent ban.')}</p>
        <input className="input" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('Reason')} />
        <button className="btn danger block" disabled={reason.trim().length < 4} onClick={() => { s.sanctionUser(target!, reason); setTarget(null); toast(t('Action taken')); }}>{t('Apply')}</button>
      </Sheet>
    </>
  );
}

function Disputes() {
  const s = useStore();
  const t = useT();
  const list = [...s.disputes].sort((a, b) => Number(!!a.resolved) - Number(!!b.resolved) || b.tier - a.tier);
  return (
    <>
      <p className="small muted">{t('Tier 3 disputes need a final binding decision. Open one to decide and settle escrow.')}</p>
      {list.map((d) => { const task = s.tasks.find((x) => x.id === d.taskId); return (
        <Link key={d.id} to={`/dispute/${d.id}`} className="card row">
          <div className="grow col" style={{ gap: 2, minWidth: 0 }}><b className="small ellipsis">{task?.title}</b><span className="tiny muted">{task ? money(task.budget) : ''} · {t('Tier {n}', { n: d.tier })}</span></div>
          <span className={`badge ${d.resolved ? 'b-done' : d.tier === 3 ? 'b-dispute' : 'b-review'}`}>{d.resolved ? t('Resolved') : t('Tier {n}', { n: d.tier })}</span>
        </Link>
      ); })}
      {!list.length && <Empty emoji="⚖️" title={t('No disputes')} />}
    </>
  );
}

function Groups() {
  const s = useStore();
  const t = useT();
  const [edit, setEdit] = useState<{ id?: string; name: string; kind: 'building' | 'neighborhood'; area: string; about: string } | null>(null);
  const pending = s.groups.flatMap((g) => g.members.filter((m) => m.status === 'pending').map((m) => ({ g, m })));
  return (
    <>
      <div className="section-title">{t('Address checks')}</div>
      {pending.map(({ g, m }) => { const u = s.users.find((x) => x.id === m.userId); return (
        <div key={g.id + m.userId} className="card col" style={{ gap: 8 }}>
          <div className="row"><Avatar user={u} size={34} /><div className="grow col" style={{ gap: 1, minWidth: 0 }}><b className="small">{u?.name}</b><span className="tiny muted">{g.name} · {t('Unit {unit}', { unit: m.unit })} · {u?.verified.id ? t('Fayda verified') : t('ID not verified')}</span></div></div>
          <span className="tiny muted">{t('Compare the unit with the address on their Fayda record before approving.')}</span>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn outline sm grow" onClick={() => { s.decideMember(g.id, m.userId, false); toast(t('Rejected')); }}>{t('Reject')}</button>
            <button className="btn primary sm grow" onClick={() => { s.decideMember(g.id, m.userId, true); toast(t('Address verified')); }}>{t('Verify address')}</button>
          </div>
        </div>
      ); })}
      {!pending.length && <div className="card flat center small muted">{t('No addresses waiting for a check.')}</div>}
      <div className="row between" style={{ marginTop: 8 }}><div className="section-title">{t('Groups')}</div><button className="btn primary sm" onClick={() => setEdit({ name: '', kind: 'building', area: '', about: '' })}>+ {t('New group')}</button></div>
      {s.groups.map((g) => (
        <div key={g.id} className="card row">
          <div className="grow col" style={{ gap: 1, minWidth: 0 }}><b className="small ellipsis">{g.name}</b><span className="tiny muted">{g.kind === 'building' ? t('Building') : t('Neighborhood')} · {g.area} · {((n) => (n === 1 ? t('1 neighbour') : t('{n} neighbours', { n })))(g.members.filter((m) => m.status === 'verified').length)}</span></div>
          <button className="btn outline sm" onClick={() => setEdit({ id: g.id, name: g.name, kind: g.kind, area: g.area, about: g.about })}>{t('Edit')}</button>
        </div>
      ))}
      <Sheet open={!!edit} onClose={() => setEdit(null)}>
        {edit && <>
          <h2>{edit.id ? t('Edit group') : t('New group')}</h2>
          <div className="seg"><button className={edit.kind === 'building' ? 'on' : ''} onClick={() => setEdit({ ...edit, kind: 'building' })}>{t('Building')}</button><button className={edit.kind === 'neighborhood' ? 'on' : ''} onClick={() => setEdit({ ...edit, kind: 'neighborhood' })}>{t('Neighborhood')}</button></div>
          <Field label={t('Name')}><input className="input" maxLength={80} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
          <Field label={t('Area')}><input className="input" maxLength={60} value={edit.area} onChange={(e) => setEdit({ ...edit, area: e.target.value })} /></Field>
          <Field label={t('About')}><textarea className="input" maxLength={300} value={edit.about} onChange={(e) => setEdit({ ...edit, about: e.target.value })} /></Field>
          <button className="btn primary block" onClick={() => { const r = s.saveGroup(edit); if (r.error) return toast(t(r.error)); setEdit(null); toast(t('Saved')); }}>{t('Save')}</button>
        </>}
      </Sheet>
    </>
  );
}

function Points() {
  const s = useStore();
  const t = useT();
  const now = useNow();
  const [who, setWho] = useState('');
  const [n, setN] = useState('');
  const [reason, setReason] = useState('');
  const members = s.users.filter((u) => u.role === 'member');
  const log = s.pointsLog.slice(0, 40);
  return (
    <>
      <div className="card col" style={{ gap: 8 }}>
        <b>{t('Adjust points')}</b>
        <span className="tiny muted">{t('Use this to correct mistakes or reverse points earned by cheating. Every change is logged and the member is told.')}</span>
        <select className="input" value={who} onChange={(e) => setWho(e.target.value)}><option value="">{t('Choose a member')}</option>{members.map((u) => <option key={u.id} value={u.id}>{u.name} · {t('{n} pts', { n: u.points })}</option>)}</select>
        <input className="input" inputMode="numeric" maxLength={6} value={n} onChange={(e) => setN(e.target.value.replace(/[^\d-]/g, ''))} placeholder={t('Amount, e.g. 50 or -50')} />
        <input className="input" maxLength={120} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('Reason')} />
        <button className="btn primary" disabled={!who || !Number(n) || reason.trim().length < 3} onClick={() => { const r = s.adjustPoints(who, Number(n), reason); if (r.error) return toast(t(r.error)); setN(''); setReason(''); toast(t('Points updated')); }}>{t('Apply')}</button>
      </div>
      <div className="section-title">{t('Points ledger')}</div>
      {log.map((e) => { const u = s.users.find((x) => x.id === e.userId); return (
        <div key={e.id} className="card row" style={{ padding: 12 }}>
          <div className="grow col" style={{ gap: 1, minWidth: 0 }}><span className="small">{t(e.label, e.params)}</span><span className="tiny muted">{u?.name} · {ago(e.createdAt, now, t)}</span></div>
          <b style={{ color: e.amount > 0 ? 'var(--primary-dark)' : e.amount < 0 ? 'var(--danger)' : 'var(--muted)' }}>{e.amount > 0 ? '+' : ''}{e.amount}</b>
        </div>
      ); })}
    </>
  );
}

function BoardAdmin() {
  const s = useStore();
  const t = useT();
  const now = useNow();
  return (
    <>
      <p className="small muted">{t('Remove items that break the rules, such as anything for sale, weapons, medicine or unsafe products.')}</p>
      {s.items.map((it) => { const u = s.users.find((x) => x.id === it.userId); return (
        <div key={it.id} className="card row">
          <Link to={`/board/${it.id}`} className="grow col" style={{ gap: 1, minWidth: 0 }}><b className="small ellipsis">{it.title}</b><span className="tiny muted">{u?.name} · {it.kind === 'give' ? t('Free to keep') : t('To borrow')} · {ago(it.createdAt, now, t)}</span></Link>
          <button className="btn danger sm" onClick={() => { s.removeItem(it.id); toast(t('Removed')); }}>{t('Remove')}</button>
        </div>
      ); })}
      {!s.items.length && <Empty emoji="🤲" title={t('Nothing here yet')} />}
    </>
  );
}

function CareChecks() {
  const s = useStore();
  const t = useT();
  const list = s.users.filter((u) => u.careCheck);
  return (
    <>
      <p className="small muted">{t('Call both references and check the police clearance certificate before approving. Only verified members can offer childcare or pet care.')}</p>
      {list.map((u) => (
        <div key={u.id} className="card col" style={{ gap: 6 }}>
          <div className="row"><Avatar user={u} size={34} /><b className="grow small">{u.name}</b><span className={`badge ${u.careCheck!.status === 'verified' ? 'b-done' : u.careCheck!.status === 'pending' ? 'b-review' : 'b-dispute'}`}>{t(u.careCheck!.status === 'verified' ? 'Verified' : u.careCheck!.status === 'pending' ? 'Pending' : 'Rejected')}</span></div>
          {u.careCheck!.refs.map((r) => <span key={r.phone} className="tiny">📞 {r.name} · <a href={`tel:${r.phone}`}>{r.phone}</a></span>)}
          <span className="tiny">🪪 {t('Police clearance')}: {u.careCheck!.clearance}</span>
          {u.careCheck!.status === 'pending' && <div className="row" style={{ gap: 8 }}>
            <button className="btn outline sm grow" onClick={() => { s.decideCareCheck(u.id, false); toast(t('Rejected')); }}>{t('Reject')}</button>
            <button className="btn primary sm grow" onClick={() => { s.decideCareCheck(u.id, true); toast(t('Verified')); }}>{t('Approve')}</button>
          </div>}
        </div>
      ))}
      {!list.length && <Empty emoji="🧸" title={t('No applications')} />}
    </>
  );
}

function AwardsAdmin() {
  const s = useStore();
  const t = useT();
  const months = [...new Set(s.nominations.map((n) => n.month))].sort().reverse();
  const [cite, setCite] = useState('');
  return (
    <>
      <p className="small muted">{t('Pick one winner a month from the nominations. The winner gets {n} points and the award badge, and everyone is told.', { n: POINTS.award })}</p>
      {months.map((m) => {
        const won = s.awards.find((a) => a.month === m);
        const tally = Object.entries(s.nominations.filter((n) => n.month === m).reduce<Record<string, string[]>>((a, n) => ({ ...a, [n.toId]: [...(a[n.toId] ?? []), n.reason] }), {})).sort((a, b) => b[1].length - a[1].length);
        return (
          <div key={m} className="card col" style={{ gap: 8 }}>
            <div className="row between"><b>{monthName(m, t.lang)}</b>{won && <span className="badge b-done">🏆 {s.users.find((u) => u.id === won.userId)?.name}</span>}</div>
            {tally.map(([uid, reasons]) => { const u = s.users.find((x) => x.id === uid); return (
              <div key={uid} className="col" style={{ gap: 4, borderTop: '1px solid var(--line)', paddingTop: 8 }}>
                <div className="row"><Avatar user={u} size={28} /><b className="grow small">{u?.name}</b><span className="badge b-open">{t('{n} nominations', { n: reasons.length })}</span></div>
                {reasons.map((r, i) => <span key={i} className="tiny muted">“{r}”</span>)}
                {!won && <button className="btn accent sm" disabled={cite.trim().length < 5} onClick={() => { const r = s.pickAward(m, uid, cite); if (r.error) return toast(t(r.error)); setCite(''); toast(t('Winner announced')); }}>🏆 {t('Choose as winner')}</button>}
              </div>
            ); })}
            {!won && <input className="input" maxLength={200} value={cite} onChange={(e) => setCite(e.target.value)} placeholder={t('One line on why they won')} />}
          </div>
        );
      })}
      {!months.length && <Empty emoji="🏆" title={t('No nominations yet')} />}
    </>
  );
}

function ChallengesAdmin() {
  const s = useStore();
  const t = useT();
  const [edit, setEdit] = useState<{ id?: string; title: string; about: string; partnerId: string; metric: Challenge['metric']; target: string; reward: string; days: string; active: boolean } | null>(null);
  return (
    <>
      <div className="row between"><p className="small muted grow">{t('Partners sponsor challenges. Progress is counted automatically from real activity.')}</p><button className="btn primary sm" onClick={() => setEdit({ title: '', about: '', partnerId: '', metric: 'favors', target: '3', reward: '100', days: '30', active: true })}>+ {t('New challenge')}</button></div>
      {s.challenges.map((c) => (
        <div key={c.id} className="card row">
          <div className="grow col" style={{ gap: 1, minWidth: 0 }}><b className="small ellipsis">{c.title}</b><span className="tiny muted">{t(CHALLENGE_METRICS[c.metric])} · {c.target} · +{c.reward} · {t('{n} joined', { n: c.joined.length })} · {t('{n} claimed', { n: c.claimed.length })}</span></div>
          <button className="btn outline sm" onClick={() => setEdit({ id: c.id, title: c.title, about: c.about, partnerId: c.partnerId ?? '', metric: c.metric, target: String(c.target), reward: String(c.reward), days: String(Math.max(1, Math.round((c.endAt - c.startAt) / 86400000))), active: c.active })}>{t('Edit')}</button>
        </div>
      ))}
      <Sheet open={!!edit} onClose={() => setEdit(null)}>
        {edit && <>
          <h2>{edit.id ? t('Edit challenge') : t('New challenge')}</h2>
          <Field label={t('Title')}><input className="input" maxLength={80} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
          <Field label={t('About')}><textarea className="input" maxLength={300} value={edit.about} onChange={(e) => setEdit({ ...edit, about: e.target.value })} /></Field>
          <Field label={t('Sponsor')}><select className="input" value={edit.partnerId} onChange={(e) => setEdit({ ...edit, partnerId: e.target.value })}><option value="">{t('Egeza')}</option>{s.partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label={t('Counts')}><select className="input" value={edit.metric} onChange={(e) => setEdit({ ...edit, metric: e.target.value as Challenge['metric'] })}>{Object.entries(CHALLENGE_METRICS).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select></Field>
          <div className="form-grid">
            <Field label={t('Target')}><input className="input" inputMode="numeric" value={edit.target} onChange={(e) => setEdit({ ...edit, target: e.target.value.replace(/\D/g, '') })} /></Field>
            <Field label={t('Reward (points)')}><input className="input" inputMode="numeric" value={edit.reward} onChange={(e) => setEdit({ ...edit, reward: e.target.value.replace(/\D/g, '') })} /></Field>
            <Field label={t('Runs for (days)')}><input className="input" inputMode="numeric" value={edit.days} onChange={(e) => setEdit({ ...edit, days: e.target.value.replace(/\D/g, '') })} /></Field>
          </div>
          <div className="row" style={{ gap: 10 }}><span className="grow small bold">{t('Active')}</span><Switch on={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} label={t('Active')} /></div>
          <button className="btn primary block" onClick={() => {
            const old = edit.id ? s.challenges.find((c) => c.id === edit.id) : undefined;
            const start = old?.startAt ?? s.now();
            const r = s.saveChallenge({ id: edit.id, title: edit.title, about: edit.about, partnerId: edit.partnerId, metric: edit.metric, target: Number(edit.target), reward: Number(edit.reward), startAt: start, endAt: start + Number(edit.days || 0) * 86400000, active: edit.active });
            if (r.error) return toast(t(r.error)); setEdit(null); toast(t('Saved'));
          }}>{t('Save')}</button>
        </>}
      </Sheet>
    </>
  );
}

function EventsAdmin() {
  const s = useStore();
  const t = useT();
  return (
    <>
      <p className="small muted">{t('Cancel events that break the rules. Attendees are told automatically.')}</p>
      {s.events.map((e) => { const u = s.users.find((x) => x.id === e.organizerId); return (
        <div key={e.id} className="card row">
          <Link to={`/events/${e.id}`} className="grow col" style={{ gap: 1, minWidth: 0 }}><b className="small ellipsis">{e.title}</b><span className="tiny muted">{u?.name} · {t('{n} going', { n: e.attendees.length })} · {t(e.status === 'upcoming' ? 'Upcoming' : e.status === 'done' ? 'Finished' : 'Cancelled')}</span></Link>
          {e.status === 'upcoming' && <button className="btn danger sm" onClick={() => { s.cancelEvent(e.id); toast(t('Cancelled')); }}>{t('Cancel')}</button>}
        </div>
      ); })}
      {!s.events.length && <Empty emoji="📅" title={t('No events yet')} />}
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="field"><label>{label}</label>{children}</div>;
}

function Partners() {
  const s = useStore();
  const t = useT();
  const [e, setE] = useState<Partner | null>(null);
  return (
    <>
      <button className="btn primary sm" onClick={() => setE({ id: '', name: '', kind: 'Supermarket', area: '', active: true })}>{t('Add partner')}</button>
      {s.partners.map((p) => <button key={p.id} className="card row" style={{ textAlign: 'left' }} onClick={() => setE(p)}><b className="grow">{p.name}</b><span className="tiny muted">{p.kind} · {p.area}</span><span className={`badge ${p.active ? 'b-done' : 'b-muted'}`}>{t(p.active ? 'Active' : 'Paused')}</span></button>)}
      <Sheet open={!!e} onClose={() => setE(null)}>
        {e && <>
          <h2>{e.id ? t('Edit partner') : t('Add partner')}</h2>
          <Field label={t('Name')}><input className="input" maxLength={60} value={e.name} onChange={(x) => setE({ ...e, name: x.target.value })} /></Field>
          <div className="form-grid">
            <Field label={t('Type')}><input className="input" maxLength={30} value={e.kind} onChange={(x) => setE({ ...e, kind: x.target.value })} placeholder={t('Supermarket, spa…')} /></Field>
            <Field label={t('Area')}><input className="input" maxLength={60} value={e.area} onChange={(x) => setE({ ...e, area: x.target.value })} /></Field>
          </div>
          <div className="row"><b className="grow small">{t('Active')}</b><Switch on={e.active} onChange={(v) => setE({ ...e, active: v })} label={t('Active')} /></div>
          <button className="btn primary block" onClick={() => { const r = s.savePartner(e); if (r.error) return toast(t(r.error)); setE(null); toast(t('Saved')); }}>{t('Save')}</button>
        </>}
      </Sheet>
    </>
  );
}

function Coupons() {
  const s = useStore();
  const t = useT();
  const [e, setE] = useState<Coupon | null>(null);
  const used = (id: string) => s.redemptions.filter((r) => r.couponId === id).length;
  return (
    <>
      <button className="btn primary sm" disabled={!s.partners.length} onClick={() => setE({ id: '', partnerId: s.partners[0]?.id ?? '', title: '', cost: 100, stock: 50, validDays: 30, active: true })}>{t('Add coupon')}</button>
      {s.coupons.map((c) => <button key={c.id} className="card col" style={{ textAlign: 'left', gap: 4 }} onClick={() => setE(c)}><b>{c.title}</b><span className="tiny muted">{s.partners.find((p) => p.id === c.partnerId)?.name} · {t('{n} pts', { n: c.cost })} · {t('{n} left', { n: c.stock })} · {t('{n} redeemed', { n: used(c.id) })}</span><span className={`badge ${c.active ? 'b-done' : 'b-muted'}`} style={{ alignSelf: 'flex-start' }}>{t(c.active ? 'Active' : 'Paused')}</span></button>)}
      <Sheet open={!!e} onClose={() => setE(null)}>
        {e && <>
          <h2>{e.id ? t('Edit coupon') : t('Add coupon')}</h2>
          <Field label={t('Partner')}><select className="input" value={e.partnerId} onChange={(x) => setE({ ...e, partnerId: x.target.value })}>{s.partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label={t('Offer')}><input className="input" maxLength={80} value={e.title} onChange={(x) => setE({ ...e, title: x.target.value })} placeholder={t('e.g. 10% off groceries')} /></Field>
          <div className="form-grid">
            <Field label={t('Cost in points')}><input className="input" inputMode="numeric" value={e.cost} onChange={(x) => setE({ ...e, cost: Number(x.target.value.replace(/\D/g, '')) || 0 })} /></Field>
            <Field label={t('Stock')}><input className="input" inputMode="numeric" value={e.stock} onChange={(x) => setE({ ...e, stock: Number(x.target.value.replace(/\D/g, '')) || 0 })} /></Field>
            <Field label={t('Valid for (days)')}><input className="input" inputMode="numeric" value={e.validDays} onChange={(x) => setE({ ...e, validDays: Number(x.target.value.replace(/\D/g, '')) || 0 })} /></Field>
          </div>
          <div className="row"><b className="grow small">{t('Active')}</b><Switch on={e.active} onChange={(v) => setE({ ...e, active: v })} label={t('Active')} /></div>
          <button className="btn primary block" onClick={() => { const r = s.saveCoupon(e); if (r.error) return toast(t(r.error)); setE(null); toast(t('Saved')); }}>{t('Save')}</button>
        </>}
      </Sheet>
    </>
  );
}

function Charities() {
  const s = useStore();
  const t = useT();
  const [e, setE] = useState<Charity | null>(null);
  return (
    <>
      <p className="small muted">{t('Only list charities with a valid registration from the Authority for Civil Society Organizations.')}</p>
      <button className="btn primary sm" onClick={() => setE({ id: '', name: '', regNo: '', about: '', active: true })}>{t('Add charity')}</button>
      {s.charities.map((c) => <button key={c.id} className="card col" style={{ textAlign: 'left', gap: 4 }} onClick={() => setE(c)}><b>{c.name}</b><span className="tiny muted">{t('Registration no. {no}', { no: c.regNo })}</span><span className={`badge ${c.active ? 'b-done' : 'b-muted'}`} style={{ alignSelf: 'flex-start' }}>{t(c.active ? 'Active' : 'Paused')}</span></button>)}
      <Sheet open={!!e} onClose={() => setE(null)}>
        {e && <>
          <h2>{e.id ? t('Edit charity') : t('Add charity')}</h2>
          <Field label={t('Name')}><input className="input" maxLength={80} value={e.name} onChange={(x) => setE({ ...e, name: x.target.value })} /></Field>
          <Field label={t('Registration number')}><input className="input" maxLength={40} value={e.regNo} onChange={(x) => setE({ ...e, regNo: x.target.value })} /></Field>
          <Field label={t('About')}><textarea className="input" maxLength={300} value={e.about} onChange={(x) => setE({ ...e, about: x.target.value })} /></Field>
          <div className="row"><b className="grow small">{t('Active')}</b><Switch on={e.active} onChange={(v) => setE({ ...e, active: v })} label={t('Active')} /></div>
          <button className="btn primary block" onClick={() => { const r = s.saveCharity(e); if (r.error) return toast(t(r.error)); setE(null); toast(t('Saved')); }}>{t('Save')}</button>
        </>}
      </Sheet>
    </>
  );
}

function Ads() {
  const s = useStore();
  const t = useT();
  const [e, setE] = useState<Ad | null>(null);
  const COLORS = ['#E0F7FA', '#FFF8E1', '#F3E5F5', '#E8F5E9', '#FFFFFF'];
  return (
    <>
      <p className="small muted">{t('Banners show in the Explore feed and on task pages, always labelled Sponsored.')}</p>
      <button className="btn primary sm" onClick={() => setE({ id: '', title: '', text: '', cta: '', url: '', placement: 'feed', color: COLORS[0], active: true, impressions: 0, clicks: 0 })}>{t('Add banner')}</button>
      {s.ads.map((a) => (
        <button key={a.id} className="card col" style={{ textAlign: 'left', gap: 4, background: a.color }} onClick={() => setE(a)}>
          <b>{a.title}</b><span className="small muted">{a.text}</span>
          <span className="tiny muted">{t(a.placement === 'feed' ? 'Feed' : a.placement === 'task' ? 'Task pages' : 'Feed and task pages')} · {t('{n} views', { n: a.impressions })} · {t('{n} clicks', { n: a.clicks })}</span>
          <span className={`badge ${a.active ? 'b-done' : 'b-muted'}`} style={{ alignSelf: 'flex-start' }}>{t(a.active ? 'Active' : 'Paused')}</span>
        </button>
      ))}
      <Sheet open={!!e} onClose={() => setE(null)}>
        {e && <>
          <h2>{e.id ? t('Edit banner') : t('Add banner')}</h2>
          <Field label={t('Title')}><input className="input" maxLength={60} value={e.title} onChange={(x) => setE({ ...e, title: x.target.value })} /></Field>
          <Field label={t('Text')}><textarea className="input" maxLength={160} value={e.text} onChange={(x) => setE({ ...e, text: x.target.value })} /></Field>
          <div className="form-grid">
            <Field label={t('Button text')}><input className="input" maxLength={24} value={e.cta} onChange={(x) => setE({ ...e, cta: x.target.value })} /></Field>
            <Field label={t('Link')}><input className="input" maxLength={200} value={e.url} onChange={(x) => setE({ ...e, url: x.target.value })} placeholder="https://… or #/rewards" /></Field>
          </div>
          <Field label={t('Where')}>
            <div className="seg">{(['feed', 'task', 'both'] as const).map((p) => <button key={p} className={e.placement === p ? 'on' : ''} onClick={() => setE({ ...e, placement: p })}>{t(p === 'feed' ? 'Feed' : p === 'task' ? 'Task pages' : 'Both')}</button>)}</div>
          </Field>
          <div className="row" style={{ gap: 8 }}>{COLORS.map((c) => <button key={c} aria-label={c} onClick={() => setE({ ...e, color: c })} style={{ width: 34, height: 34, borderRadius: 10, background: c, border: e.color === c ? '3px solid var(--primary)' : '1px solid var(--line)' }} />)}</div>
          <div className="row"><b className="grow small">{t('Active')}</b><Switch on={e.active} onChange={(v) => setE({ ...e, active: v })} label={t('Active')} /></div>
          <button className="btn primary block" onClick={() => { const r = s.saveAd(e); if (r.error) return toast(t(r.error)); setE(null); toast(t('Saved')); }}>{t('Save')}</button>
        </>}
      </Sheet>
    </>
  );
}

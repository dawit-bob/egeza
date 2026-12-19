import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMe, useNow, useStore, standing } from '../store';
import { Avatar, BackBar, Empty, Sheet, Switch, toast } from '../components/ui';
import { useT } from '../i18n';
import { ago, money } from '../lib';
import type { Ad, Charity, Coupon, Partner } from '../types';

type Tab = 'overview' | 'reports' | 'appeals' | 'members' | 'partners' | 'coupons' | 'charities' | 'ads';

export default function Admin() {
  const me = useMe()!;
  const t = useT();
  const s = useStore();
  const [tab, setTab] = useState<Tab>('overview');
  if (me.role !== 'admin') return <div className="page no-tabs"><BackBar /><Empty emoji="🔒" title={t('Admins only')} /></div>;
  const openReports = s.reports.filter((r) => r.status === 'open').length;
  const pendingAppeals = s.sanctions.filter((x) => x.appeal?.status === 'pending').length;
  const tabs: [Tab, string, number?][] = [['overview', 'Overview'], ['reports', 'Reports', openReports], ['appeals', 'Appeals', pendingAppeals], ['members', 'Members'], ['partners', 'Partners'], ['coupons', 'Coupons'], ['charities', 'Charities'], ['ads', 'Ads & banners']];
  return (
    <div className="page no-tabs wide">
      <BackBar title={t('Admin panel')} />
      <div className="admin-tabs">{tabs.map(([k, l, n]) => <button key={k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{t(l)}{n ? ` (${n})` : ''}</button>)}</div>
      {tab === 'overview' && <Overview />}
      {tab === 'reports' && <Reports />}
      {tab === 'appeals' && <Appeals />}
      {tab === 'members' && <Members />}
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

import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bell, ChevronRight, LogOut, Wallet as WalletIcon, ShieldCheck, FastForward, RotateCcw, Users, Headset, Pencil, ArrowUpFromLine, Download, Gift, Shield, Car, LayoutDashboard, Building2, HandHeart, Settings2, Footprints, Trophy, Mail } from 'lucide-react';
import { SafetyActions } from './Safety';
import { ratingOf, useMe, useNow, useStore } from '../store';
import { Avatar, BackBar, DownloadApk, Empty, LangPicker, LangSwitcher, Sheet, Stars, StandingBanner, UserRating, Switch, kindnessBadges, toast } from '../components/ui';
import { useT } from '../i18n';
import { MIN_REVIEWS, NOTIFY_KINDS, POINTS, PAYMENT_METHODS, ago, amt, money, monthYear } from '../lib';
import { useInstallPrompt } from '../pwa';

function Item({ to, icon, label, right, onClick }: { to?: string; icon: React.ReactNode; label: string; right?: React.ReactNode; onClick?: () => void }) {
    const inner = (<><div className="cat-emoji" style={{ width: 38, height: 38, color: 'var(--primary-dark)' }}>{icon}</div><b className="grow">{label}</b>{right}<ChevronRight size={18} color="var(--muted)" /></>);
    return to ? <Link to={to} className="row" style={{ padding: '10px 0' }}>{inner}</Link> : <button className="row" style={{ padding: '10px 0', width: '100%', textAlign: 'left' }} onClick={onClick}>{inner}</button>;
  }

export function Account() {
  const me = useMe()!;
  const s = useStore();
  const nav = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const install = useInstallPrompt();
  const t = useT();
  const unread = s.notifications.filter((n) => n.userId === me.id && !n.read).length;
  const tier3 = s.disputes.filter((d) => d.tier === 3 && !d.resolved).length;


  const openReports = s.reports.filter((r) => r.status === 'open').length + s.sanctions.filter((x) => x.appeal?.status === 'pending').length;
  return (
    <div className="page">
      <div className="page-head"><h1>{t('Account')}</h1><LangPicker /></div>
      <StandingBanner />
      <div className="card col" style={{ alignItems: 'center', gap: 8, padding: 22 }}>
        <Avatar user={me} size={76} />
        <h2>{me.name}</h2>
        <span className="small muted">{me.location}</span>
        <UserRating userId={me.id} />
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          {me.verified.phone && <span className="badge b-open"><ShieldCheck size={12} /> {t('Phone verified')}</span>}
          {me.verified.id ? <span className="badge b-open"><ShieldCheck size={12} /> {t('Fayda verified')}</span> : <span className="badge b-muted">{t('ID not verified')}</span>}
        </div>
        <div className="row" style={{ width: '100%', marginTop: 8 }}>
          <div className="stat center"><div className="v">🎁 {me.points}</div><div className="tiny muted bold">{t('Points')}</div></div>
          <div className="stat center"><div className="v">🤝 {kindnessBadges(s, me).helped}</div><div className="tiny muted bold">{t('Neighbors helped')}</div></div>
          <div className="stat center"><div className="v">{money(me.wallet).replace('ETB ', '')}</div><div className="tiny muted bold">{t('ETB wallet')}</div></div>
        </div>
      </div>

      <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
        <Item to="/wallet" icon={<WalletIcon size={19} />} label={t('Wallet & payouts')} right={<span className="small muted">{money(me.wallet)}</span>} />
        {me.role === 'member' && <Item to="/rewards" icon={<Gift size={19} />} label={t('Egeza points')} right={<span className="badge b-review">{t('{n} pts', { n: me.points })}</span>} />}
        {me.role === 'member' && <Item to="/trips" icon={<Car size={19} />} label={t('Heading my way')} />}
        <Item to="/groups" icon={<Building2 size={19} />} label={t('My neighborhood')} />
        <Item to="/board" icon={<HandHeart size={19} />} label={t('Give and borrow')} />
        <Item to="/rides" icon={<Car size={19} />} label={t('Rides and carpool')} />
        <Item to="/buddies" icon={<Footprints size={19} />} label={t('Companions')} />
        <Item to="/community" icon={<Trophy size={19} />} label={t('Community')} />
        {me.role === 'member' && <Item to="/invite" icon={<Mail size={19} />} label={t('Invite friends')} right={<span className="badge b-review">+{POINTS.invite}</span>} />}
        <Item to="/safety" icon={<Shield size={19} />} label={t('Safety & privacy')} />
        {me.role === 'admin' && <Item to="/admin" icon={<LayoutDashboard size={19} />} label={t('Admin panel')} right={openReports ? <span className="badge b-dispute">{openReports}</span> : null} />}
        <Item to="/notifications" icon={<Bell size={19} />} label={t('Notifications')} right={unread ? <span className="badge b-dispute">{unread}</span> : null} />
        <Item to={`/user/${me.id}`} icon={<Users size={19} />} label={t('My public profile')} />
        <Item icon={<Pencil size={19} />} label={t('Edit profile')} onClick={() => setEditOpen(true)} />
        {me.role === 'support' && <Item to="/support" icon={<Headset size={19} />} label={t('Support desk')} right={tier3 ? <span className="badge b-dispute">{tier3}</span> : null} />}
        {install.canInstall && <Item icon={<Download size={19} />} label={t('Install Egeza app')} onClick={install.prompt} />}
      </div>

      <DownloadApk />

      <div className="section-title">{t('Language')}</div>
      <LangSwitcher />

      <div className="section-title">{t('Demo controls')}</div>
      <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
        <Item icon={<Users size={19} />} label={t('Switch account')} onClick={() => setSwitchOpen(true)} />
        <Item icon={<FastForward size={19} />} label={t('Fast-forward 12 hours')} onClick={() => { s.fastForward(12); toast(t('⏩ 12 hours later…')); }} />
        <Item icon={<FastForward size={19} />} label={t('Fast-forward 48 hours')} onClick={() => { s.fastForward(48); toast(t('⏩ 2 days later…')); }} />
        <Item icon={<RotateCcw size={19} />} label={t('Reset demo data')} onClick={() => setResetOpen(true)} />
      </div>
      <p className="tiny muted center">{t('Fast-forward lets you see the 48h auto-approval and the 12h/24h dispute escalation timers in action.')}</p>

      <button className="btn outline block" onClick={() => { s.logout(); nav('/'); }}><LogOut size={18} /> {t('Log out')}</button>
      <p className="tiny muted center">Egeza v4.0 · {t('Get help.')} {t('Give help.')}</p>

      <Sheet open={switchOpen} onClose={() => setSwitchOpen(false)}>
        <h2>{t('Switch account')}</h2>
        {s.users.filter((u) => ['u_luna', 'u_abel', 'u_hanna', 'u_yonas', 'u_support', 'u_admin', me.id].includes(u.id)).map((u) => (
          <button key={u.id} className={`option ${u.id === me.id ? 'on' : ''}`} onClick={() => { s.login(u.id); setSwitchOpen(false); nav('/'); toast(t('Now using {name}', { name: u.name })); }}>
            <Avatar user={u} size={38} /><div className="grow col" style={{ gap: 1 }}><b>{u.name}</b><span className="tiny muted">{u.role === 'support' ? t('Egeza Support') : u.role === 'admin' ? t('Egeza Admin') : u.location}</span></div>
          </button>
        ))}
      </Sheet>
      <Sheet open={resetOpen} onClose={() => setResetOpen(false)}>
        <h2>{t('Reset demo data?')}</h2>
        <p className="muted">{t('All tasks, chats and wallets go back to the starting sample data.')}</p>
        <button className="btn danger block" onClick={() => { s.resetDemo(); setResetOpen(false); nav('/'); }}>{t('Reset everything')}</button>
        <button className="btn outline block" onClick={() => setResetOpen(false)}>{t('Cancel')}</button>
      </Sheet>
      <EditProfile open={editOpen} onClose={() => setEditOpen(false)} />
    </div>
  );
}

function EditProfile({ open, onClose }: { open: boolean; onClose: () => void }) {
  const me = useMe()!;
  const update = useStore((s) => s.updateProfile);
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [location, setLocation] = useState(me.location);
  const [skills, setSkills] = useState(me.skills.join(', '));
  const t = useT();
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('Edit profile')}</h2>
      <div className="field"><label>{t('Name')}</label><input className="input" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="field"><label>{t('Area')}</label><input className="input" maxLength={120} value={location} onChange={(e) => setLocation(e.target.value)} /></div>
      <div className="field"><label>{t('About you')}</label><textarea className="input" maxLength={500} value={bio} onChange={(e) => setBio(e.target.value)} /></div>
      <div className="field"><label>{t('Skills (comma separated)')}</label><input className="input" maxLength={200} value={skills} onChange={(e) => setSkills(e.target.value)} /></div>
      <button className="btn primary block" disabled={name.trim().length < 2} onClick={() => { update({ name: name.trim(), bio: bio.trim(), location: location.trim(), skills: skills.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 15) }); toast(t('Profile saved')); onClose(); }}>{t('Save')}</button>
    </Sheet>
  );
}

export function Wallet() {
  const me = useMe()!;
  const now = useNow();
  const s = useStore();
  const [sheet, setSheet] = useState<'top' | 'out' | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('telebirr');
  const t = useT();
  const txs = s.transactions.filter((x) => x.userId === me.id);
  const inEscrow = s.tasks.filter((x) => x.posterId === me.id && (x.currency ?? 'ETB') === 'ETB' && (x.escrow === 'held' || x.escrow === 'locked')).reduce((a, x) => a + x.budget, 0);
  const incoming = s.tasks.filter((x) => x.doerId === me.id && (x.currency ?? 'ETB') === 'ETB' && ['in_progress', 'pending_review', 'disputed'].includes(x.status)).reduce((a, x) => a + x.budget, 0);
  const n = Number(amount) || 0;
  return (
    <div className="page no-tabs">
      <BackBar title={t('Wallet')} />
      <div className="wallet-hero col" style={{ gap: 6 }}>
        <span className="small" style={{ opacity: .9, fontWeight: 700 }}>{t('Available balance')}</span>
        <span className="amt">{money(me.wallet)}</span>
        <div className="row" style={{ gap: 18, marginTop: 6 }}>
          <div className="col" style={{ gap: 0 }}><span className="tiny" style={{ opacity: .85 }}>{t("You've funded in escrow")}</span><b>{money(inEscrow)}</b></div>
          <div className="col" style={{ gap: 0 }}><span className="tiny" style={{ opacity: .85 }}>{t('Coming to you')}</span><b>{money(incoming)}</b></div>
        </div>
      </div>
      <div className="row">
        <button className="btn accent grow" onClick={() => { setAmount(String(me.wallet)); setSheet('out'); }}><ArrowUpFromLine size={18} /> {t('Withdraw')}</button>
      </div>
      <div className="section-title">{t('Activity')}</div>
      <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        {txs.map((x) => (
          <div key={x.id} className="check" style={{ alignItems: 'center' }}>
            <div className="grow col" style={{ gap: 1, minWidth: 0 }}><b className="small ellipsis">{t(x.label, x.params)}</b><span className="tiny muted">{ago(x.createdAt, now, t)}</span></div>
            <b className="small" style={{ color: x.amount >= 0 ? 'var(--ok)' : 'var(--ink)' }}>{x.amount >= 0 ? '+' : '−'}{money(Math.abs(x.amount))}</b>
          </div>
        ))}
        {!txs.length && <Empty emoji="🪙" title={t('No activity yet')} />}
      </div>
      <Sheet open={!!sheet} onClose={() => setSheet(null)}>
        <h2>{sheet === 'top' ? t('Top up wallet') : t('Withdraw earnings')}</h2>
        <input className="input" inputMode="decimal" value={amount} maxLength={9} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} placeholder="ETB 0" aria-label={t('Amount')} style={{ fontSize: 28, fontWeight: 900, textAlign: 'center' }} />
        <div className="col" style={{ gap: 8 }}>
          {PAYMENT_METHODS.map((p) => (
            <button key={p.id} className={`option ${method === p.id ? 'on' : ''}`} onClick={() => setMethod(p.id)}><span className="radio" /><div className="grow col" style={{ gap: 1 }}><b>{t(p.label)}</b><span className="tiny muted">{t(p.hint)}</span></div></button>
          ))}
        </div>
        <button className="btn primary block" disabled={n <= 0 || n > 1_000_000} onClick={() => {
          const label = PAYMENT_METHODS.find((p) => p.id === method)!.label;
          const amt = Math.round(n * 100) / 100;
          if (sheet === 'top') { s.topUp(amt, label); toast(t('{amount} added', { amount: money(amt) })); }
          else { const r = s.withdraw(amt, label); if (r.error) return toast(t(r.error)); toast(t('{amount} sent to {method}', { amount: money(amt), method: label })); }
          setSheet(null);
        }}>{sheet === 'top' ? t('Top up') : t('Withdraw')} {n ? money(n) : ''}</button>
      </Sheet>
    </div>
  );
}

export function Notifications() {
  const me = useMe()!;
  const now = useNow();
  const all = useStore((s) => s.notifications);
  const list = all.filter((n) => n.userId === me.id);
  const markRead = useStore((s) => s.markNotificationsRead);
  const t = useT();
  const [settings, setSettings] = useState(false);
  return (
    <div className="page no-tabs">
      <BackBar title={t('Notifications')} right={<button className="icon-btn" aria-label={t('Notification settings')} onClick={() => setSettings(true)}><Settings2 size={19} /></button>} />
      <div className="row" style={{ justifyContent: 'flex-end' }}><button className="small bold" style={{ color: 'var(--primary-dark)' }} onClick={markRead}>{t('Mark all read')}</button></div>
      {list.map((n) => (
        <Link key={n.id} to={n.link} className="card row" style={{ background: n.read ? '#fff' : 'var(--primary-soft)', padding: 14 }} onClick={() => useStore.setState((s) => ({ notifications: s.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }))}>
          <div className="cat-emoji" style={{ background: '#fff' }}>{NOTIFY_ICON[n.kind]}</div>
          <div className="grow col" style={{ gap: 2 }}><span className="small" style={{ fontWeight: n.read ? 600 : 800 }}>{t(n.text, n.params)}</span><span className="tiny muted">{ago(n.createdAt, now, t)}</span></div>
        </Link>
      ))}
      {!list.length && <Empty emoji="🔔" title={t("You're all caught up")} />}
      <Sheet open={settings} onClose={() => setSettings(false)}><NotifySettings /></Sheet>
    </div>
  );
}

export const NOTIFY_ICON: Record<string, string> = { escrow: '🔒', task: '📋', offer: '🤝', dispute: '⚖️', message: '💬', review: '⭐', safety: '🛡️', points: '🎁', community: '🏘️' };
const NOTIFY_LABEL: Record<string, string> = { task: 'Task updates', offer: 'Offers', escrow: 'Payments and escrow', message: 'Messages', dispute: 'Disputes', review: 'Ratings', safety: 'Safety alerts', points: 'Points and rewards', community: 'Neighborhood and board' };

function SwitchRow({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <div className="row" style={{ gap: 10 }}><span className="grow small bold">{label}</span><Switch on={on} onChange={onChange} label={label} /></div>;
}

export function NotifySettings() {
  const me = useMe()!;
  const setNotify = useStore((s) => s.setNotify);
  const t = useT();
  const n = me.notify ?? { push: false, sms: true, kinds: NOTIFY_KINDS };
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const turnPush = async (on: boolean) => {
    if (!on) return setNotify({ push: false });
    if (!supported) return toast(t('This browser does not support push notifications.'));
    const p = await window.Notification.requestPermission();
    if (p !== 'granted') return toast(t('Allow notifications in your browser settings first.'));
    setNotify({ push: true });
    toast(t('Push notifications are on'));
  };
  return (
    <div className="col" style={{ gap: 10 }}>
      <h2>{t('Notification settings')}</h2>
      <div className="card flat col" style={{ gap: 10 }}>
        <SwitchRow on={n.push} onChange={turnPush} label={t('Push notifications on this phone')} />
        <SwitchRow on={n.sms} onChange={(v) => setNotify({ sms: v })} label={t('SMS for important updates')} />
        <span className="tiny muted">{t('SMS goes to your verified phone for payments, safety alerts and disputes.')}</span>
      </div>
      <div className="section-title" style={{ marginTop: 4 }}>{t('Tell me about')}</div>
      <div className="card flat col" style={{ gap: 10 }}>
        {NOTIFY_KINDS.map((k) => (
          <SwitchRow key={k} on={n.kinds.includes(k)} label={`${NOTIFY_ICON[k]} ${t(NOTIFY_LABEL[k])}`} onChange={(v) => { if (k === 'safety' && !v) return toast(t('Safety alerts are always on.')); setNotify({ kinds: v ? [...n.kinds, k] : n.kinds.filter((x) => x !== k) }); }} />
        ))}
      </div>
    </div>
  );
}

export function UserProfile() {
  const { id } = useParams();
  const s = useStore();
  const now = useNow();
  const t = useT();
  const u = s.users.find((x) => x.id === id);
  if (!u) return <div className="page no-tabs"><BackBar /><Empty emoji="🙈" title={t('User not found')} /></div>;
  const reviews = s.reviews.filter((r) => r.toId === u.id);
  const r = ratingOf(s.reviews, u.id);
  const kb = kindnessBadges(s, u);
  return (
    <div className="page no-tabs">
      <BackBar title="" />
      <div className="col" style={{ alignItems: 'center', gap: 8, textAlign: 'center' }}>
        <Avatar user={u} size={88} />
        <h1>{u.name}</h1>
        <span className="muted">{u.location} · {t('joined {date}', { date: monthYear(u.joinedAt, t.lang) })}</span>
        <div className="row" style={{ gap: 6 }}>{r.count >= MIN_REVIEWS ? <><Stars value={r.avg} size={18} /><b>{r.avg.toFixed(1)}</b><span className="muted">({t('{n} reviews', { n: r.count })})</span></> : <span className="badge b-review">✨ {t('New')}</span>}</div>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          {u.verified.phone && <span className="badge b-open"><ShieldCheck size={12} /> {t('Phone')}</span>}
          {u.verified.id && <span className="badge b-open"><ShieldCheck size={12} /> {t('Fayda verified')}</span>}
        </div>
      </div>
      {u.role === 'member' && (
        <div className="stat-row">
          <div className="stat"><b>🎁 {u.points}</b><span>{t('Points')}</span></div>
          <div className="stat"><b>🤝 {kb.helped}</b><span>{t('Neighbors helped')}</span></div>
          <div className="stat"><b>✅ {kb.tasksDone}</b><span>{t('Tasks done')}</span></div>
        </div>
      )}
      {kb.badges.length > 0 && (
        <>
          <div className="section-title">{t('Kindness badges')}</div>
          <div className="badge-wall">{kb.badges.map(([e, l]) => <div key={l} className="kb"><span>{e}</span><b>{t(l)}</b></div>)}</div>
        </>
      )}
      {u.role === 'member' && <SafetyActions userId={u.id} />}
      {u.bio && <div className="card"><p style={{ lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{u.bio}</p></div>}
      {u.skills.length > 0 && <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{u.skills.map((k) => <span key={k} className="chip">{k}</span>)}</div>}
      <div className="section-title">{t('Reviews')}</div>
      {reviews.map((rv) => {
        const from = s.users.find((x) => x.id === rv.fromId);
        if (rv.kind === 'penalty') return (
          <div key={rv.id} className="card col" style={{ gap: 6, background: 'var(--danger-soft)' }}>
            <div className="row"><span style={{ fontSize: 20 }}>⚠️</span><b className="grow small">{t('Egeza')}</b><Stars value={rv.stars} /></div>
            <p className="small">{t(rv.text, rv.params)}</p>
            <span className="tiny muted">{ago(rv.createdAt, now, t)}</span>
          </div>
        );
        return (
          <div key={rv.id} className="card col" style={{ gap: 6 }}>
            <div className="row"><Avatar user={from} size={30} /><b className="grow small">{from?.name}</b><Stars value={rv.stars} /></div>
            {rv.text && <p className="small">{rv.text}</p>}
            <span className="tiny muted">{ago(rv.createdAt, now, t)}</span>
          </div>
        );
      })}
      {!reviews.length && <Empty emoji="⭐" title={t('No reviews yet')} />}
    </div>
  );
}

export function SupportDesk() {
  const s = useStore();
  const me = useMe()!;
  const t = useT();
  if (me.role !== 'support') return <div className="page no-tabs"><BackBar /><Empty emoji="🔒" title={t('Support staff only')} /></div>;
  const list = [...s.disputes].sort((a, b) => Number(!!a.resolved) - Number(!!b.resolved) || b.tier - a.tier);
  return (
    <div className="page no-tabs">
      <BackBar title={t('Support desk')} />
      <p className="small muted">{t('Tier 3 disputes need a final binding decision from you. Lower tiers are shown for context.')}</p>
      {list.map((d) => {
        const task = s.tasks.find((x) => x.id === d.taskId);
        if (!task) return null;
        return (
          <Link key={d.id} to={`/dispute/${d.id}`} className="card row">
            <div className="cat-emoji">⚖️</div>
            <div className="grow col" style={{ gap: 2 }}><b className="ellipsis">{task.title}</b><span className="small muted">{t(d.reason)} · {amt(task.budget, task.currency, t)}</span></div>
            <span className={`badge ${d.resolved ? 'b-done' : d.tier === 3 ? 'b-dispute' : 'b-progress'}`}>{d.resolved ? t('Resolved') : t('Tier {n}', { n: d.tier })}</span>
          </Link>
        );
      })}
      {!list.length && <Empty emoji="🕊️" title={t('No disputes')} text={t('Everyone is getting along.')} />}
    </div>
  );
}

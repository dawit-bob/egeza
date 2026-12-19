import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bell, ChevronRight, LogOut, Wallet as WalletIcon, ShieldCheck, FastForward, RotateCcw, Users, Headset, Pencil, ArrowDownToLine, ArrowUpFromLine, Download } from 'lucide-react';
import { ratingOf, useMe, useNow, useStore } from '../store';
import { Avatar, BackBar, Empty, Sheet, Stars, UserRating, toast } from '../components/ui';
import { PAYMENT_METHODS, ago, money } from '../lib';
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
  const done = s.tasks.filter((t) => t.doerId === me.id && t.status === 'completed').length;
  const posted = s.tasks.filter((t) => t.posterId === me.id).length;
  const unread = s.notifications.filter((n) => n.userId === me.id && !n.read).length;
  const tier3 = s.disputes.filter((d) => d.tier === 3 && !d.resolved).length;


  return (
    <div className="page">
      <div className="card col" style={{ alignItems: 'center', gap: 8, padding: 22 }}>
        <Avatar user={me} size={76} />
        <h2>{me.name}</h2>
        <span className="small muted">{me.location}</span>
        <UserRating userId={me.id} />
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          {me.verified.phone && <span className="badge b-open"><ShieldCheck size={12} /> Phone verified</span>}
          {me.verified.id ? <span className="badge b-open"><ShieldCheck size={12} /> ID verified</span> : <span className="badge b-muted">ID not verified</span>}
        </div>
        <div className="row" style={{ width: '100%', marginTop: 8 }}>
          <div className="stat center"><div className="v">{posted}</div><div className="tiny muted bold">Posted</div></div>
          <div className="stat center"><div className="v">{done}</div><div className="tiny muted bold">Completed</div></div>
          <div className="stat center"><div className="v">{money(me.wallet).replace('ETB ', '')}</div><div className="tiny muted bold">ETB wallet</div></div>
        </div>
      </div>

      <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
        <Item to="/wallet" icon={<WalletIcon size={19} />} label="Wallet & payouts" right={<span className="small muted">{money(me.wallet)}</span>} />
        <Item to="/notifications" icon={<Bell size={19} />} label="Notifications" right={unread ? <span className="badge b-dispute">{unread}</span> : null} />
        <Item to={`/user/${me.id}`} icon={<Users size={19} />} label="My public profile" />
        <Item icon={<Pencil size={19} />} label="Edit profile" onClick={() => setEditOpen(true)} />
        {me.role === 'support' && <Item to="/support" icon={<Headset size={19} />} label="Support desk" right={tier3 ? <span className="badge b-dispute">{tier3}</span> : null} />}
        {install.canInstall && <Item icon={<Download size={19} />} label="Install Egeza app" onClick={install.prompt} />}
      </div>

      <div className="section-title">Demo controls</div>
      <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
        <Item icon={<Users size={19} />} label="Switch account" onClick={() => setSwitchOpen(true)} />
        <Item icon={<FastForward size={19} />} label="Fast-forward 12 hours" onClick={() => { s.fastForward(12); toast('⏩ 12 hours later…'); }} />
        <Item icon={<FastForward size={19} />} label="Fast-forward 48 hours" onClick={() => { s.fastForward(48); toast('⏩ 2 days later…'); }} />
        <Item icon={<RotateCcw size={19} />} label="Reset demo data" onClick={() => setResetOpen(true)} />
      </div>
      <p className="tiny muted center">Fast-forward lets you see the 48h auto-approval and the 12h/24h dispute escalation timers in action.</p>

      <button className="btn outline block" onClick={() => { s.logout(); nav('/'); }}><LogOut size={18} /> Log out</button>
      <p className="tiny muted center">Egeza v1.0 · Get help. Give help.</p>

      <Sheet open={switchOpen} onClose={() => setSwitchOpen(false)}>
        <h2>Switch account</h2>
        {s.users.map((u) => (
          <button key={u.id} className={`option ${u.id === me.id ? 'on' : ''}`} onClick={() => { s.login(u.id); setSwitchOpen(false); nav('/'); toast(`Now using ${u.name}`); }}>
            <Avatar user={u} size={38} /><div className="grow col" style={{ gap: 1 }}><b>{u.name}</b><span className="tiny muted">{u.role === 'support' ? 'Egeza Support' : u.location}</span></div>
          </button>
        ))}
      </Sheet>
      <Sheet open={resetOpen} onClose={() => setResetOpen(false)}>
        <h2>Reset demo data?</h2>
        <p className="muted">All tasks, chats and wallets go back to the starting sample data.</p>
        <button className="btn danger block" onClick={() => { s.resetDemo(); setResetOpen(false); nav('/'); }}>Reset everything</button>
        <button className="btn outline block" onClick={() => setResetOpen(false)}>Cancel</button>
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
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>Edit profile</h2>
      <div className="field"><label>Name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="field"><label>Area</label><input className="input" value={location} onChange={(e) => setLocation(e.target.value)} /></div>
      <div className="field"><label>About you</label><textarea className="input" value={bio} onChange={(e) => setBio(e.target.value)} /></div>
      <div className="field"><label>Skills (comma separated)</label><input className="input" value={skills} onChange={(e) => setSkills(e.target.value)} /></div>
      <button className="btn primary block" onClick={() => { update({ name, bio, location, skills: skills.split(',').map((x) => x.trim()).filter(Boolean) }); toast('Profile saved'); onClose(); }}>Save</button>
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
  const txs = s.transactions.filter((t) => t.userId === me.id);
  const inEscrow = s.tasks.filter((t) => t.posterId === me.id && (t.escrow === 'held' || t.escrow === 'locked')).reduce((a, t) => a + t.budget, 0);
  const incoming = s.tasks.filter((t) => t.doerId === me.id && ['in_progress', 'pending_review', 'disputed'].includes(t.status)).reduce((a, t) => a + t.budget, 0);
  const n = Number(amount) || 0;
  return (
    <div className="page no-tabs">
      <BackBar title="Wallet" />
      <div className="wallet-hero col" style={{ gap: 6 }}>
        <span className="small" style={{ opacity: .9, fontWeight: 700 }}>Available balance</span>
        <span className="amt">{money(me.wallet)}</span>
        <div className="row" style={{ gap: 18, marginTop: 6 }}>
          <div className="col" style={{ gap: 0 }}><span className="tiny" style={{ opacity: .85 }}>You've funded in escrow</span><b>{money(inEscrow)}</b></div>
          <div className="col" style={{ gap: 0 }}><span className="tiny" style={{ opacity: .85 }}>Coming to you</span><b>{money(incoming)}</b></div>
        </div>
      </div>
      <div className="row">
        <button className="btn ghost grow" onClick={() => { setAmount(''); setSheet('top'); }}><ArrowDownToLine size={18} /> Top up</button>
        <button className="btn accent grow" onClick={() => { setAmount(String(me.wallet)); setSheet('out'); }}><ArrowUpFromLine size={18} /> Withdraw</button>
      </div>
      <div className="section-title">Activity</div>
      <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        {txs.map((t) => (
          <div key={t.id} className="check" style={{ alignItems: 'center' }}>
            <div className="grow col" style={{ gap: 1, minWidth: 0 }}><b className="small ellipsis">{t.label}</b><span className="tiny muted">{ago(t.createdAt, now)}</span></div>
            <b className="small" style={{ color: t.amount >= 0 ? 'var(--ok)' : 'var(--ink)' }}>{t.amount >= 0 ? '+' : '−'}{money(Math.abs(t.amount))}</b>
          </div>
        ))}
        {!txs.length && <Empty emoji="🪙" title="No activity yet" />}
      </div>
      <Sheet open={!!sheet} onClose={() => setSheet(null)}>
        <h2>{sheet === 'top' ? 'Top up wallet' : 'Withdraw earnings'}</h2>
        <input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} placeholder="ETB 0" style={{ fontSize: 28, fontWeight: 900, textAlign: 'center' }} />
        <div className="col" style={{ gap: 8 }}>
          {PAYMENT_METHODS.filter((p) => p.id !== 'wallet').map((p) => (
            <button key={p.id} className={`option ${method === p.id ? 'on' : ''}`} onClick={() => setMethod(p.id)}><span className="radio" /><div className="grow col" style={{ gap: 1 }}><b>{p.label}</b><span className="tiny muted">{p.hint}</span></div></button>
          ))}
        </div>
        <button className="btn primary block" disabled={n <= 0} onClick={() => {
          const label = PAYMENT_METHODS.find((p) => p.id === method)!.label;
          if (sheet === 'top') { s.topUp(n, label); toast(`${money(n)} added`); }
          else { const r = s.withdraw(n, label); if (r.error) return toast(r.error); toast(`${money(n)} sent to ${label}`); }
          setSheet(null);
        }}>{sheet === 'top' ? 'Top up' : 'Withdraw'} {n ? money(n) : ''}</button>
      </Sheet>
    </div>
  );
}

export function Notifications() {
  const me = useMe()!;
  const now = useNow();
  const list = useStore((s) => s.notifications.filter((n) => n.userId === me.id));
  const markRead = useStore((s) => s.markNotificationsRead);
  const icon: Record<string, string> = { escrow: '🔒', task: '📋', offer: '🤝', dispute: '⚖️', message: '💬', review: '⭐' };
  return (
    <div className="page no-tabs">
      <BackBar title="Notifications" right={<button className="small bold" style={{ color: 'var(--primary-dark)' }} onClick={markRead}>Mark all read</button>} />
      {list.map((n) => (
        <Link key={n.id} to={n.link} className="card row" style={{ background: n.read ? '#fff' : 'var(--primary-soft)', padding: 14 }} onClick={() => useStore.setState((s) => ({ notifications: s.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }))}>
          <div className="cat-emoji" style={{ background: '#fff' }}>{icon[n.kind]}</div>
          <div className="grow col" style={{ gap: 2 }}><span className="small" style={{ fontWeight: n.read ? 600 : 800 }}>{n.text}</span><span className="tiny muted">{ago(n.createdAt, now)}</span></div>
        </Link>
      ))}
      {!list.length && <Empty emoji="🔔" title="You're all caught up" />}
    </div>
  );
}

export function UserProfile() {
  const { id } = useParams();
  const s = useStore();
  const now = useNow();
  const u = s.users.find((x) => x.id === id);
  if (!u) return <div className="page no-tabs"><BackBar /><Empty emoji="🙈" title="User not found" /></div>;
  const reviews = s.reviews.filter((r) => r.toId === u.id);
  const r = ratingOf(s.reviews, u.id);
  const done = s.tasks.filter((t) => t.doerId === u.id && t.status === 'completed').length;
  return (
    <div className="page no-tabs">
      <BackBar title="" />
      <div className="col" style={{ alignItems: 'center', gap: 8, textAlign: 'center' }}>
        <Avatar user={u} size={88} />
        <h1>{u.name}</h1>
        <span className="muted">{u.location} · joined {new Date(u.joinedAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
        <div className="row" style={{ gap: 6 }}>{r.count ? <><Stars value={r.avg} size={18} /><b>{r.avg.toFixed(1)}</b><span className="muted">({r.count} reviews)</span></> : <span className="muted">No reviews yet</span>}</div>
        <div className="row" style={{ gap: 6 }}>
          {u.verified.phone && <span className="badge b-open"><ShieldCheck size={12} /> Phone</span>}
          {u.verified.id && <span className="badge b-open"><ShieldCheck size={12} /> ID verified</span>}
          {done > 0 && <span className="badge b-progress">🏅 {done} tasks done</span>}
        </div>
      </div>
      {u.bio && <div className="card"><p style={{ lineHeight: 1.5 }}>{u.bio}</p></div>}
      {u.skills.length > 0 && <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{u.skills.map((k) => <span key={k} className="chip">{k}</span>)}</div>}
      <div className="section-title">Reviews</div>
      {reviews.map((rv) => {
        const from = s.users.find((x) => x.id === rv.fromId);
        return (
          <div key={rv.id} className="card col" style={{ gap: 6 }}>
            <div className="row"><Avatar user={from} size={30} /><b className="grow small">{from?.name}</b><Stars value={rv.stars} /></div>
            {rv.text && <p className="small">{rv.text}</p>}
            <span className="tiny muted">{ago(rv.createdAt, now)}</span>
          </div>
        );
      })}
      {!reviews.length && <Empty emoji="⭐" title="No reviews yet" />}
    </div>
  );
}

export function SupportDesk() {
  const s = useStore();
  const list = [...s.disputes].sort((a, b) => Number(!!a.resolved) - Number(!!b.resolved) || b.tier - a.tier);
  return (
    <div className="page no-tabs">
      <BackBar title="Support desk" />
      <p className="small muted">Tier 3 disputes need a final binding decision from you. Lower tiers are shown for context.</p>
      {list.map((d) => {
        const t = s.tasks.find((x) => x.id === d.taskId)!;
        return (
          <Link key={d.id} to={`/dispute/${d.id}`} className="card row">
            <div className="cat-emoji">⚖️</div>
            <div className="grow col" style={{ gap: 2 }}><b className="ellipsis">{t.title}</b><span className="small muted">{d.reason} · {money(t.budget)}</span></div>
            <span className={`badge ${d.resolved ? 'b-done' : d.tier === 3 ? 'b-dispute' : 'b-progress'}`}>{d.resolved ? 'Resolved' : `Tier ${d.tier}`}</span>
          </Link>
        );
      })}
      {!list.length && <Empty emoji="🕊️" title="No disputes" text="Everyone is getting along." />}
    </div>
  );
}

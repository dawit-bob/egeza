import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldCheck, Flag, Ban, MapPin, Phone, Share2, Navigation, Trash2, LogOut, Copy, MessageSquare, Lock } from 'lucide-react';
import { standing, useMe, useNow, useStore } from '../store';
import { Avatar, BackBar, Empty, LangSwitcher, Logo, Sheet, SosButton, StatusBadge, Switch, toast } from '../components/ui';
import { useT } from '../i18n';
import { PLACE_EMOJI, REPORT_REASONS, SOS_NUMBERS, ago, dateLabel } from '../lib';
import type { Task } from '../types';

/** Simulated Fayda (Ethiopian national digital ID) check: FAN + one-time code. Required before using Egeza. */
export function VerifyFayda() {
  const me = useMe()!;
  const verify = useStore((s) => s.verifyFayda);
  const logout = useStore((s) => s.logout);
  const t = useT();
  const [fan, setFan] = useState('');
  const [step, setStep] = useState<0 | 1>(0);
  const [sent, setSent] = useState('');
  const [otp, setOtp] = useState('');
  const [err, setErr] = useState('');
  const digits = fan.replace(/\D/g, '');
  const pretty = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  return (
    <div className="page no-tabs" style={{ maxWidth: 520 }}>
      <div className="row between"><Logo size={30} /><LangSwitcher compact /></div>
      <div className="hero col" style={{ gap: 10 }}>
        <div className="row" style={{ gap: 8, color: 'var(--primary-dark)', position: 'relative', zIndex: 1 }}><ShieldCheck size={26} /><b>{t('Verify with Fayda')}</b></div>
        <h1 style={{ fontSize: 24, position: 'relative', zIndex: 1 }}>{t('Welcome, {name}! One last step.', { name: me.name.split(' ')[0] })}</h1>
        <p className="small muted" style={{ position: 'relative', zIndex: 1 }}>{t('Every Egeza member verifies with their Fayda national ID. It keeps scammers and fake accounts out, and one Fayda ID can only have one account.')}</p>
      </div>
      {step === 0 && (
        <>
          <div className="field">
            <label>{t('Fayda number (FAN, 12 digits)')}</label>
            <input className="input otp" style={{ letterSpacing: '.12em', fontSize: 22 }} inputMode="numeric" autoComplete="off" value={pretty} maxLength={14} onChange={(e) => { setFan(e.target.value); setErr(''); }} placeholder="0000 0000 0000" />
          </div>
          {err && <p className="small" style={{ color: 'var(--danger)' }}>{t(err)}</p>}
          <button className="btn primary block" disabled={digits.length !== 12} onClick={() => { setSent(String(Math.floor(100000 + Math.random() * 900000))); setStep(1); }}>{t('Send code to my Fayda phone')}</button>
        </>
      )}
      {step === 1 && (
        <>
          <p className="small">{t('We sent a 6-digit code to the phone number registered with Fayda ID •••• {last4}.', { last4: digits.slice(-4) })}</p>
          <div className="card flat small" style={{ background: 'var(--accent-soft)', border: 0 }}>{t('Prototype: no SMS is sent. Your demo code is {code}.', { code: sent })}</div>
          <input className="input otp" inputMode="numeric" value={otp} maxLength={6} onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '')); setErr(''); }} placeholder="••••••" aria-label={t('Code')} />
          {err && <p className="small" style={{ color: 'var(--danger)' }}>{t(err)}</p>}
          <button className="btn primary block" disabled={otp.length !== 6} onClick={() => {
            if (otp !== sent) return setErr('That code is not correct.');
            const r = verify(digits);
            if (r.error) { setErr(r.error); setStep(0); setOtp(''); return; }
            toast(t('Fayda ID verified ✓'));
          }}>{t('Verify')}</button>
          <button className="btn outline block" onClick={() => { setStep(0); setOtp(''); }}>{t('Change number')}</button>
        </>
      )}
      <p className="tiny muted center"><Lock size={11} /> {t('Egeza stores only the last 4 digits and a one-way fingerprint of your FAN.')}</p>
      <button className="btn ghost block" onClick={logout}><LogOut size={16} /> {t('Log out')}</button>
    </div>
  );
}

export function ReportSheet({ open, onClose, targetId, taskId }: { open: boolean; onClose: () => void; targetId: string; taskId?: string }) {
  const t = useT();
  const s = useStore();
  const target = s.users.find((u) => u.id === targetId);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(false);
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('Report {name}', { name: target?.name.split(' ')[0] ?? '' })}</h2>
      <p className="small muted">{t('Reports are private. The Egeza safety team reviews every report. If you are in danger, call 991 (Police).')}</p>
      <div className="col" style={{ gap: 8 }}>
        {REPORT_REASONS.map((r) => <button key={r} className={`option ${reason === r ? 'on' : ''}`} onClick={() => setReason(r)}><span className="radio" />{t(r)}</button>)}
      </div>
      <div className="field"><label>{t('What happened?')}</label><textarea className="input" maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t('Be specific. This is shared with the other party and Egeza Support.')} /></div>
      <div className="row"><span className="grow small bold">{t('Also block this person')}</span><Switch on={alsoBlock} onChange={setAlsoBlock} label={t('Also block this person')} /></div>
      <button className="btn danger block" disabled={details.trim().length < 10} onClick={() => {
        const r = s.report(targetId, reason, details, taskId);
        if (r.error) return toast(t(r.error));
        if (alsoBlock) s.block(targetId);
        toast(t('Report sent. Thank you for keeping Egeza safe.'));
        onClose();
      }}>{t('Send report')}</button>
    </Sheet>
  );
}

/** Report + block buttons for a person. */
export function SafetyActions({ userId, taskId }: { userId: string; taskId?: string }) {
  const t = useT();
  const me = useMe()!;
  const block = useStore((s) => s.block);
  const unblock = useStore((s) => s.unblock);
  const [rep, setRep] = useState(false);
  const [confirm, setConfirm] = useState(false);
  if (userId === me.id) return null;
  const blocked = me.blocked.includes(userId);
  return (
    <>
      <div className="row" style={{ gap: 8 }}>
        <button className="btn outline sm grow" onClick={() => setRep(true)}><Flag size={15} /> {t('Report')}</button>
        <button className="btn outline sm grow" onClick={() => (blocked ? (unblock(userId), toast(t('Unblocked'))) : setConfirm(true))}><Ban size={15} /> {blocked ? t('Unblock') : t('Block')}</button>
      </div>
      <ReportSheet open={rep} onClose={() => setRep(false)} targetId={userId} taskId={taskId} />
      <Sheet open={confirm} onClose={() => setConfirm(false)}>
        <h2>{t('Block this person?')}</h2>
        <p className="muted">{t('You won’t see each other’s tasks, offers, trips or messages. Tasks already in progress continue so payments stay protected.')}</p>
        <button className="btn danger block" onClick={() => { block(userId); setConfirm(false); toast(t('Blocked')); }}>{t('Block')}</button>
        <button className="btn outline block" onClick={() => setConfirm(false)}>{t('Cancel')}</button>
      </Sheet>
    </>
  );
}

/** Share a live view of a task with a trusted contact. */
export function ShareSheet({ open, onClose, task }: { open: boolean; onClose: () => void; task: Task }) {
  const t = useT();
  const me = useMe()!;
  const s = useStore();
  const active = s.shares.find((x) => x.taskId === task.id && x.userId === me.id && x.active && x.expiresAt > s.now());
  const [name, setName] = useState(me.trustedContact?.name ?? '');
  const [phone, setPhone] = useState(me.trustedContact?.phone ?? '');
  const link = active ? `${location.origin}${location.pathname}#/live/${active.id}` : '';
  const sms = active ? `sms:${active.contactPhone}?body=${encodeURIComponent(t('I’m on an Egeza task: “{title}”. Follow it live: {link}', { title: task.title, link }))}` : '';
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('Share live task')}</h2>
      <p className="small muted">{t('Your trusted contact can follow this task’s status, who you are with, the area and check-in time. The link stops working when the task ends or after 24 hours.')}</p>
      {!active ? (
        <>
          <div className="field"><label>{t('Trusted contact name')}</label><input className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="field"><label>{t('Phone number')}</label><input className="input" inputMode="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+2519…" /></div>
          <button className="btn primary block" onClick={() => { const r = s.startShare(task.id, name, phone); if (typeof r === 'object') toast(t(r.error)); }}><Share2 size={17} /> {t('Start sharing')}</button>
        </>
      ) : (
        <>
          <div className="card flat col" style={{ gap: 6 }}><span className="tiny muted">{t('Sharing with {name}', { name: active.contactName })}</span><span className="code small">{link}</span></div>
          <a className="btn primary block" href={sms}><MessageSquare size={17} /> {t('Send by SMS')}</a>
          <button className="btn outline block" onClick={() => { navigator.clipboard?.writeText(link).then(() => toast(t('Link copied')), () => toast(link)); }}><Copy size={17} /> {t('Copy link')}</button>
          <button className="btn danger block" onClick={() => { s.stopShare(active.id); toast(t('Sharing stopped')); }}>{t('Stop sharing')}</button>
          <p className="tiny muted center">{t('Prototype: the live page reads this device’s data until the Egeza server is connected.')}</p>
        </>
      )}
    </Sheet>
  );
}

/** Public page a trusted contact opens. Shows no exact address or coordinates unless the sharer opted in to location sharing. */
export function LiveView() {
  const { token } = useParams();
  const s = useStore();
  const t = useT();
  const now = useNow();
  const sh = s.shares.find((x) => x.id === token);
  const task = sh && s.tasks.find((x) => x.id === sh.taskId);
  const ok = sh && task && sh.active && sh.expiresAt > now;
  if (!ok) return <div className="page no-tabs"><div className="row between"><Logo size={28} /><LangSwitcher compact /></div><Empty emoji="🔒" title={t('This live link has ended')} text={t('The task finished or the person stopped sharing.')} /></div>;
  const sharer = s.users.find((u) => u.id === sh.userId)!;
  const other = s.users.find((u) => u.id === (sh.userId === task.posterId ? task.doerId : task.posterId));
  const geo = task.startGeo && sharer.privacy.shareLocation ? task.startGeo : null;
  return (
    <div className="page no-tabs">
      <div className="row between"><Logo size={28} /><LangSwitcher compact /></div>
      <div className="card col" style={{ gap: 8 }}>
        <span className="tiny muted">{t('{name} shared this task with you', { name: sharer.name })}</span>
        <h2>{task.title}</h2>
        <div className="row" style={{ gap: 8 }}><StatusBadge status={task.status} /><span className="small muted"><MapPin size={13} /> {task.remote ? t('Remote') : task.location.split(',')[0]}</span></div>
        <span className="small">{t('Agreed time: {date}', { date: `${dateLabel(task.dueDate, t.lang)} ${new Date(task.dueDate).toTimeString().slice(0, 5)}` })}</span>
      </div>
      {other && (
        <div className="card row">
          <Avatar user={other} size={44} />
          <div className="grow col" style={{ gap: 2 }}><span className="tiny muted">{t('With')}</span><b>{other.name}</b>{other.verified.id && <span className="badge b-open" style={{ alignSelf: 'flex-start' }}><ShieldCheck size={12} /> {t('Fayda verified')}</span>}</div>
        </div>
      )}
      <div className="card col" style={{ gap: 6 }}>
        <b>{t('Check-in')}</b>
        {task.startedAt ? <span className="small">{t('Started work {ago}', { ago: ago(task.startedAt, now, t) })}</span> : <span className="small muted">{t('Not started yet')}</span>}
        {geo && <a className="small bold" style={{ color: 'var(--primary-dark)' }} href={`https://maps.google.com/?q=${geo.lat},${geo.lng}`} target="_blank" rel="noopener noreferrer"><Navigation size={13} /> {t('Check-in location (±{m} m)', { m: Math.round(geo.accuracy) })}</a>}
      </div>
      <div className="row" style={{ gap: 8 }}>{SOS_NUMBERS.map((x) => <a key={x.n} className="btn danger grow" href={`tel:${x.n}`}><Phone size={16} /> {t(x.label)} {x.n}</a>)}</div>
      <p className="tiny muted center">{t('Link expires {date}', { date: dateLabel(sh.expiresAt, t.lang) })}</p>
    </div>
  );
}

/** Safety & privacy center: standing + appeals, location controls, frequent places, trusted contact, blocked people, my reports. */
export function SafetyCenter() {
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const st = standing(s.sanctions, me.id, now);
  const mine = s.sanctions.filter((x) => x.userId === me.id);
  const [appealFor, setAppealFor] = useState<string | null>(null);
  const [appealText, setAppealText] = useState('');
  const [placeOpen, setPlaceOpen] = useState(false);
  const [pl, setPl] = useState({ label: '', area: '', emoji: '🛒' });
  const [tc, setTc] = useState({ name: me.trustedContact?.name ?? '', phone: me.trustedContact?.phone ?? '' });
  const reports = s.reports.filter((r) => r.reporterId === me.id);
  const levelLabel = { ok: 'Good standing', warning: 'Warning', suspended: 'Suspended', banned: 'Banned' }[st.level];
  return (
    <div className="page no-tabs">
      <BackBar title={t('Safety & privacy')} />
      <div className="card col" style={{ gap: 8, background: 'var(--danger-soft)' }}>
        <b>{t('In danger right now?')}</b>
        <span className="small">{t('Press SOS to alert the Egeza safety team and your trusted contact, and call emergency services.')}</span>
        <SosButton block />
      </div>

      <div className="card col" style={{ gap: 8 }}>
        <div className="row between"><b>{t('Account standing')}</b><span className={`badge ${st.level === 'ok' ? 'b-done' : st.level === 'warning' ? 'b-review' : 'b-dispute'}`}>{t(levelLabel)}</span></div>
        <p className="tiny muted">{t('Egeza uses fair, step-by-step enforcement: a warning first, then a {days}-day suspension, then a permanent ban. Every step can be appealed.', { days: 7 })}</p>
        <div className="row tiny bold" style={{ gap: 6, color: 'var(--primary-dark)' }}><ShieldCheck size={14} /> {me.fayda ? t('Fayda ID verified •••• {last4}', { last4: me.fayda.last4 }) : t('ID not verified')}</div>
      </div>
      {mine.map((x) => (
        <div key={x.id} className="card col" style={{ gap: 6, opacity: x.active ? 1 : 0.6 }}>
          <div className="row between"><b className="small">{t(x.level === 'warning' ? 'Warning' : x.level === 'suspension' ? 'Suspension' : 'Ban')}</b><span className="tiny muted">{dateLabel(x.createdAt, t.lang)}</span></div>
          <span className="small">{t(x.reason, x.params)}</span>
          {x.until && <span className="tiny muted">{t('Until {date}', { date: dateLabel(x.until, t.lang) })}</span>}
          {x.appeal ? <span className="tiny"><b>{t('Appeal: {status}', { status: t(x.appeal.status) })}</b>{x.appeal.note ? ` · ${x.appeal.note}` : ''}</span>
            : x.active && <button className="btn outline sm" onClick={() => { setAppealFor(x.id); setAppealText(''); }}>{t('Appeal')}</button>}
        </div>
      ))}

      <div className="section-title">{t('Location privacy')}</div>
      <div className="card col" style={{ gap: 14 }}>
        <div className="row"><div className="grow col" style={{ gap: 2 }}><b className="small">{t('Share my location at check-in')}</b><span className="tiny muted">{t('Off by default. When on, your GPS position is saved only when you check in or finish a task, and only the other person on that task and your trusted contact can see it.')}</span></div><Switch on={me.privacy.shareLocation} onChange={(v) => s.setPrivacy({ shareLocation: v })} label={t('Share my location at check-in')} /></div>
        <div className="row"><div className="grow col" style={{ gap: 2 }}><b className="small">{t('Save my frequent places')}</b><span className="tiny muted">{t('Off by default. Lets you post trips and see errands along your route. Only area names are ever shown to others. Turning this off deletes your saved places.')}</span></div><Switch on={me.privacy.savePlaces} onChange={(v) => s.setPrivacy({ savePlaces: v })} label={t('Save my frequent places')} /></div>
        <p className="tiny muted">{t('Egeza never shows your exact address on your profile. Tasks show the neighbourhood you type.')}</p>
      </div>

      {me.privacy.savePlaces && (
        <>
          <div className="section-title">{t('My frequent places')}</div>
          <div className="card col" style={{ gap: 4 }}>
            {me.places.map((p) => (
              <div key={p.id} className="row" style={{ padding: '6px 0' }}><span style={{ fontSize: 22 }}>{p.emoji}</span><div className="grow col" style={{ gap: 0 }}><b className="small">{p.label}</b><span className="tiny muted">{p.area}</span></div><button className="icon-btn" aria-label={t('Remove')} onClick={() => s.removePlace(p.id)}><Trash2 size={17} /></button></div>
            ))}
            {!me.places.length && <span className="small muted">{t('No places saved yet.')}</span>}
            <button className="btn outline sm" onClick={() => setPlaceOpen(true)}><MapPin size={15} /> {t('Add a place')}</button>
          </div>
        </>
      )}

      <CareCheck />

      <div className="section-title">{t('Trusted contact')}</div>
      <div className="card col" style={{ gap: 8 }}>
        <span className="tiny muted">{t('Someone you trust who can follow your live tasks.')}</span>
        <div className="form-grid">
          <input className="input" maxLength={40} value={tc.name} onChange={(e) => setTc({ ...tc, name: e.target.value })} placeholder={t('Trusted contact name')} aria-label={t('Trusted contact name')} />
          <input className="input" inputMode="tel" maxLength={20} value={tc.phone} onChange={(e) => setTc({ ...tc, phone: e.target.value })} placeholder={t('Phone number')} aria-label={t('Phone number')} />
        </div>
        <button className="btn outline sm" disabled={tc.name.trim().length < 2 || tc.phone.replace(/\D/g, '').length < 9} onClick={() => { useStore.setState((x) => ({ users: x.users.map((u) => (u.id === me.id ? { ...u, trustedContact: { name: tc.name.trim().slice(0, 40), phone: tc.phone.replace(/[^\d+]/g, '').slice(0, 20) } } : u)) })); toast(t('Saved')); }}>{t('Save')}</button>
      </div>

      <div className="section-title">{t('Blocked people')}</div>
      <div className="card col" style={{ gap: 4 }}>
        {me.blocked.map((id) => { const u = s.users.find((x) => x.id === id); return (
          <div key={id} className="row" style={{ padding: '6px 0' }}><Avatar user={u} size={32} /><b className="grow small">{u?.name}</b><button className="btn outline sm" onClick={() => { s.unblock(id); toast(t('Unblocked')); }}>{t('Unblock')}</button></div>
        ); })}
        {!me.blocked.length && <span className="small muted">{t('You haven’t blocked anyone.')}</span>}
      </div>

      {reports.length > 0 && (<>
        <div className="section-title">{t('My reports')}</div>
        {reports.map((r) => <div key={r.id} className="card row small"><Flag size={16} /><span className="grow">{t(r.reason)} · {s.users.find((u) => u.id === r.targetId)?.name}</span><span className="badge b-muted">{t(r.status === 'open' ? 'Under review' : 'Reviewed')}</span></div>)}
      </>)}

      <Sheet open={!!appealFor} onClose={() => setAppealFor(null)}>
        <h2>{t('Appeal this decision')}</h2>
        <p className="small muted">{t('Tell us what happened. A person on the Egeza team reviews every appeal, usually within 48 hours.')}</p>
        <textarea className="input" maxLength={1000} value={appealText} onChange={(e) => setAppealText(e.target.value)} />
        <button className="btn primary block" disabled={appealText.trim().length < 10} onClick={() => { const r = s.appeal(appealFor!, appealText); if (r.error) return toast(t(r.error)); toast(t('Appeal sent')); setAppealFor(null); }}>{t('Send appeal')}</button>
      </Sheet>
      <Sheet open={placeOpen} onClose={() => setPlaceOpen(false)}>
        <h2>{t('Add a place')}</h2>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>{PLACE_EMOJI.map((e) => <button key={e} className={`chip ${pl.emoji === e ? 'on' : ''}`} onClick={() => setPl({ ...pl, emoji: e })}>{e}</button>)}</div>
        <div className="field"><label>{t('Name')}</label><input className="input" maxLength={40} value={pl.label} onChange={(e) => setPl({ ...pl, label: e.target.value })} placeholder={t('e.g. Supermarket, office, gym')} /></div>
        <div className="field"><label>{t('Area')}</label><input className="input" maxLength={60} value={pl.area} onChange={(e) => setPl({ ...pl, area: e.target.value })} placeholder={t('e.g. Kazanchis')} /></div>
        <button className="btn primary block" onClick={() => { const r = s.addPlace(pl.label, pl.area, pl.emoji); if (r.error) return toast(t(r.error)); setPl({ label: '', area: '', emoji: '🛒' }); setPlaceOpen(false); }}>{t('Save')}</button>
      </Sheet>
    </div>
  );
}

/** Extra verification needed before offering childcare or pet care. */
function CareCheck() {
  const me = useMe()!;
  const s = useStore();
  const t = useT();
  const [refs, setRefs] = useState([{ name: '', phone: '' }, { name: '', phone: '' }]);
  const [clearance, setClearance] = useState('');
  if (me.role !== 'member') return null;
  const cc = me.careCheck;
  return (
    <>
      <div className="section-title" id="care">{t('Childcare and pet care verification')}</div>
      <div className="card col" style={{ gap: 8 }}>
        {cc?.status === 'verified' ? <div className="row bold" style={{ gap: 6, color: 'var(--primary-dark)' }}><ShieldCheck size={16} /> {t('Verified for childcare and pet care')}</div>
          : cc?.status === 'pending' ? <div className="note small">{t('Submitted. Egeza is calling your references and checking your certificate. This usually takes 2 to 3 days.')}</div>
          : <>
            <span className="small">{t('To offer help with children or pets you need two references and a police clearance certificate. Egeza checks them before you can make offers in this category.')}</span>
            {cc?.status === 'rejected' && <div className="note small">{t('Your last application was not approved. You can apply again with different references.')}</div>}
            {refs.map((r, i) => (
              <div key={i} className="form-grid">
                <input className="input" maxLength={60} value={r.name} onChange={(e) => setRefs(refs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder={t('Reference {n} name', { n: i + 1 })} aria-label={t('Reference {n} name', { n: i + 1 })} />
                <input className="input" inputMode="tel" maxLength={16} value={r.phone} onChange={(e) => setRefs(refs.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))} placeholder="+2519…" aria-label={t('Phone number')} />
              </div>
            ))}
            <input className="input" maxLength={30} value={clearance} onChange={(e) => setClearance(e.target.value)} placeholder={t('Police clearance certificate number')} aria-label={t('Police clearance certificate number')} />
            <button className="btn primary" onClick={() => { const r = s.applyCareCheck(refs, clearance); if (r.error) return toast(t(r.error)); toast(t('Submitted for review')); }}>{t('Apply for verification')}</button>
          </>}
      </div>
    </>
  );
}

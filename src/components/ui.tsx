import { create } from 'zustand';
import { useEffect, useState as useStateUi, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, ClipboardList, Plus, MessageCircle, User as UserIcon, Star, MapPin, Clock, ShieldCheck, Wifi } from 'lucide-react';
import type { Task, User } from '../types';
import { useStore, ratingOf, useNow } from '../store';
import { ago, cat, amt, dateLabel, ymd, MIN_REVIEWS, SOS_NUMBERS } from '../lib';
import { LANGS, useLang, useT } from '../i18n';
import { LOGO_DOTS, LOGO_PATHS, LOGO_RATIO, LOGO_VIEWBOX } from '../logo';
import { Globe } from 'lucide-react';

export function Logo({ size = 30, mono = false }: { size?: number; mono?: boolean }) {
  // The original Egeza wordmark: turquoise letters with warm-yellow accent dots on the "z".
  return (
    <svg height={size} width={size * LOGO_RATIO} viewBox={LOGO_VIEWBOX} aria-label="Egeza" role="img">
      <g fill={mono ? '#FFFFFF' : '#16BDD4'}>{LOGO_PATHS.map((d, i) => <path key={i} d={d} />)}</g>
      <g fill="#FDC716">{LOGO_DOTS.map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} />)}</g>
    </svg>
  );
}

export function Avatar({ user, size = 40 }: { user?: User | null; size?: number }) {
  const initials = (user?.name ?? '?').split(' ').map((p) => p[0]).slice(0, 2).join('');
  return (
    <div className="avatar" style={{ width: size, height: size, background: user?.avatarColor ?? '#ccc', fontSize: size * 0.38 }}>
      {initials}
    </div>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="row" style={{ gap: 1 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} fill={i <= Math.round(value) ? '#FFC107' : 'none'} color={i <= Math.round(value) ? '#FFC107' : '#CFCDC6'} />
      ))}
    </span>
  );
}

export function UserRating({ userId }: { userId: string }) {
  const reviews = useStore((s) => s.reviews);
  const r = ratingOf(reviews, userId);
  const t = useT();
  if (r.count < MIN_REVIEWS) return <span className="badge b-open" style={{ alignSelf: 'flex-start' }}>✨ {t('New')}</span>;
  return (
    <span className="row small" style={{ gap: 4 }}>
      <Star size={14} fill="#FFC107" color="#FFC107" /> <b>{r.avg.toFixed(1)}</b> <span className="muted">({r.count})</span>
    </span>
  );
}

const STATUS: Record<Task['status'], [string, string]> = {
  open: ['Open', 'b-open'],
  in_progress: ['In progress', 'b-progress'],
  pending_review: ['Awaiting approval', 'b-review'],
  disputed: ['In dispute', 'b-dispute'],
  completed: ['Completed', 'b-done'],
  cancelled: ['Cancelled', 'b-muted'],
};
export function StatusBadge({ status }: { status: Task['status'] }) {
  const t = useT();
  const [l, c] = STATUS[status];
  return <span className={`badge ${c}`}>{t(l)}</span>;
}

export function TaskCard({ task }: { task: Task }) {
  const now = useNow();
  const poster = useStore((s) => s.users.find((u) => u.id === task.posterId));
  const offers = useStore((s) => s.offers.filter((o) => o.taskId === task.id && o.status === 'pending').length);
  const c = cat(task.category);
  const t = useT();
  return (
    <Link to={`/task/${task.id}`} className={`card task-card fade-in ${task.urgent && task.status === 'open' ? 'urgent' : ''}`}>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="cat-emoji">{c.emoji}</div>
        <div className="grow col" style={{ gap: 4 }}>
          {task.urgent && task.status === 'open' && <span className="urgent-badge" style={{ alignSelf: 'flex-start' }}>🚨 {t('Urgent')}</span>}
          <h3 style={{ lineHeight: 1.25 }}>{task.title}</h3>
          <div className="row small muted" style={{ gap: 12, flexWrap: 'wrap' }}>
            <span className="row" style={{ gap: 4 }}>{task.remote ? <Wifi size={13} /> : <MapPin size={13} />}{task.remote ? t('Remote') : task.location.split(',')[0]}</span>
            <span className="row" style={{ gap: 4 }}><Clock size={13} />{dateLabel(task.dueDate, t.lang)}</span>
          </div>
        </div>
        <div className="col" style={{ alignItems: 'flex-end', gap: 4 }}>
          <div className="price">{task.currency === 'FREE' ? '💛' : amt(task.budget, task.currency, t)}</div>
          <TypeBadge currency={task.currency} />
        </div>
      </div>
      <div className="row between">
        <div className="row" style={{ gap: 8 }}>
          <Avatar user={poster} size={24} />
          <span className="small muted">{poster?.name.split(' ')[0]} · {ago(task.createdAt, now, t)}</span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {task.status === 'open' && offers > 0 && <span className="badge b-muted">{t(offers > 1 ? '{n} offers' : '{n} offer', { n: offers })}</span>}
          <StatusBadge status={task.status} />
        </div>
      </div>
      {task.escrow === 'held' && task.status === 'open' && task.currency !== 'PTS' && (
        <div className="row tiny" style={{ gap: 5, color: 'var(--primary-dark)', fontWeight: 800 }}>
          <ShieldCheck size={14} /> {t('Payment secured in escrow')}
        </div>
      )}
    </Link>
  );
}

export function BackBar({ title, right }: { title?: string; right?: ReactNode }) {
  const nav = useNavigate();
  const t = useT();
  return (
    <div className="topbar">
      <button className="icon-btn" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} aria-label={t('Back')}><ArrowLeft size={20} /></button>
      <h2 className="ellipsis">{title}</h2>
      {right}
      <LangPicker />
    </div>
  );
}

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {children}
      </div>
    </div>
  );
}

const useToastStore = create<{ msg: string | null; show: (m: string) => void }>((set) => ({
  msg: null,
  show: (m) => {
    set({ msg: m });
    setTimeout(() => set({ msg: null }), 2600);
  },
}));
export const toast = (m: string) => useToastStore.getState().show(m);
export function Toaster() {
  const msg = useToastStore((s) => s.msg);
  return msg ? <div className="toast">{msg}</div> : null;
}

export function TabBar({ hideOnMobile = false }: { hideOnMobile?: boolean }) {
  const { pathname } = useLocation();
  const meId = useStore((s) => s.meId);
  const t = useT();
  const unreadMsgs = useStore((s) => s.notifications.filter((n) => n.userId === meId && !n.read && n.kind === 'message').length);
  const items = [
    { to: '/', label: t('Home'), icon: Home },
    { to: '/my', label: t('My tasks'), icon: ClipboardList },
    { to: '/post', label: '', icon: Plus },
    { to: '/inbox', label: t('Messages'), icon: MessageCircle, badge: unreadMsgs },
    { to: '/me', label: t('Account'), icon: UserIcon },
  ];
  return (
    <nav className={`tabbar ${hideOnMobile ? 'hide-mobile' : ''}`} aria-label="Main">
      <div className="rail-logo"><Logo size={34} /></div>
      {items.map(({ to, label, icon: Icon, badge }) => {
        const on = to === '/' ? pathname === '/' : pathname.startsWith(to);
        if (to === '/post') return (
          <Link key={to} to={to} className="tab" aria-label={t('Post a task')}><span className="post"><Plus size={26} strokeWidth={3} /></span>{t('Post')}</Link>
        );
        return (
          <Link key={to} to={to} className={`tab ${on ? 'on' : ''}`}>
            <Icon size={23} strokeWidth={on ? 2.6 : 2} />
            {label}
            {!!badge && <span className="dot">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export function Empty({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="big">{emoji}</div>
      <h3 style={{ color: 'var(--ink)' }}>{title}</h3>
      {text && <p className="small">{text}</p>}
      {action}
    </div>
  );
}

export function LangSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div className="seg lang-seg" role="group" aria-label="Language">
      {!compact && <Globe size={16} style={{ alignSelf: 'center', margin: '0 6px', color: 'var(--muted)' }} />}
      {LANGS.map((l) => (
        <button key={l.id} className={lang === l.id ? 'on' : ''} onClick={() => setLang(l.id)} lang={l.id}>{compact ? l.short : l.label}</button>
      ))}
    </div>
  );
}

// ── v2 shared pieces
import { standing } from '../store';
import { safeUrl } from '../lib';
import type { Ad } from '../types';

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />;
}

/** Sponsored banner. Only https links or in-app routes are ever rendered. */
export function AdBanner({ placement, index = 0 }: { placement: 'feed' | 'task'; index?: number }) {
  const ads = useStore((s) => s.ads);
  const adEvent = useStore((s) => s.adEvent);
  const t = useT();
  const list = ads.filter((a) => a.active && (a.placement === placement || a.placement === 'both'));
  const ad: Ad | undefined = list.length ? list[index % list.length] : undefined;
  useEffect(() => { if (ad) adEvent(ad.id, 'impression'); }, [ad?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ad) return null;
  const url = safeUrl(ad.url);
  const ext = url.startsWith('https://');
  const body = (
    <>
      <div className="cat-emoji" style={{ background: '#fff' }}>📣</div>
      <div className="grow col" style={{ gap: 2 }}><span className="tiny muted bold" style={{ letterSpacing: .5 }}>{t("Sponsored")}</span><b>{ad.title}</b><span className="small muted">{ad.text}</span></div>
      {ad.cta && <span className="btn sm accent" style={{ flexShrink: 0 }}>{ad.cta}</span>}
    </>
  );
  return url
    ? <a className="ad" style={{ background: ad.color }} href={url} {...(ext ? { target: '_blank', rel: 'noopener noreferrer sponsored' } : {})} onClick={() => adEvent(ad.id, 'click')}>{body}</a>
    : <div className="ad" style={{ background: ad.color }}>{body}</div>;
}

/** Shows a warning / suspension / ban notice with a link to appeal. */
export function StandingBanner() {
  const meId = useStore((s) => s.meId);
  const sanctions = useStore((s) => s.sanctions);
  const now = useNow();
  const t = useT();
  if (!meId) return null;
  const st = standing(sanctions, meId, now);
  if (st.level === 'ok' || !st.sanction) return null;
  const sc = st.sanction;
  const text = st.level === 'warning' ? t('Warning on your account: {reason}', { reason: t(sc.reason) })
    : st.level === 'suspended' ? t('Your account is suspended until {date}: {reason}', { date: dateLabel(sc.until!, t.lang), reason: t(sc.reason) })
    : t('Your account is permanently banned: {reason}', { reason: t(sc.reason) });
  return (
    <Link to="/safety" className={st.level === 'warning' ? 'banner-warn' : 'banner-bad'}>
      <ShieldCheck size={20} />
      <div className="col grow" style={{ gap: 2 }}><b className="small">{text}</b><span className="tiny muted">{sc.appeal ? t('Appeal: {status}', { status: t(sc.appeal.status) }) : t('Tap to read more or appeal')}</span></div>
    </Link>
  );
}

// ── Android APK download (hidden inside the Android app itself)
import { Download, Smartphone } from 'lucide-react';
import { isIOS, isNativeApp } from '../pwa';
export const APK_URL = 'https://dawit-bob.github.io/egeza/Egeza.apk';
export function DownloadApk({ compact = false, banner = false }: { compact?: boolean; banner?: boolean }) {
  const t = useT();
  const [hide, setHide] = useStateUi(() => !!localStorage.getItem('egeza-apk-hide'));
  if (isNativeApp()) return null;
  if (banner) return hide ? null : (
    <div className="apk-strip">
      <Smartphone size={18} />
      <a className="grow" href={APK_URL} download="Egeza.apk" rel="noopener"><b>{t('Get the Egeza Android app')}</b> <span className="tiny">· {t('about {mb} MB', { mb: 2.2 })}</span></a>
      <a className="pill" href={APK_URL} download="Egeza.apk" rel="noopener"><Download size={14} /> {t('Download')}</a>
      <button className="apk-x" aria-label={t('Dismiss')} onClick={() => { localStorage.setItem('egeza-apk-hide', '1'); setHide(true); }}>✕</button>
    </div>
  );
  return (
    <div className="col" style={{ gap: 6 }}>
      <a className={`btn accent block ${compact ? 'sm' : ''}`} href={APK_URL} download="Egeza.apk" rel="noopener">
        <Download size={18} /> {t('Download the Android app (APK)')}
      </a>
      <span className="tiny muted center">{t('Android 8.0 or newer · version {v} · about {mb} MB', { v: '4.1.1', mb: 2.2 })}</span>
      {isIOS() && <span className="tiny muted center"><Smartphone size={12} /> {t('On iPhone, use the web app: tap Share, then Add to Home Screen.')}</span>}
    </div>
  );
}

/** Compact language picker for page headers: visible on every screen. */
export function LangPicker() {
  const { lang, setLang } = useLang();
  return (
    <label className="lang-pick" title="Language / ቋንቋ / Afaan">
      <Globe size={15} />
      <select value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} aria-label="Language / ቋንቋ / Afaan">
        {LANGS.map((l) => <option key={l.id} value={l.id}>{l.short}</option>)}
      </select>
    </label>
  );
}

/** Paid / Points / Free favor label shown on every task. */
export function TypeBadge({ currency }: { currency?: 'ETB' | 'PTS' | 'FREE' }) {
  const t = useT();
  const c = currency ?? 'ETB';
  const [label, cls] = c === 'FREE' ? ['Free favor', 'type-free'] : c === 'PTS' ? ['Points', 'type-pts'] : ['Paid', 'type-paid'];
  return <span className={`type-badge ${cls}`}>{c === 'FREE' ? '💛' : c === 'PTS' ? '🎁' : '💵'} {t(label)}</span>;
}

/** Emergency sheet: call services, alert trusted contact, notify Egeza safety team. */
export function SosButton({ taskId, block = false }: { taskId?: string; block?: boolean }) {
  const t = useT();
  const [open, setOpen] = useStateUi(false);
  const me = useStore((s) => s.users.find((u) => u.id === s.meId));
  const sos = useStore((s) => s.sos);
  const contact = me?.trustedContact;
  const msg = encodeURIComponent(t('SOS from {name} on Egeza. Please call me now.', { name: me?.name ?? '' }));
  return (
    <>
      <button className={`btn sos ${block ? 'block' : ''}`} onClick={() => { setOpen(true); sos(taskId); }} aria-label="SOS">🆘 SOS</button>
      <Sheet open={open} onClose={() => setOpen(false)}>
        <h2>🆘 {t('Emergency help')}</h2>
        <p className="small muted">{t('The Egeza safety team has been alerted. Call emergency services if you are in danger.')}</p>
        {SOS_NUMBERS.map((x) => <a key={x.n} className="btn danger block" href={`tel:${x.n}`}>📞 {t(x.label)} · {x.n}</a>)}
        {contact && <a className="btn outline block" href={`sms:${contact.phone}?body=${msg}`}>💬 {t('Alert {name}', { name: contact.name })}</a>}
        <button className="btn ghost block" onClick={() => setOpen(false)}>{t('Close')}</button>
      </Sheet>
    </>
  );
}

/** Kindness badges earned from real activity. */
export function kindnessBadges(s: { tasks: Task[]; reviews: { toId: string; fromId: string; taskId: string; stars: number; kind?: string }[]; pointsLog: { userId: string; label: string }[]; items: { userId: string; status: string; reservedFor?: string }[]; awards?: { userId: string }[]; events?: { organizerId: string; status: string; attendees: { userId: string; attended?: boolean }[] }[]; rides?: { driverId: string; status: string; currency: string }[] }, u: User) {
  const done = s.tasks.filter((x) => x.doerId === u.id && x.status === 'completed');
  const rv0 = s.reviews.filter((x) => x.toId === u.id && x.kind !== 'penalty');
  // Everyone who rated this person worked with them, plus people they did tasks for or gave items to.
  const helped = new Set([...rv0.map((x) => x.fromId), ...done.map((x) => x.posterId), ...s.items.filter((x) => x.userId === u.id && x.status === 'done' && x.reservedFor).map((x) => x.reservedFor!)]).size;
  const tasksDone = new Set([...done.map((x) => x.id), ...rv0.map((x) => x.taskId)]).size;
  const favors = done.filter((x) => x.currency === 'FREE').length;
  const given = s.items.filter((x) => x.userId === u.id && x.status === 'done').length;
  const donated = s.pointsLog.some((x) => x.userId === u.id && x.label === 'Donated to {name}');
  const rv = s.reviews.filter((x) => x.toId === u.id && x.kind !== 'penalty');
  const avg = rv.length ? rv.reduce((a, x) => a + x.stars, 0) / rv.length : 0;
  const badges: [string, string][] = [];
  if (u.verified.id) badges.push(['🪪', 'Verified neighbor']);
  if (s.awards?.some((a) => a.userId === u.id)) badges.push(['🏆', 'Kindness Award winner']);
  if (u.careCheck?.status === 'verified') badges.push(['🧸', 'Care verified']);
  if (s.events?.some((e) => e.status === 'done' && (e.organizerId === u.id || e.attendees.some((a) => a.userId === u.id && a.attended)))) badges.push(['🧹', 'Community builder']);
  if (s.rides?.some((r) => r.driverId === u.id && r.status === 'done' && r.currency === 'FREE')) badges.push(['🚗', 'Ride sharer']);
  if (favors >= 1) badges.push(['💛', 'Kind heart']);
  if (helped >= 3) badges.push(['🤝', 'Good neighbor']);
  if (helped >= 10) badges.push(['🦸', 'Super helper']);
  if (given >= 1) badges.push(['🎁', 'Generous giver']);
  if (donated) badges.push(['🌱', 'Charity champion']);
  if (rv.length >= MIN_REVIEWS && avg >= 4.8) badges.push(['⭐', 'Five-star neighbor']);
  return { helped, badges, tasksDone };
}

/** Date and time inputs. Use whenTs() to turn the value into app time. */
export type When = { date: string; time: string };
export const defaultWhen = (days = 1, time = '08:00'): When => ({ date: ymd(new Date(Date.now() + days * 86400000)), time });
export const whenTs = (w: When, clockOffset: number) => new Date(`${w.date}T${w.time || '08:00'}:00`).getTime() + clockOffset;
export function WhenFields({ value, onChange }: { value: When; onChange: (w: When) => void }) {
  const t = useT();
  return (
    <div className="form-grid">
      <div className="field"><label>{t('Date')}</label><input className="input" type="date" value={value.date} min={ymd(new Date())} onChange={(e) => onChange({ ...value, date: e.target.value })} /></div>
      <div className="field"><label>{t('Time')}</label><input className="input" type="time" value={value.time} onChange={(e) => onChange({ ...value, time: e.target.value })} /></div>
    </div>
  );
}

/** Group picker for members of verified groups. */
export function GroupSelect({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string }) {
  const t = useT();
  const meId = useStore((s) => s.meId);
  const groups = useStore((s) => s.groups);
  const mine = groups.filter((g) => g.members.some((m) => m.userId === meId && m.status === 'verified'));
  if (!mine.length) return null;
  return <div className="field"><label>{label ?? t('Who can see it')}</label><select className="input" value={value} onChange={(e) => onChange(e.target.value)}><option value="">{t('Everyone nearby')}</option>{mine.map((g) => <option key={g.id} value={g.id}>{t('Only {group}', { group: g.name })}</option>)}</select></div>;
}

/** Can the signed-in member see something limited to a group, posted by ownerId? */
export function useCanSee() {
  const meId = useStore((s) => s.meId);
  const users = useStore((s) => s.users);
  const groups = useStore((s) => s.groups);
  return (ownerId: string, groupId?: string) => {
    const me = users.find((u) => u.id === meId);
    if (!me) return false;
    if (ownerId === me.id || me.role !== 'member') return true;
    const o = users.find((u) => u.id === ownerId);
    if (!o || me.blocked.includes(o.id) || o.blocked.includes(me.id)) return false;
    return !groupId || !!groups.find((g) => g.id === groupId)?.members.some((m) => m.userId === me.id && m.status === 'verified');
  };
}

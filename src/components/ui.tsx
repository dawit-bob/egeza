import { create } from 'zustand';
import { useEffect, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, ClipboardList, Plus, MessageCircle, User as UserIcon, Star, MapPin, Clock, ShieldCheck, Wifi } from 'lucide-react';
import type { Task, User } from '../types';
import { useStore, ratingOf, useNow } from '../store';
import { ago, cat, money, dateLabel } from '../lib';

export function Logo({ size = 30 }: { size?: number }) {
  // Wordmark: turquoise "Egeza" with playful warm-yellow dots on the "z"
  return (
    <svg height={size} viewBox="0 0 150 52" aria-label="Egeza" role="img">
      <text x="0" y="40" fontFamily="'Nunito Variable', system-ui, sans-serif" fontWeight="900" fontSize="44" fill="#00BCD4" letterSpacing="-1.5">Egeza</text>
      <circle cx="94" cy="7" r="5" fill="#FFC107" />
      <circle cx="106" cy="11" r="3.2" fill="#FFC107" />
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
  if (!r.count) return <span className="small muted">New on Egeza</span>;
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
  const [l, c] = STATUS[status];
  return <span className={`badge ${c}`}>{l}</span>;
}

export function TaskCard({ task }: { task: Task }) {
  const now = useNow();
  const poster = useStore((s) => s.users.find((u) => u.id === task.posterId));
  const offers = useStore((s) => s.offers.filter((o) => o.taskId === task.id && o.status === 'pending').length);
  const c = cat(task.category);
  return (
    <Link to={`/task/${task.id}`} className="card task-card fade-in">
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="cat-emoji">{c.emoji}</div>
        <div className="grow col" style={{ gap: 4 }}>
          <h3 style={{ lineHeight: 1.25 }}>{task.title}</h3>
          <div className="row small muted" style={{ gap: 12, flexWrap: 'wrap' }}>
            <span className="row" style={{ gap: 4 }}>{task.remote ? <Wifi size={13} /> : <MapPin size={13} />}{task.remote ? 'Remote' : task.location.split(',')[0]}</span>
            <span className="row" style={{ gap: 4 }}><Clock size={13} />{dateLabel(task.dueDate)}</span>
          </div>
        </div>
        <div className="price">{money(task.budget)}</div>
      </div>
      <div className="row between">
        <div className="row" style={{ gap: 8 }}>
          <Avatar user={poster} size={24} />
          <span className="small muted">{poster?.name.split(' ')[0]} · {ago(task.createdAt, now)}</span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {task.status === 'open' && offers > 0 && <span className="badge b-muted">{offers} offer{offers > 1 ? 's' : ''}</span>}
          <StatusBadge status={task.status} />
        </div>
      </div>
      {task.escrow === 'held' && task.status === 'open' && (
        <div className="row tiny" style={{ gap: 5, color: 'var(--primary-dark)', fontWeight: 800 }}>
          <ShieldCheck size={14} /> Payment secured in escrow
        </div>
      )}
    </Link>
  );
}

export function BackBar({ title, right }: { title?: string; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="topbar">
      <button className="icon-btn" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} aria-label="Back"><ArrowLeft size={20} /></button>
      <h2 className="ellipsis">{title}</h2>
      {right}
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

export function TabBar() {
  const { pathname } = useLocation();
  const meId = useStore((s) => s.meId);
  const unreadMsgs = useStore((s) => s.notifications.filter((n) => n.userId === meId && !n.read && n.kind === 'message').length);
  const items = [
    { to: '/', label: 'Explore', icon: Home },
    { to: '/my', label: 'My tasks', icon: ClipboardList },
    { to: '/post', label: '', icon: Plus },
    { to: '/inbox', label: 'Messages', icon: MessageCircle, badge: unreadMsgs },
    { to: '/me', label: 'Account', icon: UserIcon },
  ];
  return (
    <nav className="tabbar">
      {items.map(({ to, label, icon: Icon, badge }) => {
        const on = to === '/' ? pathname === '/' : pathname.startsWith(to);
        if (to === '/post') return (
          <Link key={to} to={to} className="tab" aria-label="Post a task"><span className="post"><Plus size={26} strokeWidth={3} /></span>Post</Link>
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

import { useState } from 'react';
import { ShieldCheck, Sparkles, Wallet, ChevronRight, BadgeCheck, Gift } from 'lucide-react';
import { useStore } from '../store';
import { Avatar, DownloadApk, LangSwitcher, Logo, Sheet, UserRating } from '../components/ui';
import { useT } from '../i18n';
import { CATEGORIES, POINTS } from '../lib';

const DEMO_IDS = ['u_luna', 'u_abel', 'u_hanna', 'u_yonas', 'u_support', 'u_admin'];

export default function Welcome() {
  const users = useStore((s) => s.users);
  const login = useStore((s) => s.login);
  const register = useStore((s) => s.register);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [area, setArea] = useState('Bole, Addis Ababa');
  const [skills, setSkills] = useState<string[]>([]);
  const [invite, setInvite] = useState(() => new URLSearchParams(window.location.search).get('invite') ?? (window.location.hash.match(/invite=([\w-]+)/)?.[1] ?? ''));
  const t = useT();

  const roleHint: Record<string, string> = {
    u_luna: 'Posts tasks · has offers waiting',
    u_abel: 'Does tasks · handyman & mover',
    u_hanna: 'Does tasks · tutor & tech help',
    u_yonas: 'Posts tasks · café owner',
    u_support: 'Egeza Support · resolves Tier 3 disputes',
    u_admin: 'Egeza Admin · safety, partners, rewards and ads',
  };

  return (
    <div className="page no-tabs welcome" style={{ paddingBottom: 40 }}>
      <div className="welcome-left col" style={{ gap: 16 }}>
      <LangSwitcher />
      <div className="hero col" style={{ gap: 14 }}>
        <Logo size={46} />
        <h1 style={{ fontSize: 30, lineHeight: 1.1, position: 'relative', zIndex: 1 }}>{t('Get help.')}<br />{t('Give help.')}<br /><span style={{ color: 'var(--primary-dark)' }}>{t('Build your neighborhood.')}</span></h1>
        <p className="muted" style={{ position: 'relative', zIndex: 1 }}>{t('Favors, errands, rides and paid tasks with verified neighbours.')}</p>
        <p className="tiny muted row" style={{ position: 'relative', zIndex: 1, gap: 6 }}><ShieldCheck size={14} /> {t('Payments are held safely in escrow until the job is done.')}</p>
      </div>

      <button className="btn primary block" onClick={() => setOpen(true)}>{t('Create my account')}</button>
      <DownloadApk />

      <div className="col" style={{ gap: 10 }}>
        {[
          { i: <Sparkles size={20} />, t: 'Ask or offer in 60 seconds', d: 'Paid tasks, points tasks or free favors between neighbours.' },
          { i: <BadgeCheck size={20} />, t: 'Verified neighbors', d: 'Everyone verifies with their Fayda ID. One person, one account.' },
          { i: <ShieldCheck size={20} />, t: 'Safety tools', d: 'Ratings after every task, report and block, live task sharing and an SOS button.' },
          { i: <Gift size={20} />, t: 'Earn points, redeem rewards', d: 'Swap points for partner coupons or donate them to registered charities.' },
          { i: <Wallet size={20} />, t: 'Pay with Chapa, CBE Birr or telebirr', d: 'Money is held in escrow and released only when you approve.' },
        ].map((x) => (
          <div key={x.t} className="row card flat" style={{ padding: 14 }}>
            <div className="cat-emoji" style={{ color: 'var(--primary-dark)' }}>{x.i}</div>
            <div className="col" style={{ gap: 2 }}><b>{t(x.t)}</b><span className="small muted">{t(x.d)}</span></div>
          </div>
        ))}
      </div>

      </div>
      <div className="welcome-right col" style={{ gap: 10 }}>
        <div className="section-title">{t('Or try a demo account')}</div>
        {users.filter((u) => DEMO_IDS.includes(u.id)).map((u) => (
          <button key={u.id} className="option" onClick={() => login(u.id)}>
            <Avatar user={u} size={42} />
            <div className="grow col" style={{ gap: 2 }}>
              <b>{u.name}</b>
              <span className="small muted">{roleHint[u.id] ? t(roleHint[u.id]) : u.location}</span>
              {u.role === 'member' && <UserRating userId={u.id} />}
            </div>
            <ChevronRight size={18} color="var(--muted)" />
          </button>
        ))}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)}>
        <h2>{t('Join Egeza')}</h2>
        <div className="field"><label>{t('Full name')}</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('e.g. Luna Solomon')} autoFocus /></div>
        <div className="field"><label>{t('Your area')}</label><input className="input" value={area} onChange={(e) => setArea(e.target.value)} /></div>
        <div className="field">
          <label>{t('What can you help with?')} <span className="muted small">({t('optional')})</span></label>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((c) => (
              <button key={c.id} className={`chip ${skills.includes(c.label) ? 'on' : ''}`} onClick={() => setSkills((s) => (s.includes(c.label) ? s.filter((x) => x !== c.label) : [...s, c.label]))}>{c.emoji} {t(c.label)}</button>
            ))}
          </div>
        </div>
        <div className="field"><label>{t('Invite code')} <span className="muted small">({t('optional')})</span></label><input className="input" maxLength={20} value={invite} onChange={(e) => setInvite(e.target.value.toUpperCase())} placeholder="EGZ-XXXXX" /><span className="tiny muted">{t('You and your friend each get {n} points after your first task.', { n: POINTS.invite })}</span></div>
        <button className="btn primary block" disabled={name.trim().length < 2} onClick={() => register(name.trim(), area.trim(), skills, invite)}>{t('Continue')}</button>
        <p className="tiny muted center">{t('Next, you’ll verify with your Fayda ID.')}</p>
      </Sheet>
    </div>
  );
}

import { useState } from 'react';
import { ShieldCheck, Sparkles, Wallet, ChevronRight } from 'lucide-react';
import { useStore } from '../store';
import { Avatar, Logo, Sheet, UserRating } from '../components/ui';
import { CATEGORIES } from '../lib';
import { isNativeApp } from '../pwa';

export default function Welcome() {
  const users = useStore((s) => s.users);
  const login = useStore((s) => s.login);
  const register = useStore((s) => s.register);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [area, setArea] = useState('Bole, Addis Ababa');
  const [skills, setSkills] = useState<string[]>([]);

  const roleHint: Record<string, string> = {
    u_luna: 'Posts tasks · has offers waiting',
    u_abel: 'Does tasks · handyman & mover',
    u_hanna: 'Does tasks · tutor & tech help',
    u_yonas: 'Posts tasks · café owner',
    u_support: 'Egeza Support · resolves Tier 3 disputes',
  };

  return (
    <div className="page no-tabs" style={{ paddingBottom: 40 }}>
      <div className="hero col" style={{ gap: 14 }}>
        <Logo size={46} />
        <h1 style={{ fontSize: 30, lineHeight: 1.1, position: 'relative', zIndex: 1 }}>Get help.<br />Give help.<br /><span style={{ color: 'var(--primary-dark)' }}>Get paid safely.</span></h1>
        <p className="muted" style={{ position: 'relative', zIndex: 1 }}>Egeza connects people who need tasks done with trusted neighbours who can do them. Every payment is held in escrow until the job is done.</p>
      </div>

      <div className="col" style={{ gap: 10 }}>
        {[
          { i: <Sparkles size={20} />, t: 'Post any task in 60 seconds', d: 'Cleaning, errands, repairs, tutoring and more.' },
          { i: <ShieldCheck size={20} />, t: 'Escrow-protected payments', d: 'Money is held safely and released only when you approve.' },
          { i: <Wallet size={20} />, t: 'Paid with telebirr, CBE Birr or Chapa', d: 'Doers withdraw earnings straight to mobile money.' },
        ].map((x) => (
          <div key={x.t} className="row card flat" style={{ padding: 14 }}>
            <div className="cat-emoji" style={{ color: 'var(--primary-dark)' }}>{x.i}</div>
            <div className="col" style={{ gap: 2 }}><b>{x.t}</b><span className="small muted">{x.d}</span></div>
          </div>
        ))}
      </div>

      <button className="btn primary block" onClick={() => setOpen(true)}>Create my account</button>
      {/android/i.test(navigator.userAgent) && !isNativeApp() && (
        <a className="btn accent block" href="./Egeza.apk" download>Download the Android app (APK)</a>
      )}

      <div className="col" style={{ gap: 10 }}>
        <div className="section-title">Or try a demo account</div>
        {users.map((u) => (
          <button key={u.id} className="option" onClick={() => login(u.id)}>
            <Avatar user={u} size={42} />
            <div className="grow col" style={{ gap: 2 }}>
              <b>{u.name}</b>
              <span className="small muted">{roleHint[u.id] ?? u.location}</span>
              {u.role === 'member' && <UserRating userId={u.id} />}
            </div>
            <ChevronRight size={18} color="var(--muted)" />
          </button>
        ))}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)}>
        <h2>Join Egeza</h2>
        <div className="field"><label>Full name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Luna Solomon" autoFocus /></div>
        <div className="field"><label>Your area</label><input className="input" value={area} onChange={(e) => setArea(e.target.value)} /></div>
        <div className="field">
          <label>What can you help with? <span className="muted small">(optional)</span></label>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((c) => (
              <button key={c.id} className={`chip ${skills.includes(c.label) ? 'on' : ''}`} onClick={() => setSkills((s) => (s.includes(c.label) ? s.filter((x) => x !== c.label) : [...s, c.label]))}>{c.emoji} {c.label}</button>
            ))}
          </div>
        </div>
        <button className="btn primary block" disabled={name.trim().length < 2} onClick={() => register(name.trim(), area.trim(), skills)}>Continue</button>
        <p className="tiny muted center">Phone verification by SMS is added when the backend is connected.</p>
      </Sheet>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, MapPin, Wifi, Camera, CheckCircle2 } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { BackBar, toast } from '../components/ui';
import { CATEGORIES, HOUR, PAYMENT_METHODS, cat, money } from '../lib';
import { useT } from '../i18n';

const SUGGEST: Record<string, number[]> = {
  cleaning: [600, 900, 1500], delivery: [200, 350, 600], moving: [1500, 2500, 4000], handyman: [500, 1000, 2000],
  tech: [400, 700, 1200], tutoring: [800, 1500, 2500], beauty: [500, 900, 1500], events: [1000, 2000, 4000], garden: [400, 700, 1200], other: [300, 700, 1500],
};

const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayStr = () => localDate(new Date());

export default function PostTask() {
  const nav = useNavigate();
  const me = useMe()!;
  const now = useNow();
  const postTask = useStore((s) => s.postTask);
  const t = useT();
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [remote, setRemote] = useState(false);
  const [location, setLocation] = useState(me.location);
  const [due, setDue] = useState(() => localDate(new Date(Date.now() + 2 * 24 * HOUR)));
  const [requiresPhoto, setRequiresPhoto] = useState(true);
  const [budget, setBudget] = useState('');
  const [method, setMethod] = useState('telebirr');
  const [paying, setPaying] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);

  const b = Number(budget) || 0;
  const valid = [category && title.trim().length >= 6, (remote || location.trim().length > 2) && !!due && due >= todayStr(), b >= 50 && b <= 1_000_000][step];

  const submit = () => {
    setPaying(true);
    // Simulated payment authorisation (replace with Chapa/telebirr checkout when the backend is connected)
    setTimeout(() => {
      const dueTs = new Date(due + 'T18:00:00').getTime() + (now - Date.now());
      const r = postTask({ title: title.trim(), description: description.trim(), category, location: remote ? 'Online' : location.trim(), remote, dueDate: dueTs, budget: b, paymentMethod: method, requiresPhoto });
      setPaying(false);
      if (typeof r === 'object') return toast(t(r.error));
      setDoneId(r);
    }, 1200);
  };

  if (doneId) return (
    <div className="page no-tabs" style={{ justifyContent: 'center', minHeight: '90dvh', textAlign: 'center', alignItems: 'center' }}>
      <div style={{ width: 96, height: 96, borderRadius: 32, background: 'var(--primary-soft)', display: 'grid', placeItems: 'center' }}><CheckCircle2 size={52} color="var(--primary)" /></div>
      <h1>{t('Your task is live!')}</h1>
      <p className="muted" style={{ maxWidth: 320 }}>{t('{amount} is held safely in escrow. Doers nearby are being notified and offers will appear on your task.', { amount: money(b) })}</p>
      <button className="btn primary block" onClick={() => nav(`/task/${doneId}`, { replace: true })}>{t('View my task')}</button>
      <button className="btn outline block" onClick={() => nav('/', { replace: true })}>{t('Back to explore')}</button>
    </div>
  );

  return (
    <div className="page no-tabs">
      <BackBar title={t('Post a task')} right={<span className="small muted bold">{step + 1}/3</span>} />
      <div className="progress"><div style={{ width: `${((step + 1) / 3) * 100}%` }} /></div>

      {step === 0 && (
        <>
          <h2>{t('What do you need done?')}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 8 }}>
            {CATEGORIES.map((c) => (
              <button key={c.id} className={`option col ${category === c.id ? 'on' : ''}`} style={{ alignItems: 'center', gap: 4, padding: 12 }} onClick={() => setCategory(c.id)}>
                <span style={{ fontSize: 26 }}>{c.emoji}</span><span className="tiny bold center">{t(c.label)}</span>
              </button>
            ))}
          </div>
          <div className="field"><label>{t('Task title')}</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('e.g. Assemble a wardrobe')} maxLength={80} /></div>
          <div className="field"><label>{t('Details')} <span className="muted small">({t('optional')})</span></label><textarea className="input" maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('Scope, size, tools, anything that helps doers give a good offer.')} /></div>
        </>
      )}

      {step === 1 && (
        <>
          <h2>{t('Where and when?')}</h2>
          <div className="seg">
            <button className={!remote ? 'on' : ''} onClick={() => setRemote(false)}><MapPin size={14} /> {t('In person')}</button>
            <button className={remote ? 'on' : ''} onClick={() => setRemote(true)}><Wifi size={14} /> {t('Remote')}</button>
          </div>
          {!remote && <div className="field"><label>{t('Location')}</label><input className="input" maxLength={120} value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t('Neighbourhood, landmark')} /></div>}
          <div className="field"><label>{t('Complete by')}</label><input className="input" type="date" value={due} min={todayStr()} onChange={(e) => setDue(e.target.value)} /></div>
          <button className={`option ${requiresPhoto ? 'on' : ''}`} onClick={() => setRequiresPhoto((v) => !v)}>
            <Camera size={20} color="var(--primary-dark)" />
            <div className="grow col" style={{ gap: 2 }}><b>{t('Require photo proof')}</b><span className="tiny muted">{t('The doer must attach photos when marking the task complete.')}</span></div>
            <span className="radio" />
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <h2>{t('Set your budget')}</h2>
          <div className="field">
            <input className="input" inputMode="decimal" value={budget} maxLength={9} onChange={(e) => setBudget(e.target.value.replace(/[^\d.]/g, ''))} placeholder="ETB 0" aria-label={t('Budget')} style={{ fontSize: 30, fontWeight: 900, textAlign: 'center' }} autoFocus />
            <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
              {(SUGGEST[category] ?? SUGGEST.other).map((v) => <button key={v} className={`chip ${b === v ? 'on' : ''}`} onClick={() => setBudget(String(v))}>{money(v)}</button>)}
            </div>
            <span className="tiny muted center">{t('Typical for {cat} tasks. Doers can offer a different price.', { cat: t(cat(category).label) })}</span>
          </div>
          <div className="section-title">{t('Pay into escrow with')}</div>
          <div className="col" style={{ gap: 8 }}>
            {PAYMENT_METHODS.map((p) => (
              <button key={p.id} className={`option ${method === p.id ? 'on' : ''}`} onClick={() => setMethod(p.id)}>
                <span className="radio" />
                <div className="grow col" style={{ gap: 1 }}><b>{t(p.label)}</b><span className="tiny muted">{p.id === 'wallet' ? t('Balance: {amount}', { amount: money(me.wallet) }) : t(p.hint)}</span></div>
              </button>
            ))}
          </div>
          <div className="card flat col" style={{ gap: 8, background: 'var(--primary-soft)', border: 0 }}>
            <div className="row bold" style={{ color: 'var(--primary-dark)' }}><ShieldCheck size={18} /> {t('How Egeza escrow protects you')}</div>
            <ol className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
              <li>{t('Your payment is held by Egeza, not sent to the doer.')}</li>
              <li>{t('You approve the finished work (or it auto-approves after 48h).')}</li>
              <li>{t('Only then is the money released. Problems? Open a dispute and funds stay locked.')}</li>
            </ol>
          </div>
        </>
      )}

      <div className="sticky-actions">
        {step > 0 && <button className="btn outline" onClick={() => setStep(step - 1)}>{t('Back')}</button>}
        {step < 2 && <button className="btn primary grow" disabled={!valid} onClick={() => setStep(step + 1)}>{t('Continue')}</button>}
        {step === 2 && <button className="btn primary grow" disabled={!valid || paying} onClick={submit}>{paying ? t('Authorising payment…') : t('Pay {amount} & post', { amount: b ? money(b) : '' })}</button>}
      </div>
    </div>
  );
}

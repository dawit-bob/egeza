import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, MapPin, Wifi, Camera, CheckCircle2 } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { BackBar, LangPicker, toast } from '../components/ui';
import { CATEGORIES, URGENT_HOURS, URGENT_PER_WEEK, HOUR, NO_SHOW_MINUTES, PAYMENT_METHODS, SERVICE_FEE, amt, cancelFee, cat, money } from '../lib';
import { useT } from '../i18n';

const SUGGEST: Record<string, number[]> = {
  cleaning: [600, 900, 1500], delivery: [200, 350, 600], moving: [1500, 2500, 4000], handyman: [500, 1000, 2000],
  tech: [400, 700, 1200], tutoring: [800, 1500, 2500], beauty: [500, 900, 1500], events: [1000, 2000, 4000], garden: [400, 700, 1200], other: [300, 700, 1500], rides: [100, 200, 400], borrow: [100, 200, 300], company: [150, 300, 500], care: [300, 600, 1000], food: [150, 300, 500],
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
  const [urgent, setUrgent] = useState(false);
  const [method, setMethod] = useState('telebirr');
  const [time, setTime] = useState('10:00');
  const [currency, setCurrency] = useState<'ETB' | 'PTS' | 'FREE'>('ETB');
  const allGroups = useStore((s) => s.groups);
  const groups = allGroups.filter((g) => g.members.some((m) => m.userId === me.id && m.status === 'verified'));
  const [params] = useSearchParams();
  const [groupId, setGroupId] = useState(params.get('group') ?? '');
  const [paying, setPaying] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);

  const pts = currency === 'PTS';
  const free = currency === 'FREE';
  const b = pts ? Math.round(Number(budget) || 0) : Number(budget) || 0;
  const whenTs = new Date(`${due}T${time || '10:00'}:00`).getTime();
  const A = (n: number) => amt(n, currency, t);
  const valid = [category && title.trim().length >= 6, (remote || location.trim().length > 2) && !!due && Number.isFinite(whenTs) && whenTs > Date.now() && (!urgent || whenTs - Date.now() <= URGENT_HOURS * HOUR), free ? true : pts ? b >= 10 && b <= me.points : b >= 50 && b <= 1_000_000][step];

  const submit = () => {
    setPaying(true);
    if (free) { const dueTs0 = whenTs + (now - Date.now()); const r = postTask({ title: title.trim(), description: description.trim(), category, location: remote ? 'Online' : location.trim(), remote, dueDate: dueTs0, budget: 0, paymentMethod: 'none', currency, requiresPhoto, groupId: groupId || undefined, urgent }); setPaying(false); if (typeof r === 'object') return toast(t(r.error, { h: URGENT_HOURS, n: URGENT_PER_WEEK })); return setDoneId(r); }
    // Simulated payment authorisation (replace with Chapa/telebirr checkout when the backend is connected)
    setTimeout(() => {
      const dueTs = whenTs + (now - Date.now());
      const r = postTask({ title: title.trim(), description: description.trim(), category, location: remote ? 'Online' : location.trim(), remote, dueDate: dueTs, budget: free ? 0 : b, paymentMethod: free ? 'none' : pts ? 'points' : method, currency, requiresPhoto, groupId: groupId || undefined, urgent });
      setPaying(false);
      if (typeof r === 'object') return toast(t(r.error, { h: URGENT_HOURS, n: URGENT_PER_WEEK }));
      setDoneId(r);
    }, 1200);
  };

  if (doneId) return (
    <div className="page no-tabs" style={{ justifyContent: 'center', minHeight: '90dvh', textAlign: 'center', alignItems: 'center' }}>
      <div style={{ width: 96, height: 96, borderRadius: 32, background: 'var(--primary-soft)', display: 'grid', placeItems: 'center' }}><CheckCircle2 size={52} color="var(--primary)" /></div>
      <div style={{ position: 'absolute', top: 16, right: 16 }}><LangPicker /></div>
      <h1>{t('Your task is live!')}</h1>
      <p className="muted" style={{ maxWidth: 320 }}>{free ? t('Neighbours nearby can now offer to help. You’ll be notified when someone does.') : t('{amount} is held safely in escrow. Doers nearby are being notified and offers will appear on your task.', { amount: A(b) })}</p>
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
          {[['Community', true], ['Services', false]].map(([label, comm]) => (
            <div key={String(label)} className="col" style={{ gap: 8 }}>
              <span className="section-title" style={{ margin: 0 }}>{t(String(label))}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 8 }}>
                {CATEGORIES.filter((c) => !!c.community === comm).map((c) => (
                  <button key={c.id} className={`option col ${category === c.id ? 'on' : ''}`} style={{ alignItems: 'center', gap: 4, padding: 12 }} onClick={() => { setCategory(c.id); if (c.community && currency === 'ETB' && !title) setCurrency('FREE'); }}>
                    <span style={{ fontSize: 26 }}>{c.emoji}</span><span className="tiny bold center">{t(c.label)}</span>{c.hint && <span className="tiny muted center" style={{ fontSize: 10.5 }}>{t(c.hint)}</span>}
                  </button>
                ))}
              </div>
            </div>
          ))}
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
          <div className="form-grid">
            <div className="field"><label>{t('Date')}</label><input className="input" type="date" value={due} min={todayStr()} onChange={(e) => setDue(e.target.value)} /></div>
            <div className="field"><label>{t('Agreed time')}</label><input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
          </div>
          <span className="tiny muted">{t('The doer must check in within {m} minutes of this time, or you can report a no-show.', { m: NO_SHOW_MINUTES })}</span>
          <button className={`option ${urgent ? 'on' : ''}`} onClick={() => { setUrgent((v) => !v); if (!urgent) { const d = new Date(Date.now() + 2 * HOUR); setDue(localDate(d)); setTime(d.toTimeString().slice(0, 5)); } }}>
            <span style={{ fontSize: 22 }}>🚨</span><div className="grow col" style={{ gap: 1 }}><b>{t('Urgent request')}</b><span className="tiny muted">{t('Needed within {h} hours. We alert neighbours nearby right away. Up to {n} a week.', { h: URGENT_HOURS, n: URGENT_PER_WEEK })}</span></div><span className="radio" />
          </button>
          {urgent && whenTs - Date.now() > URGENT_HOURS * HOUR && <span className="tiny" style={{ color: 'var(--danger)' }}>{t('Urgent requests must be needed within {h} hours.', { h: URGENT_HOURS })}</span>}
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
          <div className="col" style={{ gap: 8 }}>
            {([['ETB', '💵', 'Paid', 'Pay with Chapa, CBE Birr or telebirr, held in escrow'], ['PTS', '🎁', 'Points', 'Pay with your Egeza points ({n} available)'], ['FREE', '💛', 'Free favor', 'Ask a neighbour for a kindness. Helpers earn points.']] as const).map(([k, e, l, d]) => (
              <button key={k} className={`option ${currency === k ? 'on' : ''}`} disabled={k === 'PTS' && me.points < 10} onClick={() => { setCurrency(k); setBudget(''); }}>
                <span style={{ fontSize: 24 }}>{e}</span><div className="grow col" style={{ gap: 1 }}><b>{t(l)}</b><span className="tiny muted">{t(d, { n: me.points })}</span></div><span className="radio" />
              </button>
            ))}
          </div>
          {groups.length > 0 && (
            <div className="field"><label>{t('Who can see it')}</label>
              <select className="input" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="">{t('Everyone nearby')}</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{t('Only {group}', { group: g.name })}</option>)}
              </select>
            </div>
          )}
          {!free && <div className="field">
            <input className="input" inputMode="decimal" value={budget} maxLength={9} onChange={(e) => setBudget(e.target.value.replace(pts ? /\D/g : /[^\d.]/g, ''))} placeholder={pts ? '0 pts' : 'ETB 0'} aria-label={t('Budget')} style={{ fontSize: 30, fontWeight: 900, textAlign: 'center' }} autoFocus />
            {!pts && <div className="row" style={{ justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
              {(SUGGEST[category] ?? SUGGEST.other).map((v) => <button key={v} className={`chip ${b === v ? 'on' : ''}`} onClick={() => setBudget(String(v))}>{money(v)}</button>)}
            </div>}
            <span className="tiny muted center">{pts ? t('You have {n} points. Points tasks are paid in points.', { n: me.points }) : t('Typical for {cat} tasks. Doers can offer a different price.', { cat: t(cat(category).label) })}</span>
          </div>}
          {!pts && !free && <div className="section-title">{t('Pay into escrow with')}</div>}
          {!pts && !free && <div className="col" style={{ gap: 8 }}>
            {PAYMENT_METHODS.map((p) => (
              <button key={p.id} className={`option ${method === p.id ? 'on' : ''}`} onClick={() => setMethod(p.id)}>
                <span className="radio" />
                <div className="grow col" style={{ gap: 1 }}><b>{t(p.label)}</b><span className="tiny muted">{t(p.hint)}</span></div>
              </button>
            ))}
          </div>}
          {!free && <div className="card col" style={{ gap: 8 }}>
            <b>{t('Before you confirm')}</b>
            <div className="row between small"><span>{t('You pay now (held in escrow)')}</span><b>{A(b)}</b></div>
            <div className="row between small"><span>{t('Egeza commission')}</span><b>{pts ? t('None on points tasks') : t('{pct}% ({amount}), paid by the doer', { pct: SERVICE_FEE * 100, amount: money(b * SERVICE_FEE) })}</b></div>
            <span className="tiny muted">{t('Commission is only taken when a paid task is completed. You never pay extra.')}</span>
            <div className="section-title" style={{ margin: '4px 0 0' }}>{t('If you cancel')}</div>
            <div className="row between small"><span>{t('Before you accept a doer')}</span><b>{t('Full refund')}</b></div>
            <div className="row between small"><span>{t('After accepting, before work starts')}</span><b>{t('Doer may keep up to {fee}', { fee: A(cancelFee(b, currency)) })}</b></div>
            <div className="row between small"><span>{t('If the doer cancels or doesn’t show up')}</span><b>{t('Full refund')}</b></div>
            <div className="row between small"><span>{t('Once work has started')}</span><b>{t('Goes to dispute')}</b></div>
          </div>}
          {free && <div className="card flat small" style={{ background: '#FDE8EF', border: 0 }}>💛 {t('Free favors have no payment or commission. You can cancel any time. The neighbour who helps earns Egeza points.')}</div>}
          {!free && <div className="card flat col" style={{ gap: 8, background: 'var(--primary-soft)', border: 0 }}>
            <div className="row bold" style={{ color: 'var(--primary-dark)' }}><ShieldCheck size={18} /> {t('How Egeza escrow protects you')}</div>
            <ol className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
              <li>{t('Your payment is held by Egeza, not sent to the doer.')}</li>
              <li>{t('You approve the finished work (or it auto-approves after 48h).')}</li>
              <li>{t('Only then is the money released. Problems? Open a dispute and funds stay locked.')}</li>
            </ol>
          </div>}
        </>
      )}

      <div className="sticky-actions">
        {step > 0 && <button className="btn outline" onClick={() => setStep(step - 1)}>{t('Back')}</button>}
        {step < 2 && <button className="btn primary grow" disabled={!valid} onClick={() => setStep(step + 1)}>{t('Continue')}</button>}
        {step === 2 && <button className="btn primary grow" disabled={!valid || paying} onClick={submit}>{paying ? t('Authorising payment…') : free ? t('Post free favor') : pts ? t('Hold {amount} & post', { amount: b ? A(b) : '' }) : t('Pay {amount} & post', { amount: b ? money(b) : '' })}</button>}
      </div>
    </div>
  );
}

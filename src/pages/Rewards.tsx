import { useState } from 'react';
import { Gift, HeartHandshake, History, Info } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { BackBar, Empty, Sheet, toast } from '../components/ui';
import { useT } from '../i18n';
import { POINTS, ago, dateLabel, money } from '../lib';

export default function Rewards() {
  const me = useMe()!;
  const s = useStore();
  const now = useNow();
  const t = useT();
  const [tab, setTab] = useState<'coupons' | 'donate' | 'history'>('coupons');
  const [give, setGive] = useState<string | null>(null);
  const [amount, setAmount] = useState('50');
  const [code, setCode] = useState<string | null>(null);
  const log = s.pointsLog.filter((x) => x.userId === me.id);
  const myCodes = s.redemptions.filter((r) => r.userId === me.id);
  const partners = s.partners.filter((p) => p.active);
  const coupons = s.coupons.filter((c) => c.active && partners.some((p) => p.id === c.partnerId));
  const charities = s.charities.filter((c) => c.active);
  const earned24 = log.filter((x) => x.amount > 0 && now - x.createdAt < 86400000 && !/^(Points payment|Points refund|Cancellation fee)/.test(x.label)).reduce((a, x) => a + x.amount, 0);
  const n = Math.round(Number(amount) || 0);
  return (
    <div className="page no-tabs">
      <BackBar title={t('Egeza points')} />
      <div className="pts-hero col" style={{ gap: 4 }}>
        <span className="small bold">{t('Your points')}</span>
        <span className="amt">{me.points.toLocaleString('en-US')}</span>
        <span className="tiny">{t('Points are rewards, not money. They can’t be withdrawn as cash.')}</span>
      </div>
      <div className="card col" style={{ gap: 6 }}>
        <div className="row bold small" style={{ gap: 6 }}><Info size={16} /> {t('How to earn')}</div>
        <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
          <li>{t('Complete a paid task: +{n}', { n: POINTS.doerComplete })}</li>
          <li>{t('Your posted task is completed: +{n}', { n: POINTS.posterComplete })}</li>
          <li>{t('Get a 5★ rating: +{a} · 4★: +{b}', { a: POINTS.review5, b: POINTS.review4 })}</li>
          <li>{t('Do a free favor for a neighbour: +{n}', { n: POINTS.favorDone })}</li>
          <li>{t('Give away or lend an item: +{n}', { n: POINTS.itemGiven })}</li>
        </ul>
        <div className="tiny muted" style={{ lineHeight: 1.5 }}>
          {t('Fair-play limits: tasks under {min} earn nothing; at most {cap} points a day; at most {pair} rewarded tasks with the same person every 30 days; both people must be Fayda-verified; disputed or cancelled tasks earn nothing.', { min: money(POINTS.minTaskEtb), cap: POINTS.dailyCap, pair: POINTS.pairLimit })}
        </div>
        <div className="progress" title={t('Today')}><div style={{ width: `${Math.min(100, (earned24 / POINTS.dailyCap) * 100)}%` }} /></div>
        <span className="tiny muted">{t('{a} of {b} points earned in the last 24 hours', { a: earned24, b: POINTS.dailyCap })}</span>
      </div>

      <div className="seg">
        <button className={tab === 'coupons' ? 'on' : ''} onClick={() => setTab('coupons')}><Gift size={14} /> {t('Coupons')}</button>
        <button className={tab === 'donate' ? 'on' : ''} onClick={() => setTab('donate')}><HeartHandshake size={14} /> {t('Donate')}</button>
        <button className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}><History size={14} /> {t('History')}</button>
      </div>

      {tab === 'coupons' && (<>
        {myCodes.length > 0 && <div className="section-title">{t('My coupons')}</div>}
        {myCodes.map((r) => { const c = s.coupons.find((x) => x.id === r.couponId); const p = s.partners.find((x) => x.id === c?.partnerId); return (
          <div key={r.id} className="card col" style={{ gap: 6 }}><b className="small">{c?.title}</b><span className="tiny muted">{p?.name} · {t('Valid until {date}', { date: dateLabel(r.expiresAt, t.lang) })}</span><span className="code">{r.code}</span></div>
        ); })}
        <div className="section-title">{t('Partner offers')}</div>
        <div className="grid">
          {coupons.map((c) => { const p = partners.find((x) => x.id === c.partnerId)!; return (
            <div key={c.id} className="card col" style={{ gap: 8 }}>
              <span className="tiny muted bold">{p.name} · {p.kind} · {p.area}</span>
              <b>{c.title}</b>
              <div className="row between"><span className="badge b-review">{t('{n} pts', { n: c.cost })}</span><span className="tiny muted">{c.stock > 0 ? t('{n} left', { n: c.stock }) : t('Sold out')}</span></div>
              <button className="btn primary sm" disabled={me.points < c.cost || c.stock <= 0 || me.role !== 'member'} onClick={() => { const r = s.redeem(c.id); if (r.error) return toast(t(r.error)); setCode(r.code!); }}>{t('Redeem')}</button>
            </div>
          ); })}
        </div>
        {!coupons.length && <Empty emoji="🎟️" title={t('No offers right now')} />}
      </>)}

      {tab === 'donate' && (<>
        <p className="small muted">{t('Turn your points into support for registered charities. Egeza converts donated points into money for the charity.')}</p>
        {charities.map((c) => (
          <div key={c.id} className="card col" style={{ gap: 6 }}>
            <b>{c.name}</b><span className="small muted">{c.about}</span><span className="tiny muted">{t('Registration no. {no}', { no: c.regNo })}</span>
            <button className="btn accent sm" disabled={me.points < POINTS.minDonation || me.role !== 'member'} onClick={() => { setGive(c.id); setAmount(String(Math.min(50, me.points))); }}>{t('Donate points')}</button>
          </div>
        ))}
        {!charities.length && <Empty emoji="💛" title={t('No charities listed yet')} />}
      </>)}

      {tab === 'history' && (
        <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
          {log.map((x) => (
            <div key={x.id} className="check" style={{ alignItems: 'center' }}>
              <div className="grow col" style={{ gap: 1, minWidth: 0 }}><span className="small bold">{t(x.label, x.params)}</span><span className="tiny muted">{ago(x.createdAt, now, t)}</span></div>
              <b className="small" style={{ color: x.amount > 0 ? 'var(--ok)' : 'var(--ink)' }}>{x.amount > 0 ? '+' : x.amount < 0 ? '−' : ''}{Math.abs(x.amount)}</b>
            </div>
          ))}
          {!log.length && <Empty emoji="🪙" title={t('No activity yet')} />}
        </div>
      )}

      <Sheet open={!!give} onClose={() => setGive(null)}>
        <h2>{t('Donate to {name}', { name: s.charities.find((c) => c.id === give)?.name ?? '' })}</h2>
        <input className="input otp" inputMode="numeric" value={amount} maxLength={7} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} aria-label={t('Points')} />
        <span className="tiny muted center">{t('Minimum {n} points · you have {have}', { n: POINTS.minDonation, have: me.points })}</span>
        <button className="btn primary block" disabled={n < POINTS.minDonation || n > me.points} onClick={() => { const r = s.donate(give!, n); if (r.error) return toast(t(r.error, { n: POINTS.minDonation })); toast(t('Thank you! {n} points donated 💛', { n })); setGive(null); }}>{t('Donate {n} points', { n })}</button>
      </Sheet>
      <Sheet open={!!code} onClose={() => setCode(null)}>
        <h2>{t('Coupon ready 🎉')}</h2>
        <p className="small muted">{t('Show this code at the partner’s counter. You can find it again under My coupons.')}</p>
        <div className="code center" style={{ fontSize: 22 }}>{code}</div>
        <button className="btn primary block" onClick={() => setCode(null)}>{t('Done')}</button>
      </Sheet>
    </div>
  );
}

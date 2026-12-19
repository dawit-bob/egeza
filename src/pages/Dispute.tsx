import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, Check, X, Bot, Users, Headset, Gavel } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { BackBar, Empty, toast } from '../components/ui';
import { MessageList, Composer } from './Chat';
import { HOUR, TIER1_HOURS, TIER2_HOURS, countdown, money } from '../lib';

const CHECKLIST = [
  'I have clearly described the problem',
  'I have uploaded photos or other evidence',
  'I have read the other party’s side',
  'I am open to a fair settlement',
];

export default function DisputePage() {
  const { id } = useParams();
  const me = useMe()!;
  const now = useNow();
  const s = useStore();
  const d = s.disputes.find((x) => x.id === id);
  const [supportPct, setSupportPct] = useState(50);
  const [note, setNote] = useState('');
  if (!d) return <div className="page no-tabs"><BackBar /><Empty emoji="⚖️" title="Dispute not found" /></div>;
  const task = s.tasks.find((t) => t.id === d.taskId)!;
  const poster = s.users.find((u) => u.id === task.posterId)!;
  const doer = s.users.find((u) => u.id === task.doerId)!;
  const opener = s.users.find((u) => u.id === d.openedBy)!;
  const isParty = me.id === task.posterId || me.id === task.doerId;
  const isSupport = me.role === 'support';
  const deadline = d.tier === 1 ? d.tierStartedAt + TIER1_HOURS * HOUR : d.tier === 2 ? d.tierStartedAt + TIER2_HOURS * HOUR : null;
  const offer = d.settlementOffer;
  const offerFromOther = offer && offer.by !== me.id;
  const tiers = [
    { n: 1, label: 'Automated check', icon: Bot },
    { n: 2, label: 'Mediation', icon: Users },
    { n: 3, label: 'Live support', icon: Headset },
  ];
  const split = (pct: number) => `${money((task.budget * pct) / 100)} to ${doer.name.split(' ')[0]} · ${money((task.budget * (100 - pct)) / 100)} back to ${poster.name.split(' ')[0]}`;

  return (
    <div className="page no-tabs" style={{ paddingBottom: d.tier >= 2 && !d.resolved ? 110 : 40 }}>
      <BackBar title="Dispute center" />

      <Link to={`/task/${task.id}`} className="card col" style={{ gap: 4 }}>
        <span className="tiny muted">Task</span>
        <b>{task.title}</b>
        <span className="small muted">Opened by {opener.name} · {d.reason}</span>
        <p className="small" style={{ marginTop: 6, lineHeight: 1.45 }}>“{d.details}”</p>
      </Link>

      <div className={`escrow-banner ${d.resolved ? 'done' : 'locked'}`}>
        <div className="ico">{d.resolved ? <Check size={20} /> : <Lock size={20} />}</div>
        <div className="col" style={{ gap: 2 }}>
          <b>{d.resolved ? 'Resolved' : `${money(task.budget)} locked in the Egeza vault`}</b>
          <span className="small" style={{ opacity: .9 }}>{d.resolved ? split(d.resolved.doerPercent) : 'Neither party can withdraw until this is resolved.'}</span>
        </div>
      </div>

      {/* Tier tracker */}
      <div className="row" style={{ gap: 8 }}>
        {tiers.map(({ n, label, icon: Icon }) => {
          const on = d.tier === n && !d.resolved;
          const done = d.tier > n || (d.resolved && d.tier >= n);
          return (
            <div key={n} className="stat col" style={{ alignItems: 'center', gap: 4, padding: 10, border: on ? '2px solid var(--accent)' : '2px solid transparent', opacity: d.tier < n ? .5 : 1 }}>
              <div className="cat-emoji" style={{ width: 34, height: 34, background: done ? 'var(--primary)' : on ? 'var(--accent)' : undefined, color: done ? '#fff' : undefined }}><Icon size={17} /></div>
              <span className="tiny bold center">Tier {n}</span>
              <span className="tiny muted center" style={{ lineHeight: 1.1 }}>{label}</span>
            </div>
          );
        })}
      </div>
      {deadline && !d.resolved && <div className="small center muted">Escalates to Tier {d.tier + 1} automatically in <b style={{ color: 'var(--ink)' }}>{countdown(deadline, now)}</b></div>}

      {d.resolved && (
        <div className="card col" style={{ gap: 8 }}>
          <div className="row"><Gavel size={18} /><b>Outcome · {d.resolved.by === 'auto' ? 'Tier 1 auto-settlement' : d.resolved.by === 'mutual' ? 'Mutual agreement' : 'Egeza Support final decision'}</b></div>
          <div className="split-bar"><div style={{ width: `${d.resolved.doerPercent}%` }} /><div style={{ flex: 1 }} /></div>
          <span className="small">{split(d.resolved.doerPercent)}</span>
          <span className="small muted">{d.resolved.note}</span>
        </div>
      )}

      {/* Tier 1 */}
      <div className="card col" style={{ gap: 4 }}>
        <div className="row" style={{ marginBottom: 4 }}><Bot size={18} color="var(--primary-dark)" /><h3>Automated evidence check</h3></div>
        {d.checks.map((c) => (
          <div key={c.label} className="check">
            <div className={`tick ${c.passed ? 'pass' : 'fail'}`}>{c.passed ? <Check size={14} /> : <X size={14} />}</div>
            <div className="col" style={{ gap: 1 }}><b className="small">{c.label}</b><span className="tiny muted">{c.detail}</span></div>
          </div>
        ))}
        {d.autoSuggestion && <div className="card flat small" style={{ background: 'var(--primary-soft)', border: 0, marginTop: 6 }}>{d.autoSuggestion.summary}</div>}
        {!d.autoSuggestion && <div className="card flat small" style={{ background: 'var(--accent-soft)', border: 0, marginTop: 6 }}>Evidence is inconclusive, so this needs mediation.</div>}
        {d.tier === 1 && !d.resolved && isParty && (
          <div className="row" style={{ marginTop: 8 }}>
            {d.autoSuggestion && me.id === d.openedBy && <button className="btn primary sm grow" onClick={() => { s.acceptAutoSuggestion(d.id); toast('Dispute settled.'); }}>Accept suggestion</button>}
            <button className="btn outline sm grow" onClick={() => { s.escalate(d.id); toast('Moved to in-app mediation.'); }}>Go to mediation</button>
          </div>
        )}
      </div>

      {/* Tier 2+ */}
      {d.tier >= 2 && (
        <>
          {isParty && !d.resolved && (
            <div className="card col" style={{ gap: 4 }}>
              <h3>Your mediation checklist</h3>
              {CHECKLIST.map((item) => {
                const on = (d.checklist[me.id] ?? []).includes(item);
                return (
                  <button key={item} className="check" style={{ textAlign: 'left', width: '100%' }} onClick={() => s.toggleChecklist(d.id, item)}>
                    <div className="tick" style={{ border: on ? 0 : '2px solid #CFCDC6', background: on ? 'var(--primary)' : '#fff', color: '#fff' }}>{on && <Check size={14} />}</div>
                    <span className="small">{item}</span>
                  </button>
                );
              })}
              <div className="row tiny muted" style={{ marginTop: 6, gap: 14 }}>
                <span>{poster.name.split(' ')[0]}: {(d.checklist[poster.id] ?? []).length}/{CHECKLIST.length}</span>
                <span>{doer.name.split(' ')[0]}: {(d.checklist[doer.id] ?? []).length}/{CHECKLIST.length}</span>
              </div>
            </div>
          )}

          {isParty && !d.resolved && (
            <div className="card col" style={{ gap: 10 }}>
              <h3>Settlement offer</h3>
              {offerFromOther ? (
                <div className="col" style={{ gap: 8 }}>
                  <span className="small"><b>{s.users.find((u) => u.id === offer!.by)?.name}</b> proposes:</span>
                  <div className="split-bar"><div style={{ width: `${offer!.doerPercent}%` }} /><div style={{ flex: 1 }} /></div>
                  <span className="small">{split(offer!.doerPercent)}</span>
                  <button className="btn primary sm" onClick={() => { s.acceptSettlement(d.id); toast('Settlement accepted. Funds released.'); }}>Accept this settlement</button>
                </div>
              ) : offer ? <span className="small muted">You proposed {offer.doerPercent}% to the doer. Waiting for a response…</span> : <span className="small muted">Propose how to split the escrow:</span>}
              <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                {[100, 75, 50, 25, 0].map((p) => (
                  <button key={p} className={`chip ${offer?.doerPercent === p && offer.by === me.id ? 'on' : ''}`} onClick={() => s.proposeSettlement(d.id, p)}>
                    {p === 100 ? 'Full pay to doer' : p === 0 ? 'Full refund' : `${p}% to doer`}
                  </button>
                ))}
              </div>
              {d.tier === 2 && <button className="btn outline sm" onClick={() => { s.escalate(d.id); toast('Escalated to Egeza Support.'); }}><Headset size={16} /> Escalate to Egeza Support</button>}
            </div>
          )}

          {isSupport && d.tier === 3 && !d.resolved && (
            <div className="card col" style={{ gap: 10, border: '2px solid var(--accent)' }}>
              <div className="row"><Gavel size={18} /><h3>Issue final binding decision</h3></div>
              <input type="range" min={0} max={100} step={5} value={supportPct} onChange={(e) => setSupportPct(Number(e.target.value))} />
              <div className="split-bar"><div style={{ width: `${supportPct}%` }} /><div style={{ flex: 1 }} /></div>
              <span className="small">{split(supportPct)}</span>
              <textarea className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reasoning shared with both parties" />
              <button className="btn primary" disabled={note.trim().length < 5} onClick={() => { s.supportDecide(d.id, supportPct, note.trim()); toast('Decision issued. Escrow settled.'); }}>Issue decision & settle escrow</button>
            </div>
          )}

          <div className="section-title">Mediation chat</div>
          <MessageList threadId={`dispute:${d.id}`} />
          {(isParty || isSupport) && <Composer threadId={`dispute:${d.id}`} disabled={!!d.resolved} />}
        </>
      )}
    </div>
  );
}

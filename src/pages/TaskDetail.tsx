import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, Clock, Camera, ShieldCheck, Lock, CheckCircle2, MessageCircle, AlertTriangle, Navigation, Wifi, X } from 'lucide-react';
import { useMe, useNow, useStore } from '../store';
import { Avatar, BackBar, Empty, Sheet, Stars, StatusBadge, UserRating, toast } from '../components/ui';
import { AUTO_APPROVE_HOURS, HOUR, SERVICE_FEE, ago, cat, compressImage, countdown, dateLabel, getGeo, money } from '../lib';
import type { Task } from '../types';

function EscrowBanner({ task }: { task: Task }) {
  const map: Record<Task['escrow'], [string, string, string]> = {
    held: ['', `${money(task.budget)} held in escrow`, 'Released to the doer only after the work is approved.'],
    locked: ['locked', `${money(task.budget)} locked`, 'Funds are frozen in the Egeza vault until the dispute is resolved.'],
    released: ['done', 'Payment released', 'The doer has been paid from escrow.'],
    refunded: ['done', 'Escrow refunded', 'The full amount went back to the poster.'],
    split: ['done', 'Escrow settled', 'Funds were split according to the dispute outcome.'],
  };
  const [cls, t, d] = map[task.escrow];
  return (
    <div className={`escrow-banner ${cls}`}>
      <div className="ico">{task.escrow === 'locked' ? <Lock size={20} /> : task.escrow === 'held' ? <ShieldCheck size={20} /> : <CheckCircle2 size={20} />}</div>
      <div className="col" style={{ gap: 2 }}><b>{t}</b><span className="small" style={{ opacity: .9 }}>{d}</span></div>
    </div>
  );
}

function Progress({ task }: { task: Task }) {
  const order = ['open', 'in_progress', 'pending_review', 'completed'];
  const idx = task.status === 'disputed' ? 2 : task.status === 'cancelled' ? 0 : order.indexOf(task.status);
  const steps = ['Posted & escrow funded', 'Doer assigned · in progress', task.status === 'disputed' ? 'Under dispute' : 'Completed · awaiting approval', 'Escrow released'];
  return (
    <div className="card steps">
      {steps.map((s, i) => (
        <div key={s} className={`step ${i < idx || task.status === 'completed' ? 'done' : i === idx ? 'now' : ''}`}>
          <div className="pip">{i < idx || task.status === 'completed' ? '✓' : i + 1}</div>
          <div className="small" style={{ paddingTop: 3, fontWeight: i === idx ? 800 : 600 }}>{s}</div>
        </div>
      ))}
    </div>
  );
}

export default function TaskDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const me = useMe()!;
  const now = useNow();
  const s = useStore();
  const task = s.tasks.find((t) => t.id === id);
  const [offerOpen, setOfferOpen] = useState(false);
  const [doneOpen, setDoneOpen] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [viewImg, setViewImg] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  if (!task) return <div className="page no-tabs"><BackBar /><Empty emoji="🤷" title="Task not found" /></div>;

  const poster = s.users.find((u) => u.id === task.posterId)!;
  const doer = s.users.find((u) => u.id === task.doerId);
  const offers = s.offers.filter((o) => o.taskId === task.id && o.status !== 'withdrawn');
  const myOffer = offers.find((o) => o.doerId === me.id && o.status === 'pending');
  const isPoster = me.id === task.posterId;
  const isDoer = me.id === task.doerId;
  const c = cat(task.category);
  const canChat = (isPoster || isDoer) && !!task.doerId;
  const needsReview = task.status === 'completed' && !!task.doerId && (isPoster || isDoer) && !task.reviewedBy.includes(me.id);
  const pctLeft = task.autoApproveAt ? Math.max(0, Math.min(100, ((task.autoApproveAt - now) / (AUTO_APPROVE_HOURS * HOUR)) * 100)) : 0;

  return (
    <div className="page no-tabs">
      <BackBar title="" right={<StatusBadge status={task.status} />} />

      <div className="col" style={{ gap: 10 }}>
        <span className="badge b-muted" style={{ alignSelf: 'flex-start' }}>{c.emoji} {c.label}</span>
        <h1 style={{ fontSize: 24, lineHeight: 1.2 }}>{task.title}</h1>
        <div className="row" style={{ gap: 6, alignItems: 'baseline' }}>
          <span style={{ fontSize: 30, fontWeight: 900 }}>{money(task.budget)}</span>
          <span className="small muted">task budget</span>
        </div>
      </div>

      <EscrowBanner task={task} />

      <div className="card col" style={{ gap: 12 }}>
        <div className="row small"><div className="cat-emoji" style={{ width: 36, height: 36 }}>{task.remote ? <Wifi size={17} /> : <MapPin size={17} />}</div>
          <div className="grow"><b>{task.remote ? 'Remote / online' : task.location}</b>{!task.remote && <div><a className="tiny" style={{ color: 'var(--primary-dark)', fontWeight: 800 }} href={`https://maps.google.com/?q=${encodeURIComponent(task.location)}`} target="_blank" rel="noreferrer">Open in Maps</a></div>}</div></div>
        <div className="row small"><div className="cat-emoji" style={{ width: 36, height: 36 }}><Clock size={17} /></div><div><b>Due {dateLabel(task.dueDate)}</b><div className="tiny muted">Posted {ago(task.createdAt, now)}</div></div></div>
        {task.requiresPhoto && <div className="row small"><div className="cat-emoji" style={{ width: 36, height: 36 }}><Camera size={17} /></div><b>Photo proof required on completion</b></div>}
        {task.description && <p style={{ lineHeight: 1.5 }}>{task.description}</p>}
      </div>

      <Link to={`/user/${poster.id}`} className="card row">
        <Avatar user={poster} size={44} />
        <div className="grow col" style={{ gap: 2 }}><span className="tiny muted">Posted by</span><b>{poster.name}</b><UserRating userId={poster.id} /></div>
        {poster.verified.id && <span className="badge b-open"><ShieldCheck size={12} /> ID verified</span>}
      </Link>

      {task.status !== 'open' && <Progress task={task} />}

      {doer && (
        <Link to={`/user/${doer.id}`} className="card row">
          <Avatar user={doer} size={44} />
          <div className="grow col" style={{ gap: 2 }}><span className="tiny muted">Assigned doer</span><b>{doer.name}</b><UserRating userId={doer.id} /></div>
        </Link>
      )}

      {/* Completion proof + auto-approval timer */}
      {task.proof && (
        <div className="card col" style={{ gap: 12 }}>
          <div className="row between"><h3>Completion proof</h3><span className="tiny muted">{ago(task.proof.submittedAt, now)}</span></div>
          {task.proof.note && <p className="small" style={{ lineHeight: 1.5 }}>{task.proof.note}</p>}
          {task.proof.photos.length > 0 && <div className="photo-grid">{task.proof.photos.map((p, i) => <img key={i} src={p} onClick={() => setViewImg(p)} alt="" />)}</div>}
          <div className="row tiny" style={{ gap: 6, color: task.proof.geo ? 'var(--ok)' : 'var(--muted)', fontWeight: 800 }}>
            <Navigation size={13} /> {task.proof.geo ? `Location check-in recorded (±${Math.round(task.proof.geo.accuracy)} m)` : 'No location check-in'}
          </div>
          {task.status === 'pending_review' && task.autoApproveAt && (
            <div className="col" style={{ gap: 6 }}>
              <div className="row between small"><span className="muted">Auto-approves in</span><b>{countdown(task.autoApproveAt, now)}</b></div>
              <div className="progress"><div style={{ width: `${pctLeft}%` }} /></div>
            </div>
          )}
        </div>
      )}

      {/* Offers */}
      {task.status === 'open' && (
        <div className="col" style={{ gap: 10 }}>
          <div className="section-title">Offers ({offers.filter((o) => o.status === 'pending').length})</div>
          {!offers.length && <div className="card flat center small muted">No offers yet. Doers nearby are being notified.</div>}
          {offers.filter((o) => o.status === 'pending').map((o) => {
            const d = s.users.find((u) => u.id === o.doerId)!;
            const diff = o.amount - task.budget;
            return (
              <div key={o.id} className="card col" style={{ gap: 10 }}>
                <div className="row">
                  <Link to={`/user/${d.id}`}><Avatar user={d} size={40} /></Link>
                  <div className="grow col" style={{ gap: 2 }}><b>{d.name}</b><UserRating userId={d.id} /></div>
                  <div className="col" style={{ alignItems: 'flex-end', gap: 0 }}><b style={{ fontSize: 18 }}>{money(o.amount)}</b><span className="tiny muted">{ago(o.createdAt, now)}</span></div>
                </div>
                <p className="small" style={{ lineHeight: 1.45 }}>{o.message}</p>
                {isPoster && (
                  <>
                    {diff !== 0 && <span className="tiny muted">{diff > 0 ? `Accepting tops up escrow by ${money(diff)}.` : `Accepting refunds ${money(-diff)} to your wallet.`}</span>}
                    <button className="btn primary sm" onClick={() => { const r = s.acceptOffer(o.id); if (r.error) toast(r.error); else toast(`${d.name.split(' ')[0]} is on it! 🎉`); }}>Accept offer</button>
                  </>
                )}
                {o.doerId === me.id && <button className="btn outline sm" onClick={() => s.withdrawOffer(o.id)}>Withdraw my offer</button>}
              </div>
            );
          })}
        </div>
      )}

      {/* Reviews for this task */}
      {s.reviews.filter((r) => r.taskId === task.id).map((r) => {
        const from = s.users.find((u) => u.id === r.fromId);
        return (
          <div key={r.id} className="card col" style={{ gap: 6 }}>
            <div className="row between"><b className="small">{from?.name} left a review</b><Stars value={r.stars} /></div>
            {r.text && <p className="small muted">“{r.text}”</p>}
          </div>
        );
      })}

      {task.disputeId && (
        <Link to={`/dispute/${task.disputeId}`} className="card row" style={{ background: 'var(--danger-soft)' }}>
          <AlertTriangle color="var(--danger)" />
          <div className="grow"><b>Dispute center</b><div className="small muted">See the evidence, mediation and outcome</div></div>
        </Link>
      )}

      {/* Sticky actions per role and status */}
      <div className="sticky-actions">
        {canChat && <Link to={`/chat/${task.id}`} className="btn ghost" aria-label="Chat"><MessageCircle size={20} /></Link>}
        {task.status === 'open' && !isPoster && me.role === 'member' && (
          <button className="btn primary grow" onClick={() => setOfferOpen(true)}>{myOffer ? `Update offer (${money(myOffer.amount)})` : 'Make an offer'}</button>
        )}
        {task.status === 'open' && isPoster && (
          <button className="btn danger grow" onClick={() => setCancelOpen(true)}>Cancel & refund</button>
        )}
        {task.status === 'in_progress' && isDoer && <button className="btn primary grow" onClick={() => setDoneOpen(true)}><CheckCircle2 size={19} /> Mark as complete</button>}
        {task.status === 'in_progress' && isPoster && <div className="btn outline grow" style={{ pointerEvents: 'none' }}>Waiting for {doer?.name.split(' ')[0]} to finish</div>}
        {task.status === 'pending_review' && isPoster && (
          <>
            <button className="btn danger" onClick={() => setDisputeOpen(true)}>Report issue</button>
            <button className="btn primary grow" onClick={() => { s.approveCompletion(task.id); toast('Payment released! 🎉'); setReviewOpen(true); }}>Approve & release</button>
          </>
        )}
        {task.status === 'pending_review' && isDoer && (
          <>
            <button className="btn danger" onClick={() => setDisputeOpen(true)}>Dispute</button>
            <div className="btn outline grow" style={{ pointerEvents: 'none', fontSize: 14 }}>Auto-release in {task.autoApproveAt ? countdown(task.autoApproveAt, now) : ''}</div>
          </>
        )}
        {task.status === 'in_progress' && (isPoster || isDoer) && (
          <button className="btn danger" onClick={() => setDisputeOpen(true)} aria-label="Report a problem"><AlertTriangle size={19} /></button>
        )}
        {task.status === 'disputed' && <Link to={`/dispute/${task.disputeId}`} className="btn primary grow">Open dispute center</Link>}
        {needsReview && <button className="btn accent grow" onClick={() => setReviewOpen(true)}>⭐ Leave a review</button>}
      </div>

      <OfferSheet open={offerOpen} onClose={() => setOfferOpen(false)} task={task} initial={myOffer?.amount} />
      <CompleteSheet open={doneOpen} onClose={() => setDoneOpen(false)} task={task} />
      <DisputeSheet open={disputeOpen} onClose={() => setDisputeOpen(false)} task={task} onOpened={(d) => nav(`/dispute/${d}`)} />
      <Sheet open={cancelOpen} onClose={() => setCancelOpen(false)}>
        <h2>Cancel this task?</h2>
        <p className="muted">{money(task.budget)} will be refunded from escrow to your Egeza wallet and pending offers will be declined.</p>
        <button className="btn danger block" onClick={() => { s.cancelTask(task.id); setCancelOpen(false); toast('Task cancelled. Escrow refunded.'); }}>Yes, cancel & refund</button>
        <button className="btn outline block" onClick={() => setCancelOpen(false)}>Keep task</button>
      </Sheet>
      <ReviewSheet open={reviewOpen} onClose={() => setReviewOpen(false)} task={task} />
      {viewImg && <div className="sheet-backdrop" style={{ alignItems: 'center' }} onClick={() => setViewImg(null)}><img src={viewImg} style={{ maxWidth: '94%', maxHeight: '86dvh', borderRadius: 16 }} alt="" /><button className="icon-btn" style={{ position: 'fixed', top: 20, right: 20 }}><X /></button></div>}
    </div>
  );
}

function OfferSheet({ open, onClose, task, initial }: { open: boolean; onClose: () => void; task: Task; initial?: number }) {
  const makeOffer = useStore((s) => s.makeOffer);
  const [amount, setAmount] = useState(String(initial ?? task.budget));
  const [msg, setMsg] = useState('');
  const n = Number(amount) || 0;
  const fee = n * SERVICE_FEE;
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>Make an offer</h2>
      <div className="field">
        <label>Your price ({'ETB'})</label>
        <input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} style={{ fontSize: 24, fontWeight: 900 }} />
        <div className="row between small muted"><span>Egeza fee ({SERVICE_FEE * 100}%)</span><span>−{money(fee)}</span></div>
        <div className="row between small"><b>You'll receive</b><b>{money(n - fee)}</b></div>
      </div>
      <div className="field">
        <label>Why you're a great fit</label>
        <textarea className="input" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Experience, tools you'll bring, when you can start…" />
      </div>
      <button className="btn primary block" disabled={n <= 0 || msg.trim().length < 5} onClick={() => { makeOffer(task.id, n, msg.trim()); toast('Offer sent! You’ll be notified if it’s accepted.'); onClose(); }}>Send offer</button>
    </Sheet>
  );
}

function CompleteSheet({ open, onClose, task }: { open: boolean; onClose: () => void; task: Task }) {
  const submit = useStore((s) => s.submitCompletion);
  const [photos, setPhotos] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [geo, setGeo] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const add = async (files: FileList | null) => {
    if (!files) return;
    const out = await Promise.all([...files].slice(0, 6 - photos.length).map((f) => compressImage(f)));
    setPhotos((p) => [...p, ...out]);
  };
  const checkIn = async () => {
    setLocating(true);
    const g = await getGeo();
    setLocating(false);
    setGeo(g);
    toast(g ? 'Location captured ✓' : 'Could not get location. Check permissions.');
  };
  const ok = (!task.requiresPhoto || photos.length > 0) && note.trim().length > 2;
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>Mark task as complete</h2>
      <p className="small muted">The poster has 48 hours to approve. If they don't respond, payment is released to you automatically.</p>
      <div className="field">
        <label>Photo proof {task.requiresPhoto ? <span className="badge b-dispute">required</span> : <span className="muted small">(optional)</span>}</label>
        <div className="photo-grid">
          {photos.map((p, i) => <img key={i} src={p} alt="" onClick={() => setPhotos((x) => x.filter((_, j) => j !== i))} />)}
          {photos.length < 6 && (
            <label className="photo-add"><Camera /><input type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} /></label>
          )}
        </div>
      </div>
      <div className="field"><label>Notes for the poster</label><textarea className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What you did, anything they should know…" /></div>
      {!task.remote && (
        <button className={`option ${geo ? 'on' : ''}`} onClick={checkIn}>
          <Navigation size={20} color="var(--primary-dark)" />
          <div className="grow col" style={{ gap: 2 }}><b>{locating ? 'Getting location…' : geo ? 'Location checked in' : 'Check in at the task location'}</b><span className="tiny muted">Strengthens your evidence if there's ever a dispute.</span></div>
        </button>
      )}
      <button className="btn primary block" disabled={!ok} onClick={() => { submit(task.id, { photos, note: note.trim(), geo }); toast('Submitted! The poster has been notified.'); onClose(); }}>Submit completion</button>
    </Sheet>
  );
}

const REASONS = ['Work not completed', 'Poor quality work', 'Doer did not show up', 'Poster not responding', 'Task scope changed', 'Other'];
function DisputeSheet({ open, onClose, task, onOpened }: { open: boolean; onClose: () => void; task: Task; onOpened: (id: string) => void }) {
  const openDispute = useStore((s) => s.openDispute);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>Report a problem</h2>
      <div className="card flat row small" style={{ background: 'var(--accent-soft)', border: 0 }}>
        <Lock size={18} /> <span>Escrow of <b>{money(task.budget)}</b> will be locked. Nobody can withdraw it until the dispute is resolved.</span>
      </div>
      <div className="col" style={{ gap: 8 }}>
        {REASONS.map((r) => (
          <button key={r} className={`option ${reason === r ? 'on' : ''}`} onClick={() => setReason(r)}><span className="radio" />{r}</button>
        ))}
      </div>
      <div className="field"><label>What happened?</label><textarea className="input" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Be specific. This is shared with the other party and Egeza Support." /></div>
      <button className="btn danger block" disabled={details.trim().length < 10} onClick={() => { const id = openDispute(task.id, reason, details.trim()); onClose(); onOpened(id); }}>Open dispute</button>
    </Sheet>
  );
}

function ReviewSheet({ open, onClose, task }: { open: boolean; onClose: () => void; task: Task }) {
  const leave = useStore((s) => s.leaveReview);
  const meId = useStore((s) => s.meId);
  const other = useStore((s) => s.users.find((u) => u.id === (meId === task.posterId ? task.doerId : task.posterId)));
  const [stars, setStars] = useState(5);
  const [text, setText] = useState('');
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>How was {other?.name.split(' ')[0]}?</h2>
      <div className="row" style={{ justifyContent: 'center', gap: 10, padding: '6px 0' }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} onClick={() => setStars(i)} style={{ fontSize: 38, filter: i <= stars ? 'none' : 'grayscale(1) opacity(.35)' }}>⭐</button>
        ))}
      </div>
      <textarea className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Share a few words (optional)" />
      <button className="btn primary block" onClick={() => { leave(task.id, stars, text.trim()); toast('Thanks for your review!'); onClose(); }}>Submit review</button>
    </Sheet>
  );
}

import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, Clock, Camera, ShieldCheck, Lock, CheckCircle2, MessageCircle, AlertTriangle, Navigation, Wifi, X, Share2, PlayCircle, XCircle } from 'lucide-react';
import { ShareSheet, SafetyActions } from './Safety';
import { useMe, useNow, useStore } from '../store';
import { AdBanner, Avatar, BackBar, Empty, Sheet, SosButton, Stars, StatusBadge, TypeBadge, UserRating, toast } from '../components/ui';
import { AUTO_APPROVE_HOURS, CANCEL_RESPONSE_HOURS, HOUR, NO_SHOW_MINUTES, SERVICE_FEE, ago, amt, cancelFee, cat, compressImage, countdown, dateLabel, getGeo } from '../lib';
import { useT } from '../i18n';
import type { Task } from '../types';

const MAX_PRICE = 1_000_000;

function EscrowBanner({ task }: { task: Task }) {
  const t = useT();
  const amount = amt(task.budget, task.currency, t);
  const map: Record<Task['escrow'], [string, string, string]> = {
    held: ['', t('{amount} held in escrow', { amount }), t('Released to the doer only after the work is approved.')],
    locked: ['locked', t('{amount} locked', { amount }), t('Funds are frozen in the Egeza vault until the dispute is resolved.')],
    released: ['done', t('Payment released'), t('The doer has been paid from escrow.')],
    refunded: ['done', t('Escrow refunded'), t('The full amount went back to the poster.')],
    split: ['done', t('Escrow settled'), t('Funds were split according to the dispute outcome.')],
    none: ['', t('Free favor'), t('No money changes hands. Helpers earn Egeza points and thanks.')],
  };
  const [cls, title, d] = map[task.escrow];
  return (
    <div className={`escrow-banner ${cls}`}>
      <div className="ico">{task.escrow === 'locked' ? <Lock size={20} /> : task.escrow === 'held' ? <ShieldCheck size={20} /> : <CheckCircle2 size={20} />}</div>
      <div className="col" style={{ gap: 2 }}><b>{title}</b><span className="small" style={{ opacity: .9 }}>{d}</span></div>
    </div>
  );
}

function Progress({ task }: { task: Task }) {
  const t = useT();
  const order = ['open', 'in_progress', 'pending_review', 'completed'];
  const idx = task.status === 'disputed' ? 2 : task.status === 'cancelled' ? 0 : order.indexOf(task.status);
  const steps = ['Posted & escrow funded', 'Doer assigned · in progress', task.status === 'disputed' ? 'Under dispute' : 'Completed · awaiting approval', 'Escrow released'];
  return (
    <div className="card steps">
      {steps.map((s, i) => (
        <div key={s} className={`step ${i < idx || task.status === 'completed' ? 'done' : i === idx ? 'now' : ''}`}>
          <div className="pip">{i < idx || task.status === 'completed' ? '✓' : i + 1}</div>
          <div className="small" style={{ paddingTop: 3, fontWeight: i === idx ? 800 : 600 }}>{t(s)}</div>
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
  const t = useT();
  const s = useStore();
  const task = s.tasks.find((x) => x.id === id);
  const [offerOpen, setOfferOpen] = useState(false);
  const [doneOpen, setDoneOpen] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [viewImg, setViewImg] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [doerCancelOpen, setDoerCancelOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [starting, setStarting] = useState(false);

  if (!task) return <div className="page no-tabs"><BackBar /><Empty emoji="🤷" title={t('Task not found')} /></div>;

  const poster = s.users.find((u) => u.id === task.posterId)!;
  const free = task.currency === 'FREE';
  const groupOk = !task.groupId || task.posterId === me.id || task.doerId === me.id || me.role !== 'member' || s.groups.some((g) => g.id === task.groupId && g.members.some((m) => m.userId === me.id && m.status === 'verified'));
  if (!groupOk) return <div className="page no-tabs"><BackBar /><Empty emoji="🏘️" title={t('Only group members can see this task')} text={t('Join the group from My neighborhood.')} /></div>;
  const group = task.groupId ? s.groups.find((g) => g.id === task.groupId) : undefined;
  const doer = s.users.find((u) => u.id === task.doerId);
  const offers = s.offers.filter((o) => o.taskId === task.id && o.status !== 'withdrawn');
  const myOffer = offers.find((o) => o.doerId === me.id && o.status === 'pending');
  const isPoster = me.id === task.posterId;
  const isDoer = me.id === task.doerId;
  const c = cat(task.category);
  const canChat = (isPoster || isDoer) && !!task.doerId;
  const needsReview = task.status === 'completed' && !!task.doerId && (isPoster || isDoer) && !task.reviewedBy.includes(me.id);
  const cur = task.currency ?? 'ETB';
  const A = (n: number) => amt(n, cur, t);
  const blocked = me.blocked.includes(task.posterId) || !!s.users.find((u) => u.id === task.posterId)?.blocked.includes(me.id);
  const fee = cancelFee(task.budget, cur);
  const notStarted = task.status === 'in_progress' && !task.startedAt;
  const noShowAt = task.dueDate + NO_SHOW_MINUTES * 60000;
  const otherId = isPoster ? task.doerId : isDoer ? task.posterId : task.posterId;
  const timeLabel = `${dateLabel(task.dueDate, t.lang)} · ${new Date(task.dueDate).toTimeString().slice(0, 5)}`;
  const start = async () => {
    setStarting(true);
    const g = me.privacy.shareLocation && !task.remote ? await getGeo() : null;
    setStarting(false);
    s.startWork(task.id, g);
    toast(t('Checked in. Work started.'));
  };
  const pctLeft = task.autoApproveAt ? Math.max(0, Math.min(100, ((task.autoApproveAt - now) / (AUTO_APPROVE_HOURS * HOUR)) * 100)) : 0;

  return (
    <div className="page no-tabs">
      <BackBar title="" right={<StatusBadge status={task.status} />} />

      <div className="col" style={{ gap: 10 }}>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}><span className="badge b-muted">{c.emoji} {t(c.label)}</span><TypeBadge currency={task.currency} />{task.urgent && <span className="urgent-badge">🚨 {t('Urgent')}</span>}{group && <span className="badge b-progress">🏘️ {group.name}</span>}</div>
        <h1 style={{ fontSize: 24, lineHeight: 1.2 }}>{task.title}</h1>
        <div className="row" style={{ gap: 6, alignItems: 'baseline' }}>
          <span style={{ fontSize: 30, fontWeight: 900 }}>{free ? '💛 ' + t('Free favor') : A(task.budget)}</span>
          {!free && <span className="small muted">{t('task budget')}</span>}
        </div>
      </div>

      <EscrowBanner task={task} />

      <div className="card col" style={{ gap: 12 }}>
        <div className="row small"><div className="cat-emoji" style={{ width: 36, height: 36 }}>{task.remote ? <Wifi size={17} /> : <MapPin size={17} />}</div>
          <div className="grow"><b>{task.remote ? t('Remote / online') : task.location}</b>{!task.remote && <div><a className="tiny" style={{ color: 'var(--primary-dark)', fontWeight: 800 }} href={`https://maps.google.com/?q=${encodeURIComponent(task.location)}`} target="_blank" rel="noopener noreferrer">{t('Open in Maps')}</a></div>}</div></div>
        <div className="row small"><div className="cat-emoji" style={{ width: 36, height: 36 }}><Clock size={17} /></div><div><b>{t('Agreed time: {date}', { date: timeLabel })}</b><div className="tiny muted">{t('Posted {ago}', { ago: ago(task.createdAt, now, t) })}</div></div></div>
        {task.requiresPhoto && <div className="row small"><div className="cat-emoji" style={{ width: 36, height: 36 }}><Camera size={17} /></div><b>{t('Photo proof required on completion')}</b></div>}
        {task.description && <p style={{ lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{task.description}</p>}
      </div>

      <Link to={`/user/${poster.id}`} className="card row">
        <Avatar user={poster} size={44} />
        <div className="grow col" style={{ gap: 2 }}><span className="tiny muted">{t('Posted by')}</span><b>{poster.name}</b><UserRating userId={poster.id} /></div>
        {poster.verified.id && <span className="badge b-open"><ShieldCheck size={12} /> {t('Fayda verified')}</span>}
      </Link>

      {task.cancelRequest && task.status === 'in_progress' && (
        <div className="banner-warn col" style={{ gap: 8 }}>
          <b className="small">{isDoer ? t('{name} wants to cancel this task.', { name: poster.name.split(' ')[0] }) : t('You asked to cancel. Waiting for the doer.')}</b>
          <span className="tiny">{t('The doer can agree to a full refund, or receive the {fee} cancellation fee. If there is no reply within {h} hours, the fee applies.', { fee: A(task.cancelRequest.fee), h: CANCEL_RESPONSE_HOURS })}</span>
          <span className="tiny muted">{t('Decides automatically in {time}', { time: countdown(task.cancelRequest.at + CANCEL_RESPONSE_HOURS * HOUR, now, t) })}</span>
          {isDoer && (
            <div className="row" style={{ gap: 8 }}>
              <button className="btn outline sm grow" onClick={() => { s.respondCancel(task.id, true); toast(t('Task cancelled. Full refund to the poster.')); }}>{t('Agree to full refund')}</button>
              <button className="btn primary sm grow" onClick={() => { s.respondCancel(task.id, false); toast(t('Cancellation fee received.')); }}>{t('Keep {fee} fee', { fee: A(task.cancelRequest.fee) })}</button>
            </div>
          )}
        </div>
      )}
      {notStarted && isPoster && !task.cancelRequest && now >= noShowAt && (
        <div className="banner-bad col" style={{ gap: 8 }}>
          <b className="small">{t('{name} hasn’t checked in yet.', { name: doer?.name.split(' ')[0] ?? '' })}</b>
          <span className="tiny">{t('If the doer doesn’t show up within {m} minutes of the agreed time, you can report a no-show. Your full payment stays safe and the task reopens.', { m: NO_SHOW_MINUTES })}</span>
          <button className="btn danger sm" onClick={() => { const r = s.reportNoShow(task.id); if (r.error) return toast(t(r.error, { m: NO_SHOW_MINUTES })); toast(t('No-show recorded. The task is open again.')); }}>{t('Report no-show')}</button>
        </div>
      )}
      {task.status === 'in_progress' && task.startedAt && (
        <div className="row tiny" style={{ gap: 6, color: 'var(--ok)', fontWeight: 800 }}><PlayCircle size={14} /> {t('Started work {ago}', { ago: ago(task.startedAt, now, t) })}</div>
      )}

      {task.status !== 'open' && <Progress task={task} />}

      {doer && (
        <Link to={`/user/${doer.id}`} className="card row">
          <Avatar user={doer} size={44} />
          <div className="grow col" style={{ gap: 2 }}><span className="tiny muted">{t('Assigned doer')}</span><b>{doer.name}</b><UserRating userId={doer.id} /></div>
        </Link>
      )}

      {task.proof && (
        <div className="card col" style={{ gap: 12 }}>
          <div className="row between"><h3>{t('Completion proof')}</h3><span className="tiny muted">{ago(task.proof.submittedAt, now, t)}</span></div>
          {task.proof.note && <p className="small" style={{ lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{task.proof.note}</p>}
          {task.proof.photos.length > 0 && <div className="photo-grid">{task.proof.photos.filter((p) => p.startsWith('data:image/')).map((p, i) => <img key={i} src={p} onClick={() => setViewImg(p)} alt={t('Proof photo {n}', { n: i + 1 })} />)}</div>}
          <div className="row tiny" style={{ gap: 6, color: task.proof.geo ? 'var(--ok)' : 'var(--muted)', fontWeight: 800 }}>
            <Navigation size={13} /> {task.proof.geo ? t('Location check-in recorded (±{m} m)', { m: Math.round(task.proof.geo.accuracy) }) : t('No location check-in')}
          </div>
          {task.status === 'pending_review' && task.autoApproveAt && (
            <div className="col" style={{ gap: 6 }}>
              <div className="row between small"><span className="muted">{t('Auto-approves in')}</span><b>{countdown(task.autoApproveAt, now, t)}</b></div>
              <div className="progress"><div style={{ width: `${pctLeft}%` }} /></div>
            </div>
          )}
        </div>
      )}

      {task.status === 'open' && (
        <div className="col" style={{ gap: 10 }}>
          <div className="section-title">{t('Offers ({n})', { n: offers.filter((o) => o.status === 'pending').length })}</div>
          {!offers.length && <div className="card flat center small muted">{t('No offers yet. Doers nearby are being notified.')}</div>}
          {offers.filter((o) => o.status === 'pending').map((o) => {
            const d = s.users.find((u) => u.id === o.doerId)!;
            const diff = o.amount - task.budget;
            if (me.blocked.includes(o.doerId)) return null;
            return (
              <div key={o.id} className="card col" style={{ gap: 10 }}>
                <div className="row">
                  <Link to={`/user/${d.id}`}><Avatar user={d} size={40} /></Link>
                  <div className="grow col" style={{ gap: 2 }}><b>{d.name}</b><UserRating userId={d.id} /></div>
                  <div className="col" style={{ alignItems: 'flex-end', gap: 0 }}><b style={{ fontSize: free ? 14 : 18 }}>{free ? t('Offered to help') : A(o.amount)}</b><span className="tiny muted">{ago(o.createdAt, now, t)}</span></div>
                </div>
                <p className="small" style={{ lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>{o.message}</p>
                {isPoster && (
                  <>
                    {diff !== 0 && <span className="tiny muted">{diff > 0 ? t('Accepting tops up escrow by {amount}.', { amount: A(diff) }) : t('Accepting refunds {amount} to your wallet.', { amount: A(-diff) })}</span>}
                    {!free && <span className="tiny muted">{cur === 'ETB' ? t('Egeza’s {pct}% commission comes out of the doer’s payout, only when the task is completed. If you cancel after accepting, before work starts, the doer may keep a {fee} fee.', { pct: SERVICE_FEE * 100, fee: A(cancelFee(o.amount, cur)) }) : t('Points tasks have no commission. If you cancel after accepting, before work starts, the doer may keep {fee}.', { fee: A(cancelFee(o.amount, cur)) })}</span>}
                    <button className="btn primary sm" onClick={() => { const r = s.acceptOffer(o.id); if (r.error) toast(t(r.error, r.params)); else toast(t('{name} is on it! 🎉', { name: d.name.split(' ')[0] })); }}>{t('Accept offer')}</button>
                  </>
                )}
                {o.doerId === me.id && <button className="btn outline sm" onClick={() => s.withdrawOffer(o.id)}>{t('Withdraw my offer')}</button>}
              </div>
            );
          })}
        </div>
      )}

      {s.reviews.filter((r) => r.taskId === task.id).map((r) => {
        const from = s.users.find((u) => u.id === r.fromId);
        return (
          <div key={r.id} className="card col" style={{ gap: 6 }}>
            <div className="row between"><b className="small">{t('{name} left a review', { name: from?.name ?? '' })}</b><Stars value={r.stars} /></div>
            {r.text && <p className="small muted">“{r.text}”</p>}
          </div>
        );
      })}

      {otherId && otherId !== me.id && (isPoster || isDoer || task.status === 'open') && s.users.find((u) => u.id === otherId)?.role === 'member' && (
        <div className="col" style={{ gap: 6 }}>
          <span className="tiny muted center">{t('Something wrong with {name}?', { name: s.users.find((u) => u.id === otherId)?.name.split(' ')[0] ?? '' })}</span>
          <SafetyActions userId={otherId} taskId={task.id} />
        </div>
      )}
      {(isPoster || isDoer) && task.doerId && ['in_progress', 'pending_review'].includes(task.status) && (
        <div className="row" style={{ gap: 10, alignItems: 'stretch' }}>
          <button className="card row grow" style={{ textAlign: 'left' }} onClick={() => setShareOpen(true)}>
            <Share2 size={20} color="var(--primary-dark)" />
            <div className="grow col" style={{ gap: 2 }}><b className="small">{t('Share live task')}</b><span className="tiny muted">{t('Let a trusted contact follow this task')}</span></div>
          </button>
          <SosButton taskId={task.id} />
        </div>
      )}
      <AdBanner placement="task" />

      {task.disputeId && (
        <Link to={`/dispute/${task.disputeId}`} className="card row" style={{ background: 'var(--danger-soft)' }}>
          <AlertTriangle color="var(--danger)" />
          <div className="grow"><b>{t('Dispute center')}</b><div className="small muted">{t('See the evidence, mediation and outcome')}</div></div>
        </Link>
      )}

      <div className="sticky-actions">
        {canChat && <Link to={`/chat/${task.id}`} className="btn ghost" aria-label={t('Chat')}><MessageCircle size={20} /></Link>}
        {task.status === 'open' && !isPoster && me.role === 'member' && !task.tripId && !blocked && task.category === 'care' && me.careCheck?.status !== 'verified' && (
          <Link to="/safety#care" className="btn outline grow">🧸 {t('Get verified for care tasks')}</Link>
        )}
        {task.status === 'open' && !isPoster && me.role === 'member' && !task.tripId && !blocked && (task.category !== 'care' || me.careCheck?.status === 'verified') && (
          <button className="btn primary grow" onClick={() => setOfferOpen(true)}>{free ? (myOffer ? t('Update my message') : t('Offer to help')) : myOffer ? t('Update offer ({amount})', { amount: A(myOffer.amount) }) : t('Make an offer')}</button>
        )}
        {task.status === 'open' && isPoster && (
          <button className="btn danger grow" onClick={() => setCancelOpen(true)}>{free ? t('Cancel') : t('Cancel & refund')}</button>
        )}
        {notStarted && isDoer && !task.cancelRequest && <button className="btn danger" onClick={() => setDoerCancelOpen(true)} aria-label={t('Cancel')}><XCircle size={19} /></button>}
        {notStarted && isDoer && !task.cancelRequest && <button className="btn primary grow" disabled={starting} onClick={start}><PlayCircle size={19} /> {starting ? t('Getting location…') : t('I’ve arrived · start work')}</button>}
        {task.status === 'in_progress' && task.startedAt && isDoer && <button className="btn primary grow" onClick={() => setDoneOpen(true)}><CheckCircle2 size={19} /> {t('Mark as complete')}</button>}
        {notStarted && isPoster && !task.cancelRequest && <button className="btn danger" onClick={() => setCancelOpen(true)}>{t('Cancel')}</button>}
        {task.status === 'in_progress' && isPoster && <div className="btn outline grow" style={{ pointerEvents: 'none' }}>{task.startedAt ? t('Waiting for {name} to finish', { name: doer?.name.split(' ')[0] ?? '' }) : t('Waiting for {name} to arrive', { name: doer?.name.split(' ')[0] ?? '' })}</div>}
        {task.status === 'pending_review' && isPoster && (
          <>
            {!free && <button className="btn danger" onClick={() => setDisputeOpen(true)}>{t('Report issue')}</button>}
            <button className="btn primary grow" onClick={() => { s.approveCompletion(task.id); toast(t('Payment released! 🎉')); setReviewOpen(true); }}>{free ? t('Confirm it’s done') : t('Approve & release')}</button>
          </>
        )}
        {task.status === 'pending_review' && isDoer && (
          <>
            {!free && <button className="btn danger" onClick={() => setDisputeOpen(true)}>{t('Dispute')}</button>}
            <div className="btn outline grow" style={{ pointerEvents: 'none', fontSize: 14 }}>{t('Auto-release in {time}', { time: task.autoApproveAt ? countdown(task.autoApproveAt, now, t) : '' })}</div>
          </>
        )}
        {task.status === 'in_progress' && task.startedAt && (isPoster || isDoer) && !free && (
          <button className="btn danger" onClick={() => setDisputeOpen(true)} aria-label={t('Report a problem')}><AlertTriangle size={19} /></button>
        )}
        {task.status === 'disputed' && <Link to={`/dispute/${task.disputeId}`} className="btn primary grow">{t('Open dispute center')}</Link>}
        {needsReview && <button className="btn accent grow" onClick={() => setReviewOpen(true)}>⭐ {t('Leave a review')}</button>}
      </div>

      <OfferSheet open={offerOpen} onClose={() => setOfferOpen(false)} task={task} initial={myOffer?.amount} />
      <CompleteSheet open={doneOpen} onClose={() => setDoneOpen(false)} task={task} />
      <DisputeSheet open={disputeOpen} onClose={() => setDisputeOpen(false)} task={task} onOpened={(d) => nav(`/dispute/${d}`)} />
      <Sheet open={cancelOpen} onClose={() => setCancelOpen(false)}>
        <h2>{t('Cancel this task?')}</h2>
        {free ? (
          <p className="muted">{t('This favor will be cancelled and anyone who offered to help will be told.')}</p>
        ) : task.status === 'open' ? (
          <p className="muted">{t('No doer has been accepted yet, so you get a full refund of {amount}. Pending offers will be declined.', { amount: A(task.budget) })}</p>
        ) : (
          <>
            <p className="muted">{t('{name} was already accepted. They can agree to a full refund, otherwise they receive a cancellation fee.', { name: doer?.name.split(' ')[0] ?? '' })}</p>
            <div className="card flat col" style={{ gap: 6 }}>
              <div className="row between small"><span>{t('Best case: full refund')}</span><b>{A(task.budget)}</b></div>
              <div className="row between small"><span>{t('Otherwise: cancellation fee to the doer')}</span><b>−{A(fee)}</b></div>
              <div className="row between small"><span>{t('You get back at least')}</span><b>{A(task.budget - fee)}</b></div>
            </div>
          </>
        )}
        <button className="btn danger block" onClick={() => {
          const r = s.posterCancel(task.id); setCancelOpen(false);
          if (r.error) return toast(t(r.error));
          toast(free ? t('Favor cancelled.') : task.status === 'open' ? t('Task cancelled. Escrow refunded.') : t('Cancellation sent to the doer.'));
        }}>{free ? t('Yes, cancel') : task.status === 'open' ? t('Yes, cancel & refund') : t('Ask to cancel')}</button>
        <button className="btn outline block" onClick={() => setCancelOpen(false)}>{t('Keep task')}</button>
      </Sheet>
      <Sheet open={doerCancelOpen} onClose={() => setDoerCancelOpen(false)}>
        <h2>{t('Cancel this task?')}</h2>
        <p className="muted">{t('The poster gets a full refund and the task goes back to open. A rating penalty is added to your profile, and repeated cancellations lead to warnings.')}</p>
        <button className="btn danger block" onClick={() => { const r = s.doerCancel(task.id); setDoerCancelOpen(false); if (r.error) return toast(t(r.error)); toast(t('You cancelled the task.')); nav('/my'); }}>{t('Yes, cancel')}</button>
        <button className="btn outline block" onClick={() => setDoerCancelOpen(false)}>{t('Keep task')}</button>
      </Sheet>
      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} task={task} />
      <ReviewSheet open={reviewOpen} onClose={() => setReviewOpen(false)} task={task} />
      {viewImg && <div className="sheet-backdrop" style={{ alignItems: 'center' }} onClick={() => setViewImg(null)}><img src={viewImg} style={{ maxWidth: '94%', maxHeight: '86dvh', borderRadius: 16 }} alt="" /><button className="icon-btn" style={{ position: 'fixed', top: 20, right: 20 }} aria-label={t('Close')}><X /></button></div>}
    </div>
  );
}

function OfferSheet({ open, onClose, task, initial }: { open: boolean; onClose: () => void; task: Task; initial?: number }) {
  const t = useT();
  const makeOffer = useStore((s) => s.makeOffer);
  const [amount, setAmount] = useState(String(initial ?? task.budget));
  const [msg, setMsg] = useState('');
  const pts = task.currency === 'PTS';
  const freeT = task.currency === 'FREE';
  const n = freeT ? 0 : pts ? Math.round(Number(amount) || 0) : Number(amount) || 0;
  const fee = pts ? 0 : n * SERVICE_FEE;
  const A = (x: number) => amt(x, task.currency, t);
  const ok = (freeT || (n > 0 && n <= MAX_PRICE)) && msg.trim().length >= 5;
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{freeT ? t('Offer to help') : t('Make an offer')}</h2>
      {freeT ? <div className="card flat small" style={{ background: '#FDE8EF', border: 0 }}>💛 {t('This is a free favor. You earn Egeza points when it’s done.')}</div> : <div className="field">
        <label>{pts ? t('Your price (points)') : t('Your price (ETB)')}</label>
        <input className="input" inputMode="decimal" value={amount} maxLength={9} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} style={{ fontSize: 24, fontWeight: 900 }} />
        {!pts && <div className="row between small muted"><span>{t('Egeza fee ({pct}%)', { pct: SERVICE_FEE * 100 })}</span><span>−{A(fee)}</span></div>}
        <div className="row between small"><b>{t("You'll receive")}</b><b>{A(n - fee)}</b></div>
      </div>}
      <div className="field">
        <label>{t("Why you're a great fit")}</label>
        <textarea className="input" value={msg} maxLength={600} onChange={(e) => setMsg(e.target.value)} placeholder={t('Experience, tools you’ll bring, when you can start…')} />
      </div>
      <button className="btn primary block" disabled={!ok} onClick={() => { makeOffer(task.id, Math.round(n * 100) / 100, msg.trim()); toast(t('Offer sent! You’ll be notified if it’s accepted.')); onClose(); }}>{t('Send offer')}</button>
    </Sheet>
  );
}

function CompleteSheet({ open, onClose, task }: { open: boolean; onClose: () => void; task: Task }) {
  const t = useT();
  const submit = useStore((s) => s.submitCompletion);
  const me = useMe()!;
  const [photos, setPhotos] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [geo, setGeo] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const add = async (files: FileList | null) => {
    if (!files) return;
    const imgs = [...files].filter((f) => f.type.startsWith('image/')).slice(0, 6 - photos.length);
    try {
      const out = await Promise.all(imgs.map((f) => compressImage(f)));
      setPhotos((p) => [...p, ...out]);
    } catch {
      toast(t('That file could not be read as a photo.'));
    }
  };
  const checkIn = async () => {
    setLocating(true);
    const g = await getGeo();
    setLocating(false);
    setGeo(g);
    toast(g ? t('Location captured ✓') : t('Could not get location. Check permissions.'));
  };
  const ok = (!task.requiresPhoto || photos.length > 0) && note.trim().length > 2;
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('Mark task as complete')}</h2>
      <p className="small muted">{t("The poster has 48 hours to approve. If they don't respond, payment is released to you automatically.")}</p>
      <div className="field">
        <label>{t('Photo proof')} {task.requiresPhoto ? <span className="badge b-dispute">{t('required')}</span> : <span className="muted small">({t('optional')})</span>}</label>
        <div className="photo-grid">
          {photos.map((p, i) => <img key={i} src={p} alt={t('Proof photo {n}', { n: i + 1 })} onClick={() => setPhotos((x) => x.filter((_, j) => j !== i))} />)}
          {photos.length < 6 && (
            <label className="photo-add" aria-label={t('Add photo')}><Camera /><input type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} /></label>
          )}
        </div>
      </div>
      <div className="field"><label>{t('Notes for the poster')}</label><textarea className="input" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('What you did, anything they should know…')} /></div>
      {!task.remote && me.privacy.shareLocation && (
        <button className={`option ${geo ? 'on' : ''}`} onClick={checkIn}>
          <Navigation size={20} color="var(--primary-dark)" />
          <div className="grow col" style={{ gap: 2 }}><b>{locating ? t('Getting location…') : geo ? t('Location checked in') : t('Check in at the task location')}</b><span className="tiny muted">{t("Strengthens your evidence if there's ever a dispute.")}</span></div>
        </button>
      )}
      <button className="btn primary block" disabled={!ok} onClick={() => { submit(task.id, { photos, note: note.trim(), geo }); toast(t('Submitted! The poster has been notified.')); onClose(); }}>{t('Submit completion')}</button>
    </Sheet>
  );
}

const REASONS = ['Work not completed', 'Poor quality work', 'Doer did not show up', 'Poster not responding', 'Task scope changed', 'Other'];
function DisputeSheet({ open, onClose, task, onOpened }: { open: boolean; onClose: () => void; task: Task; onOpened: (id: string) => void }) {
  const t = useT();
  const openDispute = useStore((s) => s.openDispute);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('Report a problem')}</h2>
      <div className="card flat row small" style={{ background: 'var(--accent-soft)', border: 0 }}>
        <Lock size={18} /> <span>{t('Escrow of {amount} will be locked. Nobody can withdraw it until the dispute is resolved.', { amount: amt(task.budget, task.currency, t) })}</span>
      </div>
      <div className="col" style={{ gap: 8 }}>
        {REASONS.map((r) => (
          <button key={r} className={`option ${reason === r ? 'on' : ''}`} onClick={() => setReason(r)}><span className="radio" />{t(r)}</button>
        ))}
      </div>
      <div className="field"><label>{t('What happened?')}</label><textarea className="input" maxLength={1500} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t('Be specific. This is shared with the other party and Egeza Support.')} /></div>
      <button className="btn danger block" disabled={details.trim().length < 10} onClick={() => { const id = openDispute(task.id, reason, details.trim()); onClose(); if (id) onOpened(id); }}>{t('Open dispute')}</button>
    </Sheet>
  );
}

function ReviewSheet({ open, onClose, task }: { open: boolean; onClose: () => void; task: Task }) {
  const t = useT();
  const leave = useStore((s) => s.leaveReview);
  const meId = useStore((s) => s.meId);
  const other = useStore((s) => s.users.find((u) => u.id === (meId === task.posterId ? task.doerId : task.posterId)));
  const [stars, setStars] = useState(5);
  const [text, setText] = useState('');
  return (
    <Sheet open={open} onClose={onClose}>
      <h2>{t('How was {name}?', { name: other?.name.split(' ')[0] ?? '' })}</h2>
      <div className="row" style={{ justifyContent: 'center', gap: 10, padding: '6px 0' }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} aria-label={`${i}★`} onClick={() => setStars(i)} style={{ fontSize: 38, filter: i <= stars ? 'none' : 'grayscale(1) opacity(.35)' }}>⭐</button>
        ))}
      </div>
      <textarea className="input" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('Share a few words (optional)')} />
      <button className="btn primary block" onClick={() => { leave(task.id, stars, text.trim()); toast(t('Thanks for your review!')); onClose(); }}>{t('Submit review')}</button>
    </Sheet>
  );
}

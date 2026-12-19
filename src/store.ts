import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Params, Dispute, EvidenceCheck, Message, Notification, Offer, Proof, Review, Task, Transaction, User,
  Report, Sanction, PointsEntry, Partner, Coupon, Redemption, Charity, Ad, Trip, LiveShare, Place, Group, BoardItem,
  Ride, Meetup, Nomination, Award, Challenge, CommunityEvent,
} from './types';
import {
  MAX_AMOUNT, PAYMENT_IDS, AUTO_APPROVE_HOURS, HOUR, DAY, SERVICE_FEE, TIER1_HOURS, TIER2_HOURS, money, uid,
  POINTS, NOTIFY_KINDS, ITEM_KINDS, CATEGORIES_IDS, cancelFee, NO_SHOW_MINUTES, CANCEL_RESPONSE_HOURS, SUSPENSION_DAYS, faydaHash, amt, safeUrl, REPORT_REASONS, PLACE_EMOJI,
  URGENT_PER_WEEK, URGENT_HOURS, monthKey, inviteCodeFor,
} from './lib';
import { seed } from './seed';

export interface NewTask {
  title: string; description: string; category: string; location: string; remote: boolean;
  dueDate: number; budget: number; paymentMethod: string; requiresPhoto: boolean;
  currency?: 'ETB' | 'PTS' | 'FREE'; tripId?: string; tripKind?: 'pickup' | 'dropoff'; groupId?: string; urgent?: boolean;
}
type R = { error?: string };

interface State {
  meId: string | null;
  clockOffset: number; // demo "time travel"
  users: User[];
  tasks: Task[];
  offers: Offer[];
  messages: Message[];
  notifications: Notification[];
  transactions: Transaction[];
  disputes: Dispute[];
  reviews: Review[];
  partners: Partner[];
  coupons: Coupon[];
  charities: Charity[];
  ads: Ad[];
  trips: Trip[];
  reports: Report[];
  sanctions: Sanction[];
  pointsLog: PointsEntry[];
  redemptions: Redemption[];
  shares: LiveShare[];
  groups: Group[];
  items: BoardItem[];
  rides: Ride[];
  meetups: Meetup[];
  nominations: Nomination[];
  awards: Award[];
  challenges: Challenge[];
  events: CommunityEvent[];
}

interface Actions {
  now: () => number;
  login: (id: string) => void;
  logout: () => void;
  register: (name: string, location: string, skills: string[], invite?: string) => void;
  updateProfile: (patch: Partial<Pick<User, 'name' | 'bio' | 'location' | 'skills'>>) => void;
  postTask: (t: NewTask) => string | { error: string };
  cancelTask: (taskId: string) => void;
  makeOffer: (taskId: string, amount: number, message: string) => void;
  withdrawOffer: (offerId: string) => void;
  acceptOffer: (offerId: string) => { error?: string; params?: Params };
  sendMessage: (threadId: string, text: string, image?: string) => void;
  submitCompletion: (taskId: string, proof: Omit<Proof, 'submittedAt'>) => void;
  approveCompletion: (taskId: string) => void;
  openDispute: (taskId: string, reason: string, details: string) => string;
  acceptAutoSuggestion: (disputeId: string) => void;
  rejectAutoSuggestion: (disputeId: string) => void;
  toggleChecklist: (disputeId: string, item: string) => void;
  proposeSettlement: (disputeId: string, doerPercent: number) => void;
  acceptSettlement: (disputeId: string) => void;
  escalate: (disputeId: string) => void;
  supportDecide: (disputeId: string, doerPercent: number, note: string) => void;
  leaveReview: (taskId: string, stars: number, text: string) => void;
  topUp: (amount: number, method: string) => void;
  withdraw: (amount: number, method: string) => { error?: string };
  markNotificationsRead: () => void;
  // v2: safety
  verifyFayda: (fan: string) => R;
  block: (userId: string) => void;
  unblock: (userId: string) => void;
  report: (targetId: string, reason: string, details: string, taskId?: string) => R;
  appeal: (sanctionId: string, text: string) => R;
  setPrivacy: (patch: Partial<User['privacy']>) => void;
  addPlace: (label: string, area: string, emoji: string) => R;
  removePlace: (id: string) => void;
  startShare: (taskId: string, name: string, phone: string) => string | { error: string };
  stopShare: (id: string) => void;
  // v2: cancellations
  startWork: (taskId: string, geo?: Task['startGeo']) => void;
  posterCancel: (taskId: string) => R;
  respondCancel: (taskId: string, waive: boolean) => void;
  doerCancel: (taskId: string) => R;
  reportNoShow: (taskId: string) => R;
  // v2: trips
  createTrip: (destination: string, area: string, leavingAt: number, note: string) => string | { error: string };
  closeTrip: (tripId: string) => void;
  acceptTripRequest: (taskId: string) => R;
  // v2: points
  redeem: (couponId: string) => { error?: string; code?: string };
  donate: (charityId: string, points: number) => R;
  // v2: admin
  resolveReport: (reportId: string, action: 'sanction' | 'dismiss') => void;
  sanctionUser: (userId: string, reason: string) => void;
  decideAppeal: (sanctionId: string, overturn: boolean, note: string) => void;
  savePartner: (p: Partner) => R;
  saveCoupon: (c: Coupon) => R;
  saveCharity: (c: Charity) => R;
  saveAd: (a: Ad) => R;
  adEvent: (id: string, kind: 'impression' | 'click') => void;
  // v3: community
  joinGroup: (groupId: string, unit: string) => R;
  leaveGroup: (groupId: string) => void;
  decideMember: (groupId: string, userId: string, approve: boolean) => void;
  saveGroup: (g: { id?: string; name: string; kind: Group['kind']; area: string; about: string }) => R;
  postItem: (i: { kind: BoardItem['kind']; title: string; description: string; category: string; area: string; photo?: string; groupId?: string }) => string | { error: string };
  requestItem: (itemId: string, message: string) => R;
  reserveItem: (itemId: string, userId: string) => R;
  completeItem: (itemId: string) => R;
  removeItem: (itemId: string) => void;
  sos: (taskId?: string) => void;
  setNotify: (patch: Partial<NonNullable<User['notify']>>) => void;
  adjustPoints: (userId: string, amount: number, reason: string) => R;
  // v4
  offerRide: (r: { from: string; to: string; departAt: number; seats: number; price: number; currency: Ride['currency']; repeat: number[]; note: string; groupId?: string }) => string | { error: string };
  bookRide: (rideId: string, seats: number, method: string) => R;
  decideBooking: (rideId: string, bookingId: string, accept: boolean) => R;
  cancelBooking: (rideId: string, bookingId: string) => R;
  cancelRide: (rideId: string) => R;
  completeRide: (rideId: string) => R;
  hostMeetup: (m: { activity: Meetup['activity']; title: string; place: string; at: number; spots: number; note: string; groupId?: string }) => string | { error: string };
  joinMeetup: (id: string) => R;
  decideJoin: (id: string, userId: string, approve: boolean) => R;
  leaveMeetup: (id: string) => void;
  cancelMeetup: (id: string) => void;
  applyCareCheck: (refs: { name: string; phone: string }[], clearance: string) => R;
  decideCareCheck: (userId: string, approve: boolean) => void;
  nominate: (toId: string, reason: string) => R;
  pickAward: (month: string, userId: string, citation: string) => R;
  saveChallenge: (c: Partial<Challenge> & { title: string }) => R;
  joinChallenge: (id: string) => R;
  claimChallenge: (id: string) => R;
  createEvent: (e: { kind: CommunityEvent['kind']; title: string; about: string; place: string; at: number; capacity: number; groupId?: string }) => string | { error: string };
  rsvpEvent: (id: string, going: boolean) => R;
  markAttendance: (id: string, userId: string, attended: boolean) => void;
  closeEvent: (id: string) => R;
  cancelEvent: (id: string) => void;
  tick: () => void; // runs timers: auto-approval, dispute escalation
  fastForward: (hours: number) => void;
  resetDemo: () => void;
}

export type Store = State & Actions;

const initial = (): State => ({ meId: null, clockOffset: 0, ...seed(Date.now()) });

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      const now = () => Date.now() + get().clockOffset;
      const notify = (userId: string, text: string, link: string, kind: Notification['kind'], params?: Params): Notification => ({
        id: uid('n'), userId, text, params, link, kind, createdAt: now(), read: false,
      });
      const sys = (threadId: string, text: string, params?: Params): Message => ({
        id: uid('m'), threadId, senderId: 'system', text, params, createdAt: now(),
      });
      const tx = (userId: string, type: Transaction['type'], amount: number, label: string, taskId?: string, params?: Params): Transaction => ({
        id: uid('t'), userId, type, amount, label, params, taskId, createdAt: now(),
      });
      // ── Guards: every action re-checks who is acting and what state the task is in.
      // (In production these checks must live on the server; the client copy is defence in depth.)
      const meUser = () => get().users.find((u) => u.id === get().meId) ?? null;
      const okAmount = (n: number) => Number.isFinite(n) && n > 0 && n <= MAX_AMOUNT;
      const r2 = (n: number) => Math.round(n * 100) / 100;
      const clip = (v: string, n: number) => String(v ?? '').slice(0, n);
      const supportIds = () => get().users.filter((u) => u.role === 'support').map((u) => u.id);

      const isAdmin = () => meUser()?.role === 'admin';
      const adminIds = () => get().users.filter((u) => u.role === 'admin').map((u) => u.id);
      /** Can this user take part (post, offer, chat)? Returns an error template or null. */
      const blockReason = (u: User | null): string | null => {
        if (!u) return 'Not allowed';
        if (u.role === 'member' && !u.verified.id) return 'Verify your Fayda ID first.';
        const st = standing(get().sanctions, u.id, now());
        if (st.level === 'banned') return 'Your account is banned.';
        if (st.level === 'suspended') return 'Your account is suspended.';
        return null;
      };
      const blockedBetween = (a?: string, b?: string) => {
        if (!a || !b) return false;
        const ua = get().users.find((u) => u.id === a), ub = get().users.find((u) => u.id === b);
        return !!(ua?.blocked.includes(b) || ub?.blocked.includes(a));
      };
      const inGroup = (groupId: string | undefined, userId?: string | null) => !groupId || !!get().groups.find((g) => g.id === groupId)?.members.some((m) => m.userId === userId && m.status === 'verified');
      const pe = (userId: string, amount: number, label: string, params?: Params, taskId?: string): PointsEntry => ({ id: uid('pe'), userId, amount, label, params, taskId, createdAt: now() });

      /** Next step on the warning → suspension → ban ladder. */
      const sanctionPatch = (s: State, userId: string, reason: string, by: string, params?: Params) => {
        const mine = s.sanctions.filter((x) => x.userId === userId && x.active);
        if (mine.some((x) => x.level === 'ban')) return {};
        const level: Sanction['level'] = mine.some((x) => x.level === 'suspension') ? 'ban' : mine.some((x) => x.level === 'warning') ? 'suspension' : 'warning';
        const sc: Sanction = { id: uid('sa'), userId, level, reason, params, createdAt: now(), by, active: true, appeal: null, until: level === 'suspension' ? now() + SUSPENSION_DAYS * DAY : undefined };
        const text = level === 'warning' ? '⚠️ You received a warning: {reason}. You can appeal from Safety & privacy.'
          : level === 'suspension' ? '⛔ Your account is suspended for {days} days: {reason}. You can appeal.'
          : '⛔ Your account has been permanently banned: {reason}. You can appeal.';
        return { sanctions: [sc, ...s.sanctions], notifications: [notify(userId, text, '/safety', 'safety', { reason, days: SUSPENSION_DAYS }), ...s.notifications] };
      };

      /** Points for a fully completed, paid task, with anti-collusion checks. */
      const taskPoints = (s: State, task: Task) => {
        const log: PointsEntry[] = [];
        const delta: Record<string, number> = {};
        if ((task.currency ?? 'ETB') !== 'ETB' || !task.doerId || task.pointsAwarded) return { log, delta, awarded: false };
        const t = now();
        const why = (): string | null => {
          if (task.budget < POINTS.minTaskEtb) return 'task under {min}';
          const both = [task.posterId, task.doerId].map((id) => s.users.find((u) => u.id === id));
          if (both.some((u) => !u?.verified.id)) return 'both people must be Fayda-verified';
          const pair = s.tasks.filter((x) => x.pointsAwarded && x.completedAt && t - x.completedAt < 30 * DAY &&
            ((x.posterId === task.posterId && x.doerId === task.doerId) || (x.posterId === task.doerId && x.doerId === task.posterId))).length;
          if (pair >= POINTS.pairLimit) return 'limit of {n} rewarded tasks with the same person per 30 days';
          return null;
        };
        const w = why();
        if (w) {
          log.push(pe(task.doerId, 0, 'No points for “{title}”: ' + w, { title: task.title, min: money(POINTS.minTaskEtb), n: POINTS.pairLimit }, task.id));
          return { log, delta, awarded: false };
        }
        for (const [uidd, n, label] of [[task.doerId, POINTS.doerComplete, 'Completed “{title}”'], [task.posterId, POINTS.posterComplete, 'Your task “{title}” was completed']] as const) {
          const got = capLeft(s, uidd, t);
          const give = Math.min(n, got);
          log.push(give > 0 ? pe(uidd, give, label, { title: task.title }, task.id) : pe(uidd, 0, 'Daily points limit reached ({cap})', { cap: POINTS.dailyCap }, task.id));
          if (give > 0) delta[uidd] = (delta[uidd] ?? 0) + give;
        }
        return { log, delta, awarded: true };
      };
      const capLeft = (s: State, userId: string, t: number) =>
        Math.max(0, POINTS.dailyCap - s.pointsLog.filter((x) => x.userId === userId && x.amount > 0 && t - x.createdAt < DAY && !x.label.startsWith('Points payment') && !x.label.startsWith('Points refund') && !x.label.startsWith('Cancellation fee')).reduce((a, x) => a + x.amount, 0));


      /** Return a ride booking's money or points to the rider. */
      const refundBooking = (rd: Ride, b: Ride['bookings'][number], status: 'declined' | 'cancelled', text: string, notifyId?: string): R => {
        set((s) => ({
          rides: s.rides.map((x) => (x.id === rd.id ? { ...x, bookings: x.bookings.map((y) => (y.id === b.id ? { ...y, status } : y)) } : x)),
          users: b.paid > 0 ? s.users.map((u) => (u.id === b.userId ? (rd.currency === 'PTS' ? { ...u, points: u.points + b.paid } : { ...u, wallet: r2(u.wallet + b.paid) }) : u)) : s.users,
          pointsLog: rd.currency === 'PTS' && b.paid > 0 ? [pe(b.userId, b.paid, 'Points refund: {title}', { title: `${rd.from} → ${rd.to}` }), ...s.pointsLog] : s.pointsLog,
          transactions: rd.currency === 'ETB' && b.paid > 0 ? [tx(b.userId, 'escrow_refund', b.paid, 'Ride refund: {to}', undefined, { to: rd.to }), ...s.transactions] : s.transactions,
          notifications: [
            ...(text ? [notify(b.userId, text, `/rides/${rd.id}`, 'escrow', { to: rd.to })] : []),
            ...(notifyId ? [notify(notifyId, '{name} cancelled their seat to {to}.', `/rides/${rd.id}`, 'task', { name: s.users.find((u) => u.id === b.userId)?.name ?? '', to: rd.to })] : []),
            ...s.notifications],
        }));
        return {};
      };
      /**
       * Move escrow: `doerGross` goes to the doer (minus commission when `commission`), the rest back to the poster.
       * Works for ETB (wallet) and points tasks. Refuses to pay out twice.
       */
      const distribute = (s: State, task0: Task, doerGross: number, o: { commission: boolean; status: Task['status']; escrow: Task['escrow']; reason: string; rp?: Params; doerLabel?: string }) => {
        const task = s.tasks.find((x) => x.id === task0.id);
        if (!task || (task.escrow !== 'held' && task.escrow !== 'locked')) return {};
        const pts = task.currency === 'PTS';
        const cur = task.currency ?? 'ETB';
        doerGross = Math.max(0, Math.min(task.budget, pts ? Math.round(doerGross) : r2(doerGross)));
        const fee = o.commission && !pts ? r2(doerGross * SERVICE_FEE) : 0;
        const doerNet = r2(doerGross - fee);
        const refund = pts ? task.budget - doerGross : r2(task.budget - doerGross);
        const field = pts ? 'points' : 'wallet';
        const reward = o.status === 'completed' && doerGross === task.budget ? taskPoints(s, task) : { log: [], delta: {} as Record<string, number>, awarded: false };
        const users = s.users.map((u) => {
          let x = u;
          if (u.id === task.doerId && doerNet) x = { ...x, [field]: x[field] + doerNet };
          if (u.id === task.posterId && refund) x = { ...x, [field]: x[field] + refund };
          if (reward.delta[u.id]) x = { ...x, points: x.points + reward.delta[u.id] };
          return x;
        });
        const txs: Transaction[] = [];
        const plog: PointsEntry[] = [...reward.log];
        const notes: Notification[] = [];
        const link = `/task/${task.id}`;
        const show = (n: number) => amt(n, cur);
        if (doerGross > 0 && task.doerId) {
          if (pts) plog.push(pe(task.doerId, doerGross, o.doerLabel ?? 'Points payment: {title}', { title: task.title }, task.id));
          else {
            txs.push(tx(task.doerId, 'payout', doerGross, o.doerLabel ?? 'Payout: {title}', task.id, { title: task.title }));
            if (fee) txs.push(tx(task.doerId, 'fee', -fee, 'Egeza service fee ({pct}%)', task.id, { pct: SERVICE_FEE * 100 }));
          }
          notes.push(notify(task.doerId, '{amount} was released to you for “{title}”.', link, 'escrow', { amount: show(doerNet), title: task.title }));
        }
        if (refund > 0) {
          if (pts) plog.push(pe(task.posterId, refund, 'Points refund: {title}', { title: task.title }, task.id));
          else txs.push(tx(task.posterId, 'escrow_refund', refund, 'Escrow refund: {title}', task.id, { title: task.title }));
          notes.push(notify(task.posterId, '{amount} was refunded to you for “{title}”.', link, 'escrow', { amount: show(refund), title: task.title }));
        }
        if (o.status === 'completed' && task.doerId) {
          notes.push(notify(task.posterId, 'Rate {name} for “{title}”. Reviews keep Egeza safe.', link, 'review', { name: s.users.find((u) => u.id === task.doerId)?.name ?? '', title: task.title }));
          notes.push(notify(task.doerId, 'Rate {name} for “{title}”. Reviews keep Egeza safe.', link, 'review', { name: s.users.find((u) => u.id === task.posterId)?.name ?? '', title: task.title }));
        }
        return {
          users,
          tasks: s.tasks.map((t) => (t.id === task.id ? { ...t, escrow: o.escrow, status: o.status, completedAt: now(), cancelRequest: null, pointsAwarded: t.pointsAwarded || reward.awarded } : t)),
          transactions: [...txs, ...s.transactions],
          pointsLog: [...plog, ...s.pointsLog],
          notifications: [...notes, ...s.notifications],
          messages: [...s.messages, sys(`task:${task.id}`, o.reason, o.rp)],
          shares: s.shares.map((x) => (x.taskId === task.id ? { ...x, active: false } : x)),
        };
      };
      /** Settle by percentage (approval, disputes). */
      /** Free favors have no escrow: just complete or cancel, with favor points for the helper. */
      const finishFree = (s: State, task: Task, done: boolean, reason: string, rp?: Params) => {
        if (task.status === 'completed' || task.status === 'cancelled') return {};
        const log: PointsEntry[] = [];
        let users = s.users;
        let awarded = false;
        const notes: Notification[] = [];
        if (done && task.doerId) {
          const t = now();
          const both = [task.posterId, task.doerId].map((id) => s.users.find((u) => u.id === id));
          const pair = s.tasks.filter((x) => x.pointsAwarded && x.completedAt && t - x.completedAt < 30 * DAY &&
            ((x.posterId === task.posterId && x.doerId === task.doerId) || (x.posterId === task.doerId && x.doerId === task.posterId))).length;
          if (both.some((u) => !u?.verified.id)) log.push(pe(task.doerId, 0, 'No points for “{title}”: both people must be Fayda-verified', { title: task.title }, task.id));
          else if (pair >= POINTS.pairLimit) log.push(pe(task.doerId, 0, 'No points for “{title}”: limit of {n} rewarded tasks with the same person per 30 days', { title: task.title, n: POINTS.pairLimit }, task.id));
          else {
            const give = Math.min(POINTS.favorDone, capLeft(s, task.doerId, t));
            log.push(give ? pe(task.doerId, give, 'Free favor: “{title}”', { title: task.title }, task.id) : pe(task.doerId, 0, 'Daily points limit reached ({cap})', { cap: POINTS.dailyCap }, task.id));
            if (give) users = users.map((u) => (u.id === task.doerId ? { ...u, points: u.points + give } : u));
            awarded = true;
          }
          for (const [a, b] of [[task.posterId, task.doerId], [task.doerId, task.posterId]]) notes.push(notify(a, 'Rate {name} for “{title}”. Reviews keep Egeza safe.', `/task/${task.id}`, 'review', { name: s.users.find((u) => u.id === b)?.name ?? '', title: task.title }));
        }
        return {
          users,
          tasks: s.tasks.map((x) => (x.id === task.id ? { ...x, status: done ? 'completed' as const : 'cancelled' as const, completedAt: now(), cancelRequest: null, pointsAwarded: x.pointsAwarded || awarded } : x)),
          pointsLog: [...log, ...s.pointsLog],
          notifications: [...notes, ...s.notifications],
          messages: [...s.messages, sys(`task:${task.id}`, reason, rp)],
          shares: s.shares.map((x) => (x.taskId === task.id ? { ...x, active: false } : x)),
        };
      };
      const settle = (s: State, task0: Task, doerPercent: number, reason: string, rp?: Params) => {
        const task = s.tasks.find((x) => x.id === task0.id) ?? task0;
        if (task.currency === 'FREE') return finishFree(s, task, doerPercent > 0 && !!task.doerId, doerPercent > 0 ? 'Favor completed. Thank you for helping a neighbour! 💛' : 'Favor cancelled.');
        doerPercent = Math.max(0, Math.min(100, Math.round(doerPercent)));
        const gross = task.currency === 'PTS' ? Math.round((task.budget * doerPercent) / 100) : Math.round(task.budget * doerPercent) / 100;
        const escrow: Task['escrow'] = doerPercent === 100 ? 'released' : doerPercent === 0 ? 'refunded' : 'split';
        const status: Task['status'] = doerPercent === 0 && !task.doerId ? 'cancelled' : 'completed';
        return distribute(s, task, gross, { commission: true, status, escrow, reason, rp });
      };

      /** Doer cancelled or did not show: full amount stays safe for the poster, task reopens, doer gets a rating penalty. */
      const reopen = (s: State, task: Task, noShow: boolean) => {
        const doerId = task.doerId!;
        const penalty: Review = { id: uid('r'), taskId: task.id, fromId: 'system', toId: doerId, stars: 1, kind: 'penalty', createdAt: now(),
          text: noShow ? 'Rating penalty: did not show up for “{title}”' : 'Rating penalty: cancelled “{title}” after being accepted', params: { title: task.title } };
        const recent = s.reviews.filter((r) => r.kind === 'penalty' && r.toId === doerId && now() - r.createdAt < 30 * DAY).length + 1;
        const warnedRecently = s.sanctions.some((x) => x.userId === doerId && x.active && x.reason === 'Repeated cancellations' && now() - x.createdAt < 30 * DAY);
        const base: Partial<State> = {
          tasks: s.tasks.map((t) => (t.id === task.id ? { ...t, status: 'open', doerId: undefined, acceptedAt: undefined, startedAt: undefined, startGeo: null, cancelRequest: null } : t)),
          offers: s.offers.map((o) => (o.taskId !== task.id ? o : o.doerId === doerId ? { ...o, status: 'withdrawn' } : o.status === 'declined' ? { ...o, status: 'pending' } : o)),
          reviews: [...s.reviews, penalty],
          shares: s.shares.map((x) => (x.taskId === task.id ? { ...x, active: false } : x)),
          messages: [...s.messages, sys(`task:${task.id}`, noShow ? 'The doer did not show up within {m} minutes. The task is open again and your full payment is safe.' : 'The doer cancelled. The task is open again and your full payment is safe.', { m: NO_SHOW_MINUTES })],
          notifications: [
            notify(task.posterId, noShow ? 'No-show recorded on “{title}”. Your full {amount} is safe: pick another doer or cancel for a full refund.' : '{name} cancelled “{title}”. Your full {amount} is safe: pick another doer or cancel for a full refund.', `/task/${task.id}`, 'task', { title: task.title, amount: amt(task.budget, task.currency), name: s.users.find((u) => u.id === doerId)?.name ?? '' }),
            notify(doerId, 'A rating penalty was added for “{title}”. Repeated cancellations lead to warnings.', `/task/${task.id}`, 'safety', { title: task.title }),
            ...s.notifications,
          ],
        };
        if (recent >= 2 && !warnedRecently) {
          const mine = s.sanctions.filter((x) => x.userId === doerId && x.active);
          if (!mine.some((x) => x.level !== 'warning')) {
            const sc: Sanction = { id: uid('sa'), userId: doerId, level: 'warning', reason: 'Repeated cancellations', createdAt: now(), by: 'auto', active: true, appeal: null };
            base.sanctions = [sc, ...s.sanctions];
            base.notifications = [notify(doerId, '⚠️ You received a warning: {reason}. You can appeal from Safety & privacy.', '/safety', 'safety', { reason: 'Repeated cancellations' }), ...base.notifications!];
          }
        }
        return base;
      };

      const runTier1 = (task: Task, openedBy: string): { checks: EvidenceCheck[]; suggestion: Dispute['autoSuggestion'] } => {
        const p = task.proof;
        const checks: EvidenceCheck[] = [
          {
            label: 'Completion evidence uploaded',
            passed: !!p && (p.photos.length > 0 || !task.requiresPhoto),
            detail: p ? (p.note ? '{n} photo(s), with notes' : '{n} photo(s), no notes') : 'No completion was submitted',
            dp: { n: p?.photos.length ?? 0 },
          },
          {
            label: 'Submitted before the due date',
            passed: !!p && p.submittedAt <= task.dueDate + 24 * HOUR,
            detail: p ? 'Submitted {date}' : 'No timestamp',
            dp: { date: p ? new Date(p.submittedAt).toLocaleString() : '' },
          },
          {
            label: 'On-site location check-in',
            passed: task.remote || !!p?.geo,
            detail: task.remote ? 'Remote task, not required' : p?.geo ? 'GPS captured (±{m} m)' : 'No GPS check-in recorded',
            dp: { m: Math.round(p?.geo?.accuracy ?? 0) },
          },
        ];
        const passed = checks.filter((c) => c.passed).length;
        let suggestion: Dispute['autoSuggestion'] = null;
        if (!p) suggestion = { doerPercent: 0, summary: 'No completion evidence exists. Full refund to the poster is suggested.' };
        else if (passed === 3) suggestion = { doerPercent: 100, summary: 'All evidence checks passed. Releasing escrow to the doer is suggested.' };
        else if (passed === 2) suggestion = { doerPercent: 50, summary: 'Evidence is partial. A 50/50 split is suggested.' };
        void openedBy;
        return { checks, suggestion };
      };

      return {
        ...initial(),
        now,

        login: (id) => set({ meId: id }),
        logout: () => set({ meId: null }),
        register: (name, location, skills, invite) => {
          name = clip(name, 60).trim(); location = clip(location, 120).trim();
          if (name.length < 2) return;
          const code = clip(invite ?? '', 20).trim().toUpperCase();
          const inviter = code ? get().users.find((x) => x.role === 'member' && (x.inviteCode ?? inviteCodeFor(x.id)) === code) : undefined;
          const newId = uid('u');
          const u: User = {
            invitedBy: inviter?.id, inviteCode: inviteCodeFor(newId),
            id: newId, name, location, skills, bio: '', role: 'member', avatarColor: ['#00BCD4', '#FFC107', '#7C4DFF', '#FF7043', '#26A69A'][Math.floor(Math.random() * 5)],
            verified: { phone: true, id: false }, joinedAt: now(), wallet: 0,
            points: 0, fayda: null, blocked: [], places: [], privacy: { savePlaces: false, shareLocation: false }, trustedContact: null, notify: { push: false, sms: true, kinds: NOTIFY_KINDS },
          };
          set((s) => ({ users: [...s.users, u], meId: u.id }));
        },
        updateProfile: (patch) => set((s) => ({ users: s.users.map((u) => (u.id === s.meId ? { ...u, name: clip(patch.name ?? u.name, 60).trim() || u.name, bio: clip(patch.bio ?? u.bio, 500), location: clip(patch.location ?? u.location, 120), skills: (patch.skills ?? u.skills).slice(0, 15).map((k) => clip(k, 40)) } : u)) })),

        postTask: (t) => {
          const me = meUser();
          if (!me || me.role !== 'member') return { error: 'Not allowed' };
          const br = blockReason(me);
          if (br) return { error: br };
          const pts = t.currency === 'PTS';
          const free = t.currency === 'FREE';
          if (t.groupId && !inGroup(t.groupId, me.id)) return { error: 'Join this group first.' };
          if (!CATEGORIES_IDS.includes(t.category)) t = { ...t, category: 'other' };
          if (t.urgent) {
            if (t.tripId) return { error: 'Not allowed' };
            if (t.dueDate - now() > URGENT_HOURS * HOUR) return { error: 'Urgent requests must be needed within {h} hours.' };
            if (get().tasks.filter((x) => x.posterId === me.id && x.urgent && now() - x.createdAt < 7 * DAY).length >= URGENT_PER_WEEK) return { error: 'You can post up to {n} urgent requests a week.' };
          }
          t = { ...t, currency: free ? 'FREE' : pts ? 'PTS' : 'ETB', paymentMethod: free ? 'none' : pts ? 'points' : t.paymentMethod, budget: free ? 0 : pts ? Math.round(t.budget) : r2(t.budget), title: clip(t.title, 80).trim(), description: clip(t.description, 2000), location: clip(t.location, 120) };
          if ((!free && !okAmount(t.budget)) || t.title.length < 3 || !Number.isFinite(t.dueDate)) return { error: 'Please check the task details.' };
          if (free && t.tripId) return { error: 'Not allowed' };
          if (!pts && !free && !PAYMENT_IDS.includes(t.paymentMethod)) return { error: 'Choose Chapa, CBE Birr or telebirr.' };
          if (pts && t.budget > me.points) return { error: 'Not enough points.' };
          let trip: Trip | undefined;
          if (t.tripId) {
            trip = get().trips.find((x) => x.id === t.tripId);
            if (!trip || trip.status !== 'open' || trip.userId === me.id || blockedBetween(me.id, trip.userId)) return { error: 'Not allowed' };
          }
          const task: Task = {
            ...t, id: uid('task'), posterId: me.id, status: 'open', escrow: free ? 'none' : 'held', createdAt: now(), reviewedBy: [],
            tripKind: trip && (t.tripKind === 'pickup' || t.tripKind === 'dropoff') ? t.tripKind : undefined,
          };
          const show = amt(t.budget, task.currency);
          task.urgent = !!t.urgent;
          const area = task.location.split(/[,→]/)[0].trim().toLowerCase();
          const urgentNotes = task.urgent ? get().users.filter((u) => u.role === 'member' && u.id !== me.id && !blockedBetween(u.id, me.id) && inGroup(task.groupId, u.id) && (u.location.toLowerCase().includes(area) || u.places.some((p) => p.area.toLowerCase().includes(area)))).slice(0, 30)
            .map((u) => notify(u.id, '🚨 Urgent near you: “{title}” in {area}', `/task/${task.id}`, 'task', { title: task.title, area: task.location.split(',')[0] })) : [];
          if (free) {
            set((s) => ({ tasks: [task, ...s.tasks], notifications: [...urgentNotes, ...s.notifications], messages: [...s.messages, sys(`task:${task.id}`, 'Free favor posted. Neighbours who help earn Egeza points.')] }));
            return task.id;
          }
          set((s) => ({
            tasks: [task, ...s.tasks],
            users: pts ? s.users.map((u) => (u.id === me.id ? { ...u, points: u.points - t.budget } : u)) : s.users,
            pointsLog: pts ? [pe(me.id, -t.budget, 'Points held in escrow: {title}', { title: t.title }, task.id), ...s.pointsLog] : s.pointsLog,
            transactions: pts ? s.transactions : [tx(me.id, 'escrow_hold', -t.budget, 'Escrow funded via {method}: {title}', task.id, { method: t.paymentMethod, title: t.title }), ...s.transactions],
            notifications: [
              ...urgentNotes,
              ...(trip ? [notify(trip.userId, '{name} asked you to bring something on your trip to {place}: “{title}”.', `/trips/${trip.id}`, 'task', { name: me.name, place: trip.destination, title: t.title })] : []),
              notify(me.id, '{amount} is now held safely in escrow for “{title}”.', `/task/${task.id}`, 'escrow', { amount: show, title: t.title }), ...s.notifications],
            messages: [...s.messages, sys(`task:${task.id}`, 'Task posted. {amount} held in escrow.', { amount: show })],
          }));
          return task.id;
        },

        cancelTask: (taskId) => {
          const s = get();
          const task = s.tasks.find((t) => t.id === taskId);
          if (!task || task.status !== 'open' || task.posterId !== s.meId) return;
          set((s) => {
            const r = settle(s, task, 0, 'Task cancelled. Escrow refunded to the poster.');
            return { ...r, offers: s.offers.map((o) => (o.taskId === taskId && o.status === 'pending' ? { ...o, status: 'declined' } : o)) };
          });
        },

        makeOffer: (taskId, amount, message) => {
          const s = get();
          const task = s.tasks.find((t) => t.id === taskId);
          const me = meUser();
          amount = r2(amount);
          if (task?.currency === 'FREE') amount = 0;
          if (!task || !me || me.role !== 'member' || task.status !== 'open' || task.posterId === me.id || (task.currency !== 'FREE' && !okAmount(amount)) || task.tripId) return;
          if (!inGroup(task.groupId, me.id)) return;
          if (task.category === 'care' && me.careCheck?.status !== 'verified') return;
          if (blockReason(me) || blockedBetween(me.id, task.posterId)) return;
          if (task.currency === 'PTS') amount = Math.round(amount);
          const offer: Offer = { id: uid('o'), taskId, doerId: me.id, amount, message: clip(message, 600), createdAt: now(), status: 'pending' };
          set((s) => ({
            offers: [...s.offers.filter((o) => !(o.taskId === taskId && o.doerId === me.id && o.status === 'pending')), offer],
            notifications: [notify(task.posterId, task.currency === 'FREE' ? '{name} offered to help with “{title}”.' : '{name} offered {amount} on “{title}”.', `/task/${taskId}`, 'offer', { name: me.name, amount: amt(amount, task.currency), title: task.title }), ...s.notifications],
          }));
        },
        withdrawOffer: (offerId) => set((s) => ({ offers: s.offers.map((o) => (o.id === offerId && o.doerId === s.meId && o.status === 'pending' ? { ...o, status: 'withdrawn' } : o)) })),

        acceptOffer: (offerId) => {
          const s = get();
          const offer = s.offers.find((o) => o.id === offerId);
          const task = offer && s.tasks.find((t) => t.id === offer.taskId);
          if (!offer || !task || offer.status !== 'pending' || task.status !== 'open' || task.posterId !== s.meId) return { error: 'Not allowed' };
          const poster = s.users.find((u) => u.id === task.posterId)!;
          const br = blockReason(poster);
          if (br) return { error: br };
          if (blockedBetween(poster.id, offer.doerId)) return { error: 'You can’t work with someone you blocked.' };
          const diff = offer.amount - task.budget;
          const doer = s.users.find((u) => u.id === offer.doerId)!;
          if (task.currency === 'PTS' && diff > poster.points) return { error: 'Not enough points.' };
          set((s) => {
            const txs: Transaction[] = [];
            let users = s.users;
            let pointsLog = s.pointsLog;
            if (task.currency === 'PTS') {
              if (diff) {
                users = users.map((u) => (u.id === poster.id ? { ...u, points: u.points - diff } : u));
                pointsLog = [pe(poster.id, -diff, diff > 0 ? 'Points held in escrow: {title}' : 'Points refund: {title}', { title: task.title }, task.id), ...pointsLog];
              }
            } else if (diff > 0) {
              txs.push(tx(poster.id, 'escrow_topup', -diff, 'Escrow top-up: {title}', task.id, { title: task.title }));
            } else if (diff < 0) {
              txs.push(tx(poster.id, 'escrow_refund', -diff, 'Escrow adjusted to accepted offer: {title}', task.id, { title: task.title }));
              users = users.map((u) => (u.id === poster.id ? { ...u, wallet: u.wallet - diff } : u));
            }
            return {
              users, pointsLog,
              tasks: s.tasks.map((t) => (t.id === task.id ? { ...t, doerId: doer.id, budget: offer.amount, status: 'in_progress', acceptedAt: now() } : t)),
              offers: s.offers.map((o) => (o.taskId === task.id && o.status === 'pending' ? { ...o, status: o.id === offerId ? 'accepted' : 'declined' } : o)),
              transactions: [...txs, ...s.transactions],
              notifications: [notify(doer.id, '🎉 {name} accepted your offer on “{title}”. It\'s in progress!', `/task/${task.id}`, 'task', { name: poster.name, title: task.title }), ...s.notifications],
              messages: [...s.messages, sys(`task:${task.id}`, '{poster} accepted {doer}\'s offer of {amount}. Task is now in progress.', { poster: poster.name, doer: doer.name, amount: amt(offer.amount, task.currency) })],
            };
          });
          return {};
        },

        sendMessage: (threadId, text, image) => {
          const s = get();
          const me = meUser();
          if (!me) return;
          text = clip(text, 1000).trim();
          if (image && (!image.startsWith('data:image/') || image.length > 2_000_000)) image = undefined;
          if (!text && !image) return;
          const msg: Message = { id: uid('m'), threadId, senderId: me.id, text, image, createdAt: now() };
          const [kind, id] = threadId.split(':');
          let recipients: string[] = [];
          let link = '';
          if (kind === 'task') {
            const t = s.tasks.find((t) => t.id === id);
            if (!t || !t.doerId || (t.posterId !== me.id && t.doerId !== me.id) || t.status === 'cancelled') return;
            if (blockReason(me) || blockedBetween(t.posterId, t.doerId)) return;
            recipients = [t.posterId, t.doerId].filter((x): x is string => !!x && x !== me.id);
            link = `/chat/${id}`;
          } else if (kind === 'ride') {
            const rd = s.rides.find((x) => x.id === id);
            const riders = rd ? rd.bookings.filter((b) => b.status === 'confirmed' || b.status === 'completed').map((b) => b.userId) : [];
            if (!rd || (me.id !== rd.driverId && !riders.includes(me.id)) || blockReason(me)) return;
            recipients = [rd.driverId, ...riders].filter((x) => x !== me.id && !blockedBetween(me.id, x));
            link = `/rides/${id}`;
          } else if (kind === 'meet') {
            const m = s.meetups.find((x) => x.id === id);
            const ok = m ? m.joiners.filter((j) => j.status === 'approved').map((j) => j.userId) : [];
            if (!m || (me.id !== m.hostId && !ok.includes(me.id)) || blockReason(me)) return;
            recipients = [m.hostId, ...ok].filter((x) => x !== me.id && !blockedBetween(me.id, x));
            link = `/buddies/${id}`;
          } else if (kind === 'item') {
            const it = s.items.find((x) => x.id === id);
            if (!it || !it.reservedFor || (me.id !== it.userId && me.id !== it.reservedFor) || blockedBetween(it.userId, it.reservedFor)) return;
            recipients = [it.userId, it.reservedFor].filter((x) => x !== me.id);
            link = `/board/${id}`;
          } else {
            const d = s.disputes.find((d) => d.id === id);
            const t = d && s.tasks.find((t) => t.id === d.taskId);
            if (!d || !t || d.resolved || d.tier < 2) return;
            const party = t.posterId === me.id || t.doerId === me.id;
            if (!party && !(me.role === 'support' && d.tier === 3)) return;
            recipients = [t.posterId, t.doerId!, ...(d.tier === 3 ? supportIds() : [])].filter((x) => x !== me.id);
            link = `/dispute/${id}`;
          }
          set((s) => ({
            messages: [...s.messages, msg],
            notifications: [...recipients.map((r) => notify(r, text ? '{name}: {text}' : '{name}: 📷 Photo', link, 'message', { name: me.name, text: text.slice(0, 60) })), ...s.notifications],
          }));
        },

        submitCompletion: (taskId, proof) => {
          const s = get();
          const task = s.tasks.find((t) => t.id === taskId);
          const me = meUser();
          if (!task || !me || task.doerId !== me.id || task.status !== 'in_progress') return;
          proof = { ...proof, note: clip(proof.note, 1000), photos: proof.photos.filter((p) => typeof p === 'string' && p.startsWith('data:image/')).slice(0, 6) };
          if (task.requiresPhoto && !proof.photos.length) return;
          set((s) => ({
            tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, status: 'pending_review', startedAt: t.startedAt ?? now(), proof: { ...proof, geo: me.privacy.shareLocation ? proof.geo ?? null : null, submittedAt: now() }, autoApproveAt: now() + AUTO_APPROVE_HOURS * HOUR } : t)),
            notifications: [notify(task.posterId, '{name} marked “{title}” as complete. Please review within 48 hours.', `/task/${taskId}`, 'task', { name: me.name, title: task.title }), ...s.notifications],
            messages: [...s.messages, sys(`task:${taskId}`, proof.photos.length ? '{name} marked the task complete with {n} photo(s). Auto-approval in 48h.' : '{name} marked the task complete. Auto-approval in 48h.', { name: me.name, n: proof.photos.length })],
          }));
        },

        approveCompletion: (taskId) => {
          const task = get().tasks.find((t) => t.id === taskId);
          if (!task || task.posterId !== get().meId || task.status !== 'pending_review') return;
          set((s) => settle(s, task, 100, 'Poster approved the work. Escrow released to the doer. ✅'));
        },

        openDispute: (taskId, reason, details) => {
          const s = get();
          const task = s.tasks.find((t) => t.id === taskId);
          const me = meUser();
          if (!task || !me || !task.doerId || task.currency === 'FREE' || (me.id !== task.posterId && me.id !== task.doerId) || !['in_progress', 'pending_review'].includes(task.status)) return '';
          reason = clip(reason, 80); details = clip(details, 1500);
          const { checks, suggestion } = runTier1(task, me.id);
          const d: Dispute = {
            id: uid('d'), taskId, openedBy: me.id, reason, details, tier: 1, openedAt: now(), tierStartedAt: now(),
            checks, autoSuggestion: suggestion, checklist: {}, settlementOffer: null,
          };
          const other = me.id === task.posterId ? task.doerId! : task.posterId;
          set((s) => ({
            disputes: [...s.disputes, d],
            tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, status: 'disputed', escrow: 'locked', disputeId: d.id } : t)),
            notifications: [notify(other, '⚠️ {name} opened a dispute on “{title}”. Escrow is locked.', `/dispute/${d.id}`, 'dispute', { name: me.name, title: task.title }), ...s.notifications],
            messages: [
              ...s.messages,
              sys(`task:${taskId}`, 'Dispute opened by {name}. Escrow is locked until it is resolved.', { name: me.name }),
              sys(`dispute:${d.id}`, 'Tier 1 automated check ran on geolocation, timestamps and uploaded evidence.'),
            ],
          }));
          return d.id;
        },

        acceptAutoSuggestion: (disputeId) => {
          const s = get();
          const d = s.disputes.find((x) => x.id === disputeId);
          const task = d && s.tasks.find((t) => t.id === d.taskId);
          if (!d || !task || d.resolved || d.tier !== 1 || !d.autoSuggestion || d.openedBy !== s.meId) return;
          const pct = d.autoSuggestion.doerPercent;
          set((s) => ({
            ...settle(s, task, pct, 'Dispute auto-settled at Tier 1: {a}% to doer, {b}% refunded.', { a: pct, b: 100 - pct }),
            disputes: s.disputes.map((x) => (x.id === disputeId ? { ...x, resolved: { doerPercent: pct, by: 'auto', note: d.autoSuggestion!.summary, at: now() } } : x)),
          }));
        },
        rejectAutoSuggestion: (disputeId) => get().escalate(disputeId),

        toggleChecklist: (disputeId, item) => set((s) => ({
          disputes: s.disputes.map((d) => {
            if (d.id !== disputeId) return d;
            const mine = d.checklist[s.meId!] ?? [];
            return { ...d, checklist: { ...d.checklist, [s.meId!]: mine.includes(item) ? mine.filter((i) => i !== item) : [...mine, item] } };
          }),
        })),

        proposeSettlement: (disputeId, doerPercent) => {
          const s = get();
          const d = s.disputes.find((x) => x.id === disputeId);
          const task = d && s.tasks.find((t) => t.id === d.taskId);
          const me = meUser();
          if (!d || !task || !me || d.resolved || d.tier < 2 || (me.id !== task.posterId && me.id !== task.doerId)) return;
          if (![0, 25, 50, 75, 100].includes(doerPercent)) return;
          const other = me.id === task.posterId ? task.doerId! : task.posterId;
          set((s) => ({
            disputes: s.disputes.map((x) => (x.id === disputeId ? { ...x, settlementOffer: { by: me.id, doerPercent, at: now() } } : x)),
            messages: [...s.messages, sys(`dispute:${disputeId}`, '{name} proposed a settlement: {a}% to the doer, {b}% back to the poster.', { name: me.name, a: doerPercent, b: 100 - doerPercent })],
            notifications: [notify(other, '{name} proposed a settlement on “{title}”.', `/dispute/${disputeId}`, 'dispute', { name: me.name, title: task.title }), ...s.notifications],
          }));
        },
        acceptSettlement: (disputeId) => {
          const s = get();
          const d = s.disputes.find((x) => x.id === disputeId);
          const task = d && s.tasks.find((t) => t.id === d.taskId);
          const meId = s.meId;
          // Only the *other* party can accept a settlement offer.
          if (!d || !task || d.resolved || d.tier < 2 || !d.settlementOffer || d.settlementOffer.by === meId || (meId !== task.posterId && meId !== task.doerId)) return;
          const pct = d.settlementOffer.doerPercent;
          set((s) => ({
            ...settle(s, task, pct, 'Dispute settled by mutual agreement: {pct}% to doer.', { pct }),
            disputes: s.disputes.map((x) => (x.id === disputeId ? { ...x, resolved: { doerPercent: pct, by: 'mutual', note: 'Both parties agreed in mediation.', at: now() } } : x)),
          }));
        },

        escalate: (disputeId) => {
          const s = get();
          const d = s.disputes.find((x) => x.id === disputeId);
          const task = d && s.tasks.find((t) => t.id === d.taskId);
          if (!d || !task || d.resolved || d.tier === 3) return;
          const tier = (d.tier + 1) as 2 | 3;
          const text = tier === 2
            ? 'Moved to Tier 2: In-app mediation. Use the checklist and settlement buttons to agree on an outcome.'
            : 'Moved to Tier 3: An Egeza Support Specialist will review the chat, media and evidence and issue a final binding decision.';
          const targets = [task.posterId, task.doerId!, ...(tier === 3 ? supportIds() : [])];
          set((s) => ({
            disputes: s.disputes.map((x) => (x.id === disputeId ? { ...x, tier, tierStartedAt: now() } : x)),
            messages: [...s.messages, sys(`dispute:${disputeId}`, text)],
            notifications: [...targets.map((u) => notify(u, 'Dispute on “{title}” moved to Tier {tier}.', `/dispute/${disputeId}`, 'dispute' as const, { title: task.title, tier })), ...s.notifications],
          }));
        },

        supportDecide: (disputeId, doerPercent, note) => {
          const s = get();
          const d = s.disputes.find((x) => x.id === disputeId);
          const task = d && s.tasks.find((t) => t.id === d.taskId);
          if (!d || !task || d.resolved || d.tier !== 3 || !['support', 'admin'].includes(meUser()?.role ?? '')) return;
          doerPercent = Math.max(0, Math.min(100, Math.round(doerPercent)));
          note = clip(note, 1000);
          set((s) => ({
            ...settle(s, task, doerPercent, 'Egeza Support issued a final decision: {pct}% to doer.', { pct: doerPercent }),
            disputes: s.disputes.map((x) => (x.id === disputeId ? { ...x, resolved: { doerPercent, by: 'support', note, at: now() } } : x)),
            messages: [...s.messages, sys(`dispute:${disputeId}`, 'Final decision: {pct}% to the doer. {note}', { pct: doerPercent, note })],
          }));
        },

        leaveReview: (taskId, stars, text) => {
          const s = get();
          const task = s.tasks.find((t) => t.id === taskId);
          const me = s.meId;
          if (!task || !me || task.status !== 'completed' || !task.doerId || (me !== task.posterId && me !== task.doerId) || task.reviewedBy.includes(me)) return;
          stars = Math.max(1, Math.min(5, Math.round(stars)));
          text = clip(text, 500);
          const toId = me === task.posterId ? task.doerId! : task.posterId;
          const bonus = stars === 5 ? POINTS.review5 : stars === 4 ? POINTS.review4 : 0;
          // Rating points only for tasks that passed the anti-collusion checks, and within the daily cap.
          const give = bonus && task.pointsAwarded ? Math.min(bonus, capLeft(s, toId, now())) : 0;
          set((s) => ({
            users: give ? s.users.map((u) => (u.id === toId ? { ...u, points: u.points + give } : u)) : s.users,
            pointsLog: give ? [pe(toId, give, '{stars}★ rating on “{title}”', { stars, title: task.title }, task.id), ...s.pointsLog] : s.pointsLog,
            reviews: [...s.reviews, { id: uid('r'), taskId, fromId: me, toId, stars, text, createdAt: now() }],
            tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, reviewedBy: [...t.reviewedBy, me] } : t)),
            notifications: [notify(toId, 'You received a {stars}★ review for “{title}”.', `/user/${toId}`, 'review', { stars, title: task.title }), ...s.notifications],
          }));
        },

        topUp: (amount, method) => { amount = r2(amount); if (!okAmount(amount) || !meUser()) return; set((s) => ({
          users: s.users.map((u) => (u.id === s.meId ? { ...u, wallet: u.wallet + amount } : u)),
          transactions: [tx(s.meId!, 'topup', amount, 'Top-up via {method}', undefined, { method }), ...s.transactions],
        })); },
        withdraw: (amount, method) => {
          const me = meUser();
          amount = r2(amount);
          if (!me || !okAmount(amount)) return { error: 'Not allowed' };
          if (amount > me.wallet) return { error: 'Amount exceeds your available balance.' };
          set((s) => ({
            users: s.users.map((u) => (u.id === s.meId ? { ...u, wallet: u.wallet - amount } : u)),
            transactions: [tx(s.meId!, 'withdraw', -amount, 'Withdrawal to {method}', undefined, { method }), ...s.transactions],
          }));
          return {};
        },

        // ── v2: Safety
        verifyFayda: (fan) => {
          const me = meUser();
          const digits = String(fan ?? '').replace(/\D/g, '');
          if (!me) return { error: 'Not allowed' };
          if (digits.length !== 12 || /^(\d)\1+$/.test(digits)) return { error: 'Enter the 12-digit Fayda number (FAN).' };
          const hash = faydaHash(digits);
          if (get().users.some((u) => u.id !== me.id && u.fayda?.hash === hash)) return { error: 'This Fayda ID is already linked to another account.' };
          set((s) => ({ users: s.users.map((u) => (u.id === me.id ? { ...u, verified: { ...u.verified, id: true }, fayda: { last4: digits.slice(-4), hash, verifiedAt: now() } } : u)) }));
          return {};
        },
        block: (userId) => {
          const me = meUser();
          if (!me || userId === me.id || !get().users.some((u) => u.id === userId)) return;
          set((s) => ({ users: s.users.map((u) => (u.id === me.id && !u.blocked.includes(userId) ? { ...u, blocked: [...u.blocked, userId] } : u)) }));
        },
        unblock: (userId) => set((s) => ({ users: s.users.map((u) => (u.id === s.meId ? { ...u, blocked: u.blocked.filter((x) => x !== userId) } : u)) })),
        report: (targetId, reason, details, taskId) => {
          const me = meUser();
          if (!me || targetId === me.id || !get().users.some((u) => u.id === targetId)) return { error: 'Not allowed' };
          if (!REPORT_REASONS.includes(reason)) return { error: 'Not allowed' };
          if (get().reports.some((r) => r.reporterId === me.id && r.targetId === targetId && r.status === 'open')) return { error: 'You already reported this person. Our team is reviewing it.' };
          const r: Report = { id: uid('rep'), reporterId: me.id, targetId, taskId, reason, details: clip(details, 1000).trim(), createdAt: now(), status: 'open' };
          set((s) => ({
            reports: [r, ...s.reports],
            notifications: [...adminIds().map((a) => notify(a, 'New safety report: {reason}', '/admin', 'safety', { reason })), ...s.notifications],
          }));
          return {};
        },
        appeal: (sanctionId, text) => {
          const me = meUser();
          const sc = get().sanctions.find((x) => x.id === sanctionId);
          text = clip(text, 1000).trim();
          if (!me || !sc || sc.userId !== me.id || !sc.active || sc.appeal || text.length < 10) return { error: 'Not allowed' };
          set((s) => ({
            sanctions: s.sanctions.map((x) => (x.id === sanctionId ? { ...x, appeal: { text, at: now(), status: 'pending' } } : x)),
            notifications: [...adminIds().map((a) => notify(a, 'New appeal from {name}', '/admin', 'safety', { name: me.name })), ...s.notifications],
          }));
          return {};
        },
        setPrivacy: (patch) => set((s) => ({
          users: s.users.map((u) => {
            if (u.id !== s.meId) return u;
            const privacy = { savePlaces: !!(patch.savePlaces ?? u.privacy.savePlaces), shareLocation: !!(patch.shareLocation ?? u.privacy.shareLocation) };
            // Turning saved places off deletes them.
            return { ...u, privacy, places: privacy.savePlaces ? u.places : [] };
          }),
        })),
        addPlace: (label, area, emoji) => {
          const me = meUser();
          label = clip(label, 40).trim(); area = clip(area, 60).trim();
          if (!me || !me.privacy.savePlaces) return { error: 'Turn on saved places first.' };
          if (label.length < 2 || area.length < 2) return { error: 'Please check the task details.' };
          if (me.places.length >= 8) return { error: 'You can save up to 8 places.' };
          const pl: Place = { id: uid('pl'), label, area, emoji: PLACE_EMOJI.includes(emoji) ? emoji : '📍' };
          set((s) => ({ users: s.users.map((u) => (u.id === me.id ? { ...u, places: [...u.places, pl] } : u)) }));
          return {};
        },
        removePlace: (id) => set((s) => ({ users: s.users.map((u) => (u.id === s.meId ? { ...u, places: u.places.filter((p) => p.id !== id) } : u)) })),
        startShare: (taskId, name, phone) => {
          const me = meUser();
          const task = get().tasks.find((t) => t.id === taskId);
          name = clip(name, 40).trim(); phone = clip(phone, 20).replace(/[^\d+]/g, '');
          if (!me || !task || (task.posterId !== me.id && task.doerId !== me.id) || !['in_progress', 'pending_review'].includes(task.status)) return { error: 'Not allowed' };
          if (name.length < 2 || phone.replace(/\D/g, '').length < 9) return { error: 'Enter your contact’s name and phone number.' };
          const id = uid('live') + uid();
          const sh: LiveShare = { id, taskId, userId: me.id, contactName: name, contactPhone: phone, createdAt: now(), expiresAt: now() + DAY, active: true };
          set((s) => ({
            shares: [sh, ...s.shares.map((x) => (x.taskId === taskId && x.userId === me.id ? { ...x, active: false } : x))],
            users: s.users.map((u) => (u.id === me.id ? { ...u, trustedContact: { name, phone } } : u)),
          }));
          return id;
        },
        stopShare: (id) => set((s) => ({ shares: s.shares.map((x) => (x.id === id && x.userId === s.meId ? { ...x, active: false } : x)) })),

        // ── v2: Cancellations
        startWork: (taskId, geo) => {
          const me = meUser();
          const task = get().tasks.find((t) => t.id === taskId);
          if (!me || !task || task.doerId !== me.id || task.status !== 'in_progress' || task.startedAt || task.cancelRequest) return;
          const g = me.privacy.shareLocation && geo && Number.isFinite(geo.lat) && Number.isFinite(geo.lng) ? geo : null;
          set((s) => ({
            tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, startedAt: now(), startGeo: g } : t)),
            messages: [...s.messages, sys(`task:${taskId}`, '{name} checked in and started work.', { name: me.name })],
            notifications: [notify(task.posterId, '{name} has arrived and started “{title}”.', `/task/${taskId}`, 'task', { name: me.name, title: task.title }), ...s.notifications],
          }));
        },
        posterCancel: (taskId) => {
          const task = get().tasks.find((t) => t.id === taskId);
          const me = meUser();
          if (!me || !task || task.posterId !== me.id) return { error: 'Not allowed' };
          if (task.status === 'open') { get().cancelTask(taskId); return {}; }
          if (task.status !== 'in_progress' || task.startedAt) return { error: 'Work has started. Open a dispute instead.' };
          if (task.cancelRequest) return {};
          if (task.currency === 'FREE') { set((s) => finishFree(s, task, false, 'The poster cancelled this favor.')); set((s) => ({ notifications: [notify(task.doerId!, '{name} cancelled the favor “{title}”.', `/task/${taskId}`, 'task', { name: me.name, title: task.title }), ...s.notifications] })); return {}; }
          const fee = cancelFee(task.budget, task.currency);
          set((s) => ({
            tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, cancelRequest: { by: me.id, at: now(), fee } } : t)),
            messages: [...s.messages, sys(`task:${taskId}`, '{name} wants to cancel. The doer can agree to a full refund or receive the {fee} cancellation fee.', { name: me.name, fee: amt(fee, task.currency) })],
            notifications: [notify(task.doerId!, '{name} wants to cancel “{title}”. Agree to a full refund or keep the {fee} cancellation fee.', `/task/${taskId}`, 'task', { name: me.name, title: task.title, fee: amt(fee, task.currency) }), ...s.notifications],
          }));
          return {};
        },
        respondCancel: (taskId, waive) => {
          const task = get().tasks.find((t) => t.id === taskId);
          if (!task || task.doerId !== get().meId || task.status !== 'in_progress' || !task.cancelRequest) return;
          const fee = waive ? 0 : task.cancelRequest.fee;
          set((s) => distribute(s, task, fee, {
            commission: false, status: 'cancelled', escrow: fee ? 'split' : 'refunded', doerLabel: 'Cancellation fee: {title}',
            reason: waive ? 'Task cancelled. The doer agreed to a full refund.' : 'Task cancelled. {fee} cancellation fee went to the doer and the rest was refunded.', rp: { fee: amt(fee, task.currency) },
          }));
        },
        doerCancel: (taskId) => {
          const task = get().tasks.find((t) => t.id === taskId);
          if (!task || task.doerId !== get().meId || task.status !== 'in_progress') return { error: 'Not allowed' };
          if (task.startedAt) return { error: 'Work has started. Open a dispute instead.' };
          set((s) => reopen(s, task, false));
          return {};
        },
        reportNoShow: (taskId) => {
          const task = get().tasks.find((t) => t.id === taskId);
          if (!task || task.posterId !== get().meId || task.status !== 'in_progress' || task.startedAt || !task.doerId) return { error: 'Not allowed' };
          if (now() < task.dueDate + NO_SHOW_MINUTES * 60000) return { error: 'You can report a no-show {m} minutes after the agreed time.' };
          set((s) => reopen(s, task, true));
          return {};
        },

        // ── v2: Trips ("I'm heading to…")
        createTrip: (destination, area, leavingAt, note) => {
          const me = meUser();
          const br = blockReason(me);
          if (br || !me) return { error: br ?? 'Not allowed' };
          destination = clip(destination, 60).trim(); area = clip(area, 60).trim(); note = clip(note, 300).trim();
          if (destination.length < 2 || area.length < 2 || !Number.isFinite(leavingAt)) return { error: 'Please check the task details.' };
          if (get().trips.filter((x) => x.userId === me.id && x.status === 'open').length >= 3) return { error: 'You can have up to 3 open trips.' };
          const trip: Trip = { id: uid('trip'), userId: me.id, destination, area, leavingAt, note, createdAt: now(), status: 'open' };
          set((s) => ({ trips: [trip, ...s.trips] }));
          return trip.id;
        },
        closeTrip: (tripId) => {
          const trip = get().trips.find((x) => x.id === tripId);
          if (!trip || trip.userId !== get().meId || trip.status !== 'open') return;
          set((s) => ({ trips: s.trips.map((x) => (x.id === tripId ? { ...x, status: 'closed' } : x)) }));
          // Requests nobody accepted are refunded in full.
          for (const t of get().tasks.filter((x) => x.tripId === tripId && x.status === 'open')) {
            set((s) => ({
              ...settle(s, t, 0, 'Trip closed. Request cancelled and refunded in full.'),
            }));
          }
        },
        acceptTripRequest: (taskId) => {
          const me = meUser();
          const task = get().tasks.find((t) => t.id === taskId);
          const trip = task && get().trips.find((x) => x.id === task.tripId);
          if (!me || !task || !trip || trip.userId !== me.id || task.status !== 'open') return { error: 'Not allowed' };
          const br = blockReason(me);
          if (br) return { error: br };
          if (blockedBetween(me.id, task.posterId)) return { error: 'Not allowed' };
          set((s) => ({
            tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, doerId: me.id, status: 'in_progress', acceptedAt: now() } : t)),
            messages: [...s.messages, sys(`task:${taskId}`, '{name} will bring this on their trip to {place}.', { name: me.name, place: trip.destination })],
            notifications: [notify(task.posterId, '{name} accepted your request “{title}”.', `/task/${taskId}`, 'task', { name: me.name, title: task.title }), ...s.notifications],
          }));
          return {};
        },

        // ── v2: Points
        redeem: (couponId) => {
          const me = meUser();
          const c = get().coupons.find((x) => x.id === couponId);
          const partner = c && get().partners.find((p) => p.id === c.partnerId);
          if (!me || me.role !== 'member' || !c || !c.active || !partner?.active) return { error: 'Not allowed' };
          if (blockReason(me)) return { error: blockReason(me)! };
          if (c.stock <= 0) return { error: 'This coupon is sold out.' };
          if (me.points < c.cost) return { error: 'Not enough points.' };
          const code = 'EGZ-' + uid().slice(0, 4).toUpperCase() + '-' + uid().slice(0, 4).toUpperCase();
          set((s) => ({
            users: s.users.map((u) => (u.id === me.id ? { ...u, points: u.points - c.cost } : u)),
            coupons: s.coupons.map((x) => (x.id === couponId ? { ...x, stock: x.stock - 1 } : x)),
            redemptions: [{ id: uid('rd'), userId: me.id, couponId, code, createdAt: now(), expiresAt: now() + c.validDays * DAY }, ...s.redemptions],
            pointsLog: [pe(me.id, -c.cost, 'Redeemed: {title} ({partner})', { title: c.title, partner: partner.name }), ...s.pointsLog],
          }));
          return { code };
        },
        donate: (charityId, points) => {
          const me = meUser();
          const ch = get().charities.find((x) => x.id === charityId);
          points = Math.round(points);
          if (!me || me.role !== 'member' || !ch || !ch.active || !Number.isFinite(points)) return { error: 'Not allowed' };
          if (points < POINTS.minDonation) return { error: 'The minimum donation is {n} points.' };
          if (points > me.points) return { error: 'Not enough points.' };
          set((s) => ({
            users: s.users.map((u) => (u.id === me.id ? { ...u, points: u.points - points } : u)),
            pointsLog: [pe(me.id, -points, 'Donated to {name}', { name: ch.name }), ...s.pointsLog],
          }));
          return {};
        },

        // ── v2: Admin
        resolveReport: (reportId, action) => {
          if (!isAdmin()) return;
          const r = get().reports.find((x) => x.id === reportId);
          if (!r || r.status !== 'open') return;
          set((s) => ({
            ...(action === 'sanction' ? sanctionPatch(s, r.targetId, r.reason, s.meId!) : {}),
            reports: s.reports.map((x) => (x.id === reportId ? { ...x, status: action === 'sanction' ? 'actioned' : 'dismissed', resolvedAt: now() } : x)),
          }));
          set((s) => ({ notifications: [notify(r.reporterId, 'Thanks for your report. Our team has reviewed it and taken action where needed.', '/safety', 'safety'), ...s.notifications] }));
        },
        sanctionUser: (userId, reason) => {
          const target = get().users.find((u) => u.id === userId);
          if (!isAdmin() || !target || target.role !== 'member') return;
          set((s) => sanctionPatch(s, userId, clip(reason, 200).trim() || 'Community guidelines', s.meId!));
        },
        decideAppeal: (sanctionId, overturn, note) => {
          if (!isAdmin()) return;
          const sc = get().sanctions.find((x) => x.id === sanctionId);
          if (!sc || sc.appeal?.status !== 'pending') return;
          note = clip(note, 500).trim();
          set((s) => ({
            sanctions: s.sanctions.map((x) => (x.id === sanctionId ? { ...x, active: !overturn, appeal: { ...x.appeal!, status: overturn ? 'overturned' : 'upheld', note } } : x)),
            notifications: [notify(sc.userId, overturn ? 'Your appeal was accepted. The {level} has been removed.' : 'Your appeal was reviewed and the {level} stays in place.', '/safety', 'safety', { level: sc.level }), ...s.notifications],
          }));
        },
        savePartner: (p) => {
          if (!isAdmin()) return { error: 'Not allowed' };
          const x: Partner = { id: p.id || uid('p'), name: clip(p.name, 60).trim(), kind: clip(p.kind, 30).trim(), area: clip(p.area, 60).trim(), active: !!p.active };
          if (x.name.length < 2) return { error: 'Please check the task details.' };
          set((s) => ({ partners: s.partners.some((y) => y.id === x.id) ? s.partners.map((y) => (y.id === x.id ? x : y)) : [...s.partners, x] }));
          return {};
        },
        saveCoupon: (c) => {
          if (!isAdmin()) return { error: 'Not allowed' };
          const x: Coupon = { id: c.id || uid('c'), partnerId: c.partnerId, title: clip(c.title, 80).trim(), cost: Math.round(c.cost), stock: Math.max(0, Math.round(c.stock)), validDays: Math.max(1, Math.min(365, Math.round(c.validDays))), active: !!c.active };
          if (x.title.length < 3 || !get().partners.some((p) => p.id === x.partnerId) || !(x.cost >= 1 && x.cost <= 100000) || !Number.isFinite(x.stock)) return { error: 'Please check the task details.' };
          set((s) => ({ coupons: s.coupons.some((y) => y.id === x.id) ? s.coupons.map((y) => (y.id === x.id ? x : y)) : [...s.coupons, x] }));
          return {};
        },
        saveCharity: (c) => {
          if (!isAdmin()) return { error: 'Not allowed' };
          const x: Charity = { id: c.id || uid('ch'), name: clip(c.name, 80).trim(), regNo: clip(c.regNo, 40).trim(), about: clip(c.about, 300).trim(), active: !!c.active };
          if (x.name.length < 2 || x.regNo.length < 3) return { error: 'A registered charity needs a name and registration number.' };
          set((s) => ({ charities: s.charities.some((y) => y.id === x.id) ? s.charities.map((y) => (y.id === x.id ? x : y)) : [...s.charities, x] }));
          return {};
        },
        saveAd: (a) => {
          if (!isAdmin()) return { error: 'Not allowed' };
          const url = safeUrl(String(a.url ?? '').trim());
          if (a.url && !url) return { error: 'Links must start with https:// or #/' };
          const x: Ad = { id: a.id || uid('ad'), title: clip(a.title, 60).trim(), text: clip(a.text, 160).trim(), cta: clip(a.cta, 24).trim(), url,
            placement: (['feed', 'task', 'both'] as const).includes(a.placement) ? a.placement : 'feed', color: /^#[0-9a-f]{6}$/i.test(a.color) ? a.color : '#E0F7FA',
            active: !!a.active, impressions: a.impressions || 0, clicks: a.clicks || 0 };
          if (x.title.length < 2) return { error: 'Please check the task details.' };
          set((s) => ({ ads: s.ads.some((y) => y.id === x.id) ? s.ads.map((y) => (y.id === x.id ? x : y)) : [...s.ads, x] }));
          return {};
        },
        adEvent: (id, kind) => set((s) => ({ ads: s.ads.map((a) => (a.id === id ? { ...a, [kind === 'click' ? 'clicks' : 'impressions']: a[kind === 'click' ? 'clicks' : 'impressions'] + 1 } : a)) })),

        // ── v3: Groups (verified by address)
        joinGroup: (groupId, unit) => {
          const me = meUser();
          const g = get().groups.find((x) => x.id === groupId);
          unit = clip(unit, 40).trim();
          if (!me || me.role !== 'member' || !g) return { error: 'Not allowed' };
          if (blockReason(me)) return { error: blockReason(me)! };
          if (unit.length < 1) return { error: 'Enter your apartment or house number.' };
          if (g.members.some((m) => m.userId === me.id && m.status !== 'rejected')) return { error: 'You already asked to join.' };
          set((s) => ({
            groups: s.groups.map((x) => (x.id === groupId ? { ...x, members: [...x.members.filter((m) => m.userId !== me.id), { userId: me.id, unit, status: 'pending', at: now() }] } : x)),
            notifications: [...adminIds().map((a) => notify(a, '{name} asked to join {group}. Check their address.', '/admin', 'community', { name: me.name, group: g.name })), ...s.notifications],
          }));
          return {};
        },
        leaveGroup: (groupId) => set((s) => ({ groups: s.groups.map((g) => (g.id === groupId ? { ...g, members: g.members.filter((m) => m.userId !== s.meId) } : g)) })),
        decideMember: (groupId, userId, approve) => {
          if (!isAdmin()) return;
          const g = get().groups.find((x) => x.id === groupId);
          if (!g || !g.members.some((m) => m.userId === userId && m.status === 'pending')) return;
          set((s) => ({
            groups: s.groups.map((x) => (x.id === groupId ? { ...x, members: x.members.map((m) => (m.userId === userId ? { ...m, status: approve ? 'verified' : 'rejected' } : m)) } : x)),
            notifications: [notify(userId, approve ? 'Your address was verified. Welcome to {group}!' : 'We could not verify your address for {group}.', `/groups/${groupId}`, 'community', { group: g.name }), ...s.notifications],
          }));
        },
        saveGroup: (g) => {
          if (!isAdmin()) return { error: 'Not allowed' };
          const name = clip(g.name, 80).trim(), area = clip(g.area, 60).trim(), about = clip(g.about, 300).trim();
          if (name.length < 3 || area.length < 2 || !['building', 'neighborhood'].includes(g.kind)) return { error: 'Please check the task details.' };
          set((s) => g.id && s.groups.some((x) => x.id === g.id)
            ? { groups: s.groups.map((x) => (x.id === g.id ? { ...x, name, area, about, kind: g.kind } : x)) }
            : { groups: [...s.groups, { id: uid('g'), name, area, about, kind: g.kind, createdAt: now(), members: [] }] });
          return {};
        },

        // ── v3: Give and borrow board
        postItem: (i) => {
          const me = meUser();
          const br = blockReason(me);
          if (br || !me || me.role !== 'member') return { error: br ?? 'Not allowed' };
          const title = clip(i.title, 80).trim(), area = clip(i.area, 60).trim();
          if (title.length < 3 || area.length < 2 || !['give', 'lend'].includes(i.kind)) return { error: 'Please check the task details.' };
          if (i.groupId && !inGroup(i.groupId, me.id)) return { error: 'Join this group first.' };
          if (get().items.filter((x) => x.userId === me.id && x.status !== 'done').length >= 10) return { error: 'You can list up to 10 items at a time.' };
          const photo = i.photo && i.photo.startsWith('data:image/') && i.photo.length < 2_000_000 ? i.photo : undefined;
          const it: BoardItem = { id: uid('it'), userId: me.id, kind: i.kind, title, description: clip(i.description, 500).trim(), category: ITEM_KINDS.includes(i.category) ? i.category : 'Other', area, photo, groupId: i.groupId || undefined, createdAt: now(), status: 'available', requests: [] };
          set((s) => ({ items: [it, ...s.items] }));
          return it.id;
        },
        requestItem: (itemId, message) => {
          const me = meUser();
          const it = get().items.find((x) => x.id === itemId);
          if (!me || !it || me.role !== 'member' || it.userId === me.id || it.status !== 'available') return { error: 'Not allowed' };
          if (blockReason(me)) return { error: blockReason(me)! };
          if (blockedBetween(me.id, it.userId) || !inGroup(it.groupId, me.id)) return { error: 'Not allowed' };
          if (it.requests.some((r) => r.userId === me.id)) return { error: 'You already asked for this item.' };
          set((s) => ({
            items: s.items.map((x) => (x.id === itemId ? { ...x, requests: [...x.requests, { userId: me.id, message: clip(message, 300).trim(), at: now() }] } : x)),
            notifications: [notify(it.userId, '{name} would like your “{title}”.', `/board/${itemId}`, 'community', { name: me.name, title: it.title }), ...s.notifications],
          }));
          return {};
        },
        reserveItem: (itemId, userId) => {
          const it = get().items.find((x) => x.id === itemId);
          if (!it || it.userId !== get().meId || it.status !== 'available' || !it.requests.some((r) => r.userId === userId)) return { error: 'Not allowed' };
          set((s) => ({
            items: s.items.map((x) => (x.id === itemId ? { ...x, status: 'reserved', reservedFor: userId } : x)),
            notifications: [notify(userId, '“{title}” is reserved for you. Message {name} to arrange pickup.', `/board/${itemId}`, 'community', { title: it.title, name: s.users.find((u) => u.id === it.userId)?.name ?? '' }), ...s.notifications],
            messages: [...s.messages, sys(`item:${itemId}`, 'Reserved. Agree on a safe public place and time to meet.')],
          }));
          return {};
        },
        completeItem: (itemId) => {
          const it = get().items.find((x) => x.id === itemId);
          if (!it || it.userId !== get().meId || it.status !== 'reserved' || !it.reservedFor) return { error: 'Not allowed' };
          set((s) => {
            const t = now();
            const pairCount = s.items.filter((x) => x.pointsAwarded && x.userId === it.userId && x.reservedFor === it.reservedFor && t - x.createdAt < 30 * DAY).length;
            const give = pairCount < POINTS.pairLimit ? Math.min(POINTS.itemGiven, capLeft(s, it.userId, t)) : 0;
            return {
              items: s.items.map((x) => (x.id === itemId ? { ...x, status: 'done', pointsAwarded: give > 0, doneAt: t } : x)),
              users: give ? s.users.map((u) => (u.id === it.userId ? { ...u, points: u.points + give } : u)) : s.users,
              pointsLog: [give ? pe(it.userId, give, it.kind === 'give' ? 'Gave away “{title}”' : 'Lent “{title}”', { title: it.title }) : pe(it.userId, 0, 'No points for “{title}”: limit of {n} rewarded tasks with the same person per 30 days', { title: it.title, n: POINTS.pairLimit }), ...s.pointsLog],
              notifications: [notify(it.reservedFor!, it.kind === 'give' ? 'Enjoy your “{title}”! Say thanks to {name}.' : 'You borrowed “{title}”. Please return it on time.', `/board/${itemId}`, 'community', { title: it.title, name: s.users.find((u) => u.id === it.userId)?.name ?? '' }), ...s.notifications],
            };
          });
          return {};
        },
        removeItem: (itemId) => {
          const it = get().items.find((x) => x.id === itemId);
          if (!it || (it.userId !== get().meId && !isAdmin())) return;
          set((s) => ({ items: s.items.filter((x) => x.id !== itemId) }));
        },

        // ── v3: SOS: alerts the Egeza safety team (and is logged as a report when tied to a task)
        sos: (taskId) => {
          const me = meUser();
          if (!me) return;
          const task = taskId ? get().tasks.find((t) => t.id === taskId) : undefined;
          const other = task && (task.posterId === me.id ? task.doerId : task.posterId);
          set((s) => ({
            notifications: [...adminIds().map((a) => notify(a, '🆘 SOS from {name}{task}', task ? `/task/${task.id}` : '/admin', 'safety', { name: me.name, task: task ? ` · ${task.title}` : '' })), ...s.notifications],
            reports: other ? [{ id: uid('rep'), reporterId: me.id, targetId: other, taskId, reason: 'Unsafe behaviour', details: 'SOS button pressed during the task.', createdAt: now(), status: 'open' }, ...s.reports] : s.reports,
          }));
        },
        setNotify: (patch) => set((s) => ({
          users: s.users.map((u) => {
            if (u.id !== s.meId) return u;
            const cur = u.notify ?? { push: false, sms: true, kinds: NOTIFY_KINDS };
            return { ...u, notify: { push: !!(patch.push ?? cur.push), sms: !!(patch.sms ?? cur.sms), kinds: (patch.kinds ?? cur.kinds).filter((k) => NOTIFY_KINDS.includes(k)) } };
          }),
        })),
        adjustPoints: (userId, amount, reason) => {
          if (!isAdmin()) return { error: 'Not allowed' };
          const u = get().users.find((x) => x.id === userId);
          amount = Math.round(amount); reason = clip(reason, 120).trim();
          if (!u || u.role !== 'member' || !Number.isFinite(amount) || !amount || Math.abs(amount) > 10000 || reason.length < 3) return { error: 'Please check the task details.' };
          if (u.points + amount < 0) return { error: 'Not enough points.' };
          set((s) => ({
            users: s.users.map((x) => (x.id === userId ? { ...x, points: x.points + amount } : x)),
            pointsLog: [pe(userId, amount, 'Adjusted by Egeza: {reason}', { reason }), ...s.pointsLog],
            notifications: [notify(userId, 'Egeza adjusted your points by {n}: {reason}', '/rewards', 'points', { n: amount > 0 ? `+${amount}` : amount, reason }), ...s.notifications],
          }));
          return {};
        },

        // ── v4: Ride sharing and carpooling
        offerRide: (r) => {
          const me = meUser();
          const br = blockReason(me);
          if (br || !me || me.role !== 'member') return { error: br ?? 'Not allowed' };
          const from = clip(r.from, 60).trim(), to = clip(r.to, 60).trim();
          const seats = Math.round(r.seats), price = r.currency === 'FREE' ? 0 : r.currency === 'PTS' ? Math.round(r.price) : r2(r.price);
          if (from.length < 2 || to.length < 2 || !(seats >= 1 && seats <= 6) || !['ETB', 'PTS', 'FREE'].includes(r.currency)) return { error: 'Please check the ride details.' };
          if (r.currency !== 'FREE' && !(price > 0 && price <= (r.currency === 'PTS' ? 500 : 2000))) return { error: 'Please check the ride details.' };
          if (!(r.departAt > now() && r.departAt < now() + 30 * DAY)) return { error: 'Choose a departure time in the next 30 days.' };
          if (r.groupId && !inGroup(r.groupId, me.id)) return { error: 'Join this group first.' };
          if (get().rides.filter((x) => x.driverId === me.id && x.status === 'open').length >= 5) return { error: 'You can offer up to 5 rides at a time.' };
          const ride: Ride = { id: uid('rd'), driverId: me.id, from, to, departAt: r.departAt, seats, price, currency: r.currency, repeat: [...new Set(r.repeat.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(), note: clip(r.note, 300).trim(), groupId: r.groupId || undefined, createdAt: now(), status: 'open', bookings: [] };
          set((s) => ({ rides: [ride, ...s.rides] }));
          return ride.id;
        },
        bookRide: (rideId, seats, method) => {
          const me = meUser();
          const rd = get().rides.find((x) => x.id === rideId);
          const br = blockReason(me);
          if (br || !me || me.role !== 'member') return { error: br ?? 'Not allowed' };
          if (!rd || rd.status !== 'open' || rd.driverId === me.id || rd.departAt <= now() || blockedBetween(me.id, rd.driverId) || !inGroup(rd.groupId, me.id)) return { error: 'Not allowed' };
          seats = Math.round(seats);
          const taken = rd.bookings.filter((b) => b.status === 'pending' || b.status === 'confirmed').reduce((a, b) => a + b.seats, 0);
          if (!(seats >= 1) || seats > rd.seats - taken) return { error: 'Not enough seats left.' };
          if (rd.bookings.some((b) => b.userId === me.id && (b.status === 'pending' || b.status === 'confirmed'))) return { error: 'You already booked this ride.' };
          const total = rd.currency === 'FREE' ? 0 : r2(rd.price * seats);
          if (rd.currency === 'ETB' && !PAYMENT_IDS.includes(method)) return { error: 'Choose Chapa, CBE Birr or telebirr.' };
          if (rd.currency === 'PTS' && me.points < total) return { error: 'Not enough points.' };
          const b = { id: uid('bk'), userId: me.id, seats, method: rd.currency === 'ETB' ? method : rd.currency === 'PTS' ? 'points' : 'none', paid: total, status: 'pending' as const, at: now() };
          set((s) => ({
            rides: s.rides.map((x) => (x.id === rideId ? { ...x, bookings: [...x.bookings, b] } : x)),
            users: rd.currency === 'PTS' ? s.users.map((u) => (u.id === me.id ? { ...u, points: u.points - total } : u)) : s.users,
            pointsLog: rd.currency === 'PTS' ? [pe(me.id, -total, 'Points held for a ride to {to}', { to: rd.to }), ...s.pointsLog] : s.pointsLog,
            transactions: rd.currency === 'ETB' ? [tx(me.id, 'escrow_hold', -total, 'Ride seat held in escrow via {method}: {to}', undefined, { method, to: rd.to }), ...s.transactions] : s.transactions,
            notifications: [notify(rd.driverId, '{name} wants {n} seat(s) on your ride to {to}.', `/rides/${rideId}`, 'task', { name: me.name, n: seats, to: rd.to }), ...s.notifications],
          }));
          return {};
        },
        decideBooking: (rideId, bookingId, accept) => {
          const rd = get().rides.find((x) => x.id === rideId);
          const b = rd?.bookings.find((x) => x.id === bookingId);
          if (!rd || !b || rd.driverId !== get().meId || b.status !== 'pending' || rd.status !== 'open') return { error: 'Not allowed' };
          if (!accept) return refundBooking(rd, b, 'declined', 'Your ride request to {to} was declined. You were refunded in full.');
          set((s) => ({
            rides: s.rides.map((x) => (x.id === rideId ? { ...x, bookings: x.bookings.map((y) => (y.id === bookingId ? { ...y, status: 'confirmed' } : y)) } : x)),
            notifications: [notify(b.userId, 'Your seat to {to} is confirmed. Meet the driver on time.', `/rides/${rideId}`, 'task', { to: rd.to }), ...s.notifications],
            messages: [...s.messages, sys(`ride:${rideId}`, 'Seat confirmed. Agree on the pickup spot here.')],
          }));
          return {};
        },
        cancelBooking: (rideId, bookingId) => {
          const rd = get().rides.find((x) => x.id === rideId);
          const b = rd?.bookings.find((x) => x.id === bookingId);
          if (!rd || !b || b.userId !== get().meId || (b.status !== 'pending' && b.status !== 'confirmed')) return { error: 'Not allowed' };
          if (b.status === 'confirmed' && rd.departAt - now() < HOUR) return { error: 'Less than an hour to departure. Message the driver instead.' };
          return refundBooking(rd, b, 'cancelled', '', rd.driverId);
        },
        cancelRide: (rideId) => {
          const rd = get().rides.find((x) => x.id === rideId);
          if (!rd || rd.driverId !== get().meId || rd.status !== 'open') return { error: 'Not allowed' };
          for (const b of rd.bookings.filter((x) => x.status === 'pending' || x.status === 'confirmed')) refundBooking(get().rides.find((x) => x.id === rideId)!, b, 'cancelled', 'The driver cancelled the ride to {to}. You were refunded in full.');
          set((s) => ({ rides: s.rides.map((x) => (x.id === rideId ? { ...x, status: 'cancelled' } : x)) }));
          return {};
        },
        completeRide: (rideId) => {
          const rd = get().rides.find((x) => x.id === rideId);
          if (!rd || rd.driverId !== get().meId || rd.status !== 'open') return { error: 'Not allowed' };
          if (now() < rd.departAt) return { error: 'You can finish the ride after it leaves.' };
          // Unconfirmed requests are refunded; confirmed riders pay the driver (cost sharing, no commission).
          for (const b of rd.bookings.filter((x) => x.status === 'pending')) refundBooking(get().rides.find((x) => x.id === rideId)!, b, 'declined', 'The ride to {to} left without confirming your seat. You were refunded in full.');
          set((s) => {
            const r0 = s.rides.find((x) => x.id === rideId)!;
            const done = r0.bookings.filter((b) => b.status === 'confirmed');
            const total = done.reduce((a, b) => a + b.paid, 0);
            const t = now();
            let users = s.users, pointsLog = s.pointsLog, transactions = s.transactions;
            if (rd.currency === 'ETB' && total > 0) {
              users = users.map((u) => (u.id === rd.driverId ? { ...u, wallet: r2(u.wallet + total) } : u));
              transactions = [tx(rd.driverId, 'payout', total, 'Ride cost share: {from} → {to}', undefined, { from: rd.from, to: rd.to }), ...transactions];
            } else if (rd.currency === 'PTS' && total > 0) {
              users = users.map((u) => (u.id === rd.driverId ? { ...u, points: u.points + total } : u));
              pointsLog = [pe(rd.driverId, total, 'Points payment: {title}', { title: `${rd.from} → ${rd.to}` }), ...pointsLog];
            } else if (rd.currency === 'FREE' && done.length) {
              const driver = users.find((u) => u.id === rd.driverId);
              const fresh = done.filter((b) => driver?.verified.id && s.rides.filter((x) => x.driverId === rd.driverId && x.currency === 'FREE' && x.status === 'done' && t - x.departAt < 30 * DAY && x.bookings.some((y) => y.userId === b.userId && y.status === 'completed')).length < POINTS.pairLimit).length;
              const give = Math.min(fresh * POINTS.rideShared, capLeft(s, rd.driverId, t));
              if (give > 0) { users = users.map((u) => (u.id === rd.driverId ? { ...u, points: u.points + give } : u)); pointsLog = [pe(rd.driverId, give, 'Free ride for neighbours: {from} → {to}', { from: rd.from, to: rd.to }), ...pointsLog]; }
            }
            return {
              users, pointsLog, transactions,
              rides: s.rides.map((x) => (x.id === rideId ? { ...x, status: 'done', bookings: x.bookings.map((b) => (b.status === 'confirmed' ? { ...b, status: 'completed' } : b)) } : x)),
              notifications: [...done.map((b) => notify(b.userId, 'Thanks for riding with {name}. Rate them from their profile.', `/user/${rd.driverId}`, 'review', { name: users.find((u) => u.id === rd.driverId)?.name ?? '' })), ...s.notifications],
            };
          });
          return {};
        },

        // ── v4: Companions (walking, workout and study buddies)
        hostMeetup: (m) => {
          const me = meUser();
          const br = blockReason(me);
          if (br || !me || me.role !== 'member') return { error: br ?? 'Not allowed' };
          const title = clip(m.title, 80).trim(), place = clip(m.place, 80).trim();
          if (title.length < 3 || place.length < 2 || !['walk', 'workout', 'study', 'other'].includes(m.activity) || !(m.spots >= 1 && m.spots <= 10)) return { error: 'Please check the details.' };
          if (!(m.at > now() && m.at < now() + 30 * DAY)) return { error: 'Choose a time in the next 30 days.' };
          if (m.groupId && !inGroup(m.groupId, me.id)) return { error: 'Join this group first.' };
          if (get().meetups.filter((x) => x.hostId === me.id && x.status === 'open').length >= 5) return { error: 'You can host up to 5 at a time.' };
          const mu: Meetup = { id: uid('mu'), hostId: me.id, activity: m.activity, title, place, at: m.at, spots: Math.round(m.spots), note: clip(m.note, 300).trim(), groupId: m.groupId || undefined, createdAt: now(), status: 'open', joiners: [] };
          set((s) => ({ meetups: [mu, ...s.meetups] }));
          return mu.id;
        },
        joinMeetup: (id) => {
          const me = meUser();
          const m = get().meetups.find((x) => x.id === id);
          const br = blockReason(me);
          if (br || !me || me.role !== 'member') return { error: br ?? 'Not allowed' };
          if (!m || m.status !== 'open' || m.hostId === me.id || m.at <= now() || blockedBetween(me.id, m.hostId) || !inGroup(m.groupId, me.id)) return { error: 'Not allowed' };
          if (m.joiners.some((j) => j.userId === me.id && j.status !== 'declined')) return { error: 'You already asked to join.' };
          if (m.joiners.filter((j) => j.status === 'approved').length >= m.spots) return { error: 'This is full.' };
          set((s) => ({
            meetups: s.meetups.map((x) => (x.id === id ? { ...x, joiners: [...x.joiners.filter((j) => j.userId !== me.id), { userId: me.id, status: 'pending', at: now() }] } : x)),
            notifications: [notify(m.hostId, '{name} would like to join “{title}”.', `/buddies/${id}`, 'community', { name: me.name, title: m.title }), ...s.notifications],
          }));
          return {};
        },
        decideJoin: (id, userId, approve) => {
          const m = get().meetups.find((x) => x.id === id);
          if (!m || m.hostId !== get().meId || m.status !== 'open' || !m.joiners.some((j) => j.userId === userId && j.status === 'pending')) return { error: 'Not allowed' };
          if (approve && m.joiners.filter((j) => j.status === 'approved').length >= m.spots) return { error: 'This is full.' };
          set((s) => ({
            meetups: s.meetups.map((x) => (x.id === id ? { ...x, joiners: x.joiners.map((j) => (j.userId === userId ? { ...j, status: approve ? 'approved' : 'declined' } : j)) } : x)),
            notifications: [notify(userId, approve ? 'You’re in for “{title}”. Meet in a public place.' : 'The host couldn’t take you for “{title}” this time.', `/buddies/${id}`, 'community', { title: m.title }), ...s.notifications],
            messages: approve ? [...s.messages, sys(`meet:${id}`, '{name} joined. Always meet in a public place.', { name: s.users.find((u) => u.id === userId)?.name ?? '' })] : s.messages,
          }));
          return {};
        },
        leaveMeetup: (id) => set((s) => ({ meetups: s.meetups.map((x) => (x.id === id ? { ...x, joiners: x.joiners.filter((j) => j.userId !== s.meId) } : x)) })),
        cancelMeetup: (id) => {
          const m = get().meetups.find((x) => x.id === id);
          if (!m || (m.hostId !== get().meId && !isAdmin()) || m.status !== 'open') return;
          set((s) => ({
            meetups: s.meetups.map((x) => (x.id === id ? { ...x, status: 'cancelled' } : x)),
            notifications: [...m.joiners.filter((j) => j.status !== 'declined').map((j) => notify(j.userId, '“{title}” was cancelled.', `/buddies/${id}`, 'community', { title: m.title })), ...s.notifications],
          }));
        },

        // ── v4: Extra verification for childcare and pet care
        applyCareCheck: (refs, clearance) => {
          const me = meUser();
          const br = blockReason(me);
          if (br || !me || me.role !== 'member') return { error: br ?? 'Not allowed' };
          if (me.careCheck?.status === 'pending' || me.careCheck?.status === 'verified') return { error: 'Already submitted.' };
          const rs = refs.map((r) => ({ name: clip(r.name, 60).trim(), phone: clip(r.phone, 20).replace(/[^\d+]/g, '') })).filter((r) => r.name.length >= 2 && /^\+?\d{9,13}$/.test(r.phone)).slice(0, 3);
          clearance = clip(clearance, 30).trim();
          if (rs.length < 2) return { error: 'Add two references with valid phone numbers.' };
          if (new Set(rs.map((r) => r.phone)).size < 2) return { error: 'Add two references with valid phone numbers.' };
          if (!/^[A-Za-z0-9\-/]{5,30}$/.test(clearance)) return { error: 'Enter the number on your police clearance certificate.' };
          set((s) => ({
            users: s.users.map((u) => (u.id === me.id ? { ...u, careCheck: { status: 'pending', refs: rs, clearance, at: now() } } : u)),
            notifications: [...adminIds().map((a) => notify(a, '{name} applied for childcare and pet care verification.', '/admin', 'safety', { name: me.name })), ...s.notifications],
          }));
          return {};
        },
        decideCareCheck: (userId, approve) => {
          if (!isAdmin()) return;
          const u = get().users.find((x) => x.id === userId);
          if (!u?.careCheck || u.careCheck.status !== 'pending') return;
          set((s) => ({
            users: s.users.map((x) => (x.id === userId ? { ...x, careCheck: { ...x.careCheck!, status: approve ? 'verified' : 'rejected', decidedAt: now() } } : x)),
            notifications: [notify(userId, approve ? 'You’re verified for childcare and pet care. You can now offer help in that category.' : 'We could not verify you for childcare and pet care. Contact support for details.', '/safety', 'safety'), ...s.notifications],
          }));
        },

        // ── v4: Monthly Kindness Awards and sponsored challenges
        nominate: (toId, reason) => {
          const me = meUser();
          const br = blockReason(me);
          if (br || !me || me.role !== 'member') return { error: br ?? 'Not allowed' };
          const to = get().users.find((u) => u.id === toId);
          reason = clip(reason, 300).trim();
          if (!to || to.role !== 'member' || to.id === me.id || !to.verified.id || blockedBetween(me.id, toId)) return { error: 'Not allowed' };
          if (reason.length < 10) return { error: 'Tell us in a sentence what they did.' };
          const month = monthKey(now());
          if (get().nominations.some((n) => n.fromId === me.id && n.month === month)) return { error: 'You already nominated someone this month.' };
          set((s) => ({ nominations: [{ id: uid('nm'), month, fromId: me.id, toId, reason, at: now() }, ...s.nominations] }));
          return {};
        },
        pickAward: (month, userId, citation) => {
          if (!isAdmin()) return { error: 'Not allowed' };
          citation = clip(citation, 200).trim();
          if (get().awards.some((a) => a.month === month)) return { error: 'This month already has a winner.' };
          if (!get().nominations.some((n) => n.month === month && n.toId === userId)) return { error: 'Only nominated neighbours can win.' };
          if (citation.length < 5) return { error: 'Please check the details.' };
          const u = get().users.find((x) => x.id === userId)!;
          set((s) => ({
            awards: [{ month, userId, points: POINTS.award, at: now(), citation }, ...s.awards],
            users: s.users.map((x) => (x.id === userId ? { ...x, points: x.points + POINTS.award } : x)),
            pointsLog: [pe(userId, POINTS.award, 'Kindness Award winner for {month}', { month }), ...s.pointsLog],
            notifications: [notify(userId, '🏆 You won the Kindness Award for {month}! +{n} points.', '/community', 'points', { month, n: POINTS.award }),
              ...s.users.filter((x) => x.role === 'member' && x.id !== userId).map((x) => notify(x.id, '🏆 {name} is this month’s Kindness Award winner.', '/community', 'community', { name: u.name })), ...s.notifications],
          }));
          return {};
        },
        saveChallenge: (c) => {
          if (!isAdmin()) return { error: 'Not allowed' };
          const title = clip(c.title, 80).trim();
          const target = Math.round(c.target ?? 0), reward = Math.round(c.reward ?? 0);
          if (title.length < 3 || !['favors', 'items', 'events', 'rides'].includes(c.metric ?? '') || !(target >= 1 && target <= 100) || !(reward >= 1 && reward <= 1000) || !(c.endAt && c.startAt && c.endAt > c.startAt)) return { error: 'Please check the details.' };
          if (c.partnerId && !get().partners.some((p) => p.id === c.partnerId)) return { error: 'Please check the details.' };
          const x: Challenge = { id: c.id || uid('ch'), title, about: clip(c.about ?? '', 300).trim(), partnerId: c.partnerId || undefined, metric: c.metric!, target, reward, startAt: c.startAt, endAt: c.endAt, active: c.active ?? true, joined: [], claimed: [] };
          set((s) => {
            const old = s.challenges.find((y) => y.id === x.id);
            return { challenges: old ? s.challenges.map((y) => (y.id === x.id ? { ...x, joined: old.joined, claimed: old.claimed } : y)) : [x, ...s.challenges] };
          });
          return {};
        },
        joinChallenge: (id) => {
          const me = meUser();
          const c = get().challenges.find((x) => x.id === id);
          const br = blockReason(me);
          if (br || !me || me.role !== 'member') return { error: br ?? 'Not allowed' };
          if (!c || !c.active || now() > c.endAt || c.joined.includes(me.id)) return { error: 'Not allowed' };
          set((s) => ({ challenges: s.challenges.map((x) => (x.id === id ? { ...x, joined: [...x.joined, me.id] } : x)) }));
          return {};
        },
        claimChallenge: (id) => {
          const me = meUser();
          const c = get().challenges.find((x) => x.id === id);
          if (!me || !c || !c.joined.includes(me.id) || c.claimed.includes(me.id) || blockReason(me)) return { error: 'Not allowed' };
          if (now() > c.endAt + 7 * DAY) return { error: 'This challenge has ended.' };
          if (challengeProgress(get(), c, me.id) < c.target) return { error: 'Not finished yet.' };
          set((s) => ({
            challenges: s.challenges.map((x) => (x.id === id ? { ...x, claimed: [...x.claimed, me.id] } : x)),
            users: s.users.map((u) => (u.id === me.id ? { ...u, points: u.points + c.reward } : u)),
            pointsLog: [pe(me.id, c.reward, 'Challenge completed: {title}', { title: c.title }), ...s.pointsLog],
          }));
          return {};
        },

        // ── v4: Group community events (clean-ups, donation drives)
        createEvent: (e) => {
          const me = meUser();
          const br = blockReason(me);
          if (br || !me || me.role !== 'member') return { error: br ?? 'Not allowed' };
          const title = clip(e.title, 80).trim(), place = clip(e.place, 80).trim();
          if (title.length < 3 || place.length < 2 || !['cleanup', 'donation', 'other'].includes(e.kind) || !(e.capacity >= 2 && e.capacity <= 500)) return { error: 'Please check the details.' };
          if (!(e.at > now() && e.at < now() + 60 * DAY)) return { error: 'Choose a date in the next 60 days.' };
          if (e.groupId && !inGroup(e.groupId, me.id)) return { error: 'Join this group first.' };
          if (get().events.filter((x) => x.organizerId === me.id && x.status === 'upcoming').length >= 3) return { error: 'You can organise up to 3 events at a time.' };
          const ev: CommunityEvent = { id: uid('ev'), organizerId: me.id, kind: e.kind, title, about: clip(e.about, 500).trim(), place, at: e.at, groupId: e.groupId || undefined, capacity: Math.round(e.capacity), createdAt: now(), status: 'upcoming', attendees: [{ userId: me.id, at: now() }] };
          const g = e.groupId ? get().groups.find((x) => x.id === e.groupId) : undefined;
          set((s) => ({
            events: [ev, ...s.events],
            notifications: [...(g ? g.members.filter((m) => m.status === 'verified' && m.userId !== me.id).map((m) => notify(m.userId, '📅 New event in {group}: “{title}”', `/events/${ev.id}`, 'community', { group: g.name, title })) : []), ...s.notifications],
          }));
          return ev.id;
        },
        rsvpEvent: (id, going) => {
          const me = meUser();
          const ev = get().events.find((x) => x.id === id);
          if (!me || !ev || ev.status !== 'upcoming' || ev.organizerId === me.id) return { error: 'Not allowed' };
          if (going) {
            const br = blockReason(me);
            if (br || me.role !== 'member') return { error: br ?? 'Not allowed' };
            if (!inGroup(ev.groupId, me.id) || blockedBetween(me.id, ev.organizerId)) return { error: 'Not allowed' };
            if (ev.attendees.some((a) => a.userId === me.id)) return {};
            if (ev.attendees.length >= ev.capacity) return { error: 'This is full.' };
          }
          set((s) => ({ events: s.events.map((x) => (x.id === id ? { ...x, attendees: going ? [...x.attendees, { userId: me.id, at: now() }] : x.attendees.filter((a) => a.userId !== me.id) } : x)) }));
          return {};
        },
        markAttendance: (id, userId, attended) => {
          const ev = get().events.find((x) => x.id === id);
          if (!ev || ev.organizerId !== get().meId || ev.status !== 'upcoming' || now() < ev.at) return;
          set((s) => ({ events: s.events.map((x) => (x.id === id ? { ...x, attendees: x.attendees.map((a) => (a.userId === userId ? { ...a, attended } : a)) } : x)) }));
        },
        closeEvent: (id) => {
          const ev = get().events.find((x) => x.id === id);
          if (!ev || ev.organizerId !== get().meId || ev.status !== 'upcoming') return { error: 'Not allowed' };
          if (now() < ev.at) return { error: 'You can close the event after it starts.' };
          set((s) => {
            const t = now();
            let users = s.users, pointsLog = s.pointsLog;
            const came = ev.attendees.filter((a) => a.attended && a.userId !== ev.organizerId);
            const give = (uidd: string, n: number, label: string) => {
              const u = users.find((x) => x.id === uidd);
              const g = u?.verified.id ? Math.min(n, capLeft({ ...s, pointsLog }, uidd, t)) : 0;
              if (g > 0) { users = users.map((x) => (x.id === uidd ? { ...x, points: x.points + g } : x)); pointsLog = [pe(uidd, g, label, { title: ev.title }), ...pointsLog]; }
            };
            for (const a of came) give(a.userId, POINTS.eventAttend, 'Joined the event “{title}”');
            if (came.length >= 3) give(ev.organizerId, POINTS.eventHost, 'Organised the event “{title}”');
            return {
              users, pointsLog,
              events: s.events.map((x) => (x.id === id ? { ...x, status: 'done' } : x)),
              notifications: [...came.map((a) => notify(a.userId, 'Thank you for joining “{title}”! 💛', `/events/${id}`, 'community', { title: ev.title })), ...s.notifications],
            };
          });
          return {};
        },
        cancelEvent: (id) => {
          const ev = get().events.find((x) => x.id === id);
          if (!ev || (ev.organizerId !== get().meId && !isAdmin()) || ev.status !== 'upcoming') return;
          set((s) => ({
            events: s.events.map((x) => (x.id === id ? { ...x, status: 'cancelled' } : x)),
            notifications: [...ev.attendees.filter((a) => a.userId !== ev.organizerId).map((a) => notify(a.userId, '“{title}” was cancelled.', `/events/${id}`, 'community', { title: ev.title })), ...s.notifications],
          }));
        },

        markNotificationsRead: () => set((s) => ({ notifications: s.notifications.map((n) => (n.userId === s.meId ? { ...n, read: true } : n)) })),

        tick: () => {
          const s = get();
          const t = now();
          // Invite-a-friend: reward both once the new member is Fayda-verified and has finished a first task.
          for (const u of s.users) {
            if (!u.invitedBy || u.inviteRewarded || !u.verified.id) continue;
            const did = s.tasks.some((x) => x.status === 'completed' && (x.posterId === u.id || x.doerId === u.id)) || s.items.some((x) => x.status === 'done' && (x.userId === u.id || x.reservedFor === u.id));
            if (!did) continue;
            const inviter = s.users.find((x) => x.id === u.invitedBy);
            const recent = s.pointsLog.filter((x) => x.userId === u.invitedBy && x.label === 'Invite reward: {name} joined' && t - x.createdAt < 30 * DAY).length;
            const ok = !!inviter?.verified.id && recent < POINTS.inviteMonthly;
            set((st) => ({
              users: st.users.map((x) => (x.id === u.id ? { ...x, inviteRewarded: true, points: x.points + (ok ? POINTS.invite : 0) } : ok && x.id === u.invitedBy ? { ...x, points: x.points + POINTS.invite } : x)),
              pointsLog: ok ? [pe(u.id, POINTS.invite, 'Welcome bonus: invited by {name}', { name: inviter!.name }), pe(u.invitedBy!, POINTS.invite, 'Invite reward: {name} joined', { name: u.name }), ...st.pointsLog] : st.pointsLog,
              notifications: ok ? [notify(u.invitedBy!, '🎉 {name} joined with your invite. You both got {n} points!', '/invite', 'points', { name: u.name, n: POINTS.invite }), ...st.notifications] : st.notifications,
            }));
          }
          for (const task of s.tasks) {
            if (task.status === 'pending_review' && task.autoApproveAt && t >= task.autoApproveAt) {
              set((s) => settle(s, task, 100, 'No response within 48 hours. Escrow auto-released to the doer. ⏱️'));
            }
            if (task.status === 'in_progress' && task.cancelRequest && t >= task.cancelRequest.at + CANCEL_RESPONSE_HOURS * HOUR) {
              const fee = task.cancelRequest.fee;
              set((s) => distribute(s, task, fee, { commission: false, status: 'cancelled', escrow: 'split', reason: 'No reply within {h} hours. The cancellation fee of {fee} went to the doer and the rest was refunded.', rp: { h: CANCEL_RESPONSE_HOURS, fee: amt(fee, task.currency) }, doerLabel: 'Cancellation fee: {title}' }));
            }
          }
          for (const d of get().disputes) {
            if (d.resolved) continue;
            if (d.tier === 1 && t >= d.tierStartedAt + TIER1_HOURS * HOUR) get().escalate(d.id);
            else if (d.tier === 2 && t >= d.tierStartedAt + TIER2_HOURS * HOUR) get().escalate(d.id);
          }
        },
        fastForward: (hours) => {
          set((s) => ({ clockOffset: s.clockOffset + hours * HOUR }));
          get().tick();
        },
        resetDemo: () => set({ ...initial() }),
      };
    },
    {
      name: 'egeza-v3',
      partialize: (s) => {
        const { now: _n, ...rest } = s as Store;
        void _n;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as unknown as State;
      },
    },
  ),
);

/** A member's standing on the warning → suspension → ban ladder. */
export function standing(sanctions: Sanction[], userId: string, now: number): { level: 'ok' | 'warning' | 'suspended' | 'banned'; sanction?: Sanction } {
  const mine = sanctions.filter((x) => x.userId === userId && x.active);
  const ban = mine.find((x) => x.level === 'ban');
  if (ban) return { level: 'banned', sanction: ban };
  const sus = mine.find((x) => x.level === 'suspension' && (x.until ?? 0) > now);
  if (sus) return { level: 'suspended', sanction: sus };
  const warn = mine.find((x) => x.level === 'warning' && now - x.createdAt < 90 * DAY);
  if (warn) return { level: 'warning', sanction: warn };
  return { level: 'ok' };
}

export const useMe = () => useStore((s) => s.users.find((u) => u.id === s.meId) ?? null);

export function ratingOf(reviews: Review[], userId: string) {
  const r = reviews.filter((x) => x.toId === userId);
  if (!r.length) return { avg: 0, count: 0 };
  return { avg: r.reduce((a, b) => a + b.stars, 0) / r.length, count: r.length };
}

import { useEffect, useState } from 'react';
/** Current (demo-adjusted) time that re-renders every 20s and when the demo clock moves. */
export function useNow() {
  const off = useStore((s) => s.clockOffset);
  const [t, setT] = useState(() => Date.now());
  useEffect(() => {
    const i = setInterval(() => setT(Date.now()), 20000);
    return () => clearInterval(i);
  }, []);
  return t + off;
}

/** How far a member has got in a challenge, counted only inside its dates. */
export function challengeProgress(s: Pick<State, 'tasks' | 'items' | 'events' | 'rides'>, c: Challenge, userId: string) {
  const inside = (t?: number) => !!t && t >= c.startAt && t <= c.endAt;
  if (c.metric === 'favors') return s.tasks.filter((x) => x.currency === 'FREE' && x.status === 'completed' && x.doerId === userId && inside(x.completedAt)).length;
  if (c.metric === 'items') return s.items.filter((x) => x.userId === userId && x.status === 'done' && inside(x.doneAt)).length;
  if (c.metric === 'events') return s.events.filter((x) => x.status === 'done' && inside(x.at) && x.attendees.some((a) => a.userId === userId && a.attended)).length;
  return s.rides.filter((x) => x.driverId === userId && x.currency === 'FREE' && x.status === 'done' && inside(x.departAt)).reduce((a, x) => a + x.bookings.filter((b) => b.status === 'completed').length, 0);
}

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Params, Dispute, EvidenceCheck, Message, Notification, Offer, Proof, Review, Task, Transaction, User,
} from './types';
import { MAX_AMOUNT, AUTO_APPROVE_HOURS, HOUR, SERVICE_FEE, TIER1_HOURS, TIER2_HOURS, money, uid } from './lib';
import { seed } from './seed';

export interface NewTask {
  title: string; description: string; category: string; location: string; remote: boolean;
  dueDate: number; budget: number; paymentMethod: string; requiresPhoto: boolean;
}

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
}

interface Actions {
  now: () => number;
  login: (id: string) => void;
  logout: () => void;
  register: (name: string, location: string, skills: string[]) => void;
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

      /** Pay out escrow: doerPercent goes to doer (minus fee), the rest is refunded to poster. */
      const settle = (s: State, task0: Task, doerPercent: number, reason: string, rp?: Params) => {
        // Re-read the task and refuse to pay out twice.
        const task = s.tasks.find((x) => x.id === task0.id);
        if (!task || (task.escrow !== 'held' && task.escrow !== 'locked')) return {};
        doerPercent = Math.max(0, Math.min(100, Math.round(doerPercent)));
        const doerGross = Math.round(task.budget * doerPercent) / 100;
        const fee = Math.round(doerGross * SERVICE_FEE * 100) / 100;
        const doerNet = doerGross - fee;
        const refund = Math.round((task.budget - doerGross) * 100) / 100;
        const users = s.users.map((u) => {
          if (u.id === task.doerId) return { ...u, wallet: u.wallet + doerNet };
          if (u.id === task.posterId) return { ...u, wallet: u.wallet + refund };
          return u;
        });
        const txs: Transaction[] = [];
        const notes: Notification[] = [];
        const link = `/task/${task.id}`;
        if (doerGross > 0 && task.doerId) {
          txs.push(tx(task.doerId, 'payout', doerGross, 'Payout: {title}', task.id, { title: task.title }));
          txs.push(tx(task.doerId, 'fee', -fee, 'Egeza service fee ({pct}%)', task.id, { pct: SERVICE_FEE * 100 }));
          notes.push(notify(task.doerId, '{amount} was released to your wallet for “{title}”.', link, 'escrow', { amount: money(doerNet), title: task.title }));
        }
        if (refund > 0) {
          txs.push(tx(task.posterId, 'escrow_refund', refund, 'Escrow refund: {title}', task.id, { title: task.title }));
          notes.push(notify(task.posterId, '{amount} was refunded to your wallet for “{title}”.', link, 'escrow', { amount: money(refund), title: task.title }));
        }
        if (doerGross > 0 && task.doerId) {
          notes.push(notify(task.posterId, 'Escrow for “{title}” has been settled. Leave a review!', link, 'review', { title: task.title }));
        }
        const escrow: Task['escrow'] = doerPercent === 100 ? 'released' : doerPercent === 0 ? 'refunded' : 'split';
        const status: Task['status'] = doerPercent === 0 && !task.doerId ? 'cancelled' : 'completed';
        return {
          users,
          tasks: s.tasks.map((t) => (t.id === task.id ? { ...t, escrow, status, completedAt: now() } : t)),
          transactions: [...txs, ...s.transactions],
          notifications: [...notes, ...s.notifications],
          messages: [...s.messages, sys(`task:${task.id}`, reason, rp)],
        };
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
        register: (name, location, skills) => {
          name = clip(name, 60).trim(); location = clip(location, 120).trim();
          if (name.length < 2) return;
          const u: User = {
            id: uid('u'), name, location, skills, bio: '', role: 'member', avatarColor: ['#00BCD4', '#FFC107', '#7C4DFF', '#FF7043', '#26A69A'][Math.floor(Math.random() * 5)],
            verified: { phone: true, id: false }, joinedAt: now(), wallet: 0,
          };
          set((s) => ({ users: [...s.users, u], meId: u.id }));
        },
        updateProfile: (patch) => set((s) => ({ users: s.users.map((u) => (u.id === s.meId ? { ...u, name: clip(patch.name ?? u.name, 60).trim() || u.name, bio: clip(patch.bio ?? u.bio, 500), location: clip(patch.location ?? u.location, 120), skills: (patch.skills ?? u.skills).slice(0, 15).map((k) => clip(k, 40)) } : u)) })),

        postTask: (t) => {
          const me = meUser();
          if (!me || me.role !== 'member') return { error: 'Not allowed' };
          t = { ...t, budget: r2(t.budget), title: clip(t.title, 80).trim(), description: clip(t.description, 2000), location: clip(t.location, 120) };
          if (!okAmount(t.budget) || t.title.length < 3 || !Number.isFinite(t.dueDate)) return { error: 'Please check the task details.' };
          if (t.paymentMethod === 'wallet' && me.wallet < t.budget) return { error: 'Your wallet balance is too low. Choose another payment method or top up.' };
          const task: Task = {
            ...t, id: uid('task'), posterId: me.id, status: 'open', escrow: 'held', createdAt: now(), reviewedBy: [],
          };
          set((s) => ({
            tasks: [task, ...s.tasks],
            users: t.paymentMethod === 'wallet' ? s.users.map((u) => (u.id === me.id ? { ...u, wallet: u.wallet - t.budget } : u)) : s.users,
            transactions: [tx(me.id, 'escrow_hold', -t.budget, 'Escrow funded via {method}: {title}', task.id, { method: t.paymentMethod, title: t.title }), ...s.transactions],
            notifications: [notify(me.id, '{amount} is now held safely in escrow for “{title}”.', `/task/${task.id}`, 'escrow', { amount: money(t.budget), title: t.title }), ...s.notifications],
            messages: [...s.messages, sys(`task:${task.id}`, 'Task posted. {amount} held in escrow.', { amount: money(t.budget) })],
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
          if (!task || !me || me.role !== 'member' || task.status !== 'open' || task.posterId === me.id || !okAmount(amount)) return;
          const offer: Offer = { id: uid('o'), taskId, doerId: me.id, amount, message: clip(message, 600), createdAt: now(), status: 'pending' };
          set((s) => ({
            offers: [...s.offers.filter((o) => !(o.taskId === taskId && o.doerId === me.id && o.status === 'pending')), offer],
            notifications: [notify(task.posterId, '{name} offered {amount} on “{title}”.', `/task/${taskId}`, 'offer', { name: me.name, amount: money(amount), title: task.title }), ...s.notifications],
          }));
        },
        withdrawOffer: (offerId) => set((s) => ({ offers: s.offers.map((o) => (o.id === offerId && o.doerId === s.meId && o.status === 'pending' ? { ...o, status: 'withdrawn' } : o)) })),

        acceptOffer: (offerId) => {
          const s = get();
          const offer = s.offers.find((o) => o.id === offerId);
          const task = offer && s.tasks.find((t) => t.id === offer.taskId);
          if (!offer || !task || offer.status !== 'pending' || task.status !== 'open' || task.posterId !== s.meId) return { error: 'Not allowed' };
          const poster = s.users.find((u) => u.id === task.posterId)!;
          const diff = offer.amount - task.budget;
          if (diff > 0 && task.paymentMethod === 'wallet' && poster.wallet < diff) return { error: 'You need {amount} more in your wallet to accept this offer.', params: { amount: money(diff) } };
          const doer = s.users.find((u) => u.id === offer.doerId)!;
          set((s) => {
            const txs: Transaction[] = [];
            let users = s.users;
            if (diff > 0) {
              txs.push(tx(poster.id, 'escrow_topup', -diff, 'Escrow top-up: {title}', task.id, { title: task.title }));
              if (task.paymentMethod === 'wallet') users = users.map((u) => (u.id === poster.id ? { ...u, wallet: u.wallet - diff } : u));
            } else if (diff < 0) {
              txs.push(tx(poster.id, 'escrow_refund', -diff, 'Escrow adjusted to accepted offer: {title}', task.id, { title: task.title }));
              users = users.map((u) => (u.id === poster.id ? { ...u, wallet: u.wallet - diff } : u));
            }
            return {
              users,
              tasks: s.tasks.map((t) => (t.id === task.id ? { ...t, doerId: doer.id, budget: offer.amount, status: 'in_progress', acceptedAt: now() } : t)),
              offers: s.offers.map((o) => (o.taskId === task.id && o.status === 'pending' ? { ...o, status: o.id === offerId ? 'accepted' : 'declined' } : o)),
              transactions: [...txs, ...s.transactions],
              notifications: [notify(doer.id, '🎉 {name} accepted your offer on “{title}”. It\'s in progress!', `/task/${task.id}`, 'task', { name: poster.name, title: task.title }), ...s.notifications],
              messages: [...s.messages, sys(`task:${task.id}`, '{poster} accepted {doer}\'s offer of {amount}. Task is now in progress.', { poster: poster.name, doer: doer.name, amount: money(offer.amount) })],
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
            recipients = [t.posterId, t.doerId].filter((x): x is string => !!x && x !== me.id);
            link = `/chat/${id}`;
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
            tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, status: 'pending_review', proof: { ...proof, submittedAt: now() }, autoApproveAt: now() + AUTO_APPROVE_HOURS * HOUR } : t)),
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
          if (!task || !me || !task.doerId || (me.id !== task.posterId && me.id !== task.doerId) || !['in_progress', 'pending_review'].includes(task.status)) return '';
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
          if (!d || !task || d.resolved || d.tier !== 3 || meUser()?.role !== 'support') return;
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
          set((s) => ({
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

        markNotificationsRead: () => set((s) => ({ notifications: s.notifications.map((n) => (n.userId === s.meId ? { ...n, read: true } : n)) })),

        tick: () => {
          const s = get();
          const t = now();
          for (const task of s.tasks) {
            if (task.status === 'pending_review' && task.autoApproveAt && t >= task.autoApproveAt) {
              set((s) => settle(s, task, 100, 'No response within 48 hours. Escrow auto-released to the doer. ⏱️'));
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
      name: 'egeza-v2',
      partialize: (s) => {
        const { now: _n, ...rest } = s as Store;
        void _n;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as unknown as State;
      },
    },
  ),
);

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

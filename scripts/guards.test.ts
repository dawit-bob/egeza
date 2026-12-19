// Security/logic tests for store guards. Run: npx tsx guards.test.ts
import { useStore } from '../src/store';
let pass = 0, fail = 0;
const ok = (c: boolean, m: string) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const S = () => useStore.getState();
const as = (id: string) => S().login(id);
const wallet = (id: string) => S().users.find((u) => u.id === id)!.wallet;
const task = (id: string) => S().tasks.find((t) => t.id === id)!;
S().resetDemo();

// 1. Non-poster cannot accept an offer
as('u_hanna'); let r = S().acceptOffer('o1'); ok(!!r.error && task('task_shelves').status === 'open', 'doer accepted offer on someone else\'s task');
// 2. Poster cannot offer on own task
as('u_luna'); const before = S().offers.length; S().makeOffer('task_shelves', 100, 'self offer test'); ok(S().offers.length === before, 'poster offered on own task');
// 3. Invalid amounts rejected
as('u_abel'); S().makeOffer('task_garden', -50, 'negative offer'); S().makeOffer('task_garden', NaN, 'nan offer'); S().makeOffer('task_garden', 5e9, 'huge offer');
ok(!S().offers.some((o) => o.taskId === 'task_garden'), 'invalid offer amount accepted');
// 4. Support cannot post tasks; invalid budgets rejected
as('u_support'); ok(typeof S().postTask({ title: 'x task title', description: '', category: 'other', location: 'A', remote: false, dueDate: Date.now(), budget: 100, paymentMethod: 'telebirr', requiresPhoto: false }) === 'object', 'support posted task');
as('u_luna'); ok(typeof S().postTask({ title: 'Bad budget', description: '', category: 'other', location: 'A', remote: false, dueDate: Date.now(), budget: -10, paymentMethod: 'telebirr', requiresPhoto: false }) === 'object', 'negative budget accepted');
// 5. Only Chapa, CBE Birr or telebirr accepted as payment
ok(typeof S().postTask({ title: 'Wallet pay', description: '', category: 'other', location: 'A', remote: false, dueDate: Date.now(), budget: 500, paymentMethod: 'wallet', requiresPhoto: false }) === 'object', 'non-Chapa/CBE/telebirr payment accepted');
ok(typeof S().postTask({ title: 'Chapa pay ok', description: '', category: 'other', location: 'A', remote: false, dueDate: Date.now(), budget: 500, paymentMethod: 'chapa', requiresPhoto: false }) !== 'object', 'chapa payment rejected');
// 6. Only the doer can submit completion; only poster can approve
as('u_abel'); S().submitCompletion('task_clean', { photos: ['data:image/jpeg;base64,AAA'], note: 'hack', geo: null }); ok(task('task_clean').status === 'in_progress', 'non-doer submitted completion');
as('u_hanna'); S().approveCompletion('task_laptop'); ok(task('task_laptop').status === 'pending_review', 'doer approved own work');
as('u_abel'); S().approveCompletion('task_laptop'); ok(task('task_laptop').status === 'pending_review', 'outsider approved work');
// 7. Photo required is enforced
as('u_hanna'); S().submitCompletion('task_clean', { photos: [], note: 'done', geo: null }); ok(task('task_clean').status === 'in_progress', 'completion without required photo');
S().submitCompletion('task_clean', { photos: ['javascript:alert(1)'], note: 'done', geo: null }); ok(task('task_clean').status === 'in_progress', 'non-image proof accepted');
// 8. Double approval does not pay twice
as('u_luna'); const h0 = wallet('u_hanna'); S().approveCompletion('task_laptop'); const h1 = wallet('u_hanna'); S().approveCompletion('task_laptop');
ok(h1 - h0 === 570 && wallet('u_hanna') === h1, `payout wrong or doubled (${h1 - h0})`);
// 9. Outsider cannot open dispute; parties can; escrow locks
as('u_abel'); ok(S().openDispute('task_clean', 'Other', 'outsider dispute attempt') === '', 'outsider opened dispute');
as('u_luna'); const did = S().openDispute('task_clean', 'Poor quality work', 'Balcony skipped and windows streaky');
ok(!!did && task('task_clean').escrow === 'locked', 'dispute did not lock escrow');
// 10. Only opener can accept auto-suggestion; proposer can't accept own settlement; other party can
as('u_hanna'); S().acceptAutoSuggestion(did); ok(!S().disputes.find((d) => d.id === did)!.resolved, 'non-opener accepted auto suggestion');
S().proposeSettlement(did, 50); ok(!S().disputes.find((d) => d.id === did)!.settlementOffer, 'settlement proposed during Tier 1');
S().escalate(did); S().proposeSettlement(did, 33); ok(!S().disputes.find((d) => d.id === did)!.settlementOffer, 'odd settlement % accepted');
S().proposeSettlement(did, 75); S().acceptSettlement(did); ok(!S().disputes.find((d) => d.id === did)!.resolved, 'proposer accepted own settlement');
as('u_abel'); S().acceptSettlement(did); ok(!S().disputes.find((d) => d.id === did)!.resolved, 'outsider accepted settlement');
as('u_luna'); const l0 = wallet('u_luna'), hh0 = wallet('u_hanna'); S().acceptSettlement(did);
ok(wallet('u_luna') - l0 === 225 && Math.abs(wallet('u_hanna') - hh0 - 641.25) < 0.01, `split payout wrong (${wallet('u_luna') - l0}, ${wallet('u_hanna') - hh0})`);
// 11. Messaging only for members
const m0 = S().messages.length; as('u_yonas'); S().sendMessage('task:task_clean', 'sneaky'); ok(S().messages.length === m0, 'outsider sent chat message');
// 12. Support decision only by support at Tier 3
as('u_luna'); S().acceptOffer('o1'); as('u_abel'); S().submitCompletion('task_shelves', { photos: ['data:image/png;base64,AAA'], note: 'done', geo: null });
as('u_luna'); const d2 = S().openDispute('task_shelves', 'Other', 'TV is crooked on the wall');
as('u_luna'); S().supportDecide(d2, 0, 'self-decided'); ok(!S().disputes.find((d) => d.id === d2)!.resolved, 'member issued support decision');
S().escalate(d2); S().escalate(d2); as('u_support'); S().supportDecide(d2, 60, 'Partial work verified');
ok(S().disputes.find((d) => d.id === d2)!.resolved?.doerPercent === 60 && task('task_shelves').escrow === 'split', 'support decision failed');
// 13. Reviews: once only, stars clamped
as('u_luna'); S().leaveReview('task_shelves', 99, 'x'); S().leaveReview('task_shelves', 5, 'again');
ok(S().reviews.filter((r) => r.taskId === 'task_shelves' && r.fromId === 'u_luna').length === 1 && S().reviews.find((r) => r.taskId === 'task_shelves')!.stars === 5, 'review duplicated or not clamped');
// 14. Withdraw limits
r = S().withdraw(1e12, 'telebirr'); ok(!!r.error, 'huge withdraw allowed'); r = S().withdraw(-5, 'telebirr'); ok(!!r.error, 'negative withdraw allowed');
// 15. Auto-approval after 48h
as('u_luna'); S().resetDemo(); as('u_luna'); const hz = wallet('u_hanna'); S().fastForward(48); ok(task('task_laptop').status === 'completed' && wallet('u_hanna') > hz, 'auto-approve failed');
// 16. Dispute auto-escalation 12h → Tier 2, 24h → Tier 3
const d3 = S().openDispute('task_clean', 'Other', 'nothing done at all'); S().fastForward(12); ok(S().disputes.find((d) => d.id === d3)!.tier === 2, 'no escalation to tier 2');
S().fastForward(24); ok(S().disputes.find((d) => d.id === d3)!.tier === 3, 'no escalation to tier 3');
// 17. Cancel refunds and only by poster
S().resetDemo(); as('u_abel'); S().cancelTask('task_shelves'); ok(task('task_shelves').status === 'open', 'non-poster cancelled');
as('u_luna'); const lw = wallet('u_luna'); S().cancelTask('task_shelves'); ok(task('task_shelves').status === 'cancelled' && wallet('u_luna') - lw === 1200, 'cancel refund wrong');
console.log(`guards: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

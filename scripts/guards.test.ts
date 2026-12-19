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

// ── v2 ──────────────────────────────────────────────
const user = (id: string) => S().users.find((u) => u.id === id)!;
const pts = (id: string) => user(id).points;
const NT = (o: Partial<Parameters<ReturnType<typeof S>['postTask']>[0]> = {}) => ({ title: 'Test task title', description: '', category: 'other', location: 'Bole', remote: false, dueDate: S().now() + 3600_000, budget: 500, paymentMethod: 'telebirr', requiresPhoto: false, ...o });
// 18. Fayda: unverified members cannot post; bad / duplicate FAN rejected
S().resetDemo(); S().register('New Person', 'Bole', []);
ok(typeof S().postTask(NT()) === 'object', 'unverified member posted');
ok(!!S().verifyFayda('123').error, 'short FAN accepted');
ok(!!S().verifyFayda('111111111111').error, 'repeated-digit FAN accepted');
ok(!!S().verifyFayda('100000001001').error, 'duplicate FAN accepted');
ok(!S().verifyFayda('2345 6789 0123').error && S().users.find((u) => u.name === 'New Person')!.verified.id, 'valid FAN rejected');
ok(typeof S().postTask(NT()) === 'string', 'verified member could not post');
ok(!S().users.some((u) => JSON.stringify(u.fayda ?? '').includes('234567890123')), 'full FAN stored');
// 19. Block: no offers, no accepting, no chat across a block
S().resetDemo(); as('u_luna'); S().block('u_abel');
as('u_abel'); const ob = S().offers.length; S().makeOffer('task_party', 900, 'blocked offer try'); ok(S().offers.length === ob, 'blocked user made offer');
as('u_luna'); r = S().acceptOffer('o1'); ok(!!r.error && task('task_shelves').status === 'open', 'accepted offer from blocked user');
as('u_luna'); S().block('u_luna'); ok(!user('u_luna').blocked.includes('u_luna'), 'self block');
// 20. Reports, ladder and appeals
S().resetDemo(); as('u_luna'); ok(!!S().report('u_luna', 'Other', 'self report text').error, 'self report');
ok(!S().report('u_yonas', 'Fraud or scam', 'asked for cash outside app').error, 'valid report failed');
ok(!!S().report('u_yonas', 'Fraud or scam', 'again again again').error, 'duplicate open report');
ok(!!S().report('u_yonas', 'Made up reason', 'xxxxxxxxxxxx').error, 'unknown reason accepted');
const rid = S().reports.find((x) => x.reporterId === 'u_luna')!.id;
S().resolveReport(rid, 'sanction'); ok(S().reports.find((x) => x.id === rid)!.status === 'open', 'non-admin resolved report');
S().sanctionUser('u_yonas', 'x'); ok(!S().sanctions.some((x) => x.userId === 'u_yonas'), 'non-admin sanctioned');
as('u_admin'); S().resolveReport(rid, 'sanction'); ok(S().sanctions.filter((x) => x.userId === 'u_yonas').map((x) => x.level).join() === 'warning', 'first step not warning');
as('u_yonas'); ok(typeof S().postTask(NT()) === 'string', 'warned user blocked from posting');
as('u_admin'); S().sanctionUser('u_yonas', 'Second offence'); ok(S().sanctions.some((x) => x.userId === 'u_yonas' && x.level === 'suspension'), 'second step not suspension');
as('u_yonas'); ok(typeof S().postTask(NT()) === 'object', 'suspended user posted');
const ofc = S().offers.length; S().makeOffer('task_shelves', 1000, 'suspended offer'); ok(S().offers.length === ofc, 'suspended user offered');
const sus = S().sanctions.find((x) => x.userId === 'u_yonas' && x.level === 'suspension')!;
ok(!!S().appeal(sus.id, 'short').error, 'too-short appeal');
ok(!S().appeal(sus.id, 'It was a misunderstanding, please review.').error, 'appeal failed');
ok(!!S().appeal(sus.id, 'Second appeal on the same thing').error, 'double appeal');
as('u_luna'); S().decideAppeal(sus.id, true, ''); ok(S().sanctions.find((x) => x.id === sus.id)!.active, 'non-admin decided appeal');
as('u_admin'); S().decideAppeal(sus.id, true, 'ok'); ok(!S().sanctions.find((x) => x.id === sus.id)!.active, 'overturn failed');
as('u_yonas'); ok(typeof S().postTask(NT()) === 'string', 'user still blocked after overturn');
S().fastForward(24 * 8);
as('u_admin'); S().sanctionUser('u_yonas', 'Third'); S().sanctionUser('u_yonas', 'Fourth');
ok(S().sanctions.some((x) => x.userId === 'u_yonas' && x.level === 'ban' && x.active), 'ladder did not reach ban');
as('u_yonas'); ok(typeof S().postTask(NT()) === 'object', 'banned user posted');
// 21. Points for completion + rating, with anti-collusion limits
S().resetDemo(); as('u_luna'); const h0p = pts('u_hanna'), l0p = pts('u_luna');
S().approveCompletion('task_laptop'); ok(pts('u_hanna') - h0p === 20 && pts('u_luna') - l0p === 5, `completion points wrong (${pts('u_hanna') - h0p}, ${pts('u_luna') - l0p})`);
S().leaveReview('task_laptop', 5, 'great'); ok(pts('u_hanna') - h0p === 30, 'rating points wrong');
S().approveCompletion('task_laptop'); ok(pts('u_hanna') - h0p === 30, 'points doubled on repeat approval');
// same pair, 2nd and 3rd task in 30 days: only pairLimit (2) rewarded in total
const farm = () => { as('u_luna'); const id = S().postTask(NT({ budget: 200 })) as string; as('u_hanna'); S().makeOffer(id, 200, 'farm offer'); as('u_luna'); S().acceptOffer(S().offers.find((o) => o.taskId === id)!.id); as('u_hanna'); S().startWork(id); S().submitCompletion(id, { photos: [], note: 'done' }); as('u_luna'); S().approveCompletion(id); return id; };
S().fastForward(25); const f1 = farm(); const f2 = farm();
ok(!!task(f1).pointsAwarded && !task(f2).pointsAwarded, 'pair limit not enforced');
// daily cap
S().resetDemo(); const capUser = 'u_abel'; as('u_luna');
S().fastForward(0); useStore.setState((s) => ({ pointsLog: [{ id: 'x', userId: capUser, amount: 55, label: 'Completed “{title}”', params: { title: 'x' }, createdAt: s.now() }, ...s.pointsLog] }));
const a0 = pts(capUser); const cid = S().postTask(NT({ budget: 300 })) as string; as(capUser); S().makeOffer(cid, 300, 'cap test offer'); as('u_luna'); S().acceptOffer(S().offers.find((o) => o.taskId === cid)!.id); as(capUser); S().startWork(cid); S().submitCompletion(cid, { photos: [], note: 'done' }); as('u_luna'); S().approveCompletion(cid);
ok(pts(capUser) - a0 === 5, `daily cap not enforced (${pts(capUser) - a0})`);
// small tasks earn nothing
S().resetDemo(); as('u_luna'); const sid = S().postTask(NT({ budget: 60 })) as string; as('u_abel'); S().makeOffer(sid, 60, 'small task'); as('u_luna'); S().acceptOffer(S().offers.find((o) => o.taskId === sid)!.id); as('u_abel'); const sp = pts('u_abel'); S().startWork(sid); S().submitCompletion(sid, { photos: [], note: 'ok' }); as('u_luna'); S().approveCompletion(sid); ok(pts('u_abel') === sp, 'tiny task earned points');
// 22. Redeem and donate
S().resetDemo(); as('u_yonas'); ok(!!S().redeem('c2').error && pts('u_yonas') === 60, 'redeemed without enough points');
const st0 = S().coupons.find((c) => c.id === 'c3')!.stock; const rr = S().redeem('c3'); ok(!!rr.code && pts('u_yonas') === 20 && S().coupons.find((c) => c.id === 'c3')!.stock === st0 - 1, 'redeem failed');
ok(!!S().donate('ch1', 5).error, 'donation under minimum'); ok(!!S().donate('ch1', 1000).error, 'donated more than balance');
ok(!S().donate('ch1', 10).error && pts('u_yonas') === 10, 'donation failed');
as('u_admin'); useStore.setState((s) => ({ users: s.users.map((u) => (u.id === 'u_admin' ? { ...u, points: 999 } : u)) })); ok(!!S().redeem('c3').error, 'admin redeemed');
// 23. Cancellation rules
S().resetDemo(); as('u_luna'); S().acceptOffer('o1'); // Abel, 1100
ok(!!S().reportNoShow('task_shelves').error, 'no-show allowed before agreed time');
r = S().posterCancel('task_shelves'); ok(!r.error && !!task('task_shelves').cancelRequest, 'poster cancel request failed');
as('u_hanna'); S().respondCancel('task_shelves', true); ok(task('task_shelves').status === 'in_progress', 'non-doer answered cancel');
as('u_abel'); const lw2 = wallet('u_luna'); S().respondCancel('task_shelves', true);
ok(task('task_shelves').status === 'cancelled' && wallet('u_luna') - lw2 === 1100, 'waived cancel not fully refunded');
S().resetDemo(); as('u_luna'); S().acceptOffer('o1'); S().posterCancel('task_shelves'); as('u_abel'); const aw = wallet('u_abel'), lw3 = wallet('u_luna'); S().respondCancel('task_shelves', false);
ok(wallet('u_abel') - aw === 110 && wallet('u_luna') - lw3 === 990, `cancel fee wrong (${wallet('u_abel') - aw}, ${wallet('u_luna') - lw3})`);
S().resetDemo(); as('u_luna'); S().acceptOffer('o1'); S().posterCancel('task_shelves'); S().fastForward(12); ok(task('task_shelves').status === 'cancelled', 'cancel fee not auto-applied');
// doer cancels → reopen, full amount kept safe, penalty, offers back to pending
S().resetDemo(); as('u_luna'); S().acceptOffer('o1'); as('u_abel'); r = S().doerCancel('task_shelves');
ok(!r.error && task('task_shelves').status === 'open' && !task('task_shelves').doerId && task('task_shelves').escrow === 'held' && task('task_shelves').budget === 1100, 'doer cancel did not reopen safely');
ok(S().offers.find((o) => o.id === 'o2')!.status === 'pending' && S().offers.find((o) => o.id === 'o1')!.status === 'withdrawn', 'offers not restored');
ok(S().reviews.some((x) => x.kind === 'penalty' && x.toId === 'u_abel'), 'no rating penalty');
as('u_luna'); S().acceptOffer('o2'); as('u_hanna'); S().doerCancel('task_shelves');
// second cancellation within 30 days → warning
S().resetDemo(); as('u_yonas'); S().acceptOffer('o3'); as('u_abel'); S().doerCancel('task_move');
as('u_luna'); S().acceptOffer('o1'); as('u_abel'); S().doerCancel('task_shelves');
ok(S().sanctions.some((x) => x.userId === 'u_abel' && x.level === 'warning' && x.by === 'auto'), 'repeated cancellations gave no warning');
// no-show after agreed time + 30 min
S().resetDemo(); as('u_luna'); S().acceptOffer('o1'); S().fastForward(24 * 3 + 1); r = S().reportNoShow('task_shelves'); ok(!r.error && task('task_shelves').status === 'open', 'no-show failed');
// once started, cancels go to dispute
S().resetDemo(); as('u_luna'); S().acceptOffer('o1'); as('u_abel'); S().startWork('task_shelves');
ok(!!S().doerCancel('task_shelves').error, 'doer cancelled after start'); as('u_luna'); ok(!!S().posterCancel('task_shelves').error, 'poster cancelled after start');
// 24. Points-paid tasks
S().resetDemo(); as('u_yonas'); ok(typeof S().postTask(NT({ currency: 'PTS', budget: 500 })) === 'object', 'points task over balance');
const pid = S().postTask(NT({ currency: 'PTS', budget: 50 })) as string; ok(pts('u_yonas') === 10 && task(pid).currency === 'PTS', 'points not held');
S().cancelTask(pid); ok(pts('u_yonas') === 60, 'points not returned on cancel');
const pid2 = S().postTask(NT({ currency: 'PTS', budget: 40 })) as string; as('u_abel'); S().makeOffer(pid2, 40, 'points job'); as('u_yonas'); S().acceptOffer(S().offers.find((o) => o.taskId === pid2)!.id);
as('u_abel'); const ap = pts('u_abel'), aw2 = wallet('u_abel'); S().doerCancel(pid2); ok(task(pid2).status === 'open' && pts('u_yonas') === 20, 'points task reopen wrong');
as('u_yonas'); S().acceptOffer(S().offers.find((o) => o.taskId === pid2 && o.status === 'pending')?.id ?? 'x');
S().cancelTask(pid2); ok(pts('u_yonas') === 60 && pts('u_abel') === ap && wallet('u_abel') === aw2, 'points refund after reopen wrong');
// 25. Admin-only content, safe links
S().resetDemo(); as('u_luna'); ok(!!S().saveAd({ id: '', title: 'Hack', text: '', cta: '', url: '', placement: 'feed', color: '#fff000', active: true, impressions: 0, clicks: 0 }).error, 'member saved ad');
as('u_admin'); ok(!!S().saveAd({ id: '', title: 'Bad link', text: '', cta: '', url: 'javascript:alert(1)', placement: 'feed', color: '#ffffff', active: true, impressions: 0, clicks: 0 }).error, 'javascript: link accepted');
ok(!S().saveAd({ id: '', title: 'Good', text: 't', cta: 'Go', url: 'https://example.com', placement: 'both', color: '#ffffff', active: true, impressions: 0, clicks: 0 }).error, 'valid ad rejected');
ok(!!S().saveCharity({ id: '', name: 'No Reg', regNo: '', about: '', active: true }).error, 'unregistered charity accepted');
ok(!!S().saveCoupon({ id: '', partnerId: 'nope', title: 'Bad coupon', cost: 10, stock: 1, validDays: 1, active: true }).error, 'coupon for unknown partner');
// 26. Trips
S().resetDemo(); as('u_abel'); ok(typeof S().postTask(NT({ tripId: 'trip1', category: 'delivery' })) === 'object', 'requested on own trip');
as('u_luna'); const tq = S().postTask(NT({ tripId: 'trip1', category: 'delivery', budget: 200 })) as string; ok(typeof tq === 'string', 'trip request failed');
as('u_hanna'); const ofh = S().offers.length; S().makeOffer(tq, 150, 'stealing trip request'); ok(S().offers.length === ofh, 'offered on trip request');
ok(!!S().acceptTripRequest(tq).error, 'non-owner accepted trip request');
as('u_abel'); ok(!S().acceptTripRequest(tq).error && task(tq).doerId === 'u_abel', 'owner could not accept');
as('u_luna'); const tq2 = S().postTask(NT({ tripId: 'trip1', category: 'delivery', budget: 100 })) as string; const lwt = wallet('u_luna');
as('u_abel'); S().closeTrip('trip1'); ok(task(tq2).status === 'cancelled' && wallet('u_luna') - lwt === 100 && task(tq).status === 'in_progress', 'closing trip handled requests wrong');
// 27. Live share
S().resetDemo(); as('u_abel'); ok(typeof S().startShare('task_clean', 'Mum', '+251911223344') === 'object', 'non-party shared task');
as('u_hanna'); const sh = S().startShare('task_clean', 'Saba', '+251911000111'); ok(typeof sh === 'string', 'party share failed');
as('u_luna'); S().stopShare(sh as string); ok(S().shares.find((x) => x.id === sh)!.active, 'other user stopped share');
// 28. Privacy: location not kept when sharing is off; turning places off deletes them
S().resetDemo(); as('u_luna'); S().acceptOffer('o1'); as('u_abel'); S().setPrivacy({ shareLocation: false }); S().startWork('task_shelves', { lat: 9, lng: 38, accuracy: 5 }); ok(!task('task_shelves').startGeo, 'location saved while sharing off');
S().setPrivacy({ savePlaces: false }); ok(user('u_abel').places.length === 0, 'places kept after opting out');
ok(!!S().addPlace('Gym', 'Bole', '💪').error, 'place added while opted out');
// 29. Free favors: no money moves, points go to the helper, no disputes
S().resetDemo(); as('u_luna'); const lw0 = wallet('u_luna');
const fid = S().postTask(NT({ currency: 'FREE', budget: 0, paymentMethod: 'none', category: 'care' })) as string;
ok(typeof fid === 'string' && task(fid).escrow === 'none' && wallet('u_luna') === lw0, 'free favor moved money');
as('u_hanna'); S().makeOffer(fid, 999, 'I can help'); ok(S().offers.find((o) => o.taskId === fid)?.amount === 0, 'free favor offer carried an amount');
as('u_luna'); S().acceptOffer(S().offers.find((o) => o.taskId === fid)!.id);
ok(S().openDispute(fid, 'Other', 'trying to dispute a favor') === '', 'dispute opened on free favor');
as('u_hanna'); const hp0 = pts('u_hanna'), hw0 = wallet('u_hanna'); S().startWork(fid, null); S().submitCompletion(fid, { photos: [], note: 'walked', geo: null });
as('u_luna'); S().approveCompletion(fid);
ok(task(fid).status === 'completed' && pts('u_hanna') > hp0 && wallet('u_hanna') === hw0, 'free favor completion wrong');
// 30. Groups: address check by admin only; group tasks need membership
S().resetDemo(); as('u_abel'); ok(typeof S().postTask(NT({ groupId: 'g_atlas' })) === 'object', 'non-member posted to group');
ok(!S().joinGroup('g_atlas', 'C-7').error, 'join request failed');
ok(!!S().joinGroup('g_atlas', 'C-7').error, 'double join request');
S().decideMember('g_atlas', 'u_abel', true); ok(S().groups.find((g) => g.id === 'g_atlas')!.members.find((m) => m.userId === 'u_abel')!.status === 'pending', 'member approved own address');
ok(!!S().saveGroup({ name: 'Fake group', kind: 'building', area: 'Bole', about: '' }).error, 'member created group');
as('u_admin'); S().decideMember('g_atlas', 'u_abel', true); ok(S().groups.find((g) => g.id === 'g_atlas')!.members.find((m) => m.userId === 'u_abel')!.status === 'verified', 'admin could not verify address');
as('u_abel'); ok(typeof S().postTask(NT({ groupId: 'g_atlas' })) === 'string', 'verified member could not post to group');
// 31. Give and borrow board
S().resetDemo(); as('u_abel'); ok(!!S().requestItem('it2', 'mine').error, 'owner requested own item');
ok(!!S().requestItem('it3', 'group item').error, 'non-member requested group item');
as('u_luna'); ok(!S().requestItem('it1', 'I need it').error, 'request failed'); ok(!!S().requestItem('it1', 'again').error, 'double request');
ok(!!S().reserveItem('it1', 'u_luna').error, 'requester reserved item');
as('u_hanna'); const hpi = pts('u_hanna'); ok(!S().reserveItem('it1', 'u_luna').error, 'owner could not reserve');
as('u_luna'); ok(!!S().completeItem('it1').error, 'receiver completed item');
as('u_hanna'); S().completeItem('it1'); ok(S().items.find((x) => x.id === 'it1')!.status === 'done' && pts('u_hanna') > hpi, 'giving item gave no points');
ok(typeof S().postItem({ kind: 'give', title: 'Bad photo', description: '', category: 'Clothes', area: 'Sarbet', photo: 'javascript:alert(1)' }) === 'string' && !S().items[0].photo, 'non-image photo kept');
as('u_luna'); S().removeItem('it2'); ok(S().items.some((x) => x.id === 'it2'), 'non-owner removed item');
as('u_admin'); S().removeItem('it2'); ok(!S().items.some((x) => x.id === 'it2'), 'admin could not remove item');
// 32. SOS and admin points
S().resetDemo(); as('u_luna'); S().acceptOffer('o1'); const rep0 = S().reports.length; S().sos('task_shelves');
ok(S().reports.length === rep0 + 1 && S().notifications.some((n) => n.userId === 'u_admin' && n.kind === 'safety'), 'SOS did not alert');
ok(!!S().adjustPoints('u_luna', 1000, 'self gift').error, 'member adjusted points');
as('u_admin'); ok(!!S().adjustPoints('u_luna', -999999, 'too much').error, 'huge negative adjust');
const lp = pts('u_luna'); ok(!S().adjustPoints('u_luna', -20, 'cheating reversal').error && pts('u_luna') === lp - 20, 'admin adjust failed');
{
// 33. Rides: seats, escrow and refunds
S().resetDemo(); as('u_abel'); ok(!!S().bookRide('ride1', 1, 'telebirr').error, 'driver booked own ride');
as('u_luna'); ok(!!S().bookRide('ride1', 9, 'telebirr').error, 'overbooked seats'); ok(!!S().bookRide('ride1', 1, 'wallet').error, 'bad payment method');
const lw = wallet('u_luna'); ok(!S().bookRide('ride1', 2, 'telebirr').error, 'booking failed'); ok(!!S().bookRide('ride1', 1, 'telebirr').error, 'double booking');
const bk = () => S().rides.find((r) => r.id === 'ride1')!.bookings.find((b) => b.userId === 'u_luna')!;
ok(!!S().decideBooking('ride1', bk().id, true).error, 'rider confirmed own booking');
as('u_abel'); ok(!S().decideBooking('ride1', bk().id, true).error && bk().status === 'confirmed', 'driver could not confirm');
ok(!!S().completeRide('ride1').error, 'ride finished before departure');
const aw = wallet('u_abel'); S().fastForward(40); ok(!S().completeRide('ride1').error && wallet('u_abel') - aw === 120 && wallet('u_luna') === lw, 'ride payout wrong');
S().resetDemo(); as('u_luna'); const lw2 = wallet('u_luna'); S().bookRide('ride1', 1, 'chapa'); S().cancelBooking('ride1', bk().id); ok(wallet('u_luna') - lw2 === 60 && bk().status === 'cancelled', 'ride cancel refund wrong');
S().bookRide('ride1', 1, 'chapa'); as('u_abel'); const lw3 = wallet('u_luna'); S().cancelRide('ride1'); ok(wallet('u_luna') - lw3 === 60, 'driver cancel did not refund');
as('u_luna'); ok(typeof S().offerRide({ from: 'Bole', to: 'Piassa', departAt: S().now() - 1000, seats: 2, price: 50, currency: 'ETB', repeat: [], note: '' }) === 'object', 'ride in the past accepted');
ok(typeof S().offerRide({ from: 'Bole', to: 'Piassa', departAt: S().now() + 3600_000, seats: 2, price: -5, currency: 'ETB', repeat: [], note: '' }) === 'object', 'negative ride price');
const lp0 = pts('u_luna'); const pr = S().offerRide({ from: 'Bole', to: 'Piassa', departAt: S().now() + 3600_000, seats: 2, price: 30, currency: 'PTS', repeat: [9, 1], note: '' }) as string;
ok(S().rides.find((r) => r.id === pr)!.repeat.join() === '1', 'bad weekday kept');
as('u_hanna'); const hp = pts('u_hanna'); S().bookRide(pr, 1, ''); ok(pts('u_hanna') === hp - 30, 'points not held for ride');
as('u_luna'); S().decideBooking(pr, S().rides.find((r) => r.id === pr)!.bookings[0].id, false); ok(pts('u_hanna') === hp && pts('u_luna') === lp0, 'decline did not refund points');
// 34. Companions
S().resetDemo(); as('u_luna'); ok(!!S().joinMeetup('mu1').error, 'host joined own meetup');
as('u_abel'); ok(!S().joinMeetup('mu1').error, 'join failed'); ok(!!S().joinMeetup('mu1').error, 'double join');
ok(!!S().decideJoin('mu1', 'u_abel', true).error, 'joiner approved self');
as('u_luna'); ok(!S().decideJoin('mu1', 'u_abel', true).error, 'host approve failed');
as('u_yonas'); const mc = S().messages.length; S().sendMessage('meet:mu1', 'let me in'); ok(S().messages.length === mc, 'outsider wrote in meetup chat');
as('u_abel'); S().sendMessage('meet:mu1', 'see you'); ok(S().messages.length === mc + 1, 'approved member could not chat');
// 35. Care verification gate
S().resetDemo(); as('u_luna'); const care = S().postTask(NT({ category: 'care', currency: 'FREE', budget: 0, paymentMethod: 'none' })) as string;
as('u_abel'); S().makeOffer(care, 0, 'I can babysit'); ok(!S().offers.some((o) => o.taskId === care), 'unverified offered on care task');
ok(!!S().applyCareCheck([{ name: 'A B', phone: '123' }], 'X').error, 'weak care application accepted');
ok(!S().applyCareCheck([{ name: 'Ref One', phone: '+251911111111' }, { name: 'Ref Two', phone: '+251922222222' }], 'AAPC-1234').error, 'care application failed');
S().decideCareCheck('u_abel', true); ok(user('u_abel').careCheck!.status === 'pending', 'member approved own care check');
as('u_admin'); S().decideCareCheck('u_abel', true); as('u_abel'); S().makeOffer(care, 0, 'I can babysit'); ok(S().offers.some((o) => o.taskId === care), 'verified carer could not offer');
// 36. Awards and challenges
S().resetDemo(); as('u_luna'); ok(!!S().nominate('u_luna', 'I am very kind to everyone').error, 'self nomination');
ok(!S().nominate('u_abel', 'Helped me move my sofa for free').error, 'nomination failed'); ok(!!S().nominate('u_hanna', 'Second nomination this month').error, 'two nominations in a month');
const m0 = S().nominations[0].month; ok(!!S().pickAward(m0, 'u_abel', 'Great helper').error, 'member picked award');
as('u_admin'); ok(!!S().pickAward(m0, 'u_yonas', 'Not nominated').error, 'un-nominated winner'); const ap0 = pts('u_abel');
ok(!S().pickAward(m0, 'u_abel', 'Great helper').error && pts('u_abel') === ap0 + 200, 'award failed'); ok(!!S().pickAward(m0, 'u_hanna', 'Second winner').error, 'two winners in a month');
as('u_abel'); ok(!!S().claimChallenge('ch1').error, 'claimed unfinished challenge');
as('u_luna'); ok(!!S().saveChallenge({ title: 'Hack challenge', metric: 'favors', target: 1, reward: 1000, startAt: S().now(), endAt: S().now() + 1e9 }).error, 'member created challenge');
// 37. Events: RSVP, attendance and points
S().resetDemo(); as('u_abel'); ok(!!S().rsvpEvent('ev1', true).error, 'non-member joined group event');
ok(!S().rsvpEvent('ev2', true).error, 'rsvp failed');
as('u_hanna'); S().markAttendance('ev2', 'u_abel', true); ok(!S().events.find((e) => e.id === 'ev2')!.attendees.find((a) => a.userId === 'u_abel')!.attended, 'attendance marked before start');
ok(!!S().closeEvent('ev2').error, 'event closed before start');
S().fastForward(24 * 7); as('u_abel'); S().markAttendance('ev2', 'u_abel', true); ok(!S().events.find((e) => e.id === 'ev2')!.attendees.find((a) => a.userId === 'u_abel')!.attended, 'attendee marked self');
as('u_hanna'); S().markAttendance('ev2', 'u_abel', true); const ae = pts('u_abel'); ok(!S().closeEvent('ev2').error && pts('u_abel') === ae + 15, 'event points wrong');
// 38. Invites and urgent mode
S().resetDemo(); S().logout(); S().register('Selam Test', 'Bole', [], 'EGZ-LUNA'); const nid = S().meId!;
ok(user(nid).invitedBy === 'u_luna', 'invite code not linked'); const lpi = pts('u_luna'); S().tick(); ok(pts('u_luna') === lpi, 'invite rewarded before verification');
S().logout(); S().register('Bad Code', 'Bole', [], 'EGZ-NOPE'); ok(!user(S().meId!).invitedBy, 'unknown invite code linked');
as('u_luna'); ok(typeof S().postTask(NT({ urgent: true, dueDate: S().now() + 24 * 3600_000 })) === 'object', 'urgent task due tomorrow accepted');
const u1 = S().postTask(NT({ urgent: true, location: 'Kazanchis', dueDate: S().now() + 2 * 3600_000 })) as string; ok(task(u1).urgent === true && S().notifications.some((n) => n.userId === 'u_abel' && n.link === `/task/${u1}`), 'urgent did not alert nearby');
S().postTask(NT({ urgent: true, dueDate: S().now() + 3600_000 })); S().postTask(NT({ urgent: true, dueDate: S().now() + 3600_000 }));
ok(typeof S().postTask(NT({ urgent: true, dueDate: S().now() + 3600_000 })) === 'object', 'more than 3 urgent a week');
}
console.log(`guards: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

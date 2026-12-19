import type { Message, Notification, Offer, Review, Task, Transaction, User, Dispute, Report, Sanction, PointsEntry, Partner, Coupon, Redemption, Charity, Ad, Trip, LiveShare, Group, BoardItem, Ride, Meetup, Nomination, Award, Challenge, CommunityEvent } from './types';
import { HOUR, faydaHash, NOTIFY_KINDS, inviteCodeFor, monthKey } from './lib';

const D = 24 * HOUR;

export function seed(now: number) {
  type Base = Omit<User, 'points' | 'fayda' | 'blocked' | 'places' | 'privacy' | 'trustedContact'>;
  const base: Base[] = [
    { id: 'u_luna', name: 'Luna Solomon', avatarColor: '#00BCD4', bio: 'Busy professional in Bole. I post tasks so I can focus on what matters.', location: 'Bole, Addis Ababa', skills: ['Event planning'], role: 'member', verified: { phone: true, id: true }, joinedAt: now - 120 * D, wallet: 3500 },
    { id: 'u_abel', name: 'Abel Girma', avatarColor: '#FFC107', bio: 'Handyman and mover with 6 years of experience. Fast, careful and on time.', location: 'Kazanchis, Addis Ababa', skills: ['Handyman', 'Moving', 'Furniture assembly'], role: 'member', verified: { phone: true, id: true }, joinedAt: now - 300 * D, wallet: 1240 },
    { id: 'u_hanna', name: 'Hanna Bekele', avatarColor: '#7C4DFF', bio: 'Math & physics tutor, AAU graduate. I also help with laptops and phones.', location: 'Sarbet, Addis Ababa', skills: ['Tutoring', 'Tech help'], role: 'member', verified: { phone: true, id: true }, joinedAt: now - 90 * D, wallet: 860 },
    { id: 'u_yonas', name: 'Yonas Alemu', avatarColor: '#FF7043', bio: 'Café owner in Piassa.', location: 'Piassa, Addis Ababa', skills: [], role: 'member', verified: { phone: true, id: false }, joinedAt: now - 40 * D, wallet: 2000 },
    { id: 'u_support', name: 'Meron · Egeza Support', avatarColor: '#263238', bio: 'Egeza Human Support Specialist. I review Tier 3 disputes.', location: 'Egeza HQ', skills: [], role: 'support', verified: { phone: true, id: true }, joinedAt: now - 400 * D, wallet: 0 },
    { id: 'u_admin', name: 'Selam · Egeza Admin', avatarColor: '#00838F', bio: 'Egeza operations: safety reports, appeals, partners, rewards and ads.', location: 'Egeza HQ', skills: [], role: 'admin', verified: { phone: true, id: true }, joinedAt: now - 400 * D, wallet: 0 },
  ];
  const pts: Record<string, number> = { u_luna: 140, u_abel: 320, u_hanna: 210, u_yonas: 60 }; // u_yonas also has 60 held in task_bread
  const users: User[] = base.map((u, i) => ({
    ...u, verified: { ...u.verified, id: true },
    points: pts[u.id] ?? 0,
    fayda: { last4: String(1001 + i), hash: faydaHash(`10000000${1001 + i}`), verifiedAt: u.joinedAt },
    blocked: [],
    places: u.id === 'u_abel' ? [{ id: 'pl1', label: 'Sheger Fresh Market', area: 'Kazanchis', emoji: '🛒' }, { id: 'pl2', label: 'Gym', area: 'Bole', emoji: '💪' }] : [],
    privacy: { savePlaces: u.id === 'u_abel', shareLocation: u.id === 'u_abel' || u.id === 'u_hanna' },
    trustedContact: u.id === 'u_hanna' ? { name: 'Saba (sister)', phone: '+251911000111' } : null,
    notify: { push: false, sms: true, kinds: NOTIFY_KINDS },
    inviteCode: inviteCodeFor(u.id),
    careCheck: u.id === 'u_hanna' ? { status: 'verified' as const, refs: [{ name: 'Tigist A.', phone: '+251911223344' }, { name: 'Dawit K.', phone: '+251922334455' }], clearance: 'AAPC-2026-4471', at: now - 30 * D, decidedAt: now - 28 * D } : null,
  }));

  const t = (p: Partial<Task> & Pick<Task, 'id' | 'posterId' | 'title' | 'category' | 'budget'>): Task => ({
    description: '', location: 'Bole, Addis Ababa', remote: false, dueDate: now + 3 * D, status: 'open', escrow: 'held',
    paymentMethod: 'telebirr', requiresPhoto: true, createdAt: now - 5 * HOUR, reviewedBy: [], ...p,
  });

  const tasks: Task[] = [
    t({ id: 'task_shelves', posterId: 'u_luna', title: 'Mount 3 shelves and a TV in living room', category: 'handyman', budget: 1200, description: 'I have the shelves, brackets and a 55" TV. Need someone with a drill and a level. Concrete walls.', location: 'Bole Atlas, Addis Ababa', createdAt: now - 3 * HOUR }),
    t({ id: 'task_move', posterId: 'u_yonas', title: 'Help move café furniture (8 tables)', category: 'moving', budget: 2500, description: 'Moving tables and chairs from Piassa to Arat Kilo. I will pay for the truck. Need 2 strong people for ~3 hours.', location: 'Piassa, Addis Ababa', dueDate: now + 2 * D, createdAt: now - 9 * HOUR }),
    t({ id: 'task_tutor', posterId: 'u_yonas', title: 'Grade 12 math tutor, 2 sessions per week', category: 'tutoring', budget: 1800, description: 'My nephew is preparing for the national exam. Focus on calculus and statistics.', location: 'Online', remote: true, requiresPhoto: false, dueDate: now + 7 * D, createdAt: now - 26 * HOUR }),
    t({ id: 'task_clean', posterId: 'u_luna', title: 'Deep clean 2-bedroom apartment', category: 'cleaning', budget: 900, description: 'Kitchen, bathroom, windows and floors. Cleaning supplies provided.', location: 'Bole Medhanialem, Addis Ababa', status: 'in_progress', doerId: 'u_hanna', acceptedAt: now - 20 * HOUR, createdAt: now - 2 * D, dueDate: now + 1 * D }),
    t({ id: 'task_laptop', posterId: 'u_luna', title: 'Fix slow laptop & install Office', category: 'tech', budget: 600, description: 'Windows laptop takes 5 minutes to start. Please clean it up and install Office.', location: 'Bole, Addis Ababa', status: 'pending_review', doerId: 'u_hanna', acceptedAt: now - 2 * D, createdAt: now - 3 * D, dueDate: now,
      proof: { photos: [], note: 'Removed 14 startup apps, upgraded to SSD-friendly settings, installed Office and activated with your account. Boots in 35 seconds now.', submittedAt: now - 6 * HOUR, geo: { lat: 8.995, lng: 38.789, accuracy: 18 } },
      autoApproveAt: now + 42 * HOUR, requiresPhoto: false }),
    t({ id: 'task_delivery', posterId: 'u_luna', title: 'Pick up documents from Merkato and deliver', category: 'delivery', budget: 350, description: 'Envelope ready at the shop. Deliver to my office in Bole.', location: 'Merkato → Bole', status: 'completed', escrow: 'released', doerId: 'u_abel', acceptedAt: now - 9 * D, completedAt: now - 8 * D, createdAt: now - 10 * D, dueDate: now - 8 * D, reviewedBy: ['u_luna', 'u_abel'] }),
    t({ id: 'task_garden', posterId: 'u_yonas', title: 'Trim hedges and plant flowers at the café', category: 'garden', budget: 700, location: 'Piassa, Addis Ababa', dueDate: now + 4 * D, createdAt: now - 30 * 60000 }),
    t({ id: 'task_walk', posterId: 'u_luna', title: 'Walk my dog Bella for 30 minutes', category: 'care', budget: 0, currency: 'FREE', paymentMethod: 'none', escrow: 'none', requiresPhoto: false, description: 'Friendly golden retriever. I am stuck at the office this evening.', location: 'Bole, Addis Ababa', dueDate: now + 8 * HOUR, createdAt: now - 40 * 60000 }),
    t({ id: 'task_bread', posterId: 'u_yonas', title: 'Bring 10 breads from the bakery on your way', category: 'food', budget: 60, currency: 'PTS', paymentMethod: 'points', requiresPhoto: false, location: 'Piassa, Addis Ababa', dueDate: now + 20 * HOUR, createdAt: now - 70 * 60000 }),
    t({ id: 'task_party', posterId: 'u_luna', title: 'Decorate for a birthday (yellow & turquoise theme 💛)', category: 'events', budget: 1500, description: 'Balloons, table setup and a small photo corner. I can share inspiration photos.', location: 'CMC, Addis Ababa', dueDate: now + 6 * D, createdAt: now - 50 * 60000 }),
  ];

  const offers: Offer[] = [
    { id: 'o1', taskId: 'task_shelves', doerId: 'u_abel', amount: 1100, message: 'I have a hammer drill and wall plugs for concrete. Can come tomorrow morning. Done in 2 hours.', createdAt: now - 2 * HOUR, status: 'pending' },
    { id: 'o2', taskId: 'task_shelves', doerId: 'u_hanna', amount: 1200, message: 'I can do it this weekend.', createdAt: now - 1 * HOUR, status: 'pending' },
    { id: 'o3', taskId: 'task_move', doerId: 'u_abel', amount: 2500, message: 'I can bring my brother to help. Experienced with café moves.', createdAt: now - 6 * HOUR, status: 'pending' },
  ];

  const reviews: Review[] = [
    { id: 'r1', taskId: 'task_delivery', fromId: 'u_luna', toId: 'u_abel', stars: 5, text: 'Super quick and kept me updated the whole way. Highly recommend!', createdAt: now - 8 * D },
    { id: 'r2', taskId: 'task_delivery', fromId: 'u_abel', toId: 'u_luna', stars: 5, text: 'Clear instructions and fast approval. Great poster.', createdAt: now - 8 * D },
    { id: 'r3', taskId: 'x', fromId: 'u_yonas', toId: 'u_abel', stars: 4, text: 'Good work assembling the shelves.', createdAt: now - 20 * D },
    { id: 'r4', taskId: 'y', fromId: 'u_yonas', toId: 'u_hanna', stars: 5, text: 'My nephew’s grades went up a lot!', createdAt: now - 15 * D },
    { id: 'r5', taskId: 'z1', fromId: 'u_hanna', toId: 'u_abel', stars: 5, text: 'Carried my new fridge up 4 floors. Thank you!', createdAt: now - 30 * D },
    { id: 'r6', taskId: 'z2', fromId: 'u_luna', toId: 'u_hanna', stars: 5, text: 'Fixed my phone in 20 minutes.', createdAt: now - 25 * D },
    { id: 'r7', taskId: 'z3', fromId: 'u_abel', toId: 'u_hanna', stars: 4, text: 'Very patient tutor for my son.', createdAt: now - 40 * D },
    { id: 'r8', taskId: 'z4', fromId: 'u_hanna', toId: 'u_luna', stars: 5, text: 'Clear about what she needed and paid on time.', createdAt: now - 33 * D },
    { id: 'r9', taskId: 'z5', fromId: 'u_yonas', toId: 'u_luna', stars: 5, text: 'Kind neighbour, lent me her ladder.', createdAt: now - 50 * D },
  ];

  const messages: Message[] = [
    { id: 'm1', threadId: 'task:task_clean', senderId: 'system', text: '{poster} accepted {doer}\'s offer of {amount}. Task is now in progress.', params: { poster: 'Luna Solomon', doer: 'Hanna Bekele', amount: 'ETB 900' }, createdAt: now - 20 * HOUR },
    { id: 'm2', threadId: 'task:task_clean', senderId: 'u_hanna', text: 'Selam Luna! I will come tomorrow at 9am. Is parking available?', createdAt: now - 19 * HOUR },
    { id: 'm3', threadId: 'task:task_clean', senderId: 'u_luna', text: 'Yes, ask the guard for spot 12. See you then 🙏', createdAt: now - 18 * HOUR },
    { id: 'm4', threadId: 'task:task_laptop', senderId: 'system', text: '{name} marked the task complete. Auto-approval in 48h.', params: { name: 'Hanna Bekele' }, createdAt: now - 6 * HOUR },
  ];

  const notifications: Notification[] = [
    { id: 'n1', userId: 'u_luna', text: '{name} marked “{title}” as complete. Please review within 48 hours.', params: { name: 'Hanna Bekele', title: 'Fix slow laptop & install Office' }, link: '/task/task_laptop', createdAt: now - 6 * HOUR, read: false, kind: 'task' },
    { id: 'n2', userId: 'u_luna', text: '{name} offered {amount} on “{title}”.', params: { name: 'Abel Girma', amount: 'ETB 1,100', title: 'Mount 3 shelves and a TV in living room' }, link: '/task/task_shelves', createdAt: now - 2 * HOUR, read: false, kind: 'offer' },
  ];

  const transactions: Transaction[] = [
    { id: 'tx1', userId: 'u_luna', taskId: 'task_shelves', type: 'escrow_hold', amount: -1200, label: 'Escrow funded via {method}: {title}', params: { method: 'telebirr', title: 'Mount 3 shelves and a TV' }, createdAt: now - 3 * HOUR },
    { id: 'tx2', userId: 'u_luna', taskId: 'task_clean', type: 'escrow_hold', amount: -900, label: 'Escrow funded via {method}: {title}', params: { method: 'telebirr', title: 'Deep clean 2-bedroom apartment' }, createdAt: now - 2 * D },
    { id: 'tx3', userId: 'u_abel', taskId: 'task_delivery', type: 'payout', amount: 350, label: 'Payout: {title}', params: { title: 'Pick up documents from Merkato' }, createdAt: now - 8 * D },
    { id: 'tx4', userId: 'u_abel', taskId: 'task_delivery', type: 'fee', amount: -17.5, label: 'Egeza service fee ({pct}%)', params: { pct: 5 }, createdAt: now - 8 * D },
  ];

  const disputes: Dispute[] = [];

  // ── v2 sample data (all businesses and charities below are fictional samples)
  const partners: Partner[] = [
    { id: 'p_sheger', name: 'Sheger Fresh Market', kind: 'Supermarket', area: 'Kazanchis', active: true },
    { id: 'p_entoto', name: 'Entoto Spa & Wellness', kind: 'Spa', area: 'Bole', active: true },
    { id: 'p_abay', name: 'Abay Coffee House', kind: 'Café', area: 'Piassa', active: true },
  ];
  const coupons: Coupon[] = [
    { id: 'c1', partnerId: 'p_sheger', title: 'ETB 100 off groceries over ETB 1,000', cost: 100, stock: 50, validDays: 30, active: true },
    { id: 'c2', partnerId: 'p_entoto', title: '20% off any massage', cost: 250, stock: 20, validDays: 60, active: true },
    { id: 'c3', partnerId: 'p_abay', title: 'Free macchiato', cost: 40, stock: 200, validDays: 14, active: true },
  ];
  const charities: Charity[] = [
    { id: 'ch1', name: 'Addis Children’s Reading Fund', regNo: 'CSO-0001-SAMPLE', about: 'Books and reading clubs for public schools.', active: true },
    { id: 'ch2', name: 'Green Highlands Tree Trust', regNo: 'CSO-0002-SAMPLE', about: 'Plants seedlings around Addis Ababa.', active: true },
  ];
  const ads: Ad[] = [
    { id: 'ad1', title: 'Sheger Fresh Market', text: 'Fresh produce daily in Kazanchis. Redeem your Egeza points here.', cta: 'See coupons', url: '#/rewards', placement: 'feed', color: '#E0F7FA', active: true, impressions: 0, clicks: 0 },
    { id: 'ad2', title: 'Entoto Spa & Wellness', text: 'Treat yourself after a busy week. 20% off with points.', cta: 'Redeem', url: '#/rewards', placement: 'task', color: '#FFF8E1', active: true, impressions: 0, clicks: 0 },
  ];
  const trips: Trip[] = [
    { id: 'trip1', userId: 'u_abel', destination: 'Sheger Fresh Market', area: 'Kazanchis', leavingAt: now + 2 * HOUR, note: 'Going shopping around 4pm, can pick up groceries for neighbours in Kazanchis/Bole.', createdAt: now - 20 * 60000, status: 'open' },
  ];
  const reports: Report[] = [
    { id: 'rep1', reporterId: 'u_hanna', targetId: 'u_yonas', reason: 'Asked to pay outside Egeza', details: 'Suggested I skip the app and take cash directly for a tutoring task.', createdAt: now - 5 * HOUR, status: 'open' },
  ];
  const sanctions: Sanction[] = [];
  const pointsLog: PointsEntry[] = [
    { id: 'pe1', userId: 'u_abel', amount: 20, label: 'Completed “{title}”', params: { title: 'Pick up documents from Merkato and deliver' }, taskId: 'task_delivery', createdAt: now - 8 * D },
    { id: 'pe2', userId: 'u_abel', amount: 10, label: '{stars}★ rating on “{title}”', params: { stars: 5, title: 'Pick up documents from Merkato and deliver' }, taskId: 'task_delivery', createdAt: now - 8 * D },
    { id: 'pe3', userId: 'u_luna', amount: 5, label: 'Your task “{title}” was completed', params: { title: 'Pick up documents from Merkato and deliver' }, taskId: 'task_delivery', createdAt: now - 8 * D },
  ];
  const redemptions: Redemption[] = [];
  const shares: LiveShare[] = [];
  const groups: Group[] = [
    { id: 'g_atlas', name: 'Bole Atlas Apartments, Block C', kind: 'building', area: 'Bole Atlas', about: 'Neighbours in Block C: share rides, borrow tools, help each other.', createdAt: now - 60 * D,
      members: [{ userId: 'u_luna', unit: 'C-12', status: 'verified', at: now - 50 * D }, { userId: 'u_hanna', unit: 'C-4', status: 'verified', at: now - 40 * D }] },
    { id: 'g_kazanchis', name: 'Kazanchis Neighbours', kind: 'neighborhood', area: 'Kazanchis', about: 'Errands, lost and found and events around Kazanchis.', createdAt: now - 90 * D,
      members: [{ userId: 'u_abel', unit: 'House 214', status: 'verified', at: now - 80 * D }] },
  ];
  const items: BoardItem[] = [
    { id: 'it1', userId: 'u_hanna', kind: 'give', title: 'Warm winter jacket (size M)', description: 'Barely used, too small for me now.', category: 'Clothes', area: 'Sarbet', createdAt: now - 3 * HOUR, status: 'available', requests: [] },
    { id: 'it2', userId: 'u_abel', kind: 'lend', title: 'Electric drill with bits', description: 'Can lend for a weekend. Please return clean.', category: 'Tools', area: 'Kazanchis', createdAt: now - 26 * HOUR, status: 'available', requests: [] },
    { id: 'it3', userId: 'u_luna', kind: 'give', title: 'Baby stroller', description: 'Good condition, my daughter outgrew it.', category: 'Baby items', area: 'Bole Atlas', groupId: 'g_atlas', createdAt: now - 2 * D, status: 'available', requests: [] },
  ];
  // Departure times at a clean hour
  const at = (days: number, hour: number) => { const d = new Date(now + days * D); d.setHours(hour, 0, 0, 0); return d.getTime(); };
  const rides: Ride[] = [
    { id: 'ride1', driverId: 'u_abel', from: 'Kazanchis', to: 'Bole Airport', departAt: at(1, 8), seats: 3, price: 60, currency: 'ETB', repeat: [], note: 'Small car, room for one suitcase each.', createdAt: now - 3 * HOUR, status: 'open', bookings: [] },
    { id: 'ride2', driverId: 'u_hanna', from: 'Sarbet', to: 'AAU 4 Kilo campus', departAt: at(1, 7), seats: 2, price: 0, currency: 'FREE', repeat: [1, 2, 3, 4, 5], note: 'I drive to campus every weekday. Students welcome.', createdAt: now - 2 * D, status: 'open', bookings: [] },
  ];
  const meetups: Meetup[] = [
    { id: 'mu1', hostId: 'u_luna', activity: 'walk', title: 'Morning walk around Bole Atlas', place: 'Edna Mall entrance', at: at(1, 6), spots: 4, note: 'Easy pace, about 45 minutes.', createdAt: now - 5 * HOUR, status: 'open', joiners: [{ userId: 'u_hanna', status: 'approved', at: now - 4 * HOUR }] },
    { id: 'mu2', hostId: 'u_hanna', activity: 'study', title: 'Grade 12 math study group', place: 'Kennedy Library, AAU', at: at(2, 15), spots: 5, note: 'Bring past exam papers.', createdAt: now - 1 * D, status: 'open', joiners: [] },
  ];
  const month = monthKey(now);
  const prev = monthKey(new Date(new Date(now).getFullYear(), new Date(now).getMonth() - 1, 15).getTime());
  const nominations: Nomination[] = [
    { id: 'nm1', month, fromId: 'u_yonas', toId: 'u_hanna', reason: 'Tutors my nephew and never misses a session, even in the rain.', at: now - 2 * D },
    { id: 'nm2', month, fromId: 'u_hanna', toId: 'u_abel', reason: 'Carried a neighbour’s fridge up four floors and refused extra pay.', at: now - 1 * D },
    { id: 'nm3', month: prev, fromId: 'u_luna', toId: 'u_abel', reason: 'Always the first to help in our neighbourhood.', at: now - 35 * D },
  ];
  const awards: Award[] = [{ month: prev, userId: 'u_abel', points: 200, at: now - 20 * D, citation: 'Always the first to help in Kazanchis.' }];
  const challenges: Challenge[] = [
    { id: 'ch1', title: '3 free favors this month', about: 'Help three neighbours for free and Sheger Fresh Market adds 100 points.', partnerId: 'p_sheger', metric: 'favors', target: 3, reward: 100, startAt: now - 5 * D, endAt: now + 25 * D, active: true, joined: ['u_abel'], claimed: [] },
    { id: 'ch2', title: 'Declutter for good', about: 'Give away or lend 2 items on the board.', partnerId: 'p_abay', metric: 'items', target: 2, reward: 60, startAt: now - 5 * D, endAt: now + 25 * D, active: true, joined: [], claimed: [] },
  ];
  const events: CommunityEvent[] = [
    { id: 'ev1', organizerId: 'u_luna', kind: 'cleanup', title: 'Block C courtyard clean-up', about: 'Gloves and bags provided. Tea afterwards!', place: 'Bole Atlas, Block C courtyard', at: at(3, 9), groupId: 'g_atlas', capacity: 20, createdAt: now - 1 * D, status: 'upcoming', attendees: [{ userId: 'u_luna', at: now - 1 * D }, { userId: 'u_hanna', at: now - 20 * HOUR }] },
    { id: 'ev2', organizerId: 'u_hanna', kind: 'donation', title: 'School supplies donation drive', about: 'Bring notebooks, pens and bags for students in Sarbet.', place: 'Sarbet community hall', at: at(6, 14), capacity: 50, createdAt: now - 2 * D, status: 'upcoming', attendees: [{ userId: 'u_hanna', at: now - 2 * D }] },
  ];
  tasks.find((x) => x.id === 'task_delivery')!.pointsAwarded = true;
  return { rides, meetups, nominations, awards, challenges, events, users, tasks, offers, reviews, messages, notifications, transactions, disputes, partners, coupons, charities, ads, trips, reports, sanctions, pointsLog, redemptions, shares, groups, items };
}

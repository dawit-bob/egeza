import type { Message, Notification, Offer, Review, Task, Transaction, User, Dispute } from './types';
import { HOUR } from './lib';

const D = 24 * HOUR;

export function seed(now: number) {
  const users: User[] = [
    { id: 'u_luna', name: 'Luna Solomon', avatarColor: '#00BCD4', bio: 'Busy professional in Bole. I post tasks so I can focus on what matters.', location: 'Bole, Addis Ababa', skills: ['Event planning'], role: 'member', verified: { phone: true, id: true }, joinedAt: now - 120 * D, wallet: 3500 },
    { id: 'u_abel', name: 'Abel Girma', avatarColor: '#FFC107', bio: 'Handyman and mover with 6 years of experience. Fast, careful and on time.', location: 'Kazanchis, Addis Ababa', skills: ['Handyman', 'Moving', 'Furniture assembly'], role: 'member', verified: { phone: true, id: true }, joinedAt: now - 300 * D, wallet: 1240 },
    { id: 'u_hanna', name: 'Hanna Bekele', avatarColor: '#7C4DFF', bio: 'Math & physics tutor, AAU graduate. I also help with laptops and phones.', location: 'Sarbet, Addis Ababa', skills: ['Tutoring', 'Tech help'], role: 'member', verified: { phone: true, id: true }, joinedAt: now - 90 * D, wallet: 860 },
    { id: 'u_yonas', name: 'Yonas Alemu', avatarColor: '#FF7043', bio: 'Café owner in Piassa.', location: 'Piassa, Addis Ababa', skills: [], role: 'member', verified: { phone: true, id: false }, joinedAt: now - 40 * D, wallet: 2000 },
    { id: 'u_support', name: 'Meron · Egeza Support', avatarColor: '#263238', bio: 'Egeza Human Support Specialist. I review Tier 3 disputes.', location: 'Egeza HQ', skills: [], role: 'support', verified: { phone: true, id: true }, joinedAt: now - 400 * D, wallet: 0 },
  ];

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
  return { users, tasks, offers, reviews, messages, notifications, transactions, disputes };
}

export type Params = Record<string, string | number>;

export type Role = 'member' | 'support' | 'admin';
export type Currency = 'ETB' | 'PTS' | 'FREE';

export interface User {
  id: string;
  name: string;
  avatarColor: string;
  bio: string;
  location: string;
  skills: string[];
  role: Role;
  verified: { phone: boolean; id: boolean };
  joinedAt: number;
  wallet: number; // available balance (ETB)
  points: number; // Egeza points, separate from money
  fayda?: { last4: string; hash: string; verifiedAt: number } | null; // simulated Fayda (national ID) verification
  blocked: string[]; // user ids this user has blocked
  places: Place[]; // opt-in frequent places
  privacy: { savePlaces: boolean; shareLocation: boolean };
  trustedContact?: { name: string; phone: string } | null;
  notify?: { push: boolean; sms: boolean; kinds: string[] };
  inviteCode?: string; // share to invite friends
  invitedBy?: string; // user id of the inviter
  inviteRewarded?: boolean;
  careCheck?: { status: 'pending' | 'verified' | 'rejected'; refs: { name: string; phone: string }[]; clearance: string; at: number; decidedAt?: number } | null;
}

export interface Place { id: string; label: string; area: string; emoji: string }

export type TaskStatus =
  | 'open' // posted, escrow funded, taking offers
  | 'in_progress' // offer accepted
  | 'pending_review' // doer marked complete, 48h auto-approval window
  | 'disputed' // escrow locked
  | 'completed' // escrow released
  | 'cancelled';

export type EscrowStatus = 'held' | 'locked' | 'released' | 'refunded' | 'split' | 'none';

export interface Offer {
  id: string;
  taskId: string;
  doerId: string;
  amount: number;
  message: string;
  createdAt: number;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn';
}

export interface Proof {
  photos: string[]; // data URLs
  note: string;
  submittedAt: number;
  geo?: { lat: number; lng: number; accuracy: number } | null;
}

export interface Task {
  id: string;
  posterId: string;
  doerId?: string;
  title: string;
  description: string;
  category: string;
  location: string;
  remote: boolean;
  dueDate: number;
  budget: number; // amount currently in escrow
  status: TaskStatus;
  escrow: EscrowStatus;
  paymentMethod: string; // chapa | cbebirr | telebirr | points
  currency?: Currency; // default ETB
  requiresPhoto: boolean;
  startedAt?: number; // doer checked in and started work
  startGeo?: { lat: number; lng: number; accuracy: number } | null;
  cancelRequest?: { by: string; at: number; fee: number } | null; // poster cancelled after accepting a doer
  tripId?: string; // request made on someone's "heading my way" trip
  tripKind?: 'pickup' | 'dropoff';
  groupId?: string; // visible only to members of this group
  urgent?: boolean; // urgent-request mode: highlighted and sent to nearby neighbours
  pointsAwarded?: boolean;
  createdAt: number;
  acceptedAt?: number;
  proof?: Proof;
  autoApproveAt?: number;
  completedAt?: number;
  disputeId?: string;
  reviewedBy: string[]; // user ids who left a review
}

export type DisputeTier = 1 | 2 | 3;

export interface EvidenceCheck {
  label: string;
  passed: boolean;
  detail: string;
  dp?: Params; // params for detail
}

export interface Dispute {
  id: string;
  taskId: string;
  openedBy: string;
  reason: string;
  details: string;
  tier: DisputeTier;
  openedAt: number;
  tierStartedAt: number;
  checks: EvidenceCheck[];
  autoSuggestion?: { doerPercent: number; summary: string } | null;
  checklist: Record<string, string[]>; // userId -> ticked items
  settlementOffer?: { by: string; doerPercent: number; at: number } | null;
  resolved?: { doerPercent: number; by: 'auto' | 'mutual' | 'support'; note: string; at: number };
}

export interface Message {
  id: string;
  threadId: string; // task:<id> or dispute:<id>
  senderId: string; // 'system' for system events
  text: string; // English template, translated at render time
  params?: Params;
  image?: string;
  createdAt: number;
}

export interface Notification {
  id: string;
  userId: string;
  text: string; // English template, translated at render time
  params?: Params;
  link: string;
  createdAt: number;
  read: boolean;
  kind: 'escrow' | 'task' | 'offer' | 'dispute' | 'message' | 'review' | 'safety' | 'points' | 'community';
}

export interface Transaction {
  id: string;
  userId: string;
  taskId?: string;
  type: 'escrow_hold' | 'escrow_topup' | 'escrow_refund' | 'payout' | 'fee' | 'withdraw' | 'topup';
  amount: number; // positive = money in to user wallet/escrow perspective, see label
  label: string;
  params?: Params;
  createdAt: number;
}

export interface Review {
  id: string;
  taskId: string;
  fromId: string;
  toId: string;
  stars: number;
  text: string;
  createdAt: number;
  kind?: 'penalty';
  params?: Params;
}

export interface Report {
  id: string; reporterId: string; targetId: string; taskId?: string;
  reason: string; details: string; createdAt: number;
  status: 'open' | 'actioned' | 'dismissed'; resolvedAt?: number;
}

export type SanctionLevel = 'warning' | 'suspension' | 'ban';
export interface Sanction {
  id: string; userId: string; level: SanctionLevel; reason: string; params?: Params;
  createdAt: number; until?: number; by: string; active: boolean;
  appeal?: { text: string; at: number; status: 'pending' | 'upheld' | 'overturned'; note?: string } | null;
}

export interface PointsEntry { id: string; userId: string; amount: number; label: string; params?: Params; taskId?: string; createdAt: number }
export interface Partner { id: string; name: string; kind: string; area: string; active: boolean }
export interface Coupon { id: string; partnerId: string; title: string; cost: number; stock: number; validDays: number; active: boolean }
export interface Redemption { id: string; userId: string; couponId: string; code: string; createdAt: number; expiresAt: number }
export interface Charity { id: string; name: string; regNo: string; about: string; active: boolean }
export interface Ad {
  id: string; title: string; text: string; cta: string; url: string;
  placement: 'feed' | 'task' | 'both'; color: string; active: boolean; impressions: number; clicks: number;
}
export interface Trip {
  id: string; userId: string; destination: string; area: string; leavingAt: number; note: string;
  createdAt: number; status: 'open' | 'closed';
}
export interface LiveShare { id: string; taskId: string; userId: string; contactName: string; contactPhone: string; createdAt: number; expiresAt: number; active: boolean }

export interface Group {
  id: string; name: string; kind: 'building' | 'neighborhood'; area: string; about: string; createdAt: number;
  members: { userId: string; unit: string; status: 'pending' | 'verified' | 'rejected'; at: number }[];
}
export interface BoardItem {
  id: string; userId: string; kind: 'give' | 'lend'; title: string; description: string; category: string; area: string;
  photo?: string; groupId?: string; createdAt: number;
  status: 'available' | 'reserved' | 'done';
  requests: { userId: string; message: string; at: number }[];
  reservedFor?: string; returnBy?: number; returned?: boolean; pointsAwarded?: boolean; doneAt?: number;
}

/** Ride sharing / carpool: a driver offers seats and riders book them. */
export interface Ride {
  id: string; driverId: string; from: string; to: string; departAt: number; seats: number;
  price: number; currency: Currency; // per seat; FREE = no charge
  repeat: number[]; // carpool weekdays (0 = Sunday); empty = one trip
  note: string; groupId?: string; createdAt: number;
  status: 'open' | 'done' | 'cancelled';
  bookings: { id: string; userId: string; seats: number; method: string; paid: number; status: 'pending' | 'confirmed' | 'declined' | 'cancelled' | 'completed'; at: number }[];
}
/** Companions: walking, workout and study buddies. */
export interface Meetup {
  id: string; hostId: string; activity: 'walk' | 'workout' | 'study' | 'other'; title: string; place: string; at: number;
  spots: number; note: string; groupId?: string; createdAt: number; status: 'open' | 'cancelled' | 'done';
  joiners: { userId: string; status: 'pending' | 'approved' | 'declined'; at: number }[];
}
export interface Nomination { id: string; month: string; fromId: string; toId: string; reason: string; at: number }
export interface Award { month: string; userId: string; points: number; at: number; citation: string }
export interface Challenge {
  id: string; title: string; about: string; partnerId?: string; metric: 'favors' | 'items' | 'events' | 'rides';
  target: number; reward: number; startAt: number; endAt: number; active: boolean; joined: string[]; claimed: string[];
}
export interface CommunityEvent {
  id: string; organizerId: string; kind: 'cleanup' | 'donation' | 'other'; title: string; about: string; place: string; at: number;
  groupId?: string; capacity: number; createdAt: number; status: 'upcoming' | 'done' | 'cancelled';
  attendees: { userId: string; attended?: boolean; at: number }[];
}

export type Params = Record<string, string | number>;

export type Role = 'member' | 'support';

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
}

export type TaskStatus =
  | 'open' // posted, escrow funded, taking offers
  | 'in_progress' // offer accepted
  | 'pending_review' // doer marked complete, 48h auto-approval window
  | 'disputed' // escrow locked
  | 'completed' // escrow released
  | 'cancelled';

export type EscrowStatus = 'held' | 'locked' | 'released' | 'refunded' | 'split';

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
  paymentMethod: string;
  requiresPhoto: boolean;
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
  kind: 'escrow' | 'task' | 'offer' | 'dispute' | 'message' | 'review';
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
}

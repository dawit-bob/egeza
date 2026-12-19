export const CURRENCY = 'ETB';
export const SERVICE_FEE = 0.05; // 5% platform fee taken from the doer's payout
export const AUTO_APPROVE_HOURS = 48;
export const TIER1_HOURS = 12;
export const TIER2_HOURS = 24;
export const HOUR = 3600_000;
export const MAX_AMOUNT = 1_000_000; // ETB, per task / transaction

export const CATEGORIES: { id: string; label: string; emoji: string; hint?: string; community?: boolean }[] = [
  // Community categories
  { id: 'rides', label: 'Rides and carpool', emoji: '🚗', community: true },
  { id: 'delivery', label: 'Errands and drop-offs', emoji: '🛍️', community: true },
  { id: 'borrow', label: 'Borrow and give', emoji: '🤲', hint: 'Clothes, tools, baby items', community: true },
  { id: 'company', label: 'Company', emoji: '🚶', hint: 'Walks, workouts, study buddy', community: true },
  { id: 'care', label: 'Childcare and pet care', emoji: '🧸', community: true },
  { id: 'food', label: 'Food and groceries', emoji: '🥗', community: true },
  // Services
  { id: 'cleaning', label: 'Cleaning', emoji: '🧽' },
  { id: 'moving', label: 'Moving', emoji: '📦' },
  { id: 'handyman', label: 'Handyman', emoji: '🔧' },
  { id: 'tech', label: 'Tech help', emoji: '💻' },
  { id: 'tutoring', label: 'Tutoring', emoji: '📚' },
  { id: 'beauty', label: 'Beauty', emoji: '💇' },
  { id: 'events', label: 'Events', emoji: '🎉' },
  { id: 'garden', label: 'Garden', emoji: '🌿' },
  { id: 'other', label: 'Other', emoji: '✨' },
];

export const PAYMENT_METHODS = [
  { id: 'chapa', label: 'Chapa', hint: 'Card or bank via Chapa' },
  { id: 'cbebirr', label: 'CBE Birr', hint: 'Commercial Bank of Ethiopia' },
  { id: 'telebirr', label: 'telebirr', hint: 'Mobile money' },
];
export const PAYMENT_IDS = PAYMENT_METHODS.map((p) => p.id);

export const cat = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

export const uid = (p = '') => p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const money = (n: number) =>
  `${CURRENCY} ${n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 })}`;

type TFn = (en: string, p?: Record<string, string | number>) => string;
const id: TFn = (en, p) => en.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? ''));

export function ago(ts: number, now: number, t: TFn = id) {
  const d = Math.max(0, now - ts);
  const m = Math.floor(d / 60000);
  if (m < 1) return t('just now');
  if (m < 60) return t('{n}m ago', { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return t('{n}h ago', { n: h });
  return t('{n}d ago', { n: Math.floor(h / 24) });
}

export function countdown(target: number, now: number, t: TFn = id) {
  const d = target - now;
  if (d <= 0) return t('now');
  const h = Math.floor(d / HOUR);
  const m = Math.floor((d % HOUR) / 60000);
  if (h >= 24) return t('{d}d {h}h', { d: Math.floor(h / 24), h: h % 24 });
  return t('{h}h {m}m', { h, m });
}

const LOCALES: Record<string, string> = { en: 'en-GB', am: 'am-ET', om: 'om-ET' };
const OM_DAYS = ['Dil', 'Wix', 'Kib', 'Rob', 'Kam', 'Jim', 'San'];
const OM_MONTHS = ['Ama', 'Gur', 'Bit', 'Ebl', 'Cam', 'Wax', 'Ado', 'Hag', 'Ful', 'Onk', 'Sad', 'Mud'];
export function dateLabel(ts: number, lang = 'en') {
  if (lang === 'om') { const d = new Date(ts); return `${OM_DAYS[d.getDay()]}, ${d.getDate()} ${OM_MONTHS[d.getMonth()]}`; }
  try {
    return new Date(ts).toLocaleDateString(LOCALES[lang] ?? 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return new Date(ts).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }
}

export function compressImage(file: File, max = 900, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function getGeo(): Promise<{ lat: number; lng: number; accuracy: number } | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      () => resolve(null),
      { timeout: 6000, maximumAge: 60000 },
    );
  });
}

export function monthYear(ts: number, lang = 'en') {
  const d = new Date(ts);
  if (lang === 'om') return `${OM_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return d.toLocaleDateString(lang === 'am' ? 'am-ET' : 'en-GB', { month: 'short', year: 'numeric' });
}

// ── v2: points, cancellations, safety
export const POINTS = {
  doerComplete: 20, // doer finishes a paid (ETB) task, fully approved
  posterComplete: 5, // poster's paid task completes
  review5: 10, review4: 5, // good ratings received
  minTaskEtb: 100, // tasks below this earn no points
  dailyCap: 60, // max points earned per rolling 24h
  pairLimit: 2, // max point-earning tasks between the same two people per 30 days
  minDonation: 10,
  favorDone: 10, // doer completes a free favor
  itemGiven: 5, // giving away or lending an item on the board
  rideShared: 10, // driver gives a free ride (per rider)
  eventAttend: 15, // attended a community event (confirmed by the organiser)
  eventHost: 20, // organised an event that at least 3 people attended
  invite: 50, // inviter and invitee, once the invitee is verified and finishes a first task
  inviteMonthly: 10, // max rewarded invites per inviter per 30 days
  award: 200, // monthly Kindness Award winner
};
export const URGENT_PER_WEEK = 3;
export const URGENT_HOURS = 6; // urgent requests must be due within this many hours
export const ACTIVITIES = [{ id: 'walk', label: 'Walk', emoji: '🚶' }, { id: 'workout', label: 'Workout', emoji: '💪' }, { id: 'study', label: 'Study', emoji: '📚' }, { id: 'other', label: 'Other', emoji: '✨' }] as const;
export const EVENT_KINDS = [{ id: 'cleanup', label: 'Clean-up', emoji: '🧹' }, { id: 'donation', label: 'Donation drive', emoji: '📦' }, { id: 'other', label: 'Get-together', emoji: '🎉' }] as const;
export const CHALLENGE_METRICS = { favors: 'Free favors done', items: 'Items given or lent', events: 'Events attended', rides: 'Free rides given' } as const;
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const monthKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export const inviteCodeFor = (id: string) => 'EGZ-' + id.replace(/^u_?/, '').replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase();
export const MIN_REVIEWS = 3; // show "New" until a user has this many reviews
export const SOS_NUMBERS = [{ n: '991', label: 'Police' }, { n: '907', label: 'Ambulance' }, { n: '939', label: 'Fire' }];
export const ITEM_KINDS = ['Clothes', 'Tools', 'Baby items', 'Books', 'Kitchen', 'Furniture', 'Other'];
export const CANCEL_FEE = { pct: 0.1, minEtb: 50, maxEtb: 300, minPts: 5 };
export const NO_SHOW_MINUTES = 30;
export const CANCEL_RESPONSE_HOURS = 12; // doer has this long to waive the fee; then it applies
export const SUSPENSION_DAYS = 7;
export const DAY = 24 * HOUR;

export const cancelFee = (budget: number, currency: 'ETB' | 'PTS' | 'FREE' = 'ETB') => {
  if (currency === 'FREE') return 0;
  if (currency === 'PTS') return Math.min(budget, Math.max(CANCEL_FEE.minPts, Math.round(budget * CANCEL_FEE.pct)));
  return Math.min(budget, Math.max(CANCEL_FEE.minEtb, Math.min(CANCEL_FEE.maxEtb, Math.round(budget * CANCEL_FEE.pct))));
};

/** Format an amount in the task's currency (ETB or Egeza points). */
export const amt = (n: number, currency: 'ETB' | 'PTS' | 'FREE' = 'ETB', t: TFn = id) =>
  currency === 'FREE' ? t('Free favor') : currency === 'PTS' ? t('{n} pts', { n: Math.round(n).toLocaleString('en-US') }) : money(n);

/** Prototype-only digest of a Fayda number so duplicates can be detected without storing it. */
export function faydaHash(fan: string) {
  let h = 5381;
  for (const ch of 'egeza:' + fan) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

export const PLACE_EMOJI = ['🛒', '🏢', '🏠', '⛪', '🕌', '🏫', '🏥', '☕', '💪', '📍'];
export const REPORT_REASONS = ['Fraud or scam', 'Harassment or abuse', 'Unsafe behaviour', 'Did not show up', 'Asked to pay outside Egeza', 'Inappropriate content', 'Other'];

/** Only allow https links or in-app hash routes in ads (no javascript:, data:, etc.). */
export const safeUrl = (u: string) => (/^https:\/\/[^\s"'<>]+$/i.test(u) || /^#\/[\w\-/]*$/.test(u) ? u : '');

export const NOTIFY_KINDS = ['task', 'offer', 'escrow', 'message', 'dispute', 'review', 'safety', 'points', 'community'];
export const CATEGORIES_IDS = CATEGORIES.map((c) => c.id);

export const hhmm = (ts: number) => new Date(ts).toTimeString().slice(0, 5);
export const whenLabel = (ts: number, lang = 'en') => `${dateLabel(ts, lang)} · ${hhmm(ts)}`;
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const CURRENCY = 'ETB';
export const SERVICE_FEE = 0.05; // 5% platform fee taken from the doer's payout
export const AUTO_APPROVE_HOURS = 48;
export const TIER1_HOURS = 12;
export const TIER2_HOURS = 24;
export const HOUR = 3600_000;
export const MAX_AMOUNT = 1_000_000; // ETB, per task / transaction

export const CATEGORIES = [
  { id: 'cleaning', label: 'Cleaning', emoji: '🧽' },
  { id: 'delivery', label: 'Delivery & errands', emoji: '🛵' },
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
  { id: 'telebirr', label: 'telebirr', hint: 'Mobile money' },
  { id: 'cbebirr', label: 'CBE Birr', hint: 'Commercial Bank of Ethiopia' },
  { id: 'chapa', label: 'Chapa', hint: 'Card or bank via Chapa' },
  { id: 'wallet', label: 'Egeza wallet', hint: 'Use your balance' },
];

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

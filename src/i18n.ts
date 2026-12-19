import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DICT } from './i18n-dict';

export type Lang = 'en' | 'am' | 'om';
export type Params = Record<string, string | number>;

export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'am', label: 'አማርኛ', short: 'አማ' },
  { id: 'om', label: 'Afaan Oromoo', short: 'OM' },
];

function detect(): Lang {
  const n = (typeof navigator !== 'undefined' ? navigator.language : 'en').toLowerCase();
  if (n.startsWith('am')) return 'am';
  if (n.startsWith('om')) return 'om';
  return 'en';
}

export const useLang = create<{ lang: Lang; setLang: (l: Lang) => void }>()(
  persist((set) => ({ lang: detect(), setLang: (lang) => set({ lang }) }), { name: 'egeza-lang' }),
);

/** Translate an English template. Unknown strings (e.g. user content) pass through unchanged. */
export function tr(lang: Lang, en: string, params?: Params) {
  const row = lang === 'en' ? undefined : DICT[en];
  const s = row ? (lang === 'am' ? row[0] : row[1]) || en : en;
  // Params that are themselves known English templates (e.g. a report reason) are translated too.
  const p = (v: string | number) => (typeof v === 'string' && lang !== 'en' && DICT[v] ? (lang === 'am' ? DICT[v][0] : DICT[v][1]) : String(v));
  return params ? s.replace(/\{(\w+)\}/g, (_, k) => (k in params ? p(params[k]) : `{${k}}`)) : s;
}

export type T = ((en: string, params?: Params) => string) & { lang: Lang };

export function useT(): T {
  const lang = useLang((s) => s.lang);
  const t = ((en: string, params?: Params) => tr(lang, en, params)) as T;
  t.lang = lang;
  return t;
}

/** Non-hook access, e.g. inside event handlers outside components. */
export const tNow = (en: string, params?: Params) => tr(useLang.getState().lang, en, params);

// Цены и условия оплаты — из канона продавца (src/legal/prodavec.json, раздаёт _control/prodavec/razdat.py Стека).
import prodavec from "../legal/prodavec.json";
import type { Locale } from "../i18n/locales";

export type PravoLocale = "uk" | "ru" | "en";
export const pravoLocale = (locale: Locale): PravoLocale => (locale === "uk" || locale === "ru" ? locale : "en");

/** «5 800 ₴»: пробелы неразрывные. */
export const grn = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0₴`;

/** Твёрдая гривневая цена для долларовой; нет её в каноне — сборка встаёт. */
export function grnZa(usd: number): string {
  const n = (prodavec.grn as Record<string, number>)[String(usd)];
  if (!n) throw new Error(`нет гривневой цены для $${usd}: _control/prodavec/prodavec.json`);
  return grn(n);
}

type Teksty = Record<PravoLocale, string>;
export interface Usluga { id: string; name: Teksty; desc: Teksty; usd: number; uah: number; period: "once" | "month" | "year"; vid?: boolean }
export const TOVARY = prodavec.tovary as { id: string; url: Teksty; name: Teksty; desc: Teksty; items: Usluga[] }[];

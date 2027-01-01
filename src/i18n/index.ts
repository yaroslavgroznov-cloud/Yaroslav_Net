// Тексты узла по языку. EN, RU, UK — en/ru/uk.json, rod.json, rod-pricing.json, svyaz.json; языки мира — mir/<раздел>/<язык>.json,
// их пишет scripts/perevesti.py. Нет перевода — сборка падает, а не показывает чужой язык молча.
import type en from "./en.json";
import rod from "./rod.json";
import ceny from "./rod-pricing.json";
import svyaz from "./svyaz.json";
import studiya from "./studiya.json";
import type pasporta from "./pasporta/en.json";
import { isMir, type Locale } from "./locales";

const files = {
  ...import.meta.glob("./{en,ru,uk}.json", { eager: true, import: "default" }),
  ...import.meta.glob("./mir/*/*.json", { eager: true, import: "default" }),
  ...import.meta.glob("./pasporta/*.json", { eager: true, import: "default" }),
} as Record<string, any>;

function mir(razdel: string, locale: Locale): any {
  const d = files[`./mir/${razdel}/${locale}.json`];
  if (!d) throw new Error(`нет перевода ${razdel}/${locale}: scripts/perevesti.py`);
  return d;
}

export const dict = (locale: Locale): typeof en => (isMir(locale) ? mir("dom", locale) : files[`./${locale}.json`]);
export const rodText = (locale: Locale): any => (isMir(locale) ? mir("rod", locale) : (rod as any)[locale]);
export const cenyText = (locale: Locale): any => (isMir(locale) ? mir("ceny", locale) : (ceny as any)[locale]);
export const svyazCopy = (locale: Locale): typeof svyaz.en => (isMir(locale) ? mir("svyaz", locale) : (svyaz as any)[locale]);
export const studiyaCopy = (locale: Locale): typeof studiya.en => (isMir(locale) ? mir("studiya", locale) : (studiya as any)[locale]);
/** Паспорта продуктов: копия канона Стека _control/pasporta, руками не править (razdat.py). */
export const pasporta = (locale: Locale): typeof pasporta => files[`./pasporta/${locale}.json`];

/** Короткая подпись рядом с кодом: { ru, uk, en }. Для языков мира перевод ищется по английской строке. */
export function pick<T extends string | string[]>(m: { ru: T; uk: T; en: T }, locale: Locale): T {
  if (!isMir(locale)) return (m as any)[locale];
  const d = mir("prochee", locale);
  const one = (s: string) => {
    if (!d[s]) throw new Error(`нет подписи «${s}» на ${locale}: scripts/perevesti.py`);
    return d[s];
  };
  return (Array.isArray(m.en) ? m.en.map(one) : one(m.en)) as T;
}

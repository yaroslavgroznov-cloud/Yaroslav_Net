import type { Locale } from "../i18n/locales";
/** Публичные ресурсы Дома: единые прямые адреса для всех языков. */
export const HOUSE_RESOURCES = {
  estate: 'https://estate.groznov.net/',
  vector: 'https://oracle-vector.com/',
  rupor: 'https://rupor.media/',
} as const;

export function estateUrl(locale: Locale) {
  return HOUSE_RESOURCES.estate + (locale === "en" ? "" : locale);
}

export function adamUrl(locale: Locale) {
  return "https://adam.groznov.uk/" + (locale === "ru" ? "" : locale);
}

export function readerUrl(site: "vector" | "rupor", locale: Locale) {
  const base = HOUSE_RESOURCES[site];
  if (["ja","ko","hi","th","ms","id","vi"].includes(locale)) return base + "read-" + locale + ".html";
  if (locale === "zh") return base + "zh-Hans";
  return base + (["en","ru","uk","de","ar"].includes(locale) ? locale : "");
}

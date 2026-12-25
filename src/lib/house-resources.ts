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

/** Публичные ресурсы Дома: единые прямые адреса для всех языков. */
export const HOUSE_RESOURCES = {
  estate: 'https://estate.groznov.net/',
  vector: 'https://oracle-vector.com/',
  rupor: 'https://rupor.media/',
} as const;

export function estateUrl(locale: "en" | "ru" | "uk") {
  return HOUSE_RESOURCES.estate + (locale === "en" ? "" : locale);
}

import type { Locale } from "../i18n/locales";

export const svyazUrl = import.meta.env.SVYAZ_ORIGIN;
export const svyazLabel: Record<Locale, string> = {
  ru: "Связь Дома",
  uk: "Зв’язок Дому",
  en: "House Messenger",
  be: "Сувязь Дома",
  de: "Haus-Messenger",
  fr: "Messagerie de la Maison",
  es: "Mensajería de la Casa",
  yi: "שמועסן אין הויז",
  ar: "مراسلات الدار",
  hi: "घर का मैसेंजर",
  zh: "家族信使",
  ja: "一族のメッセンジャー",
  ko: "가문 메신저",
  id: "Pesan Keluarga",
  vi: "Tin nhắn Gia tộc",
  th: "แชตของตระกูล",
  ms: "Mesej Keluarga",
};

/** Публичные ресурсы Дома: единые прямые адреса для всех языков. */
export const HOUSE_RESOURCES = {
  estate: 'https://estate.groznov.net/',
  vector: 'https://oracle-vector.com/',
  rupor: 'https://rupor.media/',
  studiya: 'https://studio.groznov.net/',
} as const;

export function estateUrl(locale: Locale) {
  return HOUSE_RESOURCES.estate + (locale === "en" ? "" : locale);
}

/** Студия издана на трёх языках; гостю с другим языком открываем английский. */
export function studiyaUrl(locale: Locale) {
  return HOUSE_RESOURCES.studiya + (locale === "uk" || locale === "ru" ? locale : "en") + "/";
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

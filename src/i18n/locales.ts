// Языки узла (25.12.2026, слово Творца: языки мира). Единственный перечень: отсюда берут адреса, hreflang,
// переключатель, направление письма и карту сайта. EN живёт без префикса.
export const LOCALES = [
  { code: "en", label: "EN", name: "English", tag: "en", og: "en_US", dir: "ltr" },
  { code: "ru", label: "RU", name: "Русский", tag: "ru", og: "ru_RU", dir: "ltr" },
  { code: "uk", label: "UA", name: "Українська", tag: "uk", og: "uk_UA", dir: "ltr" },
  { code: "be", label: "BE", name: "Беларуская", tag: "be", og: "be_BY", dir: "ltr" },
  { code: "de", label: "DE", name: "Deutsch", tag: "de", og: "de_DE", dir: "ltr" },
  { code: "fr", label: "FR", name: "Français", tag: "fr", og: "fr_FR", dir: "ltr" },
  { code: "es", label: "ES", name: "Español", tag: "es", og: "es_ES", dir: "ltr" },
  { code: "yi", label: "ייִ", name: "ייִדיש", tag: "yi", og: "yi_001", dir: "rtl" },
  { code: "ar", label: "ع", name: "العربية", tag: "ar", og: "ar_AR", dir: "rtl" },
  { code: "hi", label: "हि", name: "हिन्दी", tag: "hi", og: "hi_IN", dir: "ltr" },
  { code: "zh", label: "中", name: "中文", tag: "zh-Hans", og: "zh_CN", dir: "ltr" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];
/** Языки, чьи страницы собраны из src/pages/[lang]; у EN, RU и UK свои файлы страниц. */
export const MIR = ["be", "de", "fr", "es", "yi", "ar", "hi", "zh"] as const satisfies readonly Locale[];
/** Правовые страницы: их текст утверждён на трёх языках, остальным языкам — английский. */
export const PRAVO = ["en", "ru", "uk"] as const satisfies readonly Locale[];
export const PRAVO_PATHS = ["/refund", "/rod/terms", "/rod/privacy"];

export const info = (locale: Locale) => LOCALES.find((l) => l.code === locale)!;
export const isMir = (locale: string) => (MIR as readonly string[]).includes(locale);
export const prefixOf = (locale: Locale) => (locale === "en" ? "" : `/${locale}`);
export const pravoPrefix = (locale: Locale) => (isMir(locale) ? "" : prefixOf(locale));
export const localesFor = (path: string) =>
  LOCALES.filter((l) => !PRAVO_PATHS.includes(path) || !isMir(l.code));
/** Язык по адресу страницы: для компонентов, куда язык не передают. */
export const localeFrom = (url: URL): Locale => LOCALES.find((l) => l.code === url.pathname.split("/")[1]?.replace(".html", ""))?.code ?? "en";

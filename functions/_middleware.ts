// Гость без своего выбора видит страницу на языке страны, откуда зашёл (слово Творца 29.12.2026).
// Выбор языка в шапке пишет cookie house_lang, он сильнее страны. Правило — _strana.ts, копия канона Дома.
// Сюда попадают только страницы без языка в адресе: их перечень — public/_routes.json, держит scripts/yazyk-gostya.test.mjs.
import { naYazykGostya } from "./_strana";

/** Правовые страницы и тарифы изданы на трёх языках, остальные — на всех. */
export const NA_TREH = ["/refund", "/rekvizyty", "/tarify", "/rod/terms", "/rod/privacy"];
const TRI = ["en", "uk", "ru"];
const VSE = [...TRI, "be", "de", "fr", "es", "yi", "ar", "hi", "zh", "ja", "ko", "id", "vi", "th", "ms"];

export const onRequest = async (context: { request: Request; next: () => Promise<Response> }): Promise<Response> => {
  // www — второе имя того же сайта: 301 на основное (30.12.2026). Языковые адреса сюда не заходят, их держит canonical.
  const url = new URL(context.request.url);
  if (url.hostname === "www.groznov.net") return Response.redirect(`https://groznov.net${url.pathname}${url.search}`, 301);
  const put = url.pathname.replace(/(.)\/+$/, "$1");
  const svoi = NA_TREH.includes(put) ? TRI : VSE;
  const adres = (yazyk: string) => `/${yazyk}${put === "/" ? "" : put}`;
  return naYazykGostya(context.request, svoi, "en", "house_lang", adres) ?? context.next();
};

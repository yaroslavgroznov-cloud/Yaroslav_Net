// Копия канона Дома: _control/yazyk_strany (yazyk_strany.py --razdat). Здесь не править.
// Язык по стране гостя: выбор гостя -> язык страны -> язык браузера -> язык узла.
export const STRANY: Record<string, string[]> = {
  "AE": ["ar"],
  "AR": ["es"],
  "AT": ["de"],
  "AU": ["en"],
  "BF": ["fr"],
  "BH": ["ar"],
  "BJ": ["fr"],
  "BN": ["ms", "en"],
  "BO": ["es"],
  "BY": ["be", "ru"],
  "CA": ["en", "fr"],
  "CD": ["fr"],
  "CG": ["fr"],
  "CH": ["de", "fr"],
  "CI": ["fr"],
  "CL": ["es"],
  "CM": ["fr", "en"],
  "CN": ["zh-Hans"],
  "CO": ["es"],
  "CR": ["es"],
  "CU": ["es"],
  "CY": ["el"],
  "DE": ["de"],
  "DO": ["es"],
  "DZ": ["ar", "fr"],
  "EC": ["es"],
  "EG": ["ar"],
  "ES": ["es"],
  "FR": ["fr"],
  "GA": ["fr"],
  "GB": ["en"],
  "GH": ["en"],
  "GN": ["fr"],
  "GQ": ["es"],
  "GR": ["el"],
  "GT": ["es"],
  "HK": ["zh-Hant", "en"],
  "HN": ["es"],
  "HT": ["fr"],
  "ID": ["id"],
  "IE": ["en"],
  "IL": ["he"],
  "IN": ["hi", "en"],
  "IQ": ["ar"],
  "JM": ["en"],
  "JO": ["ar"],
  "JP": ["ja"],
  "KE": ["en"],
  "KG": ["ru"],
  "KR": ["ko"],
  "KW": ["ar"],
  "KZ": ["ru"],
  "LB": ["ar"],
  "LI": ["de"],
  "LU": ["fr", "de"],
  "LY": ["ar"],
  "MA": ["ar", "fr"],
  "MC": ["fr"],
  "MG": ["fr"],
  "ML": ["fr"],
  "MO": ["zh-Hant"],
  "MR": ["ar"],
  "MT": ["en"],
  "MX": ["es"],
  "MY": ["ms", "en"],
  "NE": ["fr"],
  "NG": ["en"],
  "NI": ["es"],
  "NZ": ["en"],
  "OM": ["ar"],
  "PA": ["es"],
  "PE": ["es"],
  "PH": ["en"],
  "PL": ["pl"],
  "PR": ["es"],
  "PS": ["ar"],
  "PY": ["es"],
  "QA": ["ar"],
  "RU": ["ru"],
  "SA": ["ar"],
  "SD": ["ar"],
  "SG": ["en", "zh-Hans", "ms"],
  "SN": ["fr"],
  "SV": ["es"],
  "SY": ["ar"],
  "TG": ["fr"],
  "TH": ["th"],
  "TN": ["ar", "fr"],
  "TR": ["tr"],
  "TT": ["en"],
  "TW": ["zh-Hant"],
  "UA": ["uk"],
  "UG": ["en"],
  "US": ["en", "es"],
  "UY": ["es"],
  "VE": ["es"],
  "VN": ["vi"],
  "YE": ["ar"],
  "ZA": ["en"],
  "ZM": ["en"],
  "ZW": ["en"],
};

// Поисковикам и предпросмотру ссылок переадресация не нужна: они читают каждый язык по его адресу.
const ROBOT = /bot\b|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|preview|lighthouse/i;

export function vybrat(strana: string, accept: string | null, svoi: readonly string[], umolchanie: string): string {
  const uUzla = (syroj: string) => {
    const kod = /^zh-(hant|tw|hk|mo)/i.test(syroj) ? "zh-Hant" : syroj;
    return svoi.find((x) => x === kod) ?? svoi.find((x) => x.split("-")[0] === kod.split("-")[0].toLowerCase());
  };
  const est = (x: string | undefined): x is string => Boolean(x);
  const brauzer = (accept ?? "").split(",").map((k) => k.split(";")[0].trim()).filter(Boolean).map(uUzla).filter(est);
  const zdes = (STRANY[strana.toUpperCase()] ?? []).map(uUzla).filter(est);
  if (zdes.length) return brauzer.find((x) => zdes.includes(x)) ?? zdes[0];
  return brauzer[0] ?? umolchanie;
}

/** Язык гостя по заголовкам запроса; робот получает язык узла. */
export function yazykGostya(
  zag: (imya: string) => string | null | undefined, svoi: readonly string[], umolchanie: string, kuki: string,
): string {
  if (ROBOT.test(zag("user-agent") ?? "")) return umolchanie;
  const svoj = new RegExp("(?:^|;\\s*)" + kuki + "=([^;]+)").exec(zag("cookie") ?? "")?.[1];
  if (svoj && svoi.includes(svoj)) return svoj;
  return vybrat(zag("cf-ipcountry") ?? "", zag("accept-language") ?? null, svoi, umolchanie);
}

/** Переадресация с адреса без языка на язык гостя; null — страница остаётся как есть.
 *  adres(yazyk) отдаёт путь той же страницы на этом языке. */
export function naYazykGostya(
  request: Request, svoi: readonly string[], umolchanie: string, kuki: string, adres: (yazyk: string) => string,
): Response | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  // Переход внутри узла гость сделал сам: язык ссылки уже его выбор, даже без скриптов и cookie.
  if ((request.headers.get("referer") ?? "").startsWith(url.origin + "/")) return null;
  const strana = (request as Request & { cf?: { country?: string } }).cf?.country;
  const yazyk = yazykGostya((k) => (k === "cf-ipcountry" && strana) || request.headers.get(k), svoi, umolchanie, kuki);
  if (yazyk === umolchanie) return null;
  return new Response(null, {
    status: 302,
    headers: { location: url.origin + adres(yazyk) + url.search, "cache-control": "no-store", vary: "Cookie, Accept-Language" },
  });
}

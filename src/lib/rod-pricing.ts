// Цены РОДа (USD), утверждены Творцом 14.12.2026. Числа — здесь, тексты — в i18n/rod-pricing.json.
// Хостед-планы: помесячно и за год (≈ 2 месяца бесплатно); коробки: разово + сервис.
import { grnZa } from "./ceny.ts";
import prodavec from "../legal/prodavec.json";

export type PlanId = "hearth" | "family" | "dynasty" | "home" | "twin" | "own";
export interface Plan { id: PlanId; once?: number; month: number; year?: number; kind: "hosted" | "box"; }

export const PLANS: Plan[] = [
  { id: "hearth", kind: "hosted", month: 9.99, year: 99 },
  { id: "family", kind: "hosted", month: 24.99, year: 249 },
  { id: "dynasty", kind: "hosted", month: 59, year: 590 },
  { id: "home", kind: "box", once: 4900, month: 49, year: 490 },
  { id: "twin", kind: "box", once: 8700, month: 79 },
  { id: "own", kind: "box", once: 890, month: 19 },
];

// «$9.99» (en) / «$9,99» (ru, uk); тысячи: «4,900» / «4 900» (обычный пробел, в вёрстке не переносится).
export function usd(n: number, locale: string): string {
  const [int, frac] = n.toFixed(Number.isInteger(n) ? 0 : 2).split(".");
  const sep = locale === "en" ? "," : " ";
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return "$" + grouped + (frac ? (locale === "en" ? "." : ",") + frac : "");
}

/** Цена гостю: по-украински — твёрдая гривна (требование LiqPay), на остальных языках — доллар. */
export const cena = (n: number, locale: string): string => (locale === "uk" ? grnZa(n) : usd(n, locale));

// JSON-LD: по одному Offer на план. Хостед — цена за месяц и за год в priceSpecification;
// коробка — разовая цена, сервис «Опека» описан текстом (в схеме он не цена самого товара).
export function offers(names: Record<string, string>, descs: Record<string, string>, url: string, uah = false) {
  const chislo = (n: number) => (uah ? (prodavec.grn as Record<string, number>)[String(n)] : n);
  const priceCurrency = uah ? "UAH" : "USD";
  const spec = (price: number, unit: "MON" | "ANN") => ({
    "@type": "UnitPriceSpecification", price: chislo(price), priceCurrency, unitCode: unit,
    billingDuration: 1, billingIncrement: 1,
  });
  return PLANS.map((p) => ({
    "@type": "Offer",
    name: names[p.id],
    description: descs[p.id],
    url,
    priceCurrency,
    price: chislo(p.kind === "box" ? p.once! : p.month),
    ...(p.kind === "hosted" ? { priceSpecification: [spec(p.month, "MON"), spec(p.year!, "ANN")] } : {}),
    availability: "https://schema.org/LimitedAvailability",
    seller: { "@type": "Organization", "@id": "https://groznov.net/#org" },
  }));
}

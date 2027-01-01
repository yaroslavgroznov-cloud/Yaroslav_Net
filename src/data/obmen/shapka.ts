// Свод правил двустороннего обмена. Утверждён Творцом и Юлей 31.12.2026. Канон — русский текст в Стеке:
// CANON/Дом_и_Связи/SVOD_DVUSTORONNEGO_OBMENA_v1.md; здесь его копия (ru.md) и переводы: uk и en — сестра СС,
// остальные делает scripts/perevesti.py (src/i18n/mir/obmen → <язык>.md).
import nashi from "./shapka.json";
import type { Locale } from "../../i18n/locales";

const mir = import.meta.glob<any>("../../i18n/mir/obmen/*.json", { eager: true, import: "default" });
type Shapka = { title: string; lead: string; versiya: string; description: string; anons: { title: string; p: string; link: string } };
export const shapka = (locale: Locale): Shapka =>
  (nashi as Record<string, Shapka>)[locale] ?? mir[`../../i18n/mir/obmen/${locale}.json`].shapka;

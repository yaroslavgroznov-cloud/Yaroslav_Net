import { prefixOf, type Locale } from "../i18n/locales";
import { pasporta, studiyaCopy, svyazCopy } from "../i18n";
import { adamUrl, readerUrl, estateUrl, svyazLabel } from "./house-resources";

type ProjectCopy = { name: string; desc: string };
type CatalogCopy = {
  projects: {
    catalog: Record<"rod" | "adam" | "estate" | "oracle" | "court" | "triada", ProjectCopy>;
  };
  house_resources: { vector: ProjectCopy; rupor: ProjectCopy };
};

export function houseProjects(copy: CatalogCopy, locale: Locale) {
  const prefix = prefixOf(locale);
  const catalog = copy.projects.catalog;
  return [
    { ...catalog.rod, href: `${prefix}/rod` },
    { ...catalog.adam, href: adamUrl(locale) },
    { ...catalog.estate, href: estateUrl(locale) },
    { name: pasporta(locale).p.studiya.name, desc: studiyaCopy(locale).card, href: `${prefix}/studio` },
    { name: svyazLabel[locale], desc: svyazCopy(locale).card, href: `${prefix}/svyaz` },
    { ...catalog.oracle, href: `${prefix}/oracle` },
    { ...copy.house_resources.vector, href: readerUrl("vector", locale) },
    { ...copy.house_resources.rupor, href: readerUrl("rupor", locale) },
    { ...catalog.court, href: `${prefix}/court` },
    { ...catalog.triada, href: `${prefix}/triada` },
  ];
}

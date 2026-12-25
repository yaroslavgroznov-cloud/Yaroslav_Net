import { prefixOf, type Locale } from "../i18n/locales";
import { HOUSE_RESOURCES, estateUrl } from "./house-resources";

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
    { ...catalog.adam, href: "https://adam.groznov.uk/" },
    { ...catalog.estate, href: estateUrl(locale) },
    { ...catalog.oracle, href: `${prefix}/oracle` },
    { ...copy.house_resources.vector, href: HOUSE_RESOURCES.vector },
    { ...copy.house_resources.rupor, href: HOUSE_RESOURCES.rupor },
    { ...catalog.court, href: `${prefix}/court` },
    { ...catalog.triada, href: `${prefix}/triada` },
  ];
}

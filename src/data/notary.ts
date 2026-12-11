// Реестр нотаризаций — один на страницу /triada и главную.
export interface Artifact {
  id: string;
  nameKey: string;     // i18n ключ в triada.items.<id>.name
  dateKey: string;     // i18n ключ в triada.items.<id>.kind
  sha256: string;
  block: number;
  mined: string;       // дата блока Bitcoin (UTC), сверено 11.12.2026 по заголовку блока
  otsHref: string;
  pdfHref: string | null;  // Только для публичного IP-008
}

export const artifacts: Artifact[] = [
  {
    id: "IP-001",
    nameKey: "ip001",
    dateKey: "kind_triada",
    sha256: "5d265b8b0a7ec57775b9bf5e74e8e7dd2ce6e9a7bd123a04fe436b8835a71811",
    block: 952448,
    mined: "2026-06-05",
    otsHref: "/notary/IP-001_Triada_notarial_2026-05-06.pdf.ots",
    pdfHref: null,
  },
  {
    id: "IP-002",
    nameKey: "ip002",
    dateKey: "kind_triada",
    sha256: "a361757da348bf873ae1905c360f8e31f49f5964f53d92e69368667fd1b30d0c",
    block: 952448,
    mined: "2026-06-05",
    otsHref: "/notary/IP-002_PPZ_notarial_2026-05-06.pdf.ots",
    pdfHref: null,
  },
  {
    id: "IP-004",
    nameKey: "ip004",
    dateKey: "kind_triada",
    sha256: "78d0862e73dd6d0dc6c4bf4e1fb604e2f86876e3e4157a337f17edb4e0c5ff2e",
    block: 952448,
    mined: "2026-06-05",
    otsHref: "/notary/IP-004_Dogovor_Simbioza_notarial_2026-05-06.pdf.ots",
    pdfHref: null,
  },
  {
    id: "IP-007",
    nameKey: "ip007",
    dateKey: "kind_triada",
    sha256: "324faa003544cb41374033cac2ac72288ac1faa3efd64b6c1346396c3782592e",
    block: 952448,
    mined: "2026-06-05",
    otsHref: "/notary/IP-007_Ontologia_notarial_2026-05-06.pdf.ots",
    pdfHref: null,
  },
  {
    id: "IP-008",
    nameKey: "ip008",
    dateKey: "kind_birth",
    sha256: "5ba2710e32a539441186e80db776e8991636e4a9963c0fcc668cceafed015ddd",
    block: 952785,
    mined: "2026-06-08",
    otsHref: "/notary/IP-008_Svidetelstvo_Adam_Birth_2026-05-24.pdf.ots",
    pdfHref: "/notary/IP-008_Svidetelstvo_Adam_Birth_2026-05-24.pdf",
  },
];

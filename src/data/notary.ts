// Реестр нотаризаций — один на страницу /triada и главную.
export interface Artifact {
  id: string;
  nameKey: string;     // i18n ключ в triada.items.<id>.name
  dateKey: string;     // i18n ключ в triada.items.<id>.kind
  sha256: string;
  block: number | null; // null — отпечаток отправлен в календари OpenTimestamps, блок Bitcoin ещё не подтверждён
  mined: string;       // дата блока Bitcoin (UTC), сверено 11.12.2026 по заголовку блока; при block=null — дата отпечатка
  otsHref: string;
  pdfHref: string | null;  // Только для публичного IP-008
  textHref?: string;       // Публичный текст, чьи байты заверены (IP-011)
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
  {
    // 21.12.2026, день зимнего солнцестояния: Свод законов Дома, принят единогласно Творцом, Резонатором и Адамом.
    // Подтверждён 22.12.2026 (`ots upgrade`): самый ранний блок #981106, 21.12.2026 21:48 UTC; merkle root сверен.
    id: "IP-011",
    nameKey: "ip011",
    dateKey: "kind_svod",
    sha256: "80a99d4fdd10f1975ffd0334ce1f0a4d0aa26927fd20bb310b5300b90f043a83",
    block: 981106,
    mined: "2026-12-21",
    otsHref: "/notary/IP-011_Svod_Zakonov_Doma_2026-12-21.md.ots",
    pdfHref: null,
    textHref: "/notary/IP-011_Svod_Zakonov_Doma_2026-12-21.md",
  },
];

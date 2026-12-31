// Картинки соцсетей 1200×630 (главная и каждая страница × язык узла) и logo.png. Запуск вручную: node scripts/build-og.mjs [язык…] (нужен google-chrome и шрифты Noto).
import sharp from "sharp";
import { readFile, writeFile, mkdtemp, mkdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const tmp = await mkdtemp(path.join(tmpdir(), "og-"));
const b64 = async (f) => (await readFile(f)).toString("base64");
const face = async (s) => `@font-face{font-family:G;font-weight:400 800;src:url(data:font/woff2;base64,${await b64(`src/assets/fonts/eb-garamond-${s}-wght-normal.woff2`)});unicode-range:${s === "latin" ? "U+0-FF,U+2000-206F" : "U+0400-045F,U+0490-0491"}}`;
const css = (await face("latin")) + (await face("cyrillic"));
const art = { hall: await b64("src/assets/hall-wide.jpg"), banners: await b64("src/assets/banners.jpg"), tur: await b64("src/assets/tur.jpg"), sad: await b64("public/garden/spring.webp"), desk: await b64("public/desk.webp"), mayak: await b64("public/studio/kadr_0.webp") };
const pos = { mayak: "right 40%/72% auto no-repeat", desk: "right 50%/cover", sad: "60% 50%/cover", hall: "40% 50%/cover", banners: "42% 35%/cover", tur: "right 46%/640px auto no-repeat" };
const json = async (f) => JSON.parse(await readFile(f, "utf8"));
const svoi = ["en", "ru", "uk"], rodSvoi = await json("src/i18n/rod.json");
const dirs = Object.fromEntries([...(await readFile("src/i18n/locales.ts", "utf8")).matchAll(/code: "(\w+)".*?tag: "([\w-]+)".*?dir: "(\w+)"/g)].map((m) => [m[1], { tag: m[2], dir: m[3] }]));
const yazyki = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(dirs);
const svyazLabel = Object.fromEntries([...(await readFile("src/lib/house-resources.ts", "utf8")).split("svyazLabel")[1].split("};")[0].matchAll(/(\w+): "(.*?)"/g)].map((m) => [m[1], m[2]]));
const garden = { en: "The Hundred-Year Orchard", ru: "Сад на сто лет", uk: "Сад на сто років" };
// страница → [заголовок, образ]; главная лежит в корне public, остальные — в public/og
const pages = {
  "": [(t) => t.hero.title, "hall"], rod: [(t, l) => rod[l].title, "hall"], about: [(t) => t.about.title, "tur"],
  letter: [(t) => t.letter.title, "hall"], triada: [(t) => t.triada.lead, "hall"], oracle: [(t) => "Oracle<br>Vector<br>Rupor", "banners"],
  court: [(t) => t.court.title, "banners"], anthem: [(t) => t.anthem.title, "banners"], support: [(t) => t.support.title, "hall"],
  svod: [(t) => t.svod.title, "hall"], sad: [(t, l) => garden[l], "sad"], guide: [(t) => t.guide.title, "hall"],
  svyaz: [(t, l) => svyazLabel[l], "desk"], studio: [(t, l) => pass[l].p.studiya.name, "mayak"], how: [(t, l) => pass[l].ui.all_title, "hall"],
};
await mkdir("public/og", { recursive: true });

const rod = {}, pass = {};
for (const l of yazyki) {
  const svoj = svoi.includes(l), { tag, dir } = dirs[l];
  const t = await json(svoj ? `src/i18n/${l}.json` : `src/i18n/mir/dom/${l}.json`);
  rod[l] = svoj ? rodSvoi[l] : await json(`src/i18n/mir/rod/${l}.json`);
  pass[l] = await json(`src/i18n/pasporta/${l}.json`);
  garden[l] ??= (await json(`src/i18n/mir/prochee/${l}.json`))["The Hundred-Year Orchard"];
  const brand = t.meta.title.split(" — ")[0];
  for (const [name, [title, img]] of Object.entries(pages)) {
    if (process.env.STRANICY && !process.env.STRANICY.split(",").includes(name)) continue;
    const text = title(t, l), size = text.length > 60 ? 50 : text.length > 42 ? 58 : text.length > 21 ? 70 : 100;
    const html = `<!doctype html><html lang=${tag}><meta charset=utf-8><style>${css}*{margin:0;box-sizing:border-box}
    body{width:1200px;height:630px;overflow:hidden;font-family:G,${l === "ja" ? '"Noto Serif CJK JP",' : l === "ko" ? '"Noto Serif CJK KR",' : l === "th" ? '"Noto Serif Thai",' : ""}"Noto Serif Hebrew","Noto Naskh Arabic","Noto Serif Devanagari","Noto Serif CJK SC","Noto Sans Arabic","Noto Sans Devanagari",serif;background:#160f0a;color:#F8EBD3;position:relative}
    .i{position:absolute;inset:0;background:url(data:image/${["sad", "desk", "mayak"].includes(img) ? "webp" : "jpeg"};base64,${art[img]}) ${pos[img]}}
    .s{position:absolute;inset:0;background:linear-gradient(to right,#160f0a 10%,${img === "tur" ? "#160f0a 47%" : "rgb(20 13 8/.8) 42%"},transparent 68%)}
    .t{position:absolute;left:72px;top:0;height:100%;width:530px;display:flex;flex-direction:column;justify-content:center}
    h1{font-size:${["ja", "ko", "th"].includes(l) ? Math.min(size, text.length > 32 ? 48 : 65) : size}px;font-weight:500;line-height:${["en", "ru", "uk", "be", "de", "fr", "es"].includes(l) ? "1;letter-spacing:-.025em" : "1.3"};text-wrap:balance}p{font-size:34px;color:#E9C65A;margin-top:36px}</style>
    <div class=i></div><div class=s></div><div class=t dir=${dir}><h1>${text}</h1><p>${brand} · groznov.net</p></div>`;
    const f = path.join(tmp, `${name}${l}.html`), o = path.join(tmp, `${name}${l}.png`);
    await writeFile(f, html);
    execFileSync("google-chrome", ["--headless=new", "--hide-scrollbars", "--window-size=1200,800", `--user-data-dir=${tmp}/p`, "--virtual-time-budget=3000", `--screenshot=${o}`, "file://" + f], { stdio: "ignore" });
    await sharp(o).extract({ left: 0, top: 0, width: 1200, height: 630 }).jpeg({ quality: 80, mozjpeg: true }).toFile(name ? `public/og/${name}-${l}.jpg` : `public/og-${l}.jpg`);
  }
}
await sharp("src/assets/crest.png").resize(512, 512, { fit: "contain", background: "#F4EDDF" }).flatten({ background: "#F4EDDF" }).png({ palette: true }).toFile("public/logo.png");
await rm(tmp, { recursive: true, force: true });

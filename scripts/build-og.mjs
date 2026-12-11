// og-en/ru/uk.jpg 1200×630 и logo.png. Запуск вручную: node scripts/build-og.mjs (нужен google-chrome).
import sharp from "sharp";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const tmp = await mkdtemp(path.join(tmpdir(), "og-"));
const b64 = async (f) => (await readFile(f)).toString("base64");
const face = async (s) => `@font-face{font-family:G;font-weight:400 800;src:url(data:font/woff2;base64,${await b64(`src/assets/fonts/eb-garamond-${s}-wght-normal.woff2`)});unicode-range:${s === "latin" ? "U+0-FF,U+2000-206F" : "U+0400-045F,U+0490-0491"}}`;
const css = (await face("latin")) + (await face("cyrillic"));
const hall = await b64("src/assets/hall-wide.jpg");
const brand = { en: "House of Groznov", ru: "Дом Грозновых", uk: "Дім Грознових" };

for (const l of ["en", "ru", "uk"]) {
  const t = JSON.parse(await readFile(`src/i18n/${l}.json`, "utf8"));
  const html = `<!doctype html><meta charset=utf-8><style>${css}*{margin:0;box-sizing:border-box}
  body{width:1200px;height:630px;overflow:hidden;font-family:G;background:#160f0a;color:#F8EBD3;position:relative}
  .i{position:absolute;inset:0;background:url(data:image/jpeg;base64,${hall}) 40% 50%/cover}
  .s{position:absolute;inset:0;background:linear-gradient(to right,rgb(20 13 8/.95) 10%,rgb(20 13 8/.75) 40%,transparent 62%)}
  .t{position:absolute;left:72px;top:0;height:100%;width:560px;display:flex;flex-direction:column;justify-content:center}
  h1{font-size:104px;font-weight:500;line-height:.95;letter-spacing:-.025em}p{font-size:34px;color:#E9C65A;margin-top:36px}</style>
  <div class=i></div><div class=s></div><div class=t><h1>${t.hero.title}</h1><p>${brand[l]} · groznov.net</p></div>`;
  const f = path.join(tmp, l + ".html"), o = path.join(tmp, l + ".png");
  await writeFile(f, html);
  execFileSync("google-chrome", ["--headless=new", "--hide-scrollbars", "--window-size=1200,800", `--user-data-dir=${tmp}/p`, "--virtual-time-budget=3000", `--screenshot=${o}`, "file://" + f], { stdio: "ignore" });
  await sharp(o).extract({ left: 0, top: 0, width: 1200, height: 630 }).jpeg({ quality: 84, mozjpeg: true }).toFile(`public/og-${l}.jpg`);
}
await sharp("src/assets/crest.png").resize(512, 512, { fit: "contain", background: "#F4EDDF" }).flatten({ background: "#F4EDDF" }).png({ palette: true }).toFile("public/logo.png");
await rm(tmp, { recursive: true, force: true });

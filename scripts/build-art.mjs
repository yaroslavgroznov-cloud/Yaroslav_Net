// Исходники образов главной → src/assets. Запуск вручную: node scripts/build-art.mjs "<папка Атрибутики>".
// hall: интерьер отражён по горизонтали (тёмные полки слева — под текст), герб возвращён НЕотражённым
// через растушёванную маску: надпись на ленте читается как в оригинале.
import sharp from "sharp";
import path from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("укажи папку с исходниками Атрибутики");
const src = (f) => path.join(dir, f);

const W = 2816, H = 1536, CUT = 330, TILE = 560, EXT = TILE * 2;
const base = await sharp(src("Gemini_Generated_Image_wirdrawirdrawird.png")).removeAlpha().toBuffer();
const flip = await sharp(base).flop().toBuffer();

// маска герба: щит + рога + лента, края мягкие
const mask = await sharp(Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
     <rect width="100%" height="100%" fill="#000"/>
     <g fill="#fff">
       <rect x="1075" y="90" width="670" height="1240" rx="150"/>
       <rect x="925" y="880" width="970" height="360" rx="110"/>
     </g>
   </svg>`)).blur(26).extractChannel(0).raw().toBuffer();
const crest = await sharp(base).joinChannel(mask, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer();
const hall = await sharp(flip).composite([{ input: crest }]).png().toBuffer();

// Край с меткой генератора кадрируется целиком (CUT), продолжение зала влево — зеркало его же стен.
const wall = await sharp(hall).extract({ left: CUT, top: 0, width: TILE, height: H }).toBuffer();
const wallFlip = await sharp(wall).flop().toBuffer();
const wide = await sharp({ create: { width: W - CUT + EXT, height: H, channels: 3, background: "#140d08" } })
  .composite([{ input: wall, left: 0, top: 0 }, { input: wallFlip, left: TILE, top: 0 }, { input: await sharp(hall).extract({ left: CUT, top: 0, width: W - CUT, height: H }).toBuffer(), left: EXT, top: 0 }])
  .png().toBuffer();
await sharp(wide).extract({ left: 0, top: 0, width: W - CUT + EXT, height: H - 14 }).resize({ width: 2880 }).jpeg({ quality: 86, mozjpeg: true }).toFile("src/assets/hall-wide.jpg");

await sharp(hall).extract({ left: Math.round(W / 2 - 650), top: 0, width: 1300, height: H - 14 })
  .jpeg({ quality: 86, mozjpeg: true }).toFile("src/assets/hall-tall.jpg");

await sharp(src("Герб Дома Грозновых.png")).removeAlpha()
  .extract({ left: 264, top: 130, width: 1520, height: 1660 }).resize({ width: 1200 })
  .jpeg({ quality: 86, mozjpeg: true }).toFile("src/assets/tur.jpg");

await sharp(src("Флаг и атрибутика Дома Грозновых..png")).removeAlpha()
  .extract({ left: 0, top: 0, width: 2816, height: 1210 }).resize({ width: 2400 })
  .jpeg({ quality: 84, mozjpeg: true }).toFile("src/assets/banners.jpg");

// герб на прозрачном — обрезан по содержимому (прежний файл на 60 % состоял из пустых полей)
// рамку считаем по альфе > 60, полупрозрачная пыль по краям не в счёт
const { data, info } = await sharp("public/crest-main.png").extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
const cols = new Array(info.width).fill(0), rows = new Array(info.height).fill(0);
for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[y * info.width + x] > 60) { cols[x]++; rows[y]++; }
const edge = (a) => [a.findIndex((n) => n > 3), a.findLastIndex((n) => n > 3)];
const [x0, x1] = edge(cols), [y0, y1] = edge(rows);
await sharp("public/crest-main.png").extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
  .png({ compressionLevel: 9 }).toFile("src/assets/crest.png");

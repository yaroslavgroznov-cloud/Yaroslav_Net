// После npm run build: каталог, заказ, цены и юридические переходы.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "parse5";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const seller = JSON.parse(read("src/legal/prodavec.json"));
function nodes(root) {
  return [root, ...(root.childNodes ?? []).flatMap(nodes)];
}
const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;
for (const [lang, prefix] of [["uk", "uk/"], ["ru", "ru/"], ["en", ""]]) {
  test("Каталог и заказ: " + lang, () => {
    const headers = read("dist/_headers");
    for (const path of ["tarify", "rod/pricing", "rekvizyty", "refund", "rod/terms", "rod/privacy"]) {
      assert.ok(headers.includes("/" + prefix + path + "\n  Cache-Control: no-transform"));
    }
    const all = nodes(parse(read("dist/" + prefix + "tarify.html")));
    const offers = all.filter(n => attr(n, "type") === "application/ld+json")
      .map(n => JSON.parse(n.childNodes[0].value)).find(d => d["@type"] === "OfferCatalog").itemListElement;
    const expected = seller.tovary.flatMap(t => t.items.map(i => i.uah));
    for (const usd of [99, 249, 590, 49, 490, 79, 19, 390, 950]) expected.push(seller.grn[usd]);
    assert.deepEqual(offers.map(o => o.price).sort(), expected.sort());
    const links = all.map(n => attr(n, "href")).filter(h => h?.startsWith("mailto:" + seller.billing_email + "?"));
    assert.equal(new Set(links).size, offers.length);
    if (lang === "uk") {
      const groups = all.filter(n => attr(n, "class") === "doc-links");
      assert.equal(groups.length, 5);
      for (const group of groups) assert.equal(nodes(group).filter(n => attr(n, "href")).length, 3);
    }
    offers.forEach((o, i) => {
      assert.ok(o.price > 0 && o.priceCurrency === "UAH");
      const subject = new URL(links[i]).searchParams.get("subject").replaceAll("\u00a0", "");
      assert.ok(subject.includes(o.price + "₴") && subject.includes(o.name.split(" · ").at(-1)));
    });
    for (const path of ["rod/terms", "rod/privacy", "refund", "rekvizyty"]) {
      const doc = nodes(parse(read("dist/" + prefix + path + ".html")));
      assert.ok(doc.some(n => attr(n, "href") === "/" + prefix + "tarify#oplata"));
    }
  });
}

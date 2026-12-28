import test from "node:test";
import assert from "node:assert/strict";
import { getCanonicalRedirect } from "../worker.js";

test("1. Root clean URL should not redirect", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/");
  assert.equal(res, null);
});

test("2. /index.html should 301 redirect to root /", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/index.html");
  assert.equal(res, "https://pervanyapi.com/");
});

test("3. Root page with .html should redirect to clean slug", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/isonem-yalitim.html");
  assert.equal(res, "https://pervanyapi.com/isonem-yalitim");
});

test("4. Clean slug should not redirect (prevents infinite loop)", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/isonem-yalitim");
  assert.equal(res, null);
});

test("5. Query parameters must be preserved during .html redirect", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/tek-boya.html?item=101-akustik&utm_source=google");
  assert.equal(res, "https://pervanyapi.com/tek-boya?item=101-akustik&utm_source=google");
});

test("6. HTTP should redirect to HTTPS", () => {
  const res = getCanonicalRedirect("http://pervanyapi.com/balcova-showroom");
  assert.equal(res, "https://pervanyapi.com/balcova-showroom");
});

test("7. WWW should redirect to apex domain", () => {
  const res = getCanonicalRedirect("https://www.pervanyapi.com/fawori-boya");
  assert.equal(res, "https://pervanyapi.com/fawori-boya");
});

test("8. Combined: HTTP + WWW + .html + query params in a single 301 hop", () => {
  const res = getCanonicalRedirect("http://www.pervanyapi.com/bianca-stella-boya.html?param=ok");
  assert.equal(res, "https://pervanyapi.com/bianca-stella-boya?param=ok");
});

test("9. Static assets should NEVER be redirected", () => {
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/assets/logo.png"), null);
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/css/pervan.css"), null);
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/js/catalogs/isonem-yalitim.js"), null);
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/robots.txt"), null);
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/sitemap.xml"), null);
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/urun/agir-tip-iskelet-silikon-ve-mastik-tabancasi.html"), null);
});

test("10. Active PDP .html URL should 301 redirect to clean /urun/<slug>", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/urun/isonem-liquid-glass.html");
  assert.equal(res, "https://pervanyapi.com/urun/isonem-liquid-glass");
});

test("11. Active PDP clean URL should not redirect (no loop)", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/urun/isonem-liquid-glass");
  assert.equal(res, null);
});

test("12. Active PDP trailing slash should 301 redirect to clean /urun/<slug>", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/urun/isonem-sb/");
  assert.equal(res, "https://pervanyapi.com/urun/isonem-sb");
});

test("13. Legacy ?item= query for active PDP should 301 redirect to /urun/<slug> in one hop", () => {
  const res = getCanonicalRedirect("http://www.pervanyapi.com/isonem-yalitim.html?item=isonem-sb&utm_source=google");
  assert.equal(res, "https://pervanyapi.com/urun/isonem-sb?utm_source=google");
});

test("14. Legacy ?item= query for non-PDP product should keep original brand behavior", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/el-aletleri?item=agir-tip-iskelet-silikon-ve-mastik-tabancasi");
  assert.equal(res, null);
});

test("15. Brand catalog .html URL should 301 redirect to clean /katalog/<brand>", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/katalog/isonem.html");
  assert.equal(res, "https://pervanyapi.com/katalog/isonem");
});

test("16. Brand catalog clean URL should not redirect (no loop)", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/katalog/isonem");
  assert.equal(res, null);
});

test("17. Application guide .html URL should 301 redirect to clean /uygulama/<brand>", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/uygulama/isonem.html");
  assert.equal(res, "https://pervanyapi.com/uygulama/isonem");
});

test("18. Application guide clean URL should not redirect (no loop)", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/uygulama/isonem");
  assert.equal(res, null);
});

test("19. Brand catalog trailing slash should 301 redirect to clean /katalog/<brand>", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/katalog/isonem/");
  assert.equal(res, "https://pervanyapi.com/katalog/isonem");
});

test("20. Application guide trailing slash should 301 redirect to clean /uygulama/<brand>", () => {
  const res = getCanonicalRedirect("https://pervanyapi.com/uygulama/isonem/");
  assert.equal(res, "https://pervanyapi.com/uygulama/isonem");
});

test("21. Filli Boya active PDP, catalog, guide, and legacy ?item= redirect cleanly", () => {
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/urun/capatect-donati-sivasi.html"),
    "https://pervanyapi.com/urun/capatect-donati-sivasi"
  );
  assert.equal(
    getCanonicalRedirect("http://www.pervanyapi.com/filli-boya-renxmatik.html?item=momento-silan&utm_source=test"),
    "https://pervanyapi.com/urun/momento-silan?utm_source=test"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/katalog/filli-boya/"),
    "https://pervanyapi.com/katalog/filli-boya"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/uygulama/filli-boya.html"),
    "https://pervanyapi.com/uygulama/filli-boya"
  );
});

test("22. Legacy duplicate Filli Boya PDP paths redirect in one hop to canonical slug", () => {
  const cases = [
    ["https://pervanyapi.com/urun/sentomaxx-mat-sentetik-boya", "https://pervanyapi.com/urun/sentomaxx-mat"],
    ["https://pervanyapi.com/urun/sentomaxx-ipeksi-mat-sentetik-boya.html", "https://pervanyapi.com/urun/sentomaxx-ipeksi"],
    ["https://pervanyapi.com/urun/panel-kapi-boyasi/", "https://pervanyapi.com/urun/panel-kapi"],
    ["https://pervanyapi.com/urun/filli-boya-yagli-boya-parlak.html", "https://pervanyapi.com/urun/filli-yagli-boya"],
    ["https://pervanyapi.com/urun/sentomaxx-antipas", "https://pervanyapi.com/urun/antipas"],
    ["http://www.pervanyapi.com/urun/tiner.html", "https://pervanyapi.com/urun/filli-boya-sentetik-tiner"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected), null);
  }
});

test("23. Legacy duplicate Filli Boya ?item= params redirect in one hop to canonical PDP", () => {
  assert.equal(
    getCanonicalRedirect("http://www.pervanyapi.com/filli-boya-renxmatik.html?item=panel-kapi-boyasi&utm_source=gsc"),
    "https://pervanyapi.com/urun/panel-kapi?utm_source=gsc"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/filli-boya-renxmatik?item=tiner"),
    "https://pervanyapi.com/urun/filli-boya-sentetik-tiner"
  );
});

test("24. Bianca Stella active PDP, catalog, guide, and legacy ?item= redirect cleanly", () => {
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/urun/bianca-stella-saf-akrilik.html"),
    "https://pervanyapi.com/urun/bianca-stella-saf-akrilik"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/urun/bianca-boypen-pvc/"),
    "https://pervanyapi.com/urun/bianca-boypen-pvc"
  );
  assert.equal(
    getCanonicalRedirect("http://www.pervanyapi.com/bianca-stella-boya.html?item=bianca-liquid-diamond-parlak&utm_source=test"),
    "https://pervanyapi.com/urun/bianca-liquid-diamond-parlak?utm_source=test"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/katalog/bianca-stella/"),
    "https://pervanyapi.com/katalog/bianca-stella"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/uygulama/bianca-stella.html"),
    "https://pervanyapi.com/uygulama/bianca-stella"
  );
});

test("25. Retired Bianca Stella PDP paths redirect in one hop to canonical targets", () => {
  const cases = [
    ["https://pervanyapi.com/urun/bianca-stella-beyaz-esya", "https://pervanyapi.com/urun/bianca-stella-saf-akrilik"],
    ["https://pervanyapi.com/urun/bianca-stella-ozel-temizleyici.html", "https://pervanyapi.com/urun/bianca-silfex-silikon-sokucu"],
    ["https://pervanyapi.com/urun/bianca-stella-akrilik-macun/", "https://pervanyapi.com/urun/bianca-stella-saf-akrilik"],
    ["https://pervanyapi.com/urun/bianca-stella-budak-damar-aparati.html", "https://pervanyapi.com/urun/bianca-stella-ahsap-desen"],
    ["https://pervanyapi.com/urun/bianca-universal-donusum-astari", "https://pervanyapi.com/urun/bianca-liquid-diamond-parlak"],
    ["https://pervanyapi.com/urun/bianca-profesyonel-tavan.html", "https://pervanyapi.com/urun/bianca-vals-mat"],
    ["https://pervanyapi.com/urun/bianca-rutubetkes-boya.html", "https://pervanyapi.com/katalog/bianca-stella"],
    ["https://pervanyapi.com/urun/bianca-stella-komple-donusum-seti", "https://pervanyapi.com/uygulama/bianca-stella"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected), null);
  }
});

test("26. Retired Bianca Stella ?item= params redirect in one hop to canonical targets", () => {
  assert.equal(
    getCanonicalRedirect("http://www.pervanyapi.com/bianca-stella-boya.html?item=bianca-stella-komple-donusum-seti&utm_source=gsc"),
    "https://pervanyapi.com/uygulama/bianca-stella?utm_source=gsc"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/bianca-stella-boya?item=bianca-rutubetkes-boya"),
    "https://pervanyapi.com/katalog/bianca-stella"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/bianca-stella-boya?item=bianca-stella-beyaz-esya"),
    "https://pervanyapi.com/urun/bianca-stella-saf-akrilik"
  );
});

test("27. Kalekim active PDP, catalog, guide, and legacy ?item= redirect cleanly", () => {
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/urun/1051-kalekim.html"),
    "https://pervanyapi.com/urun/1051-kalekim"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/urun/1054-technoflex/"),
    "https://pervanyapi.com/urun/1054-technoflex"
  );
  assert.equal(
    getCanonicalRedirect("http://www.pervanyapi.com/kalekim-yapi-kimyasallari.html?item=1054-technoflex&utm_source=gsc"),
    "https://pervanyapi.com/urun/1054-technoflex?utm_source=gsc"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/kalekim-yapi-kimyasallari?item=tecnica-242-sl"),
    "https://pervanyapi.com/urun/tecnica-242-sl"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/katalog/kalekim/"),
    "https://pervanyapi.com/katalog/kalekim"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/uygulama/kalekim.html"),
    "https://pervanyapi.com/uygulama/kalekim"
  );
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/katalog/kalekim"), null);
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/uygulama/kalekim"), null);
});

test("28. Cimentas active PDP, catalog, guide, and legacy ?item= redirect cleanly", () => {
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/urun/cem-1-42-5-r.html"),
    "https://pervanyapi.com/urun/cem-1-42-5-r"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/urun/cem-4-sulfate-sr/"),
    "https://pervanyapi.com/urun/cem-4-sulfate-sr"
  );
  assert.equal(
    getCanonicalRedirect("http://www.pervanyapi.com/cimentas-cimento.html?item=cem-1-42-5-r&utm_source=gsc"),
    "https://pervanyapi.com/urun/cem-1-42-5-r?utm_source=gsc"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/cimentas-cimento?item=idealcem-harc"),
    "https://pervanyapi.com/urun/idealcem-harc"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/katalog/cimentas/"),
    "https://pervanyapi.com/katalog/cimentas"
  );
  assert.equal(
    getCanonicalRedirect("https://pervanyapi.com/uygulama/cimentas.html"),
    "https://pervanyapi.com/uygulama/cimentas"
  );
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/katalog/cimentas"), null);
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/uygulama/cimentas"), null);
});

test("29. Retired Cimentas competitor stub beyaz-portland-52-5 redirects in one hop to /katalog/cimentas", () => {
  const cases = [
    ["https://pervanyapi.com/urun/beyaz-portland-52-5", "https://pervanyapi.com/katalog/cimentas"],
    ["https://pervanyapi.com/urun/beyaz-portland-52-5.html", "https://pervanyapi.com/katalog/cimentas"],
    ["https://pervanyapi.com/urun/beyaz-portland-52-5/", "https://pervanyapi.com/katalog/cimentas"],
    ["http://www.pervanyapi.com/cimentas-cimento.html?item=beyaz-portland-52-5&utm_source=gsc", "https://pervanyapi.com/katalog/cimentas?utm_source=gsc"],
    ["https://pervanyapi.com/cimentas-cimento?item=beyaz-portland-52-5", "https://pervanyapi.com/katalog/cimentas"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
});

test("30. Expanded Filli Boya catalog (including dotted slugs) canonicalizes cleanly", () => {
  const cases = [
    ["https://pervanyapi.com/urun/filox-452.html", "https://pervanyapi.com/urun/filox-452"],
    ["https://pervanyapi.com/urun/ipeksi-rulo/", "https://pervanyapi.com/urun/ipeksi-rulo"],
    ["https://pervanyapi.com/urun/filli-boya-bitumfleks.html", "https://pervanyapi.com/urun/filli-boya-bitumfleks"],
    ["https://pervanyapi.com/urun/super-poliuretan-h.00-parlak-boya.html", "https://pervanyapi.com/urun/super-poliuretan-h.00-parlak-boya"],
    ["https://pervanyapi.com/urun/super-poliuretan-h.00-parlak-sprey-boya/", "https://pervanyapi.com/urun/super-poliuretan-h.00-parlak-sprey-boya"],
    ["http://www.pervanyapi.com/filli-boya-renxmatik.html?item=super-poliuretan-h.00-parlak-boya&utm_source=gsc", "https://pervanyapi.com/urun/super-poliuretan-h.00-parlak-boya?utm_source=gsc"],
    ["https://pervanyapi.com/filli-boya-renxmatik?item=filox-452", "https://pervanyapi.com/urun/filox-452"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
});

test("31. Brand landing URLs and /yetkili-bayilikler/ strip trailing slash in a single 301 hop", () => {
  const cases = [
    ["https://pervanyapi.com/yetkili-bayilikler/", "https://pervanyapi.com/yetkili-bayilikler"],
    ["https://pervanyapi.com/isonem-yalitim/", "https://pervanyapi.com/isonem-yalitim"],
    ["https://pervanyapi.com/filli-boya-renxmatik/", "https://pervanyapi.com/filli-boya-renxmatik"],
    ["https://pervanyapi.com/bianca-stella-boya/", "https://pervanyapi.com/bianca-stella-boya"],
    ["https://pervanyapi.com/kalekim-yapi-kimyasallari/", "https://pervanyapi.com/kalekim-yapi-kimyasallari"],
    ["https://pervanyapi.com/cimentas-cimento/", "https://pervanyapi.com/cimentas-cimento"],
    ["https://pervanyapi.com/weber-yapi-kimyasallari/", "https://pervanyapi.com/weber-yapi-kimyasallari"],
    ["https://pervanyapi.com/marshall-boya/", "https://pervanyapi.com/marshall-boya"],
    ["https://pervanyapi.com/fawori-boya/", "https://pervanyapi.com/fawori-boya"],
    ["https://pervanyapi.com/tek-boya/", "https://pervanyapi.com/tek-boya"],
    ["https://pervanyapi.com/formul-plastik-pprc/", "https://pervanyapi.com/formul-plastik-pprc"],
    ["https://pervanyapi.com/gf-hakan-plastik/", "https://pervanyapi.com/gf-hakan-plastik"],
    ["https://pervanyapi.com/akcali-sprey-boya/", "https://pervanyapi.com/akcali-sprey-boya"],
    ["http://www.pervanyapi.com/filli-boya-renxmatik/?utm_source=gsc", "https://pervanyapi.com/filli-boya-renxmatik?utm_source=gsc"],
    ["http://www.pervanyapi.com/yetkili-bayilikler/?utm_source=gsc", "https://pervanyapi.com/yetkili-bayilikler?utm_source=gsc"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
});

test("32. Legacy root HTML/slug aliases redirect in a single 301 hop", () => {
  const cases = [
    ["https://pervanyapi.com/bianca-stella.html", "https://pervanyapi.com/bianca-stella-boya"],
    ["https://pervanyapi.com/bianca-stella", "https://pervanyapi.com/bianca-stella-boya"],
    ["https://pervanyapi.com/bianca-stella/", "https://pervanyapi.com/bianca-stella-boya"],
    ["https://pervanyapi.com/boya-renxmatik.html", "https://pervanyapi.com/filli-boya-renxmatik"],
    ["https://pervanyapi.com/boya-renxmatik", "https://pervanyapi.com/filli-boya-renxmatik"],
    ["https://pervanyapi.com/capatect-dalmacyali-mantolama.html", "https://pervanyapi.com/filli-boya-renxmatik"],
    ["https://pervanyapi.com/capatect-dalmacyali-mantolama", "https://pervanyapi.com/filli-boya-renxmatik"],
    ["http://www.pervanyapi.com/bianca-stella.html?utm_source=gsc", "https://pervanyapi.com/bianca-stella-boya?utm_source=gsc"],
    ["http://www.pervanyapi.com/boya-renxmatik.html?item=momento-silan", "https://pervanyapi.com/urun/momento-silan"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
});

test("33. Saint-Gobain Weber active PDP, catalog, guide, and legacy ?item= redirect cleanly", () => {
  const cases = [
    ["https://pervanyapi.com/urun/weberkol-flex-konfor.html", "https://pervanyapi.com/urun/weberkol-flex-konfor"],
    ["https://pervanyapi.com/urun/weberdry-ss-10/", "https://pervanyapi.com/urun/weberdry-ss-10"],
    ["https://pervanyapi.com/katalog/weber.html", "https://pervanyapi.com/katalog/weber"],
    ["https://pervanyapi.com/katalog/weber/", "https://pervanyapi.com/katalog/weber"],
    ["https://pervanyapi.com/uygulama/weber.html", "https://pervanyapi.com/uygulama/weber"],
    ["https://pervanyapi.com/uygulama/weber/", "https://pervanyapi.com/uygulama/weber"],
    ["http://www.pervanyapi.com/weber-yapi-kimyasallari.html?item=weberdry-ss-10&utm_source=gsc", "https://pervanyapi.com/urun/weberdry-ss-10?utm_source=gsc"],
    ["https://pervanyapi.com/weber-yapi-kimyasallari?item=weberep-ma-200", "https://pervanyapi.com/urun/weberep-ma-200"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
});

test("34. Marshall Boya active ASCII PDP, catalog, guide, and legacy ?item= redirect cleanly", () => {
  const cases = [
    ["https://pervanyapi.com/urun/akrikor-saf-akrilik.html", "https://pervanyapi.com/urun/akrikor-saf-akrilik"],
    ["https://pervanyapi.com/urun/marshall-ozel-cam-cila/", "https://pervanyapi.com/urun/marshall-ozel-cam-cila"],
    ["https://pervanyapi.com/katalog/marshall.html", "https://pervanyapi.com/katalog/marshall"],
    ["https://pervanyapi.com/katalog/marshall/", "https://pervanyapi.com/katalog/marshall"],
    ["https://pervanyapi.com/uygulama/marshall.html", "https://pervanyapi.com/uygulama/marshall"],
    ["https://pervanyapi.com/uygulama/marshall/", "https://pervanyapi.com/uygulama/marshall"],
    ["http://www.pervanyapi.com/marshall-boya.html?item=akrikor-saf-akrilik&utm_source=gsc", "https://pervanyapi.com/urun/akrikor-saf-akrilik?utm_source=gsc"],
    ["https://pervanyapi.com/marshall-boya?item=maximum-mat", "https://pervanyapi.com/urun/maximum-mat"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
});

test("35. All 22 legacy Marshall Unicode, NFD, U+0307, and ?item= slugs redirect 1-hop to clean ASCII PDPs without crashing on malformed %", () => {
  const unicodeCases = [
    ["akrikor-anti-alkali-örtücü-astar", "akrikor-anti-alkali-ortucu-astar"],
    ["akrikor-silikonlu-örtücü-astar", "akrikor-silikonlu-ortucu-astar"],
    ["akrikor-su-kalkanı-elyaflı", "akrikor-su-kalkani-elyafli"],
    ["akrikor-su-kalkanı", "akrikor-su-kalkani"],
    ["cuprinol-ultra-vernikli-ahşap-bakım", "cuprinol-ultra-vernikli-ahsap-bakim"],
    ["fit-extra-tavan-boyası", "fit-extra-tavan-boyasi"],
    ["fit-silikonlu-i\u0307pek-mat", "fit-silikonlu-ipek-mat"],
    ["fit-örtücü-i\u0307ç-cephe-astarı", "fit-ortucu-ic-cephe-astari"],
    ["geçiş-astarı", "gecis-astari"],
    ["hammerite-düz-metal-boyası", "hammerite-duz-metal-boyasi"],
    ["hammerite-çekiçlenmiş-metal-boyası", "hammerite-cekiclenmis-metal-boyasi"],
    ["i\u0307zolasyon-astarı", "izolasyon-astari"],
    ["luksima-silikonlu-özel-mat", "luksima-silikonlu-ozel-mat"],
    ["macun-dış-cephe", "macun-dis-cephe"],
    ["macun-i\u0307ç-cephe", "macun-ic-cephe"],
    ["pastel-yarı-mat", "pastel-yari-mat"],
    ["saten-alçı-astarı", "saten-alci-astari"],
    ["silikonlu-i\u0307pek-mat", "silikonlu-ipek-mat"],
    ["silikonlu-özel-mat", "silikonlu-ozel-mat"],
    ["si\u0307l-pak-plus", "sil-pak-plus"],
    ["si\u0307l-pak", "sil-pak"],
    ["tavan-boyası", "tavan-boyasi"]
  ];

  for (const [legacy, ascii] of unicodeCases) {
    const expected = `https://pervanyapi.com/urun/${ascii}`;
    // NFC encoded + .html + trailing slash + NFD encoded + ?item=
    assert.equal(getCanonicalRedirect(`https://pervanyapi.com/urun/${encodeURIComponent(legacy)}`), expected);
    assert.equal(getCanonicalRedirect(`https://pervanyapi.com/urun/${encodeURIComponent(legacy)}.html`), expected);
    assert.equal(getCanonicalRedirect(`https://pervanyapi.com/urun/${encodeURIComponent(legacy)}/`), expected);
    assert.equal(getCanonicalRedirect(`https://pervanyapi.com/urun/${encodeURIComponent(legacy.normalize("NFD"))}.html`), expected);
    assert.equal(getCanonicalRedirect(`http://www.pervanyapi.com/marshall-boya.html?item=${encodeURIComponent(legacy)}&utm_source=gsc`), `${expected}?utm_source=gsc`);
    assert.equal(getCanonicalRedirect(expected), null);
  }

  // Uppercase Turkish/ASCII robustness & malformed percent-encoding safety (never throw)
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/urun/SIL-PAK-PLUS.html"), "https://pervanyapi.com/urun/sil-pak-plus");
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/urun/%C4%B0zolasyon-astar%C4%B1.html"), "https://pervanyapi.com/urun/izolasyon-astari");
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/urun/%E0%A4%A"), null);
});

test("36. Fawori Boya active PDPs, 3 legacy uppercase slugs, double-hyphen alias, and brand-scoped konsantre-astar redirect cleanly in 1 hop", () => {
  const cases = [
    ["https://pervanyapi.com/urun/fawori-kozmik-ipek.html", "https://pervanyapi.com/urun/fawori-kozmik-ipek"],
    ["https://pervanyapi.com/urun/fawori-optimix-eps-isi-yalitim-levhasi-karbonlu/", "https://pervanyapi.com/urun/fawori-optimix-eps-isi-yalitim-levhasi-karbonlu"],
    ["https://pervanyapi.com/katalog/fawori.html", "https://pervanyapi.com/katalog/fawori"],
    ["https://pervanyapi.com/katalog/fawori/", "https://pervanyapi.com/katalog/fawori"],
    ["https://pervanyapi.com/uygulama/fawori.html", "https://pervanyapi.com/uygulama/fawori"],
    ["https://pervanyapi.com/uygulama/fawori/", "https://pervanyapi.com/uygulama/fawori"],
    ["http://www.pervanyapi.com/fawori-boya.html?item=fawori-kozmik-ipek&utm_source=gsc", "https://pervanyapi.com/urun/fawori-kozmik-ipek?utm_source=gsc"],
    // 3 uppercase legacy Fawori stubs (all variants: bare, .html, /, ?item=)
    ["https://pervanyapi.com/urun/Fawori-seramik-ustu-astar", "https://pervanyapi.com/urun/fawori-seramik-ustu-astar"],
    ["https://pervanyapi.com/urun/Fawori-seramik-ustu-astar.html", "https://pervanyapi.com/urun/fawori-seramik-ustu-astar"],
    ["https://pervanyapi.com/urun/Fawori-seramik-ustu-astar/", "https://pervanyapi.com/urun/fawori-seramik-ustu-astar"],
    ["https://pervanyapi.com/fawori-boya?item=Fawori-seramik-ustu-astar", "https://pervanyapi.com/urun/fawori-seramik-ustu-astar"],
    ["https://pervanyapi.com/urun/fawori-optimix-PVC-denizlik-uzatma-profili", "https://pervanyapi.com/urun/fawori-optimix-pvc-denizlik-uzatma-profili"],
    ["https://pervanyapi.com/urun/fawori-optimix-PVC-denizlik-uzatma-profili.html", "https://pervanyapi.com/urun/fawori-optimix-pvc-denizlik-uzatma-profili"],
    ["https://pervanyapi.com/urun/fawori-optimix-PVC-fileli-kose-profili.html", "https://pervanyapi.com/urun/fawori-optimix-pvc-fileli-kose-profili"],
    ["https://pervanyapi.com/urun/fawori-optimix-PVC-fileli-kose-profili/", "https://pervanyapi.com/urun/fawori-optimix-pvc-fileli-kose-profili"],
    // Double-hyphen legacy slug cleanup
    ["https://pervanyapi.com/urun/fawori-premium-silikonlu--dis-cephe-boyasi", "https://pervanyapi.com/urun/fawori-premium-silikonlu-dis-cephe-boyasi"],
    ["https://pervanyapi.com/urun/fawori-premium-silikonlu--dis-cephe-boyasi.html", "https://pervanyapi.com/urun/fawori-premium-silikonlu-dis-cephe-boyasi"],
    ["https://pervanyapi.com/fawori-boya?item=fawori-premium-silikonlu--dis-cephe-boyasi", "https://pervanyapi.com/urun/fawori-premium-silikonlu-dis-cephe-boyasi"],
    // Brand-scoped konsantre-astar disambiguation (Fawori vs Marshall!)
    ["https://pervanyapi.com/fawori-boya?item=konsantre-astar", "https://pervanyapi.com/urun/fawori-konsantre-astar"],
    ["http://www.pervanyapi.com/fawori-boya.html?item=konsantre-astar&utm_source=gsc", "https://pervanyapi.com/urun/fawori-konsantre-astar?utm_source=gsc"],
    ["https://pervanyapi.com/marshall-boya?item=konsantre-astar", "https://pervanyapi.com/urun/konsantre-astar"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/urun/konsantre-astar"), null);
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/urun/fawori-konsantre-astar"), null);
});

test("37. TEK Boya active PDPs, catalog, guide, and legacy ?item= redirect cleanly in 1 hop", () => {
  const cases = [
    ["https://pervanyapi.com/urun/403-ozel-yat-vernik.html", "https://pervanyapi.com/urun/403-ozel-yat-vernik"],
    ["https://pervanyapi.com/urun/113-mukavim-son-kat-su-bazli-yagli-boya/", "https://pervanyapi.com/urun/113-mukavim-son-kat-su-bazli-yagli-boya"],
    ["https://pervanyapi.com/urun/akrilik-yol-cizgi-boyasi.html", "https://pervanyapi.com/urun/akrilik-yol-cizgi-boyasi"],
    ["https://pervanyapi.com/katalog/tek-boya.html", "https://pervanyapi.com/katalog/tek-boya"],
    ["https://pervanyapi.com/katalog/tek-boya/", "https://pervanyapi.com/katalog/tek-boya"],
    ["https://pervanyapi.com/uygulama/tek-boya.html", "https://pervanyapi.com/uygulama/tek-boya"],
    ["https://pervanyapi.com/uygulama/tek-boya/", "https://pervanyapi.com/uygulama/tek-boya"],
    ["http://www.pervanyapi.com/tek-boya.html?item=403-ozel-yat-vernik&utm_source=gsc", "https://pervanyapi.com/urun/403-ozel-yat-vernik?utm_source=gsc"],
    ["https://pervanyapi.com/tek-boya?item=506-izolan-astar", "https://pervanyapi.com/urun/506-izolan-astar"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
});

test("38. Formul Plastik active PDPs, catalog, guide, and legacy ?item= redirect cleanly in 1 hop", () => {
  const cases = [
    ["https://pervanyapi.com/urun/formul-pprc-cam-elyaf-pn25.html", "https://pervanyapi.com/urun/formul-pprc-cam-elyaf-pn25"],
    ["https://pervanyapi.com/urun/formul-kollektor-dolabi-ankastre/", "https://pervanyapi.com/urun/formul-kollektor-dolabi-ankastre"],
    ["https://pervanyapi.com/urun/formul-pvc-atik-su-borusu-tip2.html", "https://pervanyapi.com/urun/formul-pvc-atik-su-borusu-tip2"],
    ["https://pervanyapi.com/katalog/formul-plastik.html", "https://pervanyapi.com/katalog/formul-plastik"],
    ["https://pervanyapi.com/katalog/formul-plastik/", "https://pervanyapi.com/katalog/formul-plastik"],
    ["https://pervanyapi.com/uygulama/formul-plastik.html", "https://pervanyapi.com/uygulama/formul-plastik"],
    ["https://pervanyapi.com/uygulama/formul-plastik/", "https://pervanyapi.com/uygulama/formul-plastik"],
    ["http://www.pervanyapi.com/formul-plastik-pprc.html?item=formul-pprc-cam-elyaf-pn25&utm_source=gsc", "https://pervanyapi.com/urun/formul-pprc-cam-elyaf-pn25?utm_source=gsc"],
    ["https://pervanyapi.com/formul-plastik-pprc?item=formul-kollektor-dolabi-ankastre", "https://pervanyapi.com/urun/formul-kollektor-dolabi-ankastre"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
});

test("39. GF Hakan Plastik active PDPs, catalog, guide, and ?item= redirect cleanly in 1 hop", () => {
  const cases = [
    ["https://pervanyapi.com/urun/gf-hakan-silenta-premium-boru.html", "https://pervanyapi.com/urun/gf-hakan-silenta-premium-boru"],
    ["https://pervanyapi.com/urun/gf-hakan-koruge-boru-sn8/", "https://pervanyapi.com/urun/gf-hakan-koruge-boru-sn8"],
    ["https://pervanyapi.com/urun/gf-hakan-pvc-u-derinkuyu-borusu.html", "https://pervanyapi.com/urun/gf-hakan-pvc-u-derinkuyu-borusu"],
    ["https://pervanyapi.com/katalog/gf-hakan-plastik.html", "https://pervanyapi.com/katalog/gf-hakan-plastik"],
    ["https://pervanyapi.com/katalog/gf-hakan-plastik/", "https://pervanyapi.com/katalog/gf-hakan-plastik"],
    ["https://pervanyapi.com/uygulama/gf-hakan-plastik.html", "https://pervanyapi.com/uygulama/gf-hakan-plastik"],
    ["https://pervanyapi.com/uygulama/gf-hakan-plastik/", "https://pervanyapi.com/uygulama/gf-hakan-plastik"],
    ["http://www.pervanyapi.com/gf-hakan-plastik.html?item=gf-hakan-silenta-premium-boru&utm_source=gsc", "https://pervanyapi.com/urun/gf-hakan-silenta-premium-boru?utm_source=gsc"],
    ["https://pervanyapi.com/gf-hakan-plastik?item=gf-hakan-koruge-boru-sn8", "https://pervanyapi.com/urun/gf-hakan-koruge-boru-sn8"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
});

test("40. Akcali Sprey active PDPs, catalog, guide, and ?item= redirect cleanly in 1 hop", () => {
  const cases = [
    ["https://pervanyapi.com/urun/akcali-sprey-duz-mat.html", "https://pervanyapi.com/urun/akcali-sprey-duz-mat"],
    ["https://pervanyapi.com/urun/vual-ral-antrasit-gri/", "https://pervanyapi.com/urun/vual-ral-antrasit-gri"],
    ["https://pervanyapi.com/urun/carat-sprey-mat-10gu.html", "https://pervanyapi.com/urun/carat-sprey-mat-10gu"],
    ["https://pervanyapi.com/urun/motip-cinko-inox-sprey/", "https://pervanyapi.com/urun/motip-cinko-inox-sprey"],
    ["https://pervanyapi.com/katalog/akcali-sprey.html", "https://pervanyapi.com/katalog/akcali-sprey"],
    ["https://pervanyapi.com/katalog/akcali-sprey/", "https://pervanyapi.com/katalog/akcali-sprey"],
    ["https://pervanyapi.com/uygulama/akcali-sprey.html", "https://pervanyapi.com/uygulama/akcali-sprey"],
    ["https://pervanyapi.com/uygulama/akcali-sprey/", "https://pervanyapi.com/uygulama/akcali-sprey"],
    ["http://www.pervanyapi.com/akcali-sprey-boya.html?item=akcali-sprey-duz-mat&utm_source=gsc", "https://pervanyapi.com/urun/akcali-sprey-duz-mat?utm_source=gsc"],
    ["https://pervanyapi.com/akcali-sprey-boya?item=motip-fren-balata-temizleyici", "https://pervanyapi.com/urun/motip-fren-balata-temizleyici"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(getCanonicalRedirect(input), expected);
    assert.equal(getCanonicalRedirect(expected.split("?")[0]), null);
  }
});

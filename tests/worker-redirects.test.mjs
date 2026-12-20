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
  assert.equal(getCanonicalRedirect("https://pervanyapi.com/urun/1051-kalekim.html"), null);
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
  const res = getCanonicalRedirect("https://pervanyapi.com/kalekim-yapi-kimyasallari?item=1051-kalekim");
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

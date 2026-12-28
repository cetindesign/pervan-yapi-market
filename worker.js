import products from "./products.js";
import pdpSlugs from "./pdp-slugs.js";

const LEGACY_SLUG_ALIASES = {
  "sentomaxx-mat-sentetik-boya": "sentomaxx-mat",
  "sentomaxx-ipeksi-mat-sentetik-boya": "sentomaxx-ipeksi",
  "panel-kapi-boyasi": "panel-kapi",
  "filli-boya-yagli-boya-parlak": "filli-yagli-boya",
  "sentomaxx-antipas": "antipas",
  "tiner": "filli-boya-sentetik-tiner",
  "bianca-stella-beyaz-esya": "bianca-stella-saf-akrilik",
  "bianca-stella-ozel-temizleyici": "bianca-silfex-silikon-sokucu",
  "bianca-stella-akrilik-macun": "bianca-stella-saf-akrilik",
  "bianca-stella-budak-damar-aparati": "bianca-stella-ahsap-desen",
  "bianca-universal-donusum-astari": "bianca-liquid-diamond-parlak",
  "bianca-profesyonel-tavan": "bianca-vals-mat",
  "bianca-rutubetkes-boya": "/katalog/bianca-stella",
  "bianca-stella-komple-donusum-seti": "/uygulama/bianca-stella",
  "beyaz-portland-52-5": "/katalog/cimentas",
  "akrikor-anti-alkali-örtücü-astar": "akrikor-anti-alkali-ortucu-astar",
  "akrikor-silikonlu-örtücü-astar": "akrikor-silikonlu-ortucu-astar",
  "akrikor-su-kalkanı-elyaflı": "akrikor-su-kalkani-elyafli",
  "akrikor-su-kalkanı": "akrikor-su-kalkani",
  "cuprinol-ultra-vernikli-ahşap-bakım": "cuprinol-ultra-vernikli-ahsap-bakim",
  "fit-extra-tavan-boyası": "fit-extra-tavan-boyasi",
  "fit-örtücü-iç-cephe-astarı": "fit-ortucu-ic-cephe-astari",
  "geçiş-astarı": "gecis-astari",
  "hammerite-düz-metal-boyası": "hammerite-duz-metal-boyasi",
  "hammerite-çekiçlenmiş-metal-boyası": "hammerite-cekiclenmis-metal-boyasi",
  "izolasyon-astarı": "izolasyon-astari",
  "luksima-silikonlu-özel-mat": "luksima-silikonlu-ozel-mat",
  "macun-dış-cephe": "macun-dis-cephe",
  "macun-iç-cephe": "macun-ic-cephe",
  "pastel-yarı-mat": "pastel-yari-mat",
  "saten-alçı-astarı": "saten-alci-astari",
  "silikonlu-özel-mat": "silikonlu-ozel-mat",
  "tavan-boyası": "tavan-boyasi",
  "fawori-premium-silikonlu--dis-cephe-boyasi": "fawori-premium-silikonlu-dis-cephe-boyasi"
};

const BRAND_SCOPED_ITEM_ALIASES = {
  "/fawori-boya": {
    "konsantre-astar": "fawori-konsantre-astar"
  }
};

const CANONICAL_LANDING_PATHS = new Set([
  "/yetkili-bayilikler",
  "/isonem-yalitim",
  "/filli-boya-renxmatik",
  "/bianca-stella-boya",
  "/kalekim-yapi-kimyasallari",
  "/cimentas-cimento",
  "/weber-yapi-kimyasallari",
  "/marshall-boya",
  "/fawori-boya",
  "/tek-boya",
  "/formul-plastik-pprc",
  "/gf-hakan-plastik",
  "/akcali-sprey-boya"
]);

const LEGACY_PAGE_REDIRECTS = {
  "/bianca-stella": "/bianca-stella-boya",
  "/bianca-stella.html": "/bianca-stella-boya",
  "/bianca-stella/": "/bianca-stella-boya",
  "/boya-renxmatik": "/filli-boya-renxmatik",
  "/boya-renxmatik.html": "/filli-boya-renxmatik",
  "/boya-renxmatik/": "/filli-boya-renxmatik",
  "/capatect-dalmacyali-mantolama": "/filli-boya-renxmatik",
  "/capatect-dalmacyali-mantolama.html": "/filli-boya-renxmatik",
  "/capatect-dalmacyali-mantolama/": "/filli-boya-renxmatik"
};

function resolveAliasPath(aliasTarget) {
  return aliasTarget.startsWith("/") ? aliasTarget : `/urun/${aliasTarget}`;
}

function safeDecodePathname(pathname) {
  try {
    return decodeURIComponent(pathname);
  } catch (_) {
    return pathname;
  }
}

function normalizeLegacySlug(raw) {
  if (!raw) return "";
  return String(raw)
    .normalize("NFC")
    .replace(/İ/g, "i")
    .toLowerCase()
    .replace(/\u0307/g, "");
}

export function getCanonicalRedirect(url, headers) {
  let redirected = false;
  const target = new URL(url.toString());

  // 1. Hostname normalization (www -> apex)
  if (target.hostname === "www.pervanyapi.com") {
    target.hostname = "pervanyapi.com";
    redirected = true;
  }

  // 2. Protocol normalization (http -> https)
  const isLocal = target.hostname === "localhost" || target.hostname === "127.0.0.1";
  const protoHeader = headers && typeof headers.get === "function" ? headers.get("x-forwarded-proto") : null;
  if (!isLocal && (target.protocol === "http:" || protoHeader === "http")) {
    target.protocol = "https:";
    redirected = true;
  }

  // 3. Active static PDP canonicalization (/urun/<slug>) & legacy duplicate/Unicode-slug aliases
  const pathname = target.pathname;
  const decodedPathname = safeDecodePathname(pathname);
  const pdpAnyMatch = decodedPathname.match(/^\/urun\/([^/]+?)(?:\.html|\/)?$/);
  const pdpNormSlug = pdpAnyMatch ? normalizeLegacySlug(pdpAnyMatch[1]) : null;
  const brandSubdirSlashMatch = pathname.match(/^\/(katalog|uygulama)\/([a-z0-9-]+)\/$/);
  const itemParamRaw = target.searchParams.get("item") || target.searchParams.get("product") || target.searchParams.get("id");
  const itemNorm = itemParamRaw ? normalizeLegacySlug(itemParamRaw) : null;
  const baseLandingPath = pathname.replace(/(?:\.html|\/)$/, "");
  const scopedItemMap = BRAND_SCOPED_ITEM_ALIASES[baseLandingPath];
  const scopedItemTarget = itemNorm && scopedItemMap && scopedItemMap[itemNorm] ? scopedItemMap[itemNorm] : null;
  const itemAliasTarget = scopedItemTarget || (itemNorm && LEGACY_SLUG_ALIASES[itemNorm] ? LEGACY_SLUG_ALIASES[itemNorm] : null);
  const itemCanonical = itemAliasTarget && !itemAliasTarget.startsWith("/") ? itemAliasTarget : itemNorm;

  if (pdpNormSlug && LEGACY_SLUG_ALIASES[pdpNormSlug]) {
    target.pathname = resolveAliasPath(LEGACY_SLUG_ALIASES[pdpNormSlug]);
    redirected = true;
  } else if (pdpNormSlug && pdpSlugs.has(pdpNormSlug) && pathname !== `/urun/${pdpNormSlug}`) {
    target.pathname = `/urun/${pdpNormSlug}`;
    redirected = true;
  } else if (brandSubdirSlashMatch) {
    target.pathname = `/${brandSubdirSlashMatch[1]}/${brandSubdirSlashMatch[2]}`;
    redirected = true;
  } else if (itemAliasTarget && itemAliasTarget.startsWith("/")) {
    target.pathname = itemAliasTarget;
    target.searchParams.delete("item");
    target.searchParams.delete("product");
    target.searchParams.delete("id");
    redirected = true;
  } else if (itemCanonical && pdpSlugs.has(itemCanonical)) {
    target.pathname = `/urun/${itemCanonical}`;
    target.searchParams.delete("item");
    target.searchParams.delete("product");
    target.searchParams.delete("id");
    redirected = true;
  } else if (LEGACY_PAGE_REDIRECTS[pathname]) {
    target.pathname = LEGACY_PAGE_REDIRECTS[pathname];
    redirected = true;
  } else if (pathname.length > 1 && pathname.endsWith("/") && CANONICAL_LANDING_PATHS.has(pathname.slice(0, -1))) {
    target.pathname = pathname.slice(0, -1);
    redirected = true;
  } else {
    // 4. Path normalization for root-level HTML pages
    const isExcluded = pathname.startsWith("/assets/") ||
                       pathname.startsWith("/css/") ||
                       pathname.startsWith("/js/") ||
                       pathname.startsWith("/urun/") ||
                       pathname.startsWith("/prototypes/") ||
                       pathname.startsWith("/scratch/") ||
                       pathname === "/robots.txt" ||
                       pathname === "/sitemap.xml" ||
                       pathname === "/favicon.ico";

    if (!isExcluded) {
      if (pathname === "/index.html" || pathname.endsWith("/index.html")) {
        const clean = pathname.replace(/\/index\.html$/, "") || "/";
        if (clean !== pathname) {
          target.pathname = clean;
          redirected = true;
        }
      } else if (pathname.endsWith(".html")) {
        target.pathname = pathname.slice(0, -5);
        redirected = true;
      }
    }
  }

  return redirected ? target.toString() : null;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Canonical 301 redirect engine
    const redirectUrl = getCanonicalRedirect(url, request.headers);
    if (redirectUrl) {
      return new Response(null, {
        status: 301,
        statusText: "Moved Permanently",
        headers: {
          "Location": redirectUrl,
          "Cache-Control": "public, max-age=3600"
        }
      });
    }

    const itemId = url.searchParams.get("item") || url.searchParams.get("product") || url.searchParams.get("id");

    const response = await env.ASSETS.fetch(request);

    if (!itemId) {
      return response;
    }

    const product = products[itemId];
    if (!product) {
      return response;
    }

    const rewriter = new HTMLRewriter()
      .on("title", {
        element(e) {
          e.setInnerContent(product.title);
        }
      })
      .on("meta", {
        element(e) {
          const prop = e.getAttribute("property") || "";
          const name = e.getAttribute("name") || "";
          if (prop === "og:title" || name === "twitter:title") {
            e.setAttribute("content", product.title);
          }
          if (prop === "og:description" || name === "twitter:description") {
            e.setAttribute("content", product.description);
          }
          if (prop === "og:image" || name === "twitter:image") {
            e.setAttribute("content", product.image);
          }
          if (prop === "og:url") {
            e.setAttribute("content", url.href);
          }
        }
      });

    const transformed = rewriter.transform(response);
    const newHeaders = new Headers(transformed.headers);
    newHeaders.set("x-worker-debug", "rewritten-" + itemId);
    return new Response(transformed.body, {
      status: transformed.status,
      statusText: transformed.statusText,
      headers: newHeaders
    });
  }
};

#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SITE_ORIGIN = "https://pervanyapi.com";
const ROOT_DIR = path.resolve(__dirname, "..");

const CANONICAL_STORES = {
  balcova: {
    id: `${SITE_ORIGIN}/#store-balcova`,
    type: "HardwareStore",
    name: "Pervan Balçova Yapı Market & Müteahhitlik",
    telephone: "+905323844497",
    streetAddress: "Eğitim Mah. Dalya 1 Sk. No:5/A"
  },
  urla: {
    id: `${SITE_ORIGIN}/#depo-urla`,
    type: "HardwareStore",
    name: "Pervan Urla Yapı Market & Müteahhitlik",
    telephone: "+905323318763",
    streetAddress: "Kalabak Mah. 3004 Sk. No:2"
  }
};

const MAX_SEO_TITLE_LEN = 65;
const MAX_SEO_DESC_LEN = 160;
const MAX_LANDING_H1_LEN = 75;
const MAX_ASSET_BYTES = 250 * 1024;

// Governed corporate, location, and contracting root pages locked under full SEO, NAP, OG, and editorial guards.
const GOVERNED_ROOT_PAGES = new Set([
  "index.html",
  "hakkimizda.html",
  "nasil-calisiriz.html",
  "showroom.html",
  "balcova-showroom.html",
  "urla-lojistik-depo.html",
  "kesif-randevusu.html",
  "boya-bulucu.html",
  "taahhut.html",
  "anahtar-teslim-insaat.html",
  "komple-villa-tadilat.html",
  "banyo-dusakabin.html",
  "teras-cati-yalitim.html"
]);

// Active canonical PDP data sources (add new brands here in subsequent phases)
const DATA_FILES = [
  "data/isonem-products.json",
  "data/filli-boya-products.json",
  "data/bianca-stella-products.json",
  "data/kalekim-products.json",
  "data/cimentas-products.json",
  "data/weber-products.json",
  "data/marshall-products.json",
  "data/fawori-products.json",
  "data/tek-boya-products.json",
  "data/formul-plastik-products.json",
  "data/gf-hakan-plastik-products.json",
  "data/akcali-sprey-products.json"
];

// Single source of truth for Yetkili Bayilikler nav & footer links across all generated and root HTML pages.
// Automatically kept in Turkish (tr-TR) alphabetical order.
const DEALERS = [
  { href: "/akcali-sprey-boya", label: "Akçalı Sprey Boya" },
  { href: "/bianca-stella-boya", label: "Bianca Stella" },
  { href: "/cimentas-cimento", label: "Çimentaş Çimento" },
  { href: "/fawori-boya", label: "Fawori Boya & Yalıtım" },
  { href: "/filli-boya-renxmatik", label: "Filli Boya & RenXMatik" },
  { href: "/formul-plastik-pprc", label: "Formül Plastik PPRC" },
  { href: "/gf-hakan-plastik", label: "GF Hakan Plastik" },
  { href: "/isonem-yalitim", label: "İsonem Su Yalıtımı" },
  { href: "/kalekim-yapi-kimyasallari", label: "Kalekim Yapı Kimyasalları" },
  { href: "/marshall-boya", label: "Marshall Boya" },
  { href: "/weber-yapi-kimyasallari", label: "Saint-Gobain Weber" },
  { href: "/tek-boya", label: "TEK Boya" }
].sort((a, b) => a.label.localeCompare(b.label, "tr-TR"));

function renderDealerNavItems(indent, activeAll = false) {
  const allClass = activeAll ? "navbar-item is-active" : "navbar-item";
  const lines = [
    `${indent}<a href="/yetkili-bayilikler" class="${allClass}">Tüm Bayilikleri Gör &rarr;</a>`,
    ...DEALERS.map((d) => `${indent}<a href="${escapeHtml(d.href)}" class="navbar-item">${escapeHtml(d.label)}</a>`)
  ];
  return lines.join("\n");
}

function renderDealerFooterItems(indent, asListItems = false) {
  if (asListItems) {
    return DEALERS.map((d) => `${indent}<li><a href="${escapeHtml(d.href)}">${escapeHtml(d.label)}</a></li>`).join("\n");
  }
  return DEALERS.map((d) => `${indent}<a href="${escapeHtml(d.href)}" class="navbar-item">${escapeHtml(d.label)}</a>`).join("\n");
}

function syncRootDealerMenus(rootDir) {
  const rootFiles = fs.readdirSync(rootDir).filter((f) => f.endsWith(".html")).sort();
  let updatedCount = 0;

  for (const file of rootFiles) {
    const abs = path.join(rootDir, file);
    const original = fs.readFileSync(abs, "utf8");
    const footIdx = original.indexOf("<footer");
    if (footIdx < 0) {
      throw new Error(`[dealers:sync] Missing <footer> in root page: ${file}`);
    }

    let headAndMain = original.slice(0, footIdx);
    let footerPart = original.slice(footIdx);

    // 1. Sync header Yetkili Bayilikler dropdown (preserve is-active on /yetkili-bayilikler hub)
    const navRe = /(<div class="navbar-title">Yetkili Bayilikler<\/div>[\s\S]*?<div class="navbar-dropdown">)\n([\s\S]*?)(\n[ \t]*<\/div>)/;
    const navMatch = headAndMain.match(navRe);
    if (!navMatch) {
      throw new Error(`[dealers:sync] Missing header "Yetkili Bayilikler" dropdown in root page: ${file}`);
    }
    const navIndentMatch = navMatch[2].match(/^([ \t]*)<a\b/m);
    const navIndent = navIndentMatch ? navIndentMatch[1] : "        ";
    const activeAll = /href="\/yetkili-bayilikler"[^>]*is-active/.test(navMatch[2]);
    headAndMain = headAndMain.replace(navRe, `$1\n${renderDealerNavItems(navIndent, activeAll)}$3`);

    // 2. Sync footer Yetkili Bayilikler list (Pattern A: <ul><li> on index/boya-bulucu; Pattern B: .navbar-dropdown on all others)
    const footUlRe = /(<div class="footer-col-title">Yetkili Bayilikler<\/div>\s*<ul>)\n([\s\S]*?)(\n[ \t]*<\/ul>)/;
    const footDropRe = /(<span class="navbar-title">Yetkili Bayilikler<\/span>\s*<div class="navbar-dropdown">)\n([\s\S]*?)(\n[ \t]*<\/div>)/;
    if (footUlRe.test(footerPart)) {
      const m = footerPart.match(footUlRe);
      const liIndent = (m[2].match(/^([ \t]*)<li>/m) || [, "        "])[1];
      footerPart = footerPart.replace(footUlRe, `$1\n${renderDealerFooterItems(liIndent, true)}$3`);
    } else if (footDropRe.test(footerPart)) {
      const m = footerPart.match(footDropRe);
      const aIndent = (m[2].match(/^([ \t]*)<a\b/m) || [, "       "])[1];
      footerPart = footerPart.replace(footDropRe, `$1\n${renderDealerFooterItems(aIndent, false)}$3`);
    } else {
      throw new Error(`[dealers:sync] Missing footer "Yetkili Bayilikler" list in root page: ${file}`);
    }

    const updated = headAndMain + footerPart;
    if (updated !== original) {
      fs.writeFileSync(abs, updated, "utf8");
      updatedCount++;
    }
  }
  return { totalRootFiles: rootFiles.length, updatedCount, rootFiles };
}

function getSpecLabel(catalog, key, fallbackLabel) {
  return (catalog && catalog.specsLabels && catalog.specsLabels[key]) || fallbackLabel;
}

const REQUIRED_SPECS = [
  ["structure", "Ürün Yapısı"],
  ["packaging", "Ambalaj"],
  ["consumption", "Sarfiyat"],
  ["coverage", "Kaplama Alanı"],
  ["color", "Renk"],
  ["curing", "Kuruma / Ömür"],
  ["standard", "Teknik Değerler"],
  ["logistics", "Stok ve Teslimat"]
];

const TABLE_SPECS = REQUIRED_SPECS.filter(([key]) => key !== "logistics");

const BANNED_STRINGS = [
  "Orijinal Ambalaj",
  "Detaylı sarfiyat tablosuna bakınız",
  "..."
];

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const WHATSAPP_OG_MAX_BYTES = 300 * 1024;

function assertWhatsAppSafeOgImage(relAssetPath, label) {
  const clean = String(relAssetPath || "").replace(/^\/+/, "");
  const absPath = path.join(ROOT_DIR, clean);
  if (!fs.existsSync(absPath)) {
    throw new Error(`[${label}] Missing WhatsApp OG image on disk: ${clean}. Run: python3 scripts/generate-pdp-og.py`);
  }
  if (!/\.jpe?g$/i.test(clean)) {
    throw new Error(`[${label}] Disallowed OG image format (${clean}); WhatsApp share cards must be .jpg`);
  }
  const sizeBytes = fs.statSync(absPath).size;
  if (sizeBytes > WHATSAPP_OG_MAX_BYTES) {
    throw new Error(`[${label}] OG image exceeds WhatsApp 300 KB cap (${(sizeBytes / 1024).toFixed(1)} KB): ${clean}`);
  }
  return clean;
}

function resolveDisplayImage(relAssetPath, catalog) {
  const clean = String(relAssetPath || "").replace(/^\/+/, "");
  let resolved = clean;
  if (/\.(png|jpe?g)$/i.test(clean)) {
    const webpCandidate = clean.replace(/\.(png|jpe?g)$/i, ".webp");
    if (fs.existsSync(path.join(ROOT_DIR, webpCandidate))) {
      resolved = webpCandidate;
    }
  }
  const ver = catalog && catalog.productImageVersion ? String(catalog.productImageVersion) : "";
  return ver ? `${resolved}?v=${encodeURIComponent(ver)}` : resolved;
}

function isOpaqueProductImage(catalog, prod) {
  return Boolean(
    (catalog && catalog.opaqueProductImages) ||
    (prod && prod.opaqueBg) ||
    /\.jpe?g$/i.test(String((prod && prod.image) || ""))
  );
}

function classifySystemSteps(sys) {
  const steps = Array.isArray(sys && sys.steps) ? sys.steps : [];
  const primarySteps = [];
  const altSteps = [];
  for (const st of steps) {
    if (/^\d+$/.test(String(st.stepNum || "").trim())) {
      primarySteps.push(st);
    } else {
      altSteps.push(st);
    }
  }
  return {
    primarySteps,
    altSteps,
    isSequentialPackage: altSteps.length === 0 && primarySteps.length >= 2
  };
}

function formatQtyTr(val) {
  let rounded;
  if (val >= 10) {
    rounded = Math.round(val);
  } else if (val >= 1) {
    rounded = Math.round(val * 10) / 10;
  } else {
    rounded = Math.round(val * 100) / 100;
  }
  return rounded.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
}

function formatStepQty(step, area) {
  const rMin = Number(step.rateMin);
  const rMax = Number(step.rateMax);
  if (Number.isFinite(rMin) && rMin > 0) {
    const qMin = area * rMin;
    const qMax = Number.isFinite(rMax) && rMax > rMin ? area * rMax : qMin;
    const unit = step.unit || "";
    return qMax > qMin
      ? `${formatQtyTr(qMin)} - ${formatQtyTr(qMax)} ${unit}`.trim()
      : `${formatQtyTr(qMin)} ${unit}`.trim();
  }
  return step.calcNote || "";
}

function getAreaPresets(defaultArea) {
  const d = Math.max(1, Math.round(Number(defaultArea) || 50));
  let raw;
  if (d <= 30) {
    raw = [15, d, 60];
  } else if (d <= 60) {
    raw = [25, d, 100];
  } else {
    raw = [40, d, 150];
  }
  return [...new Set(raw)].sort((a, b) => a - b);
}

function assertCatalog(catalog, filePath) {
  const errors = [];
  const ids = new Set();

  if (!catalog || !Array.isArray(catalog.products) || catalog.products.length === 0) {
    throw new Error(`Invalid or empty catalog: ${filePath}`);
  }

  for (const p of catalog.products) {
    if (!p.id || !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(p.id)) {
      errors.push(`Invalid product id: ${p.id}`);
    }
    if (ids.has(p.id)) {
      errors.push(`Duplicate product id: ${p.id}`);
    }
    ids.add(p.id);
  }

  for (const p of catalog.products) {
    const imgPath = path.join(ROOT_DIR, p.image || "");
    if (!p.image || !fs.existsSync(imgPath)) {
      errors.push(`[${p.id}] Missing image on disk: ${p.image}`);
    } else {
      assertProductPackshotValid(imgPath, p.id, errors);
    }
    if (!p.seoTitle || p.seoTitle.length > MAX_SEO_TITLE_LEN) {
      errors.push(`[${p.id}] Invalid seoTitle length (${(p.seoTitle || "").length} > ${MAX_SEO_TITLE_LEN}): ${p.seoTitle}`);
    }
    if (p.seoTitle && !String(p.seoTitle).toLocaleLowerCase("tr-TR").includes("izmir")) {
      errors.push(`[${p.id}] seoTitle must include İzmir for local SEO: ${p.seoTitle}`);
    }
    if (!p.seoDescription || p.seoDescription.length > MAX_SEO_DESC_LEN) {
      errors.push(`[${p.id}] Invalid seoDescription length (${(p.seoDescription || "").length} > ${MAX_SEO_DESC_LEN})`);
    }
    if (!p.summary || p.summary.trim().length < 40) {
      errors.push(`[${p.id}] Summary too short or missing`);
    }
    if (!Array.isArray(p.usageAreas) || p.usageAreas.length < 3) {
      errors.push(`[${p.id}] Must have at least 3 usageAreas`);
    }
    if (!Array.isArray(p.sizes) || p.sizes.length < 1) {
      errors.push(`[${p.id}] Must have at least 1 packaging size`);
    }
    if (!Array.isArray(p.applicationNotes) || p.applicationNotes.length < 2) {
      errors.push(`[${p.id}] Must have at least 2 applicationNotes`);
    } else {
      for (let ni = 0; ni < p.applicationNotes.length; ni++) {
        const note = p.applicationNotes[ni];
        const hasText = typeof note === "string"
          ? note.trim().length > 0
          : Boolean(note && typeof note === "object" && (String(note.title || "").trim() || String(note.body || "").trim()));
        if (!hasText) {
          errors.push(`[${p.id}] Empty applicationNotes[${ni}]`);
        }
      }
    }
    for (const [key] of REQUIRED_SPECS) {
      if (!p.specs || !p.specs[key] || !String(p.specs[key]).trim()) {
        errors.push(`[${p.id}] Missing specs.${key}`);
      }
    }
    for (const rid of p.relatedIds || []) {
      if (rid === p.id || !ids.has(rid)) {
        errors.push(`[${p.id}] Invalid relatedId: ${rid}`);
      }
    }
    const serialized = JSON.stringify(p);
    for (const banned of BANNED_STRINGS) {
      if (serialized.includes(banned)) {
        errors.push(`[${p.id}] Contains banned placeholder/truncation: "${banned}"`);
      }
    }
  }

  const sc = catalog.landing && catalog.landing.showcase;
  if (sc) {
    const eyebrowFields = ["manifestoEyebrow", "whyEyebrow", "appsEyebrow", "releasesEyebrow", "dealerEyebrow", "faqEyebrow"];
    for (const key of eyebrowFields) {
      const val = sc[key];
      if (!val) continue;
      if (String(val).length > 22 || String(val).includes("·")) {
        errors.push(`[showcase.${key}] Eyebrow must be <= 22 chars with no middle dot ("${val}")`);
      }
    }
    const titleFields = ["manifestoTitle", "appsTitle", "releasesTitle", "dealerTitle", "faqTitle"];
    for (const key of titleFields) {
      const val = sc[key];
      if (!val) continue;
      if (String(val).length > 44) {
        errors.push(`[showcase.${key}] Section title must be <= 44 chars ("${val}", ${String(val).length})`);
      }
    }
  }

  const scSplits = sc && sc.splits;
  if (Array.isArray(scSplits) && scSplits.length > 0 && catalog.catalogPage) {
    const validDepts = new Set((catalog.landing.departments || []).map((d) => d.id));
    for (const sp of scSplits) {
      const prefix = `${catalog.catalogPage}#`;
      const deptTarget = typeof sp.href === "string" && sp.href.startsWith(prefix) ? sp.href.slice(prefix.length) : "";
      if (!deptTarget || !validDepts.has(deptTarget)) {
        errors.push(`[showcase.splits] "${sp.title}" must target a declared product group (${prefix}<deptId>), got "${sp.href}"`);
      }
    }
  }

  if (catalog.landing) {
    const lt = catalog.landing.seoTitle || "";
    const ld = catalog.landing.seoDescription || "";
    if (!lt || lt.length > MAX_SEO_TITLE_LEN || !lt.toLocaleLowerCase("tr-TR").includes("izmir")) {
      errors.push(`[landing:${catalog.brand}] Invalid seoTitle (must be <= ${MAX_SEO_TITLE_LEN} chars and include İzmir): "${lt}" (${lt.length})`);
    }
    if (!ld || ld.length > MAX_SEO_DESC_LEN) {
      errors.push(`[landing:${catalog.brand}] Invalid seoDescription length (${ld.length} > ${MAX_SEO_DESC_LEN})`);
    }
    if (catalog.catalogPage) {
      const ct = catalog.landing.catalogSeoTitle || "";
      const cd = catalog.landing.catalogSeoDescription || "";
      if (!ct || ct.length > MAX_SEO_TITLE_LEN || !ct.toLocaleLowerCase("tr-TR").includes("izmir")) {
        errors.push(`[catalog:${catalog.brand}] Invalid catalogSeoTitle (must be <= ${MAX_SEO_TITLE_LEN} chars and include İzmir): "${ct}" (${ct.length})`);
      }
      if (!cd || cd.length > MAX_SEO_DESC_LEN) {
        errors.push(`[catalog:${catalog.brand}] Invalid catalogSeoDescription length (${cd.length} > ${MAX_SEO_DESC_LEN})`);
      }
    }
  }

  if (catalog.guidePage && catalog.landing) {
    const gt = catalog.landing.guideSeoTitle || "";
    const gd = catalog.landing.guideSeoDescription || "";
    if (!gt || gt.length > MAX_SEO_TITLE_LEN || !gt.toLocaleLowerCase("tr-TR").includes("izmir")) {
      errors.push(`[guide:${catalog.brand}] Invalid guideSeoTitle (must be <= ${MAX_SEO_TITLE_LEN} chars and include İzmir): "${gt}" (${gt.length})`);
    }
    if (!gd || gd.length > MAX_SEO_DESC_LEN) {
      errors.push(`[guide:${catalog.brand}] Invalid guideSeoDescription length (${gd.length} > ${MAX_SEO_DESC_LEN})`);
    }
  }

  assertEditorialClean(catalog, errors);

  if (errors.length > 0) {
    throw new Error(`Catalog validation failed (${filePath}):\n- ${errors.join("\n- ")}`);
  }
}

const EDITORIAL_SKIP_KEYS = new Set([
  "id", "deptId", "deptTarget", "productId", "relatedIds", "featuredProductIds",
  "brandPage", "catalogPage", "guidePage", "brandAnchor", "outputFile",
  "catalogOutputFile", "guideOutputFile", "image", "ogImage", "shareOgImage",
  "logo", "logoLight", "heroImage", "heroImageMobile", "sceneImage", "href",
  "colorDataFile", "darkImage", "physics", "slug", "hex", "productImageVersion",
  "whatsappNumber", "balcovaPhone", "urlaPhone"
]);

const TR_B_START = "(?<![A-Za-zçğıöşüÇĞİÖŞÜ])";
const TR_B_END = "(?![A-Za-zçğıöşüÇĞİÖŞÜ])";

const EDITORIAL_FORBIDDEN_RULES = [
  ["em/en-dash", /[—–]/],
  ["broken mail-merge join", /yüzey[a-zçğıöşü]*\s+yüzey|üzeri[a-zçğıöşü]*\s+yüzey|verim\/sarfiyat değeriyle geliştirilmiştir|renk hazırlama desteği sunar\./iu],
  ["duplicate consecutive word", new RegExp(`${TR_B_START}(?!tekrar[ \\t]+tekrar|zaman[ \\t]+zaman|yavaş[ \\t]+yavaş|ince[ \\t]+ince)([a-zçğıöşü]{4,})[ \\t]+\\1${TR_B_END}`, "iu")],
  ["AI armor/shield cliché (kalkan/zırh)", new RegExp(`${TR_B_START}(?:(?<!Su\\s)kalkan|zırh)[a-zçğıöşü]*${TR_B_END}`, "iu")],
  ["AI hype cliché (sıfır risk/amiral/kusursuz/mükemmel/üstün/bütüncül/yeni nesil/vazgeçilmez/devrim)", new RegExp(`${TR_B_START}(?:sıfır\\s+risk[a-zçğıöşü]*|amiral|kusursuz[a-zçğıöşü]*|mükemmel[a-zçğıöşü]*|eşsiz[a-zçğıöşü]*|benzersiz[a-zçğıöşü]*|efsanevi|üstün(?!(?:de|deki|e|den|ü)${TR_B_END})[a-zçğıöşü]*|şıp\\s+diye|bütüncül[a-zçğıöşü]*|sarılaşmaz|tarihe\\s+göm[a-zçğıöşü]*|göz\\s+alıcı|üst\\s+sınıf|yeni\\s+nesil|fark\\s+yarat[a-zçğıöşü]*|çözüm\\s+ortağ[a-zçğıöşü]*|kesintisiz\\s+deneyim|maksimum\\s+verimlilik|vazgeçilmez[a-zçğıöşü]*|devrim[a-zçğıöşü]*)${TR_B_END}`, "iu")],
  ["AI contrast template (sadece/yalnızca ... değil)", new RegExp(`${TR_B_START}(?:sadece|yalnızca)${TR_B_END}[^.!?\\n]{0,90}${TR_B_START}değil${TR_B_END}`, "iu")],
  ["AI contrast template (-ten/-dan fazlası)", new RegExp(`(?:ten|tan|den|dan)\\s+fazlası[a-zçğıöşü]*${TR_B_END}`, "iu")],
  ["internal audit jargon (doğrulanmış)", new RegExp(`${TR_B_START}doğrulanmış${TR_B_END}`, "iu")],
  ["AI studio/fear/clone template", new RegExp(`${TR_B_START}stüdyo[a-zçğıöşü]*${TR_B_END}|geri\\s+döner\\.|tek\\s+stoktan\\s+çıkar|tek\\s+sevkiyatta`, "iu")]
];

function normalizeEditorialWords(str) {
  return String(str || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

function checkEditorialTextRules(text, pathLabel, errors) {
  const normalized = String(text || "").replace(/İ/g, "i");
  for (const [ruleName, re] of EDITORIAL_FORBIDDEN_RULES) {
    const hit = normalized.match(re);
    if (hit) {
      errors.push(`[editorial:${pathLabel}] Forbidden ${ruleName} ("${hit[0]}") in: "${text.slice(0, 96)}"`);
    }
  }
}

function assertPageMainEditorialClean(label, html, errors) {
  const m = html.match(/<main\b[\s\S]*?<\/main>/i);
  if (!m) return;
  const cleaned = m[0]
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "\n")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "\n")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, "\n")
    .replace(/<\/?(?:p|div|li|ul|ol|h[1-6]|section|article|header|footer|aside|nav|table|thead|tbody|tr|td|th|dl|dt|dd|blockquote|figcaption|figure|details|summary|button|a|span|label|option|br|hr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&mdash;|&#8212;/gi, "—")
    .replace(/&ndash;|&#8211;/gi, "–");
  const decoded = decodeHtmlEntities(cleaned);
  for (const rawLine of decoded.split("\n")) {
    const line = rawLine.replace(/[ \t]+/g, " ").trim();
    if (!line) continue;
    checkEditorialTextRules(line, `html:${label}`, errors);
  }
}

function readImageDimensions(buf) {
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { format: "PNG", width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length >= 30 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X" && buf.length >= 30) {
      const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { format: "WEBP", width: w, height: h };
    }
    if (chunk === "VP8 " && buf.length >= 30) {
      return { format: "WEBP", width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    if (chunk === "VP8L" && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      return { format: "WEBP", width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    return { format: "WEBP", width: 0, height: 0 };
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { format: "JPEG", height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      const segLen = buf.readUInt16BE(i + 2);
      if (segLen < 2) break;
      i += 2 + segLen;
    }
    return { format: "JPEG", width: 0, height: 0 };
  }
  return { format: "UNKNOWN", width: 0, height: 0 };
}

function assertProductPackshotValid(imgPath, id, errors) {
  const buf = fs.readFileSync(imgPath);
  const ext = path.extname(imgPath).toLowerCase();
  const info = readImageDimensions(buf);
  const expectedFmt = ext === ".png" ? "PNG" : ext === ".webp" ? "WEBP" : (ext === ".jpg" || ext === ".jpeg") ? "JPEG" : null;
  if (expectedFmt && info.format !== expectedFmt) {
    errors.push(`[${id}] Packshot format mismatch: ${path.basename(imgPath)} has actual format ${info.format}, expected ${expectedFmt}`);
    return;
  }
  if (info.width > 0 && info.height > 0) {
    if (Math.max(info.width, info.height) < 240) {
      errors.push(`[${id}] Packshot resolution too small (${info.width}x${info.height}): ${path.basename(imgPath)}`);
    }
    if (info.width / info.height > 1.65) {
      errors.push(`[${id}] Wide banner placeholder detected (${info.width}x${info.height}, ratio ${(info.width / info.height).toFixed(2)}): ${path.basename(imgPath)}`);
    }
  }
}

function assertNoOrphanStubs(outDir, manifestSlugsSet, migratedBrandPages) {
  const orphans = [];
  for (const file of fs.readdirSync(outDir)) {
    if (!file.endsWith(".html")) continue;
    const slug = file.slice(0, -5);
    if (manifestSlugsSet.has(slug)) continue;
    const html = fs.readFileSync(path.join(outDir, file), "utf8");
    const m = html.match(/http-equiv=["']refresh["'][^>]*url=([^"'\s>?#]+)/i);
    if (m && migratedBrandPages.has(m[1].replace(/\.html$/, ""))) {
      orphans.push(`${file} -> ${m[1]}`);
    }
  }
  if (orphans.length > 0) {
    throw new Error(
      `Orphan legacy meta-refresh stub(s) detected for migrated brand(s) (${orphans.length}):\n- ${orphans.slice(0, 15).join("\n- ")}`
    );
  }
}

function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&rarr;/g, "→");
}

function assertSeoStandards(allPages, options = {}) {
  const errors = [];
  const checkedImages = new Map();
  const checkedOgImages = new Map();
  const seenTitles = new Map();
  const seenDescs = new Map();

  const expectedById = new Map([
    [CANONICAL_STORES.balcova.id, CANONICAL_STORES.balcova],
    [CANONICAL_STORES.urla.id, CANONICAL_STORES.urla]
  ]);

  const checkJsonLdStoreNodes = (node, label, definedStoreIds) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) checkJsonLdStoreNodes(item, label, definedStoreIds);
      return;
    }
    const exp = node["@id"] && expectedById.get(node["@id"]);
    if (exp) {
      const keys = Object.keys(node);
      if (!(keys.length === 1 && keys[0] === "@id")) {
        if (definedStoreIds) definedStoreIds.add(exp.id);
        if (node["@type"] !== exp.type) {
          errors.push(`[seo:entity:${label}] ${exp.id} @type must be "${exp.type}", got "${node["@type"]}"`);
        }
        if (node.name !== exp.name) {
          errors.push(`[seo:entity:${label}] ${exp.id} name drift: expected "${exp.name}", got "${node.name}"`);
        }
        if (node.telephone !== exp.telephone) {
          errors.push(`[seo:entity:${label}] ${exp.id} telephone drift: expected "${exp.telephone}", got "${node.telephone}"`);
        }
        if (!node.address || node.address.streetAddress !== exp.streetAddress) {
          errors.push(`[seo:entity:${label}] ${exp.id} streetAddress drift: expected "${exp.streetAddress}", got "${node.address ? node.address.streetAddress : undefined}"`);
        }
      }
    }
    for (const child of Object.values(node)) {
      if (child && typeof child === "object") checkJsonLdStoreNodes(child, label, definedStoreIds);
    }
  };

  for (const pg of allPages) {
    const { label, html, brand, rootFile, isGovernedRoot, isRootEntityOnly, isUniquenessOnly, forbidM2Heading } = pg;

    // 0. Global <title> and <meta description> uniqueness across ALL site pages (generated + all 32 root HTMLs)
    const tmAll = html.match(/<title>([\s\S]*?)<\/title>/i);
    const titleAll = decodeHtmlEntities(tmAll ? tmAll[1].trim() : "");
    if (titleAll) {
      const tKey = titleAll.toLocaleLowerCase("tr-TR");
      if (seenTitles.has(tKey)) {
        errors.push(`[seo:dup-title:${label}] Duplicate <title> matches ${seenTitles.get(tKey)}: "${titleAll}"`);
      } else {
        seenTitles.set(tKey, label);
      }
    }
    const dmAll = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
    const descAll = decodeHtmlEntities(dmAll ? dmAll[1].trim() : "");
    if (descAll) {
      const dKey = descAll.toLocaleLowerCase("tr-TR");
      if (seenDescs.has(dKey)) {
        errors.push(`[seo:dup-desc:${label}] Duplicate <meta description> matches ${seenDescs.get(dKey)}: "${descAll.slice(0, 80)}"`);
      } else {
        seenDescs.set(dKey, label);
      }
    }
    if (isUniquenessOnly) continue;

    // 1. Canonical HardwareStore entity lock + legacy phone ban across all JSON-LD blocks
    const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    const foundStoreIds = new Set();
    let hasBreadcrumbLd = false;
    let hasOpeningHoursLd = false;
    for (const m of ldBlocks) {
      if (/2784340/.test(m[1])) {
        errors.push(`[seo:phone:${label}] Legacy landline 2784340 found in JSON-LD`);
      }
      if (m[1].includes('"BreadcrumbList"')) hasBreadcrumbLd = true;
      if (m[1].includes('"openingHoursSpecification"')) hasOpeningHoursLd = true;
      try {
        checkJsonLdStoreNodes(JSON.parse(m[1]), label, foundStoreIds);
      } catch (e) {
        errors.push(`[seo:jsonld:${label}] Invalid JSON-LD block: ${e.message}`);
      }
    }
    if (isGovernedRoot) {
      if (ldBlocks.length === 0) {
        errors.push(`[seo:jsonld:${label}] Missing JSON-LD block`);
      }
      if (!foundStoreIds.has(CANONICAL_STORES.balcova.id) || !foundStoreIds.has(CANONICAL_STORES.urla.id)) {
        errors.push(`[seo:nap:${label}] JSON-LD must define both canonical #store-balcova and #depo-urla nodes`);
      }
      if (!hasOpeningHoursLd) {
        errors.push(`[seo:nap:${label}] JSON-LD missing openingHoursSpecification`);
      }
      if (rootFile !== "index.html" && !hasBreadcrumbLd) {
        errors.push(`[seo:crumb:${label}] JSON-LD missing BreadcrumbList`);
      }
      if (/2784340|278\s*43\s*40/.test(html)) {
        errors.push(`[seo:phone:${label}] Legacy landline 2784340 found in HTML`);
      }
      const allowedPhones = new Set([CANONICAL_STORES.balcova.telephone, CANONICAL_STORES.urla.telephone]);
      for (const telM of html.matchAll(/\bhref="tel:([^"]+)"/gi)) {
        if (!allowedPhones.has(telM[1].trim())) {
          errors.push(`[seo:phone:${label}] Non-canonical tel: href "${telM[1]}"`);
        }
      }
    }

    // 1b. Unused image preload gate across all audited pages (generated + root)
    const headPart = html.split("</head>")[0] || "";
    const bodyPart = html.split("</head>")[1] || "";
    for (const pm of headPart.matchAll(/<link\b[^>]*rel="preload"[^>]*>/gi)) {
      if (!/\bas="image"/i.test(pm[0])) continue;
      const hm = pm[0].match(/\bhref="([^"]+)"/i);
      if (!hm) continue;
      const assetPath = hm[1].split("?")[0];
      if (!bodyPart.includes(assetPath)) {
        errors.push(`[seo:preload:${label}] Unused image preload not referenced in body: ${assetPath}`);
      }
    }

    // 1c. Forbidden Çimbeton dealer-claim leak ban across all audited pages (allows explicit negative FAQ disclaimer only)
    for (const cm of html.matchAll(/çimbeton/giu)) {
      const ctx = html.slice(Math.max(0, cm.index - 80), cm.index + 120);
      if (!/(verilmemektedir|satıyor musunuz|hizmeti yoktur|satılmamaktadır)/iu.test(ctx)) {
        errors.push(`[seo:copy:${label}] Forbidden "Çimbeton" claim found: "${ctx.replace(/\s+/g, " ").trim().slice(0, 90)}"`);
      }
    }

    // 1d. Hub-specific invariants on yetkili-bayilikler.html
    if (label === "root:yetkili-bayilikler.html") {
      if (!foundStoreIds.has(CANONICAL_STORES.balcova.id) || !foundStoreIds.has(CANONICAL_STORES.urla.id)) {
        errors.push(`[seo:hub:${label}] JSON-LD must include both #store-balcova and #depo-urla`);
      }
      if (!hasOpeningHoursLd) {
        errors.push(`[seo:hub:${label}] JSON-LD missing openingHoursSpecification`);
      }
      if (!hasBreadcrumbLd) {
        errors.push(`[seo:hub:${label}] JSON-LD missing BreadcrumbList`);
      }
      const mainHub = (html.match(/<main\b[\s\S]*?<\/main>/i) || [""])[0];
      const firstHubImg = (mainHub.match(/<img\b[^>]*>/i) || [""])[0];
      if (firstHubImg && /\bloading="lazy"/i.test(firstHubImg)) {
        errors.push(`[seo:lcp:${label}] First <main> image must not have loading="lazy"`);
      }
      const hubImgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((x) => x[0]);
      const hubMissingWH = hubImgs.filter((t) => !/\bwidth="/i.test(t) || !/\bheight="/i.test(t)).length;
      if (hubMissingWH > 0) {
        errors.push(`[seo:cls:${label}] ${hubMissingWH} <img> tag(s) missing width/height`);
      }
      if (/<p\s+class="brand-title">/i.test(mainHub)) {
        errors.push(`[seo:heading:${label}] Brand titles must use <h2>, found <p class="brand-title">`);
      }
      const hubEmptyMain = mainHub.match(/<(h[1-6]|p|li|dt|dd)\b[^>]*>\s*<\/\1>/i);
      if (hubEmptyMain) {
        errors.push(`[seo:empty-tag:${label}] Empty <${hubEmptyMain[1]}> tag in <main>: "${hubEmptyMain[0]}"`);
      }
      assertPageMainEditorialClean(label, html, errors);
    }
    if (isRootEntityOnly) continue;

    // 1d-2. Disallow empty semantic text tags and forbidden editorial patterns inside <main> across all 710 generated + 13 governed root pages
    const pageMainPart = (html.match(/<main\b[\s\S]*?<\/main>/i) || [""])[0];
    if (isGovernedRoot && !pageMainPart) {
      errors.push(`[seo:main:${label}] Missing <main> landmark`);
    }
    const emptyMainTag = pageMainPart.match(/<(h[1-6]|p|li|dt|dd)\b[^>]*>\s*<\/\1>/i);
    if (emptyMainTag) {
      errors.push(`[seo:empty-tag:${label}] Empty <${emptyMainTag[1]}> tag in <main>: "${emptyMainTag[0]}"`);
    }
    if (isGovernedRoot) {
      const emptyAnyTag = html.match(/<(h[1-6]|p|li|dt|dd)\b[^>]*>\s*<\/\1>/i);
      if (emptyAnyTag) {
        errors.push(`[seo:empty-tag:${label}] Empty <${emptyAnyTag[1]}> tag in HTML: "${emptyAnyTag[0]}"`);
      }
      const visibleRootHtml = html
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/kg\/m²·h⁰·⁵/g, "");
      if (/&middot;|&bull;|•|\s·\s/.test(visibleRootHtml)) {
        const hit = visibleRootHtml.match(/.{0,35}(?:&middot;|&bull;|•|\s·\s).{0,35}/);
        errors.push(`[seo:bullet:${label}] Disallowed UI bullet/middot separator: "${hit ? hit[0].trim() : ""}"`);
      }
    }
    assertPageMainEditorialClean(label, html, errors);

    // 1e. Landing BreadcrumbList <-> visible <main> link parity
    if (label.startsWith("landing:")) {
      const ldAll = ldBlocks.map((m) => m[1]).join("\n");
      if (ldAll.includes(`${SITE_ORIGIN}/yetkili-bayilikler`) && !/<a\b[^>]*href="\/yetkili-bayilikler"/i.test(pageMainPart)) {
        errors.push(`[seo:crumb:${label}] BreadcrumbList references /yetkili-bayilikler without visible link in <main>`);
      }
    }

    // 2. Title <= 65 chars (decoded) & İzmir presence; meta description <= 160 chars (decoded)
    const tm = html.match(/<title>([\s\S]*?)<\/title>/i);
    const titleText = decodeHtmlEntities(tm ? tm[1].trim() : "");
    if (!titleText || titleText.length > MAX_SEO_TITLE_LEN) {
      errors.push(`[seo:title:${label}] Title length ${titleText.length} > ${MAX_SEO_TITLE_LEN}: "${titleText}"`);
    }
    if (titleText && !titleText.toLocaleLowerCase("tr-TR").includes("izmir")) {
      errors.push(`[seo:title:${label}] Title missing İzmir: "${titleText}"`);
    }
    const dm = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
    const descText = decodeHtmlEntities(dm ? dm[1].trim() : "");
    if (!descText || descText.length > MAX_SEO_DESC_LEN) {
      errors.push(`[seo:desc:${label}] Meta description length ${descText.length} > ${MAX_SEO_DESC_LEN}: "${descText.slice(0, 90)}"`);
    }
    if (isGovernedRoot) {
      checkEditorialTextRules(titleText, `title:${label}`, errors);
      checkEditorialTextRules(descText, `desc:${label}`, errors);
      const canM = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
      const expectedCanonical = rootFile === "index.html"
        ? `${SITE_ORIGIN}/`
        : `${SITE_ORIGIN}/${String(rootFile || "").replace(/\.html$/, "")}`;
      if (!canM || canM[1] !== expectedCanonical) {
        errors.push(`[seo:canonical:${label}] Expected canonical "${expectedCanonical}", got "${canM ? canM[1] : "missing"}"`);
      }
    }

    // 3. Exactly one semantic H1 with real text (never bare <img>-only H1) + no m² leak on Cimentas
    const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    if (h1Matches.length !== 1) {
      errors.push(`[seo:h1:${label}] Expected exactly 1 <h1>, found ${h1Matches.length}`);
    } else {
      const h1Text = decodeHtmlEntities(h1Matches[0][1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
      if (h1Text.length < 6) {
        errors.push(`[seo:h1:${label}] <h1> lacks readable semantic text (img-only H1): "${h1Text}"`);
      }
      if ((label.startsWith("landing:") || isGovernedRoot) && h1Text.length > MAX_LANDING_H1_LEN) {
        errors.push(`[seo:h1:${label}] <h1> length ${h1Text.length} > ${MAX_LANDING_H1_LEN}: "${h1Text}"`);
      }
      if (forbidM2Heading && /m²\s*hesabı/iu.test(h1Text)) {
        errors.push(`[seo:h1:${label}] Non-m² brand guide <h1> contains "m² Hesabı": "${h1Text}"`);
      }
    }

    // 4. Complete (and non-duplicated) 1200x630 Open Graph metadata on every landing, catalog, guide, PDP, and governed root
    const ogImgMatches = [...html.matchAll(/<meta\s+property="og:image"\s+content="([^"]+)"/gi)];
    const ogWMatches = [...html.matchAll(/<meta\s+property="og:image:width"\s+content="(\d+)"/gi)];
    const ogHMatches = [...html.matchAll(/<meta\s+property="og:image:height"\s+content="(\d+)"/gi)];
    const ogSecMatches = [...html.matchAll(/<meta\s+property="og:image:secure_url"\s+content="([^"]+)"/gi)];
    const ogImgM = ogImgMatches[0];
    const ogWM = ogWMatches[0];
    const ogHM = ogHMatches[0];
    if (ogImgMatches.length !== 1 || ogWMatches.length !== 1 || ogHMatches.length !== 1 || ogSecMatches.length !== 1) {
      errors.push(`[seo:og:${label}] Expected exactly 1 each of og:image / width / height / secure_url (got ${ogImgMatches.length}/${ogWMatches.length}/${ogHMatches.length}/${ogSecMatches.length})`);
    } else if (!ogImgM || !ogWM || !ogHM || ogWM[1] !== "1200" || ogHM[1] !== "630") {
      errors.push(`[seo:og:${label}] Missing 1200x630 og:image / width / height tags`);
    } else {
      if (isGovernedRoot) {
        const ogTypeMatches = [...html.matchAll(/<meta\s+property="og:image:type"\s+content="([^"]+)"/gi)];
        const twImgMatches = [...html.matchAll(/<meta\s+name="twitter:image"\s+content="([^"]+)"/gi)];
        if (ogSecMatches[0][1] !== ogImgM[1]) {
          errors.push(`[seo:og:${label}] og:image:secure_url does not match og:image`);
        }
        if (ogTypeMatches.length !== 1 || ogTypeMatches[0][1] !== "image/jpeg") {
          errors.push(`[seo:og:${label}] Expected exactly 1 og:image:type="image/jpeg"`);
        }
        if (twImgMatches.length !== 1 || twImgMatches[0][1] !== ogImgM[1]) {
          errors.push(`[seo:og:${label}] Expected exactly 1 twitter:image matching og:image`);
        }
      }
      const ogRel = ogImgM[1].replace(`${SITE_ORIGIN}/`, "").split("?")[0];
      if (!checkedOgImages.has(ogRel)) {
        const ogAbs = path.join(ROOT_DIR, ogRel);
        if (!fs.existsSync(ogAbs)) {
          checkedOgImages.set(ogRel, { err: `missing on disk`, size: 0 });
        } else {
          const buf = fs.readFileSync(ogAbs);
          const dim = readImageDimensions(buf);
          if (dim.width !== 1200 || dim.height !== 630) {
            checkedOgImages.set(ogRel, { err: `expected 1200x630, got ${dim.width}x${dim.height}`, size: buf.length });
          } else {
            checkedOgImages.set(ogRel, { err: null, size: buf.length });
          }
        }
      }
      const ogInfo = checkedOgImages.get(ogRel);
      const maxOgBytes = isGovernedRoot ? MAX_ASSET_BYTES : 300 * 1024;
      if (ogInfo.err) {
        errors.push(`[seo:og:${label}] ${ogRel}: ${ogInfo.err}`);
      } else if (ogInfo.size > maxOgBytes) {
        errors.push(`[seo:og:${label}] ${ogRel}: exceeds ${(maxOgBytes / 1024).toFixed(0)} KB (${(ogInfo.size / 1024).toFixed(1)} KB)`);
      }
    }

    // 5. Asset weight budget <= 250 KB for every local raster image referenced in generated HTML / JSON-LD
    if (!isGovernedRoot) {
      const assetRefs = html.matchAll(/(?:src|href|content|"(?:image|url)")[=:]\s*"(?:\.\.\/|https:\/\/pervanyapi\.com\/)?(assets\/[^"?#]+\.(?:jpe?g|png|webp))(?:\?[^"]*)?"/gi);
      for (const am of assetRefs) {
        const rel = am[1];
        if (!checkedImages.has(rel)) {
          const abs = path.join(ROOT_DIR, rel);
          checkedImages.set(rel, fs.existsSync(abs) ? fs.statSync(abs).size : -1);
        }
        const sz = checkedImages.get(rel);
        if (sz > MAX_ASSET_BYTES) {
          errors.push(`[seo:asset:${label}] ${rel} exceeds 250 KB budget (${(sz / 1024).toFixed(1)} KB)`);
        }
      }
    }
  }

  // 6. Cross-registry parity & 32-root-HTML dealer nav/footer lock
  const migratedBrandPages = options.migratedBrandPages || [];
  if (migratedBrandPages.length > 0) {
    const dealerHrefs = new Set(DEALERS.map((d) => d.href));
    const workerPath = path.join(ROOT_DIR, "worker.js");
    const workerSrc = fs.existsSync(workerPath) ? fs.readFileSync(workerPath, "utf8") : "";
    const workerSetMatch = workerSrc.match(/const\s+CANONICAL_LANDING_PATHS\s*=\s*new\s+Set\(\[([\s\S]*?)\]\)/);
    const workerPaths = new Set(workerSetMatch ? [...workerSetMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : []);

    const sitemapPath = path.join(ROOT_DIR, "sitemap.xml");
    const sitemapXml = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : "";
    const sitemapLocs = new Set([...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()));

    const hubPath = path.join(ROOT_DIR, "yetkili-bayilikler.html");
    const hubHtml = fs.existsSync(hubPath) ? fs.readFileSync(hubPath, "utf8") : "";
    const hubItemUrls = new Set();
    for (const m of hubHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try {
        const parsed = JSON.parse(m[1]);
        const nodes = parsed["@graph"] ? parsed["@graph"] : [parsed];
        for (const n of nodes) {
          if (n && n["@type"] === "ItemList" && Array.isArray(n.itemListElement)) {
            for (const el of n.itemListElement) {
              if (el && el.item && el.item.url) hubItemUrls.add(el.item.url);
            }
          }
        }
      } catch (_) {}
    }

    const indexPath = path.join(ROOT_DIR, "index.html");
    const indexHtml = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, "utf8") : "";
    const indexMain = (indexHtml.match(/<main\b[\s\S]*?<\/main>/i) || [""])[0];

    for (const bp of migratedBrandPages) {
      const absUrl = `${SITE_ORIGIN}${bp}`;
      if (!dealerHrefs.has(bp)) {
        errors.push(`[seo:registry] Migrated brand missing from DEALERS registry: ${bp}`);
      }
      if (!workerPaths.has(bp)) {
        errors.push(`[seo:registry] Migrated brand missing from worker.js CANONICAL_LANDING_PATHS: ${bp}`);
      }
      if (!sitemapLocs.has(absUrl)) {
        errors.push(`[seo:registry] Migrated brand missing from sitemap.xml: ${absUrl}`);
      }
      if (!hubItemUrls.has(absUrl)) {
        errors.push(`[seo:registry] Migrated brand missing from yetkili-bayilikler.html ItemList JSON-LD: ${absUrl}`);
      }
      if (!new RegExp(`<a\\b[^>]*href="${bp.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`, "i").test(indexMain)) {
        errors.push(`[seo:registry] Migrated brand missing from index.html <main>: ${bp}`);
      }
    }
  }

  // Verify every root HTML has exact alphabetical DEALERS links in both header nav and footer
  const expectedFooterLinks = DEALERS.map((d) => `${d.href}|${d.label}`);
  const expectedNavLinks = [`/yetkili-bayilikler|Tüm Bayilikleri Gör →`, ...expectedFooterLinks];
  for (const rf of options.rootFiles || []) {
    const abs = path.join(ROOT_DIR, rf);
    const html = fs.readFileSync(abs, "utf8");
    const footIdx = html.indexOf("<footer");
    const headPart = footIdx > 0 ? html.slice(0, footIdx) : html;
    const footPart = footIdx > 0 ? html.slice(footIdx) : "";
    const navM = headPart.match(/<div class="navbar-title">Yetkili Bayilikler<\/div>[\s\S]*?<div class="navbar-dropdown">([\s\S]*?)<\/div>/);
    const actualNav = navM
      ? [...navM[1].matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => `${m[1]}|${decodeHtmlEntities(m[2].replace(/<[^>]+>/g, "").trim())}`)
      : [];
    if (JSON.stringify(actualNav) !== JSON.stringify(expectedNavLinks)) {
      errors.push(`[seo:dealers:${rf}] Header "Yetkili Bayilikler" nav out of sync with DEALERS registry`);
    }
    const footM = footPart.match(/<div class="footer-col-title">Yetkili Bayilikler<\/div>\s*<ul>([\s\S]*?)<\/ul>/)
      || footPart.match(/<span class="navbar-title">Yetkili Bayilikler<\/span>\s*<div class="navbar-dropdown">([\s\S]*?)<\/div>/);
    const actualFoot = footM
      ? [...footM[1].matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => `${m[1]}|${decodeHtmlEntities(m[2].replace(/<[^>]+>/g, "").trim())}`)
      : [];
    if (JSON.stringify(actualFoot) !== JSON.stringify(expectedFooterLinks)) {
      errors.push(`[seo:dealers:${rf}] Footer "Yetkili Bayilikler" links out of sync with DEALERS registry`);
    }
  }

  if (options.rootFiles && options.rootFiles.length > 0) {
    const checkedGoverned = new Set(allPages.filter((p) => p.isGovernedRoot).map((p) => p.rootFile));
    for (const gf of GOVERNED_ROOT_PAGES) {
      if (!checkedGoverned.has(gf)) {
        errors.push(`[seo:governed] Governed root page missing from SEO guard run: ${gf}`);
      }
    }
  }

  if (errors.length > 0) {
    const unique = [...new Set(errors)];
    throw new Error(`Build-time SEO guard failed (${unique.length} violation(s)):\n- ${unique.slice(0, 25).join("\n- ")}`);
  }
}

function assertEditorialClean(catalog, errors) {
  const brandLabel = catalog.brand || "catalog";
  function walk(node, pathLabel) {
    if (typeof node === "string") {
      checkEditorialTextRules(node, pathLabel, errors);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => walk(item, `${pathLabel}[${idx}]`));
      return;
    }
    if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node)) {
        if (EDITORIAL_SKIP_KEYS.has(k)) continue;
        walk(v, pathLabel ? `${pathLabel}.${k}` : k);
      }
    }
  }
  walk(catalog, brandLabel);

  // Per-brand structural anti-cloning gates: S1 5-gram <= 2, S2 3-gram <= 2, applicationNotes 5-gram <= 2
  const s1Openers = new Map();
  const s2Openers = new Map();
  const noteOpeners = new Map();
  for (const p of catalog.products || []) {
    const sents = String(p.summary || "")
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const w1 = normalizeEditorialWords(sents[0] || "");
    if (w1.length >= 5) {
      const k1 = w1.slice(0, 5).join(" ");
      if (!s1Openers.has(k1)) s1Openers.set(k1, []);
      s1Openers.get(k1).push(p.id);
    }
    if (sents[1]) {
      const w2 = normalizeEditorialWords(sents[1]);
      if (w2.length >= 3) {
        const k2 = w2.slice(0, 3).join(" ");
        if (!s2Openers.has(k2)) s2Openers.set(k2, []);
        s2Openers.get(k2).push(p.id);
      }
    }
    for (const note of p.applicationNotes || []) {
      const body = typeof note === "string" ? note : (note && note.body) || "";
      const wn = normalizeEditorialWords(body);
      if (wn.length >= 5) {
        const kn = wn.slice(0, 5).join(" ");
        if (!noteOpeners.has(kn)) noteOpeners.set(kn, []);
        noteOpeners.get(kn).push(p.id);
      }
    }
  }
  for (const [ngram, ids] of s1Openers) {
    if (ids.length > 2) {
      errors.push(`[editorial:struct:${brandLabel}:s1-5gram] "${ngram}" repeated in ${ids.length} SKUs (max 2): ${ids.join(", ")}`);
    }
  }
  for (const [ngram, ids] of s2Openers) {
    if (ids.length > 2) {
      errors.push(`[editorial:struct:${brandLabel}:s2-3gram] "${ngram}" repeated in ${ids.length} SKUs (max 2): ${ids.join(", ")}`);
    }
  }
  for (const [ngram, ids] of noteOpeners) {
    if (ids.length > 2) {
      errors.push(`[editorial:struct:${brandLabel}:note-5gram] "${ngram}" repeated in ${ids.length} notes (max 2): ${ids.join(", ")}`);
    }
  }
}

function buildStoreEntities(catalog) {
  return [
    {
      "@type": CANONICAL_STORES.balcova.type,
      "@id": CANONICAL_STORES.balcova.id,
      "name": CANONICAL_STORES.balcova.name,
      "image": `${SITE_ORIGIN}/assets/rf-balcova-store-2026.jpg`,
      "url": `${SITE_ORIGIN}/balcova-showroom`,
      "hasMap": "https://maps.app.goo.gl/kzQmwcW6uG4f1mGN6",
      "telephone": CANONICAL_STORES.balcova.telephone,
      "priceRange": "₺₺",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Eğitim Mah. Dalya 1 Sk. No:5/A",
        "addressLocality": "Balçova",
        "addressRegion": "İzmir",
        "postalCode": "35330",
        "addressCountry": "TR"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 38.3887,
        "longitude": 27.0425
      },
      "areaServed": [
        "Balçova",
        "Narlıdere",
        "Güzelbahçe",
        "Konak",
        "Karabağlar",
        "Bornova",
        "Urla",
        "İzmir"
      ],
      "openingHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday"
          ],
          "opens": "08:30",
          "closes": "19:30"
        }
      ]
    },
    {
      "@type": CANONICAL_STORES.urla.type,
      "@id": CANONICAL_STORES.urla.id,
      "name": CANONICAL_STORES.urla.name,
      "image": `${SITE_ORIGIN}/assets/rf-urla-depot.jpg`,
      "url": `${SITE_ORIGIN}/urla-lojistik-depo`,
      "hasMap": "https://www.google.com/maps/search/?api=1&query=38.3540547,26.8064487",
      "telephone": CANONICAL_STORES.urla.telephone,
      "priceRange": "₺₺",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Kalabak Mah. 3004 Sk. No:2",
        "addressLocality": "Urla",
        "addressRegion": "İzmir",
        "postalCode": "35430",
        "addressCountry": "TR"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 38.3540547,
        "longitude": 26.8064487
      },
      "areaServed": [
        "Urla",
        "Çeşme",
        "Alaçatı",
        "Güzelbahçe",
        "Seferihisar",
        "Karaburun",
        "İzmir"
      ],
      "openingHoursSpecification": [
        {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday"
          ],
          "opens": "07:30",
          "closes": "18:30"
        }
      ]
    }
  ];
}

function getBrandMeasureProfile(catalog) {
  const physics = catalog && catalog.landing && catalog.landing.showcase && catalog.landing.showcase.mosaic
    ? catalog.landing.showcase.mosaic.physics
    : "";
  if (physics === "cimentas") {
    return {
      isNonM2: true,
      unitType: "volume",
      pdpCoverageCta: "Dozaj hesapla",
      sysGuideCta: "Dozajı Hesapla",
      sheetGuideCta: "Dozaj Hesaplayıcıyı Aç",
      guideBandTitle: "Döküm işine göre dozaj ve torba adedini hesaplayın.",
      guideBandDescSuffix: "işleri için Çimentaş dozaj reçeteleri ve canlı torba hesaplayıcı.",
      appsFootNoun: "uygulama",
      catFootTitle: "İşe göre doğru çimento sınıfını seçin"
    };
  }
  if (physics === "formul" || physics === "hakan") {
    return {
      isNonM2: true,
      unitType: "linear",
      pdpCoverageCta: "Hat metrajı hesapla",
      sysGuideCta: "Hat Metrajı Hesapla",
      sheetGuideCta: "Metraj Hesaplayıcıyı Aç",
      guideBandTitle: "Hat uzunluğuna göre boru ve ek parça adetlerini hesaplayın.",
      guideBandDescSuffix: `hatları için ${catalog.brand} sistem reçeteleri ve canlı metraj hesaplayıcı.`,
      appsFootNoun: "tesisat sistemi",
      catFootTitle: "Hatta göre doğru boru sistemini seçin"
    };
  }
  if (physics === "akcali") {
    return {
      isNonM2: false,
      unitType: "can",
      pdpCoverageCta: "Kutu hesabı",
      sysGuideCta: "Kutu Adedini Hesapla",
      sheetGuideCta: "Kutu Hesaplayıcıyı Aç",
      guideBandTitle: "Boyayacağınız alana göre kutu sayısını ve astarı hesaplayın.",
      guideBandDescSuffix: "uygulamaları için Akçalı sprey reçeteleri ve canlı kutu hesaplayıcı.",
      appsFootNoun: "uygulama",
      catFootTitle: "Yüzeye göre doğru sprey ve astarı seçin"
    };
  }
  return {
    isNonM2: false,
    unitType: "area",
    pdpCoverageCta: "m² hesapla",
    sysGuideCta: "m² Sarfiyatı Hesapla",
    sheetGuideCta: "m² Hesaplayıcıyı Aç",
    guideBandTitle: "Yüzeyinize göre katman sırasını ve metrajı hesaplayın.",
    guideBandDescSuffix: `uygulamaları için ${catalog.brand} sistem reçeteleri ve canlı m² sarfiyat hesaplayıcı.`,
    appsFootNoun: "yüzey",
    catFootTitle: "Yüzeye uygun katman sistemini seçin"
  };
}

function buildPdpFaqs(catalog, p) {
  if (Array.isArray(p.faqs) && p.faqs.length > 0) {
    return p.faqs;
  }
  const profile = getBrandMeasureProfile(catalog);
  const hasM2 = /m²/i.test((p.specs && p.specs.coverage) || "");
  const usagePreview = (p.usageAreas || []).slice(0, 4).join("; ");

  let q2;
  let a2;
  if (profile.unitType === "volume") {
    q2 = `${p.name} hangi torba ağırlıklarında satılır ve dozajı nedir?`;
    a2 = `${p.name}, ${p.specs.packaging} olarak stoklanır. Referans dozaj ${p.specs.consumption}, karşılık gelen kaplama ${p.specs.coverage} aralığındadır. Döküm hacminizi WhatsApp'tan iletirseniz gereken torba sayısını çıkarırız.`;
  } else if (profile.unitType === "linear") {
    q2 = `${p.name} hangi çap ve paketlerde bulunur, basınç değeri nedir?`;
    a2 = `${p.name}, ${p.specs.packaging} seçenekleriyle stoklanır. Bağlantı ve tüketim bilgisi: ${p.specs.consumption}; basınç veya hat değeri: ${p.specs.coverage}. Tesisat metrajınızı WhatsApp'tan paylaşırsanız boy ve ek parça listesini hazırlarız.`;
  } else if (profile.unitType === "can") {
    q2 = `${p.name} tek kutuyla ne kadar alan boyar ve ambalajı nedir?`;
    a2 = `${p.name}, ${p.specs.packaging} olarak satılır. Önerilen uygulama sarfiyatı ${p.specs.consumption}, ortalama kaplama ${p.specs.coverage} düzeyindedir. Boyayacağınız yüzeyin ölçüsünü WhatsApp'tan iletirseniz gereken kutu adedini netleştiririz.`;
  } else {
    q2 = hasM2
      ? `${p.name} kaç m² alan kaplar ve hangi ambalajlarda bulunur?`
      : `${p.name} sarfiyatı ve ambalaj seçenekleri nelerdir?`;
    a2 = `${p.name}, ${p.specs.packaging} ambalajlarında stoklanır. Önerilen sarfiyat ${p.specs.consumption}, ortalama kaplama ${p.specs.coverage} düzeyindedir. Uygulama ölçünüzü WhatsApp'tan paylaşırsanız yüzey durumuna göre net ambalaj adedini çıkarırız.`;
  }

  const q3 = profile.unitType === "linear"
    ? `${p.name} hangi tesisat hatlarında kullanılır ve dayanım sınırı nedir?`
    : `${p.name} hangi yüzeylerde kullanılır ve kuruma süresi nedir?`;
  const a3 = profile.unitType === "linear"
    ? `Başlıca kullanım yerleri: ${usagePreview}. İşletme ve dayanım bilgisi: ${p.specs.curing}.`
    : `Başlıca kullanım yerleri: ${usagePreview}. Kuruma ve servis bilgisi: ${p.specs.curing}.`;

  return [
    {
      q: `${p.name} İzmir Balçova ve Urla'da stoktan alınabilir mi?`,
      a: `${p.name}, ${catalog.brand} İzmir yetkili bayisi Pervan Yapı'nın Balçova (Eğitim Mah., her gün 08:30 - 19:30, ${catalog.balcovaPhoneDisplay}) ve Urla (Kalabak Mah., Pzt - Cmt 07:30 - 18:30, ${catalog.urlaPhoneDisplay}) depolarında orijinal ambalajıyla bulunur. Balçova, Narlıdere, Güzelbahçe, Urla, Seferihisar, Alaçatı ve Çeşme şantiyelerine stoklu kalemlerde aynı gün sevkiyat çıkarıyoruz.`
    },
    { q: q2, a: a2 },
    { q: q3, a: a3 }
  ];
}

function buildJsonLd(catalog, p, pdpFaqs) {
  const canonicalUrl = `${SITE_ORIGIN}/urun/${p.id}`;
  const brandUrl = `${SITE_ORIGIN}${catalog.brandPage}`;
  const catalogUrl = catalog.catalogPage ? `${SITE_ORIGIN}${catalog.catalogPage}` : brandUrl;
  const imageUrl = `${SITE_ORIGIN}/${p.image.replace(/^\/+/, "")}`;

  const breadcrumbItems = [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Ana Sayfa",
      "item": `${SITE_ORIGIN}/`
    },
    {
      "@type": "ListItem",
      "position": 2,
      "name": catalog.brandFull,
      "item": brandUrl
    }
  ];
  if (catalog.catalogPage) {
    breadcrumbItems.push({
      "@type": "ListItem",
      "position": 3,
      "name": `${catalog.brand} Ürün Kataloğu`,
      "item": catalogUrl
    });
  }
  breadcrumbItems.push({
    "@type": "ListItem",
    "position": breadcrumbItems.length + 1,
    "name": p.name,
    "item": canonicalUrl
  });

  const faqs = pdpFaqs || buildPdpFaqs(catalog, p);

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemPage",
        "@id": `${canonicalUrl}#webpage`,
        "url": canonicalUrl,
        "name": p.seoTitle,
        "description": p.seoDescription,
        "primaryImageOfPage": {
          "@type": "ImageObject",
          "url": imageUrl
        },
        "isPartOf": {
          "@id": catalog.catalogPage ? `${catalogUrl}#collection` : `${brandUrl}#webpage`
        },
        "breadcrumb": {
          "@id": `${canonicalUrl}#breadcrumb`
        }
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        "itemListElement": breadcrumbItems
      },
      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#faq`,
        "mainEntity": faqs.map((f) => ({
          "@type": "Question",
          "name": f.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": f.a
          }
        }))
      },
      ...buildStoreEntities(catalog, false)
    ]
  };

  return JSON.stringify(graph, null, 2).replace(/<\/script>/gi, "<\\/script>");
}

function renderHeader(catalog) {
  return `<header id="pvHeader">
 <nav class="navbar" aria-label="Ana Menü">
  <div class="navbar-top">
   <a class="navbar-logo" href="/">Pervan</a>

   <div class="navbar-contents">
    <div class="navbar-contents-overflow">
     <div class="navbar-sticky-mobile">
      <a href="https://wa.me/${catalog.whatsappNumber}?text=Merhaba,%20fiyat%20ve%20stok%20öğrenmek%20istiyorum." target="_blank" rel="noopener" class="navbar-item menu-item">
       <span class="navbar-title">Fiyat &amp; Stok Sor</span>
       <div class="arrow"></div>
      </a>
      <a href="tel:+${catalog.whatsappNumber}" class="navbar-item menu-item">
       <span class="navbar-title">Bizi Arayın</span>
       <div class="arrow"></div>
      </a>
     </div>

     <div class="navbar-menu">
      <div class="navbar-item has-dropdown menu-item">
       <div class="navbar-title">Yetkili Bayilikler</div>
       <div class="arrow"></div>
       <div class="navbar-dropdown">
${renderDealerNavItems("        ", false)}
       </div>
      </div>

      <div class="navbar-item has-dropdown menu-item">
       <div class="navbar-title">Yapı Market &amp; Hırdavat</div>
       <div class="arrow"></div>
       <div class="navbar-dropdown">
        <a href="/yapi-market-ve-hirdavat" class="navbar-item">Tüm Departmanları Gör &rarr;</a>
        <a href="/kaba-yapi-cimento" class="navbar-item">Kaba Yapı &amp; Çimento</a>
        <a href="/tesisat-altyapi" class="navbar-item">Sıhhi Tesisat &amp; Altyapı</a>
        <a href="/elektrik-aydinlatma" class="navbar-item">Elektrik &amp; Aydınlatma</a>
        <a href="/kilit-kapi-hirdavat" class="navbar-item">Kilit &amp; Kapı Donanımı</a>
        <a href="/baglanti-elemanlari" class="navbar-item">Vida &amp; Bağlantı Elemanları</a>
        <a href="/el-aletleri" class="navbar-item">El Aletleri</a>
        <a href="/k-othrine-hasere" class="navbar-item">Haşere &amp; Çevre Sağlığı</a>
       </div>
      </div>

      <div class="navbar-item has-dropdown menu-item">
       <div class="navbar-title">Mimari Taahhüt</div>
       <div class="arrow"></div>
       <div class="navbar-dropdown">
        <a href="/taahhut" class="navbar-item mobile-only">Tüm Projeleri Gör &rarr;</a>
        <a href="/anahtar-teslim-insaat" class="navbar-item">Sıfırdan Villa &amp; Konut İnşaatı</a>
        <a href="/komple-villa-tadilat" class="navbar-item">Komple Villa &amp; Konut Tadilatı</a>
        <a href="/banyo-dusakabin" class="navbar-item">Banyo &amp; Duşakabin</a>
        <a href="/teras-cati-yalitim" class="navbar-item">Teras &amp; Çatı Su İzolasyonu</a>
        <a href="/nasil-calisiriz" class="navbar-item">4 Adımlı Çalışma Süreci</a>
       </div>
      </div>

      <div class="navbar-item has-dropdown menu-item">
       <div class="navbar-title">Merkezlerimiz</div>
       <div class="arrow"></div>
       <div class="navbar-dropdown">
        <a href="/showroom" class="navbar-item mobile-only">Tüm Merkezleri Gör &rarr;</a>
        <a href="/balcova-showroom" class="navbar-item">Balçova Yapı Market &amp; Müteahhitlik</a>
        <a href="/urla-lojistik-depo" class="navbar-item">Urla Yapı Market &amp; Müteahhitlik</a>
        <a href="/hakkimizda" class="navbar-item">Hakkımızda &amp; Kurumsal</a>
       </div>
      </div>
     </div>
    </div>
   </div>

   <div class="navbar-sticky">
    <a href="https://wa.me/${catalog.whatsappNumber}?text=Merhaba,%20fiyat%20ve%20stok%20öğrenmek%20istiyorum." target="_blank" rel="noopener" class="navbar-item menu-item">
     <span class="navbar-title">Fiyat &amp; Stok Sor</span>
     <div class="arrow"></div>
    </a>
    <a href="tel:+${catalog.whatsappNumber}" class="navbar-item menu-item">
     <span class="navbar-title">Bizi Arayın</span>
     <div class="arrow"></div>
    </a>
   </div>

   <div id="mobile-menu" class="closed" role="button" aria-label="Menüyü Aç/Kapat" tabindex="0">
    <div class="bar bar1"></div>
    <div class="bar bar2"></div>
    <div class="bar bar3"></div>
   </div>
  </div>
 </nav>
</header>`;
}

function renderFooter(catalog) {
  return `<footer class="footer">
 <div class="footer-container">
  <div class="footer-sizer">
   <div>
    <a class="footer-logo" title="PERVAN" href="/">Pervan</a>
    <div class="copyright">&copy; 1998 - 2026 Pervan Yapı Market &amp; Taahhüt. Balçova / İzmir</div>
   </div>

   <div class="menu-container">
    <nav class="navbar" aria-label="Alt Menü">
     <div class="navbar-item menu-item">
      <span class="navbar-title">Yetkili Bayilikler</span>
      <div class="navbar-dropdown">
${renderDealerFooterItems("       ", false)}
      </div>
     </div>

     <div class="navbar-item menu-item">
      <span class="navbar-title">Yapı Market &amp; Hırdavat</span>
      <div class="navbar-dropdown">
       <a href="/kaba-yapi-cimento" class="navbar-item">Kaba Yapı &amp; Çimento</a>
       <a href="/tesisat-altyapi" class="navbar-item">Sıhhi Tesisat</a>
       <a href="/elektrik-aydinlatma" class="navbar-item">Elektrik &amp; Aydınlatma</a>
       <a href="/kilit-kapi-hirdavat" class="navbar-item">Anahtar Çekimi &amp; Kilit</a>
       <a href="/baglanti-elemanlari" class="navbar-item">Vida &amp; Bağlantı</a>
       <a href="/el-aletleri" class="navbar-item">El Aletleri</a>
       <a href="/k-othrine-hasere" class="navbar-item">Haşere &amp; Çevre Sağlığı</a>
      </div>
     </div>

     <div class="navbar-item menu-item">
      <span class="navbar-title">Mimari Taahhüt</span>
      <div class="navbar-dropdown">
       <a href="/anahtar-teslim-insaat" class="navbar-item">Sıfırdan Villa &amp; Konut</a>
       <a href="/komple-villa-tadilat" class="navbar-item">Komple Villa &amp; Konut Tadilatı</a>
       <a href="/banyo-dusakabin" class="navbar-item">Banyo &amp; Duşakabin</a>
       <a href="/teras-cati-yalitim" class="navbar-item">Teras Su İzolasyonu</a>
       <a href="/nasil-calisiriz" class="navbar-item">4 Adımlı Süreç</a>
       <a href="/kesif-randevusu" class="navbar-item">Keşif Randevusu Al</a>
      </div>
     </div>

     <div class="navbar-item menu-item">
      <span class="navbar-title">Merkezlerimiz</span>
      <div class="navbar-dropdown">
       <a href="/balcova-showroom" class="navbar-item">Balçova Yapı Market &amp; Müteahhitlik</a>
       <a href="/urla-lojistik-depo" class="navbar-item">Urla Yapı Market &amp; Müteahhitlik</a>
       <a href="/hakkimizda" class="navbar-item">Hakkımızda</a>
       <a href="tel:${catalog.balcovaPhone}" data-tel-direct="balcova" class="navbar-item">Balçova: ${escapeHtml(catalog.balcovaPhoneDisplay)}</a>
       <a href="tel:${catalog.urlaPhone}" data-tel-direct="urla" class="navbar-item">Urla: ${escapeHtml(catalog.urlaPhoneDisplay)}</a>
      </div>
     </div>
    </nav>
   </div>
  </div>
 </div>
</footer>`;
}

function renderPdpHtml(catalog, p, productMap) {
  const canonicalUrl = `${SITE_ORIGIN}/urun/${p.id}`;
  const cleanImagePath = p.image.replace(/^\/+/, "");
  const displayImagePath = resolveDisplayImage(cleanImagePath, catalog);
  const imageRel = `../${displayImagePath}`;
  const pdpOgRel = assertWhatsAppSafeOgImage(`assets/og-urun/${p.id}.jpg`, `pdp:${p.id}`);
  const pdpOgAbs = `${SITE_ORIGIN}/${pdpOgRel}`;
  const brandLogoRel = catalog.landing && catalog.landing.logo ? catalog.landing.logo.replace(/^\/+/, "") : "";
  const logoW = (catalog.landing && catalog.landing.logoWidth) || 1120;
  const logoH = (catalog.landing && catalog.landing.logoHeight) || 249;
  const kickerBrandHtml = brandLogoRel
    ? `<a href="${escapeHtml(catalog.brandPage)}" class="pdp-kicker-brand" aria-label="${escapeHtml(catalog.brandFull)}"><img src="../${escapeHtml(brandLogoRel)}" alt="${escapeHtml(catalog.brand)}" class="pdp-kicker-logo" width="${logoW}" height="${logoH}" decoding="async" /></a>`
    : `<a href="${escapeHtml(catalog.brandPage)}">${escapeHtml(catalog.brand)}</a>`;
  const allSystems = (catalog.landing && catalog.landing.systems) || [];
  const matchedSystem =
    allSystems.find((sys) => Array.isArray(sys.steps) && sys.steps.some((st) => st.productId === p.id && /^\d+$/.test(String(st.stepNum || "").trim()))) ||
    allSystems.find((sys) => Array.isArray(sys.steps) && sys.steps.some((st) => st.productId === p.id));
  const guidePageHref = catalog.guidePage || `${catalog.brandPage}#sistem-secici`;
  const coverageGuideHref = catalog.guidePage
    ? (matchedSystem ? `${catalog.guidePage}#${matchedSystem.id}` : catalog.guidePage)
    : "";
  const profile = getBrandMeasureProfile(catalog);
  const coverageText = (p.specs && (p.specs.coverage || p.specs.consumption)) || "";
  const coverageLabel = p.specs && p.specs.coverage ? "Kaplama" : "Sarfiyat";
  const coverageLinkHtml = coverageGuideHref
    ? ` <a href="${escapeHtml(coverageGuideHref)}" class="pdp-coverage-link">${escapeHtml(profile.pdpCoverageCta)} &rarr;</a>`
    : "";
  const coverageHtml = coverageText
    ? `\n      <p class="pdp-size-coverage"><strong>${coverageLabel}:</strong> ${escapeHtml(coverageText)}${coverageLinkHtml}</p>`
    : "";
  const renxNoteHtml = p.renxmatik
    ? `\n      <p class="pdp-renx-note"><strong>RenXMatik™:</strong> Balçova ve Urla&#39;da anında bilgisayarlı renk hazırlama <a href="${escapeHtml(catalog.brandPage)}#renxmatik" class="pdp-coverage-link">Renk seç &rarr;</a></p>`
    : "";
  const mainImgAlt = `${p.name} - ${p.tag}${p.specs && p.specs.packaging ? ` (${p.specs.packaging})` : ""}`;
  const defaultSize = p.sizes[0] || "";
  const sizePart = defaultSize ? ` (${defaultSize})` : "";
  const defaultWaText = `Merhaba, ${p.name}${sizePart} için Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.\n\nÜrün: ${canonicalUrl}`;
  const defaultWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(defaultWaText)}`;
  const balcovaWaText = `Merhaba, ${p.name}${sizePart} için Balçova mağaza ve depo stok ve fiyat bilgisi almak istiyorum.\n\nÜrün: ${canonicalUrl}`;
  const balcovaWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(balcovaWaText)}`;
  const urlaWaText = `Merhaba, ${p.name}${sizePart} için Urla mağaza ve depo stok ve fiyat bilgisi almak istiyorum.\n\nÜrün: ${canonicalUrl}`;
  const urlaWaHref = `https://wa.me/905323318763?text=${encodeURIComponent(urlaWaText)}`;

  const sizeButtonsHtml = p.sizes
    .map((size, idx) => {
      const isActive = idx === 0;
      return `      <button type="button" class="pdp-size-btn${isActive ? " active" : ""}" data-size-chip="${escapeHtml(size)}" aria-pressed="${isActive ? "true" : "false"}">${escapeHtml(size)}</button>`;
    })
    .join("\n");

  const usageHtml = p.usageAreas
    .map((area) => `      <li>${escapeHtml(area)}</li>`)
    .join("\n");

  const specsHtml = TABLE_SPECS
    .map(([key, label]) => `      <div class="pdp-spec-row">
       <dt>${escapeHtml(getSpecLabel(catalog, key, label))}</dt>
       <dd>${escapeHtml(p.specs[key])}</dd>
      </div>`)
    .join("\n");

  const notesHtml = p.applicationNotes
    .map((note) => {
      if (typeof note === "string") {
        const text = note.trim();
        if (!text) return "";
        return `      <div class="pdp-note">\n       <p>${escapeHtml(text)}</p>\n      </div>`;
      }
      const title = String((note && note.title) || "").trim();
      const body = String((note && note.body) || "").trim();
      if (!title && !body) return "";
      const parts = [];
      if (title) parts.push(`       <h3>${escapeHtml(title)}</h3>`);
      if (body) parts.push(`       <p>${escapeHtml(body)}</p>`);
      return `      <div class="pdp-note">\n${parts.join("\n")}\n      </div>`;
    })
    .filter(Boolean)
    .join("\n");

  const relatedHtml = (p.relatedIds || [])
    .map((rid) => productMap.get(rid))
    .filter(Boolean)
    .map((rel) => {
      const relImg = `../${resolveDisplayImage(rel.image, catalog)}`;
      const relImgClass = isOpaqueProductImage(catalog, rel) ? ` class="pdp-img--jpg"` : "";
      return `     <a href="/urun/${escapeHtml(rel.id)}" class="pdp-related-item">
      <div class="pdp-related-img">
       <img src="${escapeHtml(relImg)}"${relImgClass} alt="${escapeHtml(rel.name)} - ${escapeHtml(rel.tag)}" loading="lazy" decoding="async" width="240" height="240" />
      </div>
      <span class="pdp-related-name">${escapeHtml(rel.name)}</span>
      <span class="pdp-related-sub">${escapeHtml(rel.tag)}</span>
     </a>`;
    })
    .join("\n");

  const mainImgClass = isOpaqueProductImage(catalog, p) ? ` class="pdp-img--jpg"` : "";
  const waIcon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>`;
  const phoneIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
  const stepArrowIcon = `<svg class="pdp-system-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>`;
  const faqChevIcon = `<svg class="pdp-faq-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

  const pdpFaqs = buildPdpFaqs(catalog, p);
  const pdpFaqsHtml = pdpFaqs
    .map((f, idx) => `     <details class="pdp-faq-item"${idx === 0 ? " open" : ""}>
      <summary>
       <span>${escapeHtml(f.q)}</span>
       ${faqChevIcon}
      </summary>
      <div class="pdp-faq-body">
       <p>${escapeHtml(f.a)}</p>
      </div>
     </details>`)
    .join("\n");

  const systemSectionHtml = matchedSystem
    ? (() => {
        const sysImgRel = `../${matchedSystem.image.replace(/^\/+/, "")}`;
        const { primarySteps, isSequentialPackage } = classifySystemSteps(matchedSystem);
        const primaryNames = [];
        const sysStepsHtml = matchedSystem.steps
          .map((st) => {
            const sp = productMap.get(st.productId);
            if (!sp) return "";
            if (/^\d+$/.test(String(st.stepNum || "").trim())) {
              primaryNames.push(sp.name);
            }
            const spImgRel = `../${resolveDisplayImage(sp.image, catalog)}`;
            const spImgClass = isOpaqueProductImage(catalog, sp) ? ` class="pdp-img--jpg"` : "";
            const isCurrent = sp.id === p.id;
            const inner = `       <div class="pdp-system-thumb">
        <img src="${escapeHtml(spImgRel)}"${spImgClass} alt="${escapeHtml(sp.name)}" width="48" height="48" loading="lazy" decoding="async" />
       </div>
       <div>
        <div class="pdp-system-role">${escapeHtml(st.role)}</div>
        <div class="pdp-system-name">${escapeHtml(sp.name)}</div>
       </div>
       ${isCurrent ? `<span class="pdp-system-pill">Bu Ürün</span>` : stepArrowIcon}`;
            if (isCurrent) {
              return `      <div class="pdp-system-step is-current" aria-current="true">\n${inner}\n      </div>`;
            }
            return `      <a href="/urun/${escapeHtml(sp.id)}" class="pdp-system-step">\n${inner}\n      </a>`;
          })
          .filter(Boolean)
          .join("\n");
        const sysEyebrow = isSequentialPackage ? "UYGULAMA PAKETİ" : "YÜZEY ÇÖZÜMÜ";
        const sysHeading = isSequentialPackage ? `${matchedSystem.tabLabel} Sistemi` : `${matchedSystem.tabLabel} Çözümleri`;
        const sysWaText = isSequentialPackage
          ? `Merhaba, "${matchedSystem.tabLabel}" sistemi (${primaryNames.join(" + ")}) hakkında Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`
          : `Merhaba, "${matchedSystem.tabLabel}" uygulaması (başta ${p.name}) için Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
        const sysWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(sysWaText)}`;
        const sysGuideLink = catalog.guidePage
          ? `${catalog.guidePage}#${matchedSystem.id}`
          : guidePageHref;
        const sysGuideLabel = catalog.guidePage
          ? `${escapeHtml(profile.sysGuideCta)} &rarr;`
          : `Tüm ${escapeHtml(catalog.brand)} Uygulama Çözümleri &rarr;`;
        return `\n  <section class="pdp-system" aria-label="${escapeHtml(sysHeading)}">
   <div class="pdp-system-card">
    <div class="pdp-system-media">
     <img src="${escapeHtml(sysImgRel)}" alt="${escapeHtml(matchedSystem.imageAlt)}" width="640" height="800" loading="lazy" decoding="async" />
    </div>
    <div class="pdp-system-body">
     <div>
      <p class="pdp-system-eyebrow">${sysEyebrow}</p>
      <h2 class="pdp-system-title">${escapeHtml(sysHeading)}</h2>
      <p class="pdp-system-desc">${escapeHtml(matchedSystem.desc)}</p>
     </div>
     <div class="pdp-system-steps">
${sysStepsHtml}
     </div>
     <div class="pdp-system-foot">
      <a href="${escapeHtml(sysGuideLink)}" class="pdp-btn pdp-btn-primary pdp-system-cta">${sysGuideLabel}</a>
      <a href="${escapeHtml(sysWaHref)}" class="pdp-btn pdp-system-wa-btn" target="_blank" rel="noopener">${waIcon}<span>WhatsApp&#39;tan Sor</span></a>
     </div>
    </div>
   </div>
  </section>\n`;
      })()
    : (catalog.guidePage
      ? (() => {
          const surfaceList = ((catalog.landing && catalog.landing.systems) || [])
            .map((s) => s.tabLabel)
            .join(", ");
          const guideHeading = (catalog.landing && catalog.landing.guideHeading) || "Uygulama Rehberi ve m² Hesabı";
          const guideEyebrow = guideHeading.toLocaleUpperCase("tr-TR");
          return `\n  <section class="pdp-guide-band" aria-label="${escapeHtml(catalog.brand)} ${escapeHtml(guideHeading)}">
   <div class="pdp-guide-band-inner">
    <div>
     <p class="pdp-system-eyebrow">${escapeHtml(guideEyebrow)}</p>
     <h2 class="pdp-guide-band-title">${escapeHtml(profile.guideBandTitle)}</h2>
     <p class="pdp-guide-band-desc">${escapeHtml(surfaceList)} ${escapeHtml(profile.guideBandDescSuffix)}</p>
    </div>
    <a href="${escapeHtml(catalog.guidePage)}" class="pdp-btn pdp-btn-primary pdp-guide-band-cta">${escapeHtml(guideHeading)} &rarr;</a>
   </div>
  </section>\n`;
        })()
      : "");

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#FFFFFF" />

<title>${escapeHtml(p.seoTitle)}</title>
<meta name="description" content="${escapeHtml(p.seoDescription)}" />
<meta name="author" content="Pervan Yapı Market &amp; Taahhüt" />
<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />

<!-- Open Graph -->
<meta property="og:type" content="product" />
<meta property="og:locale" content="tr_TR" />
<meta property="og:site_name" content="Pervan Yapı Market" />
<meta property="og:title" content="${escapeHtml(p.seoTitle)}" />
<meta property="og:description" content="${escapeHtml(p.seoDescription)}" />
<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
<meta property="og:image" content="${escapeHtml(pdpOgAbs)}" />
<meta property="og:image:secure_url" content="${escapeHtml(pdpOgAbs)}" />
<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escapeHtml(p.name)}" />

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(p.seoTitle)}" />
<meta name="twitter:description" content="${escapeHtml(p.seoDescription)}" />
<meta name="twitter:image" content="${escapeHtml(pdpOgAbs)}" />
<meta name="twitter:image:alt" content="${escapeHtml(p.name)}" />

<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap" />

<link rel="preload" as="image" href="${escapeHtml(imageRel)}" fetchpriority="high" />
<link rel="stylesheet" href="../css/pervan.css?v=37.1.0" />
<link rel="stylesheet" href="../css/pervan-pdp.css?v=5.6.0" />

<script type="application/ld+json">
${buildJsonLd(catalog, p, pdpFaqs)}
</script>
</head>
<body class="rf-pdp-page">

${renderHeader(catalog)}

<main class="pdp-main" data-pdp-root data-product-name="${escapeHtml(p.name)}" data-canonical-url="${escapeHtml(canonicalUrl)}" data-whatsapp-number="${escapeHtml(catalog.whatsappNumber)}">

 <div class="pdp-wrap">
  <nav class="pdp-crumb-nav" aria-label="Sayfa Yolu">
   <ol class="pdp-crumb">
    <li><a href="/">Ana Sayfa</a></li>
    <li class="pdp-crumb-sep" aria-hidden="true">/</li>
    <li><a href="${escapeHtml(catalog.brandPage)}">${escapeHtml(catalog.brandFull)}</a></li>
    <li class="pdp-crumb-sep" aria-hidden="true">/</li>
    <li><a href="${escapeHtml(catalog.catalogPage || catalog.brandPage)}#${escapeHtml(p.deptId)}">${escapeHtml(p.categoryLabel)}</a></li>
    <li class="pdp-crumb-sep" aria-hidden="true">/</li>
    <li aria-current="page">${escapeHtml(p.name)}</li>
   </ol>
  </nav>

  <section class="pdp-top">
   <div class="pdp-top-grid">
    <div class="pdp-media-stage">
     <img src="${escapeHtml(imageRel)}"${mainImgClass} alt="${escapeHtml(mainImgAlt)}" width="560" height="560" fetchpriority="high" decoding="async" />
    </div>

    <div class="pdp-info">
     <div class="pdp-kicker">
      ${kickerBrandHtml}
      <span aria-hidden="true">/</span>
      <span>${escapeHtml(p.categoryLabel)}</span>
     </div>

     <h1 class="pdp-title">${escapeHtml(p.name)}</h1>
     <div class="pdp-subtitle">${escapeHtml(p.tag)}</div>
     <p class="pdp-summary">${escapeHtml(p.summary)}</p>

     <div class="pdp-sizes">
      <span class="pdp-sizes-label">Ambalaj</span>
      <div class="pdp-size-list" role="group" aria-label="Ambalaj Seçenekleri">
${sizeButtonsHtml}
      </div>${coverageHtml}${renxNoteHtml}
     </div>

     <div class="pdp-actions">
      <a href="${escapeHtml(defaultWaHref)}" class="pdp-btn pdp-btn-primary" data-pdp-wa target="_blank" rel="noopener">${waIcon}<span>WhatsApp Fiyat ve Stok</span></a>
      <a href="tel:+${escapeHtml(catalog.whatsappNumber)}" class="pdp-btn pdp-btn-secondary">${phoneIcon}<span>Bizi Arayın</span></a>
     </div>

     <div class="pdp-availability-row">
      <div class="pdp-availability">
       <a href="/balcova-showroom">Balçova</a> ve <a href="/urla-lojistik-depo">Urla</a> depolarımızdan stoktan teslim.
      </div>
      <button type="button" id="pdpShareBtn" class="pdp-share-btn"><span id="pdpShareLabel">Paylaş</span></button>
     </div>
    </div>
   </div>
  </section>

  <section class="pdp-details">
   <div class="pdp-details-grid">
    <div>
     <h2 class="pdp-block-title">Kullanım Alanları</h2>
     <ul class="pdp-usage-list">
${usageHtml}
     </ul>

     <h2 class="pdp-block-title">Uygulama Notları</h2>
     <div class="pdp-notes-list">
${notesHtml}
     </div>
    </div>

    <div>
     <h2 class="pdp-block-title">Teknik Bilgiler</h2>
     <dl class="pdp-spec-dl">
${specsHtml}
     </dl>

     <div class="pdp-stores">
      <h2 class="pdp-block-title">Mağaza ve Teslimat</h2>
      <div class="pdp-stores-grid">
       <div class="pdp-store">
        <h3><a href="/balcova-showroom">Balçova Yapı Market</a></h3>
        <p class="pdp-store-addr">Eğitim Mah. Dalya 1 Sk. No:5/A, Balçova<br />Her gün 08:30 - 19:30</p>
        <div class="pdp-store-actions">
         <a href="${escapeHtml(balcovaWaHref)}" class="pdp-store-link pdp-store-link--wa" data-pdp-wa data-wa-direct="balcova" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" target="_blank" rel="noopener">${waIcon}<span>WhatsApp &rarr;</span></a>
         <a href="tel:${escapeHtml(catalog.balcovaPhone)}" class="pdp-store-link pdp-store-link--tel" data-tel-direct="balcova">${escapeHtml(catalog.balcovaPhoneDisplay)}</a>
        </div>
       </div>

       <div class="pdp-store">
        <h3><a href="/urla-lojistik-depo">Urla Yapı Market</a></h3>
        <p class="pdp-store-addr">Kalabak Mah. 3004 Sk. No:2, Urla<br />Pzt - Cmt 07:30 - 18:30</p>
        <div class="pdp-store-actions">
         <a href="${escapeHtml(urlaWaHref)}" class="pdp-store-link pdp-store-link--wa" data-pdp-wa data-wa-direct="urla" data-wa-phone="905323318763" target="_blank" rel="noopener">${waIcon}<span>WhatsApp &rarr;</span></a>
         <a href="tel:${escapeHtml(catalog.urlaPhone)}" class="pdp-store-link pdp-store-link--tel" data-tel-direct="urla">${escapeHtml(catalog.urlaPhoneDisplay)}</a>
        </div>
       </div>
      </div>
     </div>
    </div>
   </div>
  </section>
${systemSectionHtml}
  <section class="pdp-faq" aria-label="${escapeHtml(p.name)} Sıkça Sorulan Sorular">
   <div class="pdp-faq-grid">
    <div>
     <h2 class="pdp-block-title">Sıkça Sorulan Sorular</h2>
     <p class="pdp-faq-lead">${escapeHtml(p.name)} için Balçova ve Urla stok, teslimat ve uygulama bilgileri.</p>
    </div>
    <div class="pdp-faq-list">
${pdpFaqsHtml}
    </div>
   </div>
  </section>

  <section class="pdp-related">
   <div class="pdp-related-head">
    <h2 class="pdp-related-title">Diğer ${escapeHtml(catalog.brand)} Ürünleri</h2>
    <div class="pdp-related-links">
     <a href="${escapeHtml(catalog.catalogPage || catalog.brandPage)}" class="pdp-related-all">Tüm ${escapeHtml(catalog.brand)} Ürünleri</a>
     <a href="${escapeHtml(catalog.brandPage)}" class="pdp-related-hub">${escapeHtml(catalog.brandFull)} Vitrini</a>
    </div>
   </div>
   <div class="pdp-related-grid">
${relatedHtml}
   </div>
  </section>
 </div>

</main>

<div class="pdp-mobile-bar" aria-label="Hızlı İletişim" aria-hidden="true">
 <a href="tel:+${escapeHtml(catalog.whatsappNumber)}" class="pdp-btn pdp-btn-secondary">${phoneIcon}<span>Ara</span></a>
 <a href="${escapeHtml(defaultWaHref)}" class="pdp-btn pdp-btn-primary" data-pdp-wa target="_blank" rel="noopener">${waIcon}<span>WhatsApp Stok Sor</span></a>
</div>

${renderFooter(catalog)}

<script src="../js/pervan.js?v=37.3.0" defer></script>
<script src="../js/pervan-pdp.js?v=1.3.0" defer></script>
</body>
</html>
`;
}

function normalizeTrSearch(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/i̇/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildLandingJsonLd(catalog, featuredProducts) {
  const landing = catalog.landing;
  const canonicalUrl = `${SITE_ORIGIN}${catalog.brandPage}`;
  const ogImageUrl = `${SITE_ORIGIN}/${landing.ogImage.replace(/^\/+/, "")}`;
  const hasPart = [];
  if (catalog.catalogPage) {
    hasPart.push({ "@id": `${SITE_ORIGIN}${catalog.catalogPage}#collection` });
  }
  if (catalog.guidePage) {
    hasPart.push({ "@id": `${SITE_ORIGIN}${catalog.guidePage}#guide` });
  }

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${canonicalUrl}#webpage`,
        "url": canonicalUrl,
        "name": landing.seoTitle,
        "description": landing.seoDescription,
        ...(hasPart.length > 0 ? { "hasPart": hasPart } : {})
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Ana Sayfa",
            "item": `${SITE_ORIGIN}/`
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Yetkili Bayilikler",
            "item": `${SITE_ORIGIN}/yetkili-bayilikler`
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": catalog.brandFull,
            "item": canonicalUrl
          }
        ]
      },
      ...buildStoreEntities(catalog, true),
      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#faq`,
        "mainEntity": (landing.faqs || []).map((f) => ({
          "@type": "Question",
          "name": f.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": f.a
          }
        }))
      },
      {
        "@type": "ItemList",
        "@id": `${canonicalUrl}#featured-products`,
        "name": landing.featuredTitle || `Öne Çıkan ${catalog.brand} Ürünleri`,
        "image": ogImageUrl,
        "numberOfItems": featuredProducts.length,
        "itemListElement": featuredProducts.map((p, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "name": p.name,
          "url": `${SITE_ORIGIN}/urun/${p.id}`
        }))
      }
    ]
  };

  return JSON.stringify(graph, null, 2).replace(/<\/script>/gi, "<\\/script>");
}

function buildCatalogJsonLd(catalog) {
  const landing = catalog.landing;
  const canonicalUrl = `${SITE_ORIGIN}${catalog.catalogPage}`;
  const brandUrl = `${SITE_ORIGIN}${catalog.brandPage}`;
  const ogImageUrl = `${SITE_ORIGIN}/${landing.ogImage.replace(/^\/+/, "")}`;

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Ana Sayfa",
            "item": `${SITE_ORIGIN}/`
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": catalog.brandFull,
            "item": brandUrl
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": `${catalog.brand} Ürün Kataloğu`,
            "item": canonicalUrl
          }
        ]
      },
      {
        "@type": "CollectionPage",
        "@id": `${canonicalUrl}#collection`,
        "name": `${catalog.brand} Ürün Kataloğu`,
        "description": landing.catalogSeoDescription || landing.seoDescription,
        "url": canonicalUrl,
        "isPartOf": {
          "@type": "WebPage",
          "@id": `${brandUrl}#webpage`
        }
      },
      {
        "@type": "ItemList",
        "@id": `${canonicalUrl}#product-list`,
        "name": `${catalog.brandFull} Tüm Ürünleri`,
        "image": ogImageUrl,
        "numberOfItems": catalog.products.length,
        "itemListElement": catalog.products.map((p, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "name": p.name,
          "url": `${SITE_ORIGIN}/urun/${p.id}`
        }))
      },
      ...buildStoreEntities(catalog, true)
    ]
  };

  return JSON.stringify(graph, null, 2).replace(/<\/script>/gi, "<\\/script>");
}

function buildThemeStyleAttr(catalog) {
  const theme = (catalog.landing && catalog.landing.showcase && catalog.landing.showcase.theme) || {};
  const tokens = [
    theme.mosaicDarkBg ? `--dk-mosaic-dark-bg:${theme.mosaicDarkBg}` : "",
    theme.tileLight ? `--dk-tile-light:${theme.tileLight}` : "",
    theme.tileLightInk ? `--dk-tile-light-ink:${theme.tileLightInk}` : "",
    theme.tileAccent ? `--dk-tile-accent:${theme.tileAccent}` : "",
    theme.tileAccentInk ? `--dk-tile-accent-ink:${theme.tileAccentInk}` : "",
    theme.tileDeep ? `--dk-tile-deep:${theme.tileDeep}` : "",
    theme.tileDeepInk ? `--dk-tile-deep-ink:${theme.tileDeepInk}` : "",
    theme.processBg ? `--dk-process-bg:${theme.processBg}` : "",
    theme.processBarMid ? `--dk-process-bar-mid:${theme.processBarMid}` : "",
    theme.processInk ? `--dk-process-ink:${theme.processInk}` : "",
    theme.surfaceTint ? `--dk-surface-tint:${theme.surfaceTint}` : "",
    theme.primary ? `--dk-primary:${theme.primary}` : "",
    theme.primaryHover ? `--dk-primary-hover:${theme.primaryHover}` : "",
    theme.accent ? `--dk-accent:${theme.accent}` : "",
    theme.ink ? `--dk-ink:${theme.ink}` : "",
    theme.inkMuted ? `--dk-ink-muted:${theme.inkMuted}` : "",
    theme.deepBg ? `--dk-deep-bg:${theme.deepBg}` : "",
    theme.scrimRgb ? `--dk-scrim-rgb:${theme.scrimRgb}` : ""
  ].filter(Boolean).join(";");
  return tokens ? ` style="${escapeHtml(tokens)}"` : "";
}

function renderBrandLandingHtml(catalog, productMap) {
  const landing = catalog.landing;
  const sc = landing.showcase;
  if (!sc) {
    throw new Error(`[landing:${catalog.brand}] Missing landing.showcase config`);
  }
  const canonicalUrl = `${SITE_ORIGIN}${catalog.brandPage}`;
  const catalogPage = catalog.catalogPage || catalog.brandPage;
  const heroImgRel = landing.heroImage.replace(/^\/+/, "");
  const heroImgMobileRel = landing.heroImageMobile ? landing.heroImageMobile.replace(/^\/+/, "") : "";
  const isLightHero = sc.heroTone === "light";
  const brandLogoRel = landing.logo ? landing.logo.replace(/^\/+/, "") : "";
  const logoW = landing.logoWidth || 1120;
  const logoH = landing.logoHeight || 249;
  const heroLogoRel = (isLightHero ? landing.logo : (landing.logoLight || landing.logo || "")).replace(/^\/+/, "");
  const shareOgRel = (landing.shareOgImage || landing.ogImage).replace(/^\/+/, "");
  const ogImageAbs = `${SITE_ORIGIN}/${shareOgRel}`;
  const hasDedicatedShareOg = Boolean(landing.shareOgImage);

  const balcovaImgRel = "assets/rf-balcova-store-2026.jpg";
  const urlaImgRel = "assets/rf-urla-depot.jpg";
  const requiredAssets = [
    heroImgRel,
    shareOgRel,
    balcovaImgRel,
    urlaImgRel
  ];
  if (sc.mosaic.physics !== "hydrophobic" && sc.mosaic.physics !== "renxmatik" && sc.mosaic.physics !== "stella" && sc.mosaic.physics !== "kalekim" && sc.mosaic.physics !== "cimentas" && sc.mosaic.physics !== "weber" && sc.mosaic.physics !== "marshall" && sc.mosaic.physics !== "fawori" && sc.mosaic.physics !== "tekboya" && sc.mosaic.physics !== "formul" && sc.mosaic.physics !== "hakan" && sc.mosaic.physics !== "akcali" && sc.mosaic.darkImage) {
    requiredAssets.push(sc.mosaic.darkImage.replace(/^\/+/, ""));
  }
  if (sc.mosaic.physics === "renxmatik") {
    requiredAssets.push(
      "assets/renxmatik-room-shadow.webp",
      "assets/renxmatik-room-shadow-eve.webp",
      "assets/renxmatik-room-spec.webp",
      "assets/renxmatik-room-cone.webp",
      "assets/renxmatik-room-fg.webp",
      "assets/renxmatik-room-lamp.webp"
    );
  }
  if (sc.mosaic.physics === "stella") {
    requiredAssets.push(
      "assets/stella-kitchen-before.webp",
      "assets/stella-kitchen-shadow.webp",
      "assets/stella-kitchen-spec.webp",
      "assets/stella-kitchen-fg.webp"
    );
  }
  if (sc.mosaic.physics === "kalekim") {
    requiredAssets.push(
      "assets/kalekim-tile-grout-shadow.webp",
      "assets/kalekim-tile-light-fg.webp",
      "assets/kalekim-tile-dark-fg.webp"
    );
  }
  if (sc.mosaic.physics === "cimentas") {
    requiredAssets.push(
      "assets/dk-cimentas-sys-betonarme.webp",
      "assets/dk-cimentas-sys-sap.webp",
      "assets/dk-cimentas-sys-siva.webp",
      "assets/dk-cimentas-sys-sahil.webp"
    );
  }
  if (sc.mosaic.physics === "weber") {
    requiredAssets.push(
      "assets/dk-weber-sys-porselen.jpg",
      "assets/dk-weber-sys-havuz.jpg",
      "assets/dk-weber-sys-teras.jpg",
      "assets/dk-weber-sys-temel.jpg",
      "assets/dk-weber-sys-zemin.jpg"
    );
  }
  if (sc.mosaic.physics === "marshall") {
    requiredAssets.push(
      "assets/dk-marshall-sys-silinebilir.jpg",
      "assets/dk-marshall-sys-renk-gecis.jpg",
      "assets/dk-marshall-sys-akrikor.jpg",
      "assets/dk-marshall-sys-su-kalkani.jpg",
      "assets/dk-marshall-sys-hammerite.jpg",
      "assets/dk-marshall-sys-ahsap.jpg"
    );
  }
  if (sc.mosaic.physics === "fawori") {
    requiredAssets.push(
      "assets/dk-fawori-sys-ic-cephe.jpg",
      "assets/dk-fawori-sys-dis-cephe.jpg",
      "assets/dk-fawori-sys-optimix.jpg",
      "assets/dk-fawori-sys-donusum.jpg",
      "assets/dk-fawori-sys-marin.jpg"
    );
  }
  if (sc.mosaic.physics === "tekboya") {
    requiredAssets.push(
      "assets/dk-tekboya-sys-yat-vernik.jpg",
      "assets/dk-tekboya-sys-mukavim.jpg",
      "assets/dk-tekboya-sys-dis-cephe.jpg",
      "assets/dk-tekboya-sys-izolan.jpg",
      "assets/dk-tekboya-sys-metal.jpg"
    );
  }
  if (sc.mosaic.physics === "formul") {
    requiredAssets.push(
      "assets/dk-formul-sys-kompozit.jpg",
      "assets/dk-formul-sys-pirinc.jpg",
      "assets/dk-formul-sys-vanalar.jpg",
      "assets/dk-formul-sys-pvc.jpg",
      "assets/dk-formul-sys-yerden-isitma.jpg"
    );
  }
  if (sc.mosaic.physics === "hakan") {
    requiredAssets.push(
      "assets/dk-hakan-sys-silenta.jpg",
      "assets/dk-hakan-sys-aquasystem.jpg",
      "assets/dk-hakan-sys-htpp-oluk.jpg",
      "assets/dk-hakan-sys-koruge.jpg",
      "assets/dk-hakan-sys-yerden-isitma.jpg"
    );
  }
  if (sc.mosaic.physics === "akcali") {
    requiredAssets.push(
      "assets/dk-akcali-sys-mobilya-v3.jpg",
      "assets/dk-akcali-sys-vual-ral-v3.jpg",
      "assets/dk-akcali-sys-carat-efekt-v3.jpg",
      "assets/dk-akcali-sys-oto-soba-v3.jpg",
      "assets/dk-akcali-sys-motip-teknik-v3.jpg"
    );
  }
  if (sc.mosaic.colorDataFile) {
    requiredAssets.push(sc.mosaic.colorDataFile.replace(/^\/+/, ""));
  }
  if (sc.banner && sc.banner.image) requiredAssets.push(sc.banner.image.replace(/^\/+/, ""));
  if (heroImgMobileRel) requiredAssets.push(heroImgMobileRel);
  if (brandLogoRel) requiredAssets.push(brandLogoRel);
  if (heroLogoRel) requiredAssets.push(heroLogoRel);
  for (const sp of sc.splits || []) requiredAssets.push(sp.image.replace(/^\/+/, ""));
  for (const sys of landing.systems || []) requiredAssets.push(sys.image.replace(/^\/+/, ""));
  for (const rel of sc.releases || []) {
    if (rel.sceneImage) requiredAssets.push(rel.sceneImage.replace(/^\/+/, ""));
  }
  for (const relAsset of requiredAssets) {
    if (!fs.existsSync(path.join(ROOT_DIR, relAsset))) {
      throw new Error(`[landing:${catalog.brand}] Missing asset on disk: ${relAsset}`);
    }
  }
  if (hasDedicatedShareOg) {
    assertWhatsAppSafeOgImage(shareOgRel, `landing:${catalog.brand}`);
  }

  const byDeptCount = new Map();
  for (const p of catalog.products) {
    byDeptCount.set(p.deptId, (byDeptCount.get(p.deptId) || 0) + 1);
  }

  const featuredProducts = (sc.releases || []).map((r) => {
    const prod = productMap.get(r.productId);
    if (!prod) {
      throw new Error(`[landing:${catalog.brand}] showcase.releases references unknown productId "${r.productId}"`);
    }
    return prod;
  });

  const waHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(landing.whatsappText)}`;
  const urlaWaHref = `https://wa.me/905323318763?text=${encodeURIComponent(`Merhaba, ${catalog.brand} ürünleri için Urla mağaza ve depo stok bilgisi almak istiyorum.`)}`;

  const waIcon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>`;
  const closeIcon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
  const arrowRightIcon = `<svg class="bl-recipe-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>`;
  const chevLeftIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>`;
  const chevRightIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>`;
  const chevDownIcon = `<svg class="dk-faq-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

  const manifestoParagraphsHtml = (sc.manifestoParagraphs || [])
    .map((p) => `    <p class="dk-manifesto-copy">${escapeHtml(p)}</p>`)
    .join("\n");

  const mosaicTilesHtml = (sc.mosaic.tiles || [])
    .map((t) => `    <article class="dk-mosaic-tile dk-mosaic-tile--${escapeHtml(t.tone)}">
     <h3 class="dk-mosaic-tile-title">${escapeHtml(t.title)}</h3>
     <p class="dk-mosaic-tile-body">${escapeHtml(t.body)}</p>
    </article>`)
    .join("\n");

  const splitsHtml = (sc.splits || [])
    .map((sp) => `  <a href="${escapeHtml(sp.href)}" class="dk-split-card">
   <img src="${escapeHtml(sp.image.replace(/^\/+/, ""))}" alt="${escapeHtml(sp.imageAlt)}" width="960" height="720" loading="lazy" decoding="async" />
   <div class="dk-split-top">
    <h2 class="dk-split-title">${escapeHtml(sp.title)}</h2>
    <div class="dk-split-formula">${escapeHtml(sp.formula)}</div>
   </div>
   <span class="dk-split-cta"><span>${escapeHtml(sp.ctaLabel)}</span><span class="dk-split-cta-arrow" aria-hidden="true">&rarr;</span></span>
  </a>`)
    .join("\n");

  const whyAdvHtml = (sc.whyAdvantages || [])
    .map((a) => `       <div>
        <h3 class="dk-why-point-title">${escapeHtml(a.title)}</h3>
        <p class="dk-why-point-desc">${escapeHtml(a.desc)}</p>
       </div>`)
    .join("\n");

  const whySurfaceHtml = (sc.whySurfaceGuide || [])
    .map((a) => `       <div>
        <h3 class="dk-why-point-title">${escapeHtml(a.title)}</h3>
        <p class="dk-why-point-desc">${escapeHtml(a.desc)}</p>
       </div>`)
    .join("\n");

  const whyDeptLinksHtml = (landing.departments || [])
    .map((dept) => {
      const cnt = byDeptCount.get(dept.id) || 0;
      return `       <a href="${escapeHtml(catalogPage)}#${escapeHtml(dept.id)}" class="dk-why-dept-link">
        <span>${escapeHtml(dept.navLabel || dept.title)}</span>
        <span class="dk-why-dept-count">${cnt} ürün &rarr;</span>
       </a>`;
    })
    .join("\n");

  const processHtml = sc.process
    ? (() => {
        const processStepsHtml = (sc.process.steps || [])
          .map((s) => {
            const openAttr = s.sysId ? ` data-open-sys="${escapeHtml(s.sysId)}"` : "";
            const tag = s.sysId ? "button" : "div";
            const typeAttr = s.sysId ? ` type="button"` : "";
            return `    <${tag}${typeAttr} class="dk-step-card"${openAttr}>
     <div class="dk-step-top">
      <span class="dk-step-num">${escapeHtml(s.num)}</span>
      ${s.sysId ? `<span class="dk-step-go" aria-hidden="true">&rarr;</span>` : ""}
     </div>
     <div>
      <div class="dk-step-label">${escapeHtml(s.label)}</div>
      ${s.sub ? `<div class="dk-step-sub">${escapeHtml(s.sub)}</div>` : ""}
     </div>
    </${tag}>`;
          })
          .join("\n");

        const processMetricsHtml = (sc.process.metrics || [])
          .map((m) => `    <div>
     <div class="dk-metric-val">${escapeHtml(m.value)}</div>
     <h3 class="dk-metric-title">${escapeHtml(m.title)}</h3>
     <p class="dk-metric-desc">${escapeHtml(m.desc)}</p>
    </div>`)
          .join("\n");

        return ` <!-- 7. BRAND-TINTED PROCESS TIMELINE + 3 BIG METRICS -->
 <section class="dk-process dk-reveal" aria-label="${escapeHtml(sc.process.title)}">
  <div class="dk-wrap">
   <p class="dk-eyebrow">${escapeHtml(sc.process.eyebrow)}</p>
   <h2 class="dk-process-title">${escapeHtml(sc.process.title)}</h2>

   <div class="dk-steps-track" id="dkStepsTrack">
${processStepsHtml}
   </div>

   <div class="dk-timeline-wrap">
    <div class="dk-timeline-bar" aria-hidden="true">
     <div class="dk-timeline-seg--1"></div>
     <div class="dk-timeline-seg--2"></div>
     <div class="dk-timeline-seg--3"></div>
    </div>
    <div class="dk-timeline-labels">
     <span>${escapeHtml(sc.process.barStart)}</span>
     <span>${escapeHtml(sc.process.barMid)}</span>
     <span>${escapeHtml(sc.process.barEnd)}</span>
    </div>
   </div>

   <div class="dk-metrics">
${processMetricsHtml}
   </div>
  </div>
 </section>\n\n`;
      })()
    : "";

  const hasGuidePage = Boolean(catalog.guidePage);
  const appCardsHtml = (landing.systems || [])
    .map((sys) => {
      const sysImgRel = sys.image.replace(/^\/+/, "");
      const stepCount = (sys.steps || []).length;
      const metaInner = sys.shortSurface
        ? `<span>${escapeHtml(sys.shortSurface)}</span><span class="dk-app-count">${stepCount} ürün</span>`
        : `<span class="dk-app-count">${stepCount} ürün</span>`;
      if (hasGuidePage) {
        const targetHref = `${catalog.guidePage}#${sys.id}`;
        const cardCtaLabel = landing.appCardCta || "Reçete ve m² Hesabı";
        const cardAriaSuffix = landing.appCardCta ? landing.appCardCta.toLocaleLowerCase("tr-TR") : "reçetesi ve m² sarfiyat hesabı";
        return `   <a href="${escapeHtml(targetHref)}" class="dk-app-card" data-open-sys="${escapeHtml(sys.id)}" aria-label="${escapeHtml(sys.tabLabel)} ${escapeHtml(cardAriaSuffix)}">
    <div class="dk-app-photo">
     <img src="${escapeHtml(sysImgRel)}" alt="${escapeHtml(sys.imageAlt)}" width="480" height="640" loading="lazy" decoding="async" />
    </div>
    <div class="dk-app-body">
     <span class="dk-app-title">${escapeHtml(sys.tabLabel)}</span>
     <span class="dk-app-meta">${metaInner}</span>
     <span class="dk-app-cta"><span>${escapeHtml(cardCtaLabel)}</span><span class="dk-app-cta-arrow" aria-hidden="true">&rarr;</span></span>
    </div>
   </a>`;
      }
      return `   <button type="button" class="dk-app-card" data-open-sys="${escapeHtml(sys.id)}" aria-label="${escapeHtml(sys.tabLabel)} için ${stepCount} ürünlük çözüm setini incele">
    <div class="dk-app-photo">
     <img src="${escapeHtml(sysImgRel)}" alt="${escapeHtml(sys.imageAlt)}" width="480" height="640" loading="lazy" decoding="async" />
    </div>
    <div class="dk-app-body">
     <span class="dk-app-title">${escapeHtml(sys.tabLabel)}</span>
     <span class="dk-app-meta">${metaInner}</span>
     <span class="dk-app-cta"><span>Çözüm Setini İncele</span><span class="dk-app-cta-arrow" aria-hidden="true">&rarr;</span></span>
    </div>
   </button>`;
    })
    .join("\n");

  const profile = getBrandMeasureProfile(catalog);
  const landingGuideHeading = landing.guideHeading || "Uygulama Rehberi ve m² Hesabı";
  const appsFootHtml = hasGuidePage
    ? `\n  <div class="dk-wrap">
   <div class="dk-apps-foot">
    <p class="dk-apps-foot-note">Tüm ${(landing.systems || []).length} ${escapeHtml(profile.appsFootNoun)} için adım sırası, alternatif ürün ayrımı ve canlı hesaplayıcı.</p>
    <a href="${escapeHtml(catalog.guidePage)}" class="dk-apps-foot-link"><span>${escapeHtml(catalog.brand)} ${escapeHtml(landingGuideHeading)}</span><span aria-hidden="true">&rarr;</span></a>
   </div>
  </div>`
    : "";

  const sheetPanelsHtml = (landing.systems || [])
    .map((sys) => {
      const { isSequentialPackage } = classifySystemSteps(sys);
      const primaryNames = [];
      const stepsHtml = (sys.steps || [])
        .map((step) => {
          const prod = productMap.get(step.productId);
          if (!prod) {
            throw new Error(`[landing:${catalog.brand}] System "${sys.id}" references unknown productId "${step.productId}"`);
          }
          if (/^\d+$/.test(String(step.stepNum || "").trim())) {
            primaryNames.push(prod.name);
          }
          const pImgRel = resolveDisplayImage(prod.image, catalog);
          const pImgClass = isOpaqueProductImage(catalog, prod) ? ` class="bl-img--jpg"` : "";
          return `     <a href="/urun/${escapeHtml(prod.id)}" class="bl-recipe-row">
      <div class="bl-recipe-thumb">
       <img src="${escapeHtml(pImgRel)}"${pImgClass} alt="${escapeHtml(prod.name)}" width="56" height="56" loading="lazy" decoding="async" />
      </div>
      <div>
       <div class="bl-recipe-role">${escapeHtml(step.role)}</div>
       <div class="bl-recipe-name">${escapeHtml(prod.name)}</div>
       <div class="bl-recipe-note">${escapeHtml(step.note)}</div>
      </div>
      ${arrowRightIcon}
     </a>`;
        })
        .join("\n");

      const sysWaText = isSequentialPackage
        ? `Merhaba, "${sys.tabLabel}" uygulaması için ${catalog.brand} sistemi (${primaryNames.join(" + ")}) hakkında Balçova / Urla stok ve fiyat bilgisi alabilir miyim?`
        : `Merhaba, "${sys.tabLabel}" uygulaması için ${catalog.brand} çözümleri hakkında Balçova / Urla stok ve fiyat bilgisi alabilir miyim?`;
      const sysWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(sysWaText)}`;
      const sysCatHref = sys.deptTarget ? `${catalogPage}#${sys.deptTarget}` : catalogPage;
      const sysGuideHref = catalog.guidePage ? `${catalog.guidePage}#${sys.id}` : "";

      return `   <div class="bl-sheet-panel" data-sheet-panel="${escapeHtml(sys.id)}" data-title="${escapeHtml(sys.tabLabel)}" data-surface="${escapeHtml(sys.surfaceNote)}" data-wa-href="${escapeHtml(sysWaHref)}" data-cat-href="${escapeHtml(sysCatHref)}"${sysGuideHref ? ` data-guide-href="${escapeHtml(sysGuideHref)}"` : ""}>
    <p class="bl-sheet-desc">${escapeHtml(sys.desc)}</p>
${stepsHtml}
   </div>`;
    })
    .join("\n");

  const sheetDrawerHtml = (landing.systems || []).length === 0
    ? ""
    : `\n<!-- CALM RECIPE SHEET (Mobile Slide-Up / Desktop Right Drawer) -->
<div class="bl-sheet-backdrop" id="blSheetBackdrop" aria-hidden="true">
 <div class="bl-sheet" role="dialog" aria-modal="true" aria-labelledby="blSheetTitle">
  <div class="bl-sheet-handle" aria-hidden="true"></div>
  <div class="bl-sheet-head">
   <div>
    <h2 class="bl-sheet-title" id="blSheetTitle"></h2>
    <p class="bl-sheet-surface" id="blSheetSurface"></p>
   </div>
   <button type="button" class="bl-sheet-close" id="blSheetClose" aria-label="Kapat">${closeIcon}</button>
  </div>
  <div class="bl-sheet-body">
${sheetPanelsHtml}
  </div>
  <div class="bl-sheet-foot">
   <a href="${escapeHtml(waHref)}" class="bl-btn bl-btn-primary" id="blSheetWa" target="_blank" rel="noopener">${waIcon}<span>Bu Çözüm İçin WhatsApp&#39;tan Sor</span></a>
   <a href="${escapeHtml(catalog.guidePage || catalogPage)}" class="bl-sheet-cat-link" id="blSheetCatLink">${catalog.guidePage ? `${escapeHtml(profile.sheetGuideCta)} &rarr;` : "Bu kategorideki tüm ürünler"}</a>
  </div>
 </div>
</div>\n`;

  const relCount = (sc.releases || []).length;
  const relCountPad = String(relCount).padStart(2, "0");

  const relPanelsHtml = (sc.releases || [])
    .map((r, idx) => {
      const prod = productMap.get(r.productId);
      const num = String(idx + 1).padStart(2, "0");
      const pImgRel = resolveDisplayImage(prod.image, catalog);
      const pImgClass = isOpaqueProductImage(catalog, prod) ? ` class="dk-rel-pack bl-img--jpg"` : ` class="dk-rel-pack"`;
      const specParts = String(r.tdsSpec || "").split(/\s*(?:\/|·)\s*/).map((s) => s.trim()).filter(Boolean);
      const specArea = specParts[0] || prod.badge || "";
      const prodWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(`Merhaba, ${prod.name} için Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`)}`;
      return `    <article class="dk-rel-panel${idx === 0 ? " is-active" : ""}" data-rel-panel="${escapeHtml(prod.id)}" data-rel-index="${idx + 1}">
     <div class="dk-rel-card">
      <span class="dk-rel-ghost-num" aria-hidden="true">${num}</span>
      <div class="dk-rel-pack-wrap">
       <img src="${escapeHtml(pImgRel)}"${pImgClass} alt="${escapeHtml(prod.name)}" width="300" height="300" loading="lazy" decoding="async" />
       <span class="dk-rel-pack-shadow" aria-hidden="true"></span>
      </div>
      <div class="dk-rel-card-info">
       <span class="dk-rel-kicker"><span class="dk-rel-dot" aria-hidden="true"></span>${escapeHtml(specArea)}</span>
       <h3 class="dk-rel-name">${escapeHtml(prod.name)}</h3>
       <p class="dk-rel-cap">${escapeHtml(r.sceneCaption)}</p>
       <div class="dk-rel-actions">
        <a href="/urun/${escapeHtml(prod.id)}" class="dk-rel-btn"><span>Ürünü İncele</span><span class="dk-rel-btn-arrow" aria-hidden="true">&rarr;</span></a>
        <a href="${escapeHtml(prodWaHref)}" class="dk-rel-wa" target="_blank" rel="noopener">${waIcon}<span>Stok Sor</span></a>
       </div>
      </div>
     </div>
    </article>`;
    })
    .join("\n");

  const faqsHtml = (landing.faqs || [])
    .map((f, idx) => `    <details class="dk-faq-card"${idx === 0 ? " open" : ""}>
     <summary>
      <span>${escapeHtml(f.q)}</span>
      ${chevDownIcon}
     </summary>
     <div class="dk-faq-body">
      <p>${escapeHtml(f.a)}</p>
     </div>
    </details>`)
    .join("\n");

  const deptIdList = (landing.departments || []).map((d) => d.id).join(",");
  const bodyThemeAttr = buildThemeStyleAttr(catalog);
  const whyLabels = sc.whyLabels || {
    advantages: "STANDARTLAR VE TESTLER",
    options: "ÜRÜN DİSİPLİNLERİ",
    surfaceGuide: "İKLİM VE YÜZEY UYUMU"
  };
  const floatCtaLabel = sc.floatCtaLabel || "Fiyat & Stok Sor";
  const scrollChevIcon = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
  const bannerHtml = sc.banner
    ? (() => {
        const bannerCtaHref = sc.banner.ctaHref || catalogPage;
        const bannerCtaTarget = /^https?:\/\//.test(bannerCtaHref) ? ` target="_blank" rel="noopener"` : "";
        return ` <!-- 6. FULL-BLEED ATMOSPHERIC R&D AND MANUFACTURING BANNER -->
 <section class="dk-banner dk-reveal" id="ar-ge" aria-label="${escapeHtml(sc.banner.eyebrow)}">
  <img src="${escapeHtml(sc.banner.image.replace(/^\/+/, ""))}" alt="${escapeHtml(sc.banner.imageAlt)}" class="dk-banner-bg" width="1440" height="720" loading="lazy" decoding="async" />
  <div class="dk-banner-scrim" aria-hidden="true"></div>
  <div class="dk-wrap">
   <div class="dk-banner-content">
    <p class="dk-eyebrow dk-eyebrow--light">${escapeHtml(sc.banner.eyebrow)}</p>
    <h2 class="dk-banner-title">${escapeHtml(sc.banner.title)}</h2>
    <p class="dk-banner-body">${escapeHtml(sc.banner.body)}</p>
    <div class="dk-banner-actions">
     <a href="${escapeHtml(bannerCtaHref)}" class="dk-banner-link"${bannerCtaTarget}>${escapeHtml(sc.banner.ctaLabel)} &rarr;</a>
     <a href="${escapeHtml(sc.banner.secondaryHref)}" class="dk-banner-link">${escapeHtml(sc.banner.secondaryLabel)}</a>
    </div>
   </div>
  </div>
  <div class="dk-banner-caption">${escapeHtml(sc.banner.caption)}</div>
 </section>\n\n`;
      })()
    : "";
  const themeColorMeta = "#FFFFFF";
  const bodyHeroClass = isLightHero ? " rf-hero-light" : "";
  const heroToneClass = isLightHero ? " dk-hero--light" : "";
  const heroMarkHtml = heroLogoRel
    ? `   <img src="${escapeHtml(heroLogoRel)}" alt="" aria-hidden="true" class="dk-hero-logo" width="${logoW}" height="${logoH}" fetchpriority="high" decoding="async" /><span class="sr-only">${escapeHtml(catalog.brand)} </span>`
    : `   <span class="dk-hero-wordmark">${escapeHtml(sc.heroWordmark)}</span>`;
  const manifestoMarkHtml = (!isLightHero && brandLogoRel)
    ? `    <div class="dk-manifesto-brand"><img src="${escapeHtml(brandLogoRel)}" alt="${escapeHtml(catalog.brand)}" class="dk-manifesto-logo" width="${logoW}" height="${logoH}" loading="lazy" decoding="async" /></div>`
    : `    <p class="dk-eyebrow">${escapeHtml(sc.manifestoEyebrow)}</p>`;
  const mosaicPhysics = sc.mosaic.physics ? String(sc.mosaic.physics) : "";
  const mosaicPhysicsAttr = mosaicPhysics
    ? ` data-dk-physics="${escapeHtml(mosaicPhysics)}"`
    : "";
  const mosaicIdAttr = mosaicPhysics === "renxmatik"
    ? ` id="renxmatik" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-rx-default="${escapeHtml((sc.mosaic.featuredColors && sc.mosaic.featuredColors[0] && sc.mosaic.featuredColors[0].slug) || "irmak-65")}"`
    : (mosaicPhysics === "stella"
      ? ` id="stella-studio" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-st-default="verde-1040"`
      : (mosaicPhysics === "kalekim"
        ? ` id="kalekim-studio" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-kk-default="antrasit" data-kk-guide="${escapeHtml(catalog.guidePage || "/uygulama/kalekim")}"`
        : (mosaicPhysics === "cimentas"
          ? ` id="cimentas-studio" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-cm-guide="${escapeHtml(catalog.guidePage || "/uygulama/cimentas")}"`
          : (mosaicPhysics === "weber"
            ? ` id="weber-studio" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-wb-guide="${escapeHtml(catalog.guidePage || "/uygulama/weber")}"`
            : (mosaicPhysics === "marshall"
              ? ` id="marshall-studio" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-mr-guide="${escapeHtml(catalog.guidePage || "/uygulama/marshall")}"`
              : (mosaicPhysics === "fawori"
                ? ` id="fawori-studio" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-fw-guide="${escapeHtml(catalog.guidePage || "/uygulama/fawori")}"`
                : (mosaicPhysics === "tekboya"
                  ? ` id="tek-studio" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-tk-guide="${escapeHtml(catalog.guidePage || "/uygulama/tek-boya")}"`
                  : (mosaicPhysics === "formul"
                    ? ` id="formul-studio" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-fm-guide="${escapeHtml(catalog.guidePage || "/uygulama/formul-plastik")}"`
                    : (mosaicPhysics === "hakan"
                      ? ` id="hakan-studio" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-hk-guide="${escapeHtml(catalog.guidePage || "/uygulama/gf-hakan-plastik")}"`
                      : (mosaicPhysics === "akcali"
                        ? ` id="akcali-studio" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}" data-ak-guide="${escapeHtml(catalog.guidePage || "/uygulama/akcali-sprey")}"`
                        : ""))))))))));
  const mosaicImgRel = sc.mosaic.darkImage ? sc.mosaic.darkImage.replace(/^\/+/, "") : "";
  const mosaicImgW = sc.mosaic.darkImageWidth || 896;
  const mosaicImgH = sc.mosaic.darkImageHeight || 1200;

  let mosaicDarkBodyHtml = "";
  if (mosaicPhysics === "hydrophobic") {
    mosaicDarkBodyHtml = `   <div class="dk-monolith-stage">
    <canvas class="dk-physics-canvas" role="img" aria-label="${escapeHtml(sc.mosaic.darkImageAlt || sc.mosaic.darkTitle)}"></canvas>
   </div>
   <h2 class="dk-mosaic-dark-title">${escapeHtml(sc.mosaic.darkTitle)}</h2>
   <div class="dk-cutaway-hud" aria-hidden="true">
    <span class="dk-cutaway-stat dk-cutaway-stat--wet"><i class="dk-cutaway-dot"></i>Yalıtımsız: Derzden kılcal sızıntı</span>
    <span class="dk-cutaway-stat dk-cutaway-stat--dry"><i class="dk-cutaway-dot"></i>İsonem: 0 mm su geçişi</span>
   </div>`;
  } else if (mosaicPhysics === "renxmatik") {
    const featList = Array.isArray(sc.mosaic.featuredColors) ? sc.mosaic.featuredColors : [];
    const rawColors = sc.mosaic.colorDataFile
      ? JSON.parse(fs.readFileSync(path.join(ROOT_DIR, sc.mosaic.colorDataFile.replace(/^\/+/, "")), "utf8"))
      : [];
    const seenSlugs = new Set();
    const mergedColors = [];
    for (const fc of featList) {
      if (!fc || !fc.slug || seenSlugs.has(fc.slug)) continue;
      seenSlugs.add(fc.slug);
      mergedColors.push({
        slug: fc.slug,
        name: fc.name,
        displayName: fc.name,
        hex: fc.hex,
        lrv: fc.lrv,
        mood: fc.mood,
        featured: true
      });
    }
    for (const rc of rawColors) {
      if (!rc || !rc.slug || seenSlugs.has(rc.slug)) continue;
      seenSlugs.add(rc.slug);
      mergedColors.push({
        slug: rc.slug,
        name: rc.name,
        hex: rc.hex
      });
    }
    const initColor = mergedColors[0] || { slug: "irmak-65", name: "Irmak 65", displayName: "Irmak 65", hex: "#405E66", lrv: 18, mood: "2026 Yılın Rengi, dingin salon tonu" };
    const initLrv = typeof initColor.lrv === "number" ? initColor.lrv : 18;
    const initWaMsg = `Merhaba, Filli Boya RenXMatik ${initColor.displayName || initColor.name} (${String(initColor.hex || "#405E66").toUpperCase()}) için 100 ml deneme numunesi ve Balçova / Urla anında renk hazırlama bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const rxSearchIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
    const rxSunIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="4.22" y1="4.22" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.78" y2="19.78"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="4.22" y1="19.78" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.78" y2="4.22"/></svg>`;
    const rxMoonIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
    const rxPrevIcon = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>`;
    const rxNextIcon = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`;
    const initTilesHtml = featList
      .map((fc, idx) => `      <button type="button" class="rx-tile${idx === 0 ? " is-active" : ""}" data-rx-slug="${escapeHtml(fc.slug)}" title="${escapeHtml(fc.name)}" aria-label="${escapeHtml(fc.name)} (LRV %${escapeHtml(fc.lrv)})" aria-pressed="${idx === 0 ? "true" : "false"}">
       <span class="rx-tile-color" style="background-color:${escapeHtml(fc.hex)}" aria-hidden="true"><span class="rx-tile-pin"></span></span>
       <span class="rx-tile-label">${escapeHtml(fc.name)}</span>
      </button>`)
      .join("\n");
    const colorIndexJson = JSON.stringify(mergedColors).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room" data-rx-room>
    <div class="rx-room-wall" aria-hidden="true"></div>
    <img src="assets/renxmatik-room-shadow.webp?v=3" alt="" class="rx-room-shadow" width="1120" height="840" loading="lazy" decoding="async" aria-hidden="true" />
    <img src="assets/renxmatik-room-shadow-eve.webp?v=3" alt="" class="rx-room-shadow-eve" width="1120" height="840" loading="lazy" decoding="async" aria-hidden="true" />
    <img src="assets/renxmatik-room-spec.webp?v=3" alt="" class="rx-room-spec" width="1120" height="840" loading="lazy" decoding="async" aria-hidden="true" />
    <img src="assets/renxmatik-room-cone.webp?v=3" alt="" class="rx-room-cone" width="1120" height="840" loading="lazy" decoding="async" aria-hidden="true" />
    <div class="rx-room-bounce" aria-hidden="true"></div>
    <img src="assets/renxmatik-room-fg.webp?v=3" alt="${escapeHtml(sc.mosaic.darkImageAlt)}" class="rx-room-fg" width="1120" height="840" loading="lazy" decoding="async" />
    <img src="assets/renxmatik-room-lamp.webp?v=3" alt="" class="rx-room-lamp" width="1120" height="840" loading="lazy" decoding="async" aria-hidden="true" />
    <div class="rx-room-bar">
     <span class="rx-room-badge">RENXMATİK™ CANLI ODA</span>
     <div class="rx-light-switch" role="group" aria-label="Işık sıcaklığı">
      <button type="button" class="rx-light-btn is-active" data-rx-light="day" aria-pressed="true">${rxSunIcon}<span>Gün</span></button>
      <button type="button" class="rx-light-btn" data-rx-light="evening" aria-pressed="false">${rxMoonIcon}<span>Akşam</span></button>
     </div>
    </div>
   </div>

   <div class="rx-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-rx-name>${escapeHtml(initColor.displayName || initColor.name)}</h2>
      <p class="rx-active-mood" data-rx-mood>${escapeHtml(initColor.mood || "")}</p>
     </div>
     <span class="rx-lrv-pill" data-rx-lrv-val title="Işık yansıtma oranı">LRV %${initLrv}</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="Renk ailesi">
       <button type="button" class="rx-tab-btn is-active" role="tab" aria-selected="true" data-rx-tab="2026">2026</button>
       <button type="button" class="rx-tab-btn" role="tab" aria-selected="false" data-rx-tab="notr">Nötr</button>
       <button type="button" class="rx-tab-btn" role="tab" aria-selected="false" data-rx-tab="mavi-yesil">Mavi-Yeşil</button>
       <button type="button" class="rx-tab-btn" role="tab" aria-selected="false" data-rx-tab="sicak">Sıcak</button>
      </div>
      <button type="button" class="rx-search-toggle" data-rx-search-toggle aria-expanded="false" aria-controls="rxSearchDrawer" aria-label="Kartelada renk ara" title="133 tonda ara">${rxSearchIcon}</button>
     </div>

     <div class="rx-search-drawer" id="rxSearchDrawer" data-rx-search-drawer>
      <input type="search" class="rx-search-input" data-rx-search placeholder="133 tonda ara (örn: Andezit, Kum, Kaktüs)" aria-label="RenXMatik renk kartelasında ara" autocomplete="off" spellcheck="false" />
      <button type="button" class="rx-search-clear" data-rx-clear aria-label="Aramayı temizle">&times;</button>
     </div>

     <div class="rx-strip-viewport" data-rx-viewport>
      <button type="button" class="rx-nav-btn rx-nav-prev" data-rx-prev aria-label="Önceki renkler">${rxPrevIcon}</button>
      <div class="rx-wall is-featured" data-rx-wall role="group" aria-label="RenXMatik renk şeridi">
${initTilesHtml}
      </div>
      <button type="button" class="rx-nav-btn rx-nav-next" data-rx-next aria-label="Sonraki renkler">${rxNextIcon}</button>
     </div>

     <p class="rx-empty" data-rx-empty>Eşleşen renk bulunamadı. Balçova veya Urla şubemizde 10.000+ renk kodu hazırlanır.</p>
    </div>

    <div class="rx-shortlist" data-rx-shortlist aria-label="Seçili deneme numuneleri"></div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <button type="button" class="rx-pin-btn" data-rx-pin aria-pressed="false">+ Numuneye Ekle</button>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-rx-wa target="_blank" rel="noopener">${waIcon}<span data-rx-wa-label>${escapeHtml(initColor.displayName || initColor.name)} için 100 ml numune iste &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">En fazla 3 ton seçebilirsiniz. 100 ml deneme numunesi Balçova ve Urla şubelerimizde anında hazırlanır.</p>
    </div>
   </div>
   <script type="application/json" id="rxColorIndex">${colorIndexJson}</script>`;
  } else if (mosaicPhysics === "stella") {
    const rawColors = sc.mosaic.colorDataFile
      ? JSON.parse(fs.readFileSync(path.join(ROOT_DIR, sc.mosaic.colorDataFile.replace(/^\/+/, "")), "utf8"))
      : [];
    const featList = rawColors.filter((c) => Boolean(c.featured));
    const initColor = featList[0] || rawColors[0] || { slug: "verde-1040", code: "1040", name: "Verde", group: "duz", hex: "#5E7161", mood: "Ege adaçayı yeşili, mutfak dolabı imza tonu" };
    const initCodeLabel = initColor.code && /^\d+$/.test(String(initColor.code)) ? `KOD ${initColor.code}` : String(initColor.code || "STELLA").toLocaleUpperCase("tr-TR");
    const initWaMsg = `Merhaba, Bianca Stella ${initColor.name} (${initColor.code || ""}) rengi ile mutfak/yüzey dönüşüm seti için Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const stSearchIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
    const stPrevIcon = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>`;
    const stNextIcon = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`;
    const stHandleIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 3 12 9 6"/><polyline points="15 6 21 12 15 18"/></svg>`;
    const initTilesHtml = featList
      .map((fc, idx) => `      <button type="button" class="rx-tile${idx === 0 ? " is-active" : ""}" data-st-slug="${escapeHtml(fc.slug)}" title="${escapeHtml(fc.name)} (${escapeHtml(fc.code)})" aria-label="${escapeHtml(fc.name)} (Kod ${escapeHtml(fc.code)})" aria-pressed="${idx === 0 ? "true" : "false"}">
       <span class="rx-tile-color" style="background-color:${escapeHtml(fc.hex)}" aria-hidden="true"><span class="rx-tile-pin"></span></span>
       <span class="rx-tile-label">${escapeHtml(fc.name)}</span>
      </button>`)
      .join("\n");
    const colorIndexJson = JSON.stringify(rawColors).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room st-room" data-st-room style="--st-split:44%">
    <div class="rx-room-wall" aria-hidden="true"></div>
    <img src="assets/stella-kitchen-shadow.webp?v=1" alt="" class="rx-room-shadow st-layer" width="1120" height="840" loading="lazy" decoding="async" aria-hidden="true" />
    <img src="assets/stella-kitchen-spec.webp?v=1" alt="" class="rx-room-spec st-layer" width="1120" height="840" loading="lazy" decoding="async" aria-hidden="true" />
    <img src="assets/stella-kitchen-fg.webp?v=2" alt="${escapeHtml(sc.mosaic.darkImageAlt)}" class="rx-room-fg st-layer" width="1120" height="840" loading="lazy" decoding="async" />
    <img src="assets/stella-kitchen-before.webp?v=2" alt="" class="st-before-img st-layer" width="1120" height="840" loading="lazy" decoding="async" aria-hidden="true" />
    <div class="st-split-rail" aria-hidden="true"></div>
    <button type="button" class="st-split-handle" data-st-handle role="slider" aria-label="Önce ve Sonra karşılaştırma sürgüsü" aria-valuemin="0" aria-valuemax="100" aria-valuenow="44">${stHandleIcon}</button>
    <div class="st-split-tags" aria-hidden="true">
     <span class="st-split-tag st-split-tag--before" data-st-tag-before>Önce</span>
     <span class="st-split-tag st-split-tag--after" data-st-tag-after>Sonra</span>
    </div>
    <div class="rx-room-bar">
     <span class="rx-room-badge">STELLA CANLI RENK ÖNİZLEME</span>
     <div class="rx-light-switch" role="group" aria-label="Karşılaştırma görünümü">
      <button type="button" class="rx-light-btn" data-st-view="before" aria-pressed="false"><span>Önce</span></button>
      <button type="button" class="rx-light-btn is-active" data-st-view="split" aria-pressed="true"><span>Karşılaştır</span></button>
      <button type="button" class="rx-light-btn" data-st-view="after" aria-pressed="false"><span>Sonra</span></button>
     </div>
    </div>
   </div>

   <div class="rx-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-st-name>${escapeHtml(initColor.name)}</h2>
      <p class="rx-active-mood" data-st-mood>${escapeHtml(initColor.mood || "")}</p>
     </div>
     <span class="rx-lrv-pill" data-st-code title="Resmi Bianca Stella renk kodu">${escapeHtml(initCodeLabel)}</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="Bianca Stella kartela grubu">
       <button type="button" class="rx-tab-btn is-active" role="tab" aria-selected="true" data-st-tab="featured">Öne Çıkan</button>
       <button type="button" class="rx-tab-btn" role="tab" aria-selected="false" data-st-tab="duz">Düz</button>
       <button type="button" class="rx-tab-btn" role="tab" aria-selected="false" data-st-tab="ahsap">Ahşap</button>
       <button type="button" class="rx-tab-btn" role="tab" aria-selected="false" data-st-tab="metalik">Metalik</button>
      </div>
      <button type="button" class="rx-search-toggle" data-st-search-toggle aria-expanded="false" aria-controls="stSearchDrawer" aria-label="Bianca Stella kartelasında ara" title="39 tonda ara">${stSearchIcon}</button>
     </div>

     <div class="rx-search-drawer" id="stSearchDrawer" data-st-search-drawer>
      <input type="search" class="rx-search-input" data-st-search placeholder="39 tonda ara (örn: Antik Beyaz, 1072, Verde, Ceviz)" aria-label="Bianca Stella renk kartelasında ara" autocomplete="off" spellcheck="false" />
      <button type="button" class="rx-search-clear" data-st-clear aria-label="Aramayı temizle">&times;</button>
     </div>

     <div class="rx-strip-viewport" data-st-viewport>
      <button type="button" class="rx-nav-btn rx-nav-prev" data-st-prev aria-label="Önceki renkler">${stPrevIcon}</button>
      <div class="rx-wall is-featured" data-st-wall role="group" aria-label="Bianca Stella renk şeridi">
${initTilesHtml}
      </div>
      <button type="button" class="rx-nav-btn rx-nav-next" data-st-next aria-label="Sonraki renkler">${stNextIcon}</button>
     </div>

     <p class="rx-empty" data-st-empty>Eşleşen renk bulunamadı. Balçova ve Urla mağazalarımızda Colorate Mix ile 2.000+ ton hazırlanabilir.</p>
    </div>

    <div class="rx-shortlist" data-st-shortlist aria-label="Kaydedilen Bianca Stella renkleri"></div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <button type="button" class="rx-pin-btn" data-st-pin aria-pressed="false">+ Rengi Kaydet</button>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-st-wa target="_blank" rel="noopener">${waIcon}<span data-st-wa-label>${escapeHtml(initColor.name)} (${escapeHtml(initColor.code)}) için dönüşüm seti sor &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">Ekran tonları referanstır. Fiziksel Bianca Stella renk kartelasını Balçova ve Urla mağazalarımızda inceleyebilirsiniz.</p>
    </div>
   </div>
   <script type="application/json" id="stColorIndex">${colorIndexJson}</script>`;
  } else if (mosaicPhysics === "kalekim") {
    const rawGrouts = sc.mosaic.colorDataFile
      ? JSON.parse(fs.readFileSync(path.join(ROOT_DIR, sc.mosaic.colorDataFile.replace(/^\/+/, "")), "utf8"))
      : [];
    const initGrout = rawGrouts.find((c) => c.slug === "antrasit") || rawGrouts[0] || { slug: "antrasit", code: "1120", name: "Antrasit", hex: "#45494D", defaultTile: "light", mood: "Mimari koyu antrasit" };
    const kkPrevIcon = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>`;
    const kkNextIcon = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`;
    const kkScenarios = [
      {
        id: "teras",
        tabLabel: "Teras & Isıtma",
        badge: "1054 TECHNOFLEX / C2TE S1",
        product: "1054 Technoflex (C2TE S1)",
        shortProduct: "1054 Technoflex",
        groutProduct: "2300 Fugaflex",
        note: "Açık teras, balkon, alttan ısıtma ve büyük ebat porselenler için esnek S1 yapıştırıcı",
        adhRate: 4.5,
        groutRate: 0.5,
        guideHash: "teras-balkon"
      },
      {
        id: "ic-mekan",
        tabLabel: "İç Seramik",
        badge: "1051 KALEKİM / C1TE",
        product: "1051 Kalekim (C1TE)",
        shortProduct: "1051 Kalekim",
        groutProduct: "2200 Ultrafuga",
        note: "İç mekan duvar ve standart zemin seramikleri için kayma yapmayan C1TE yapıştırıcı",
        adhRate: 4.0,
        groutRate: 0.45,
        guideHash: "banyo-seramik"
      },
      {
        id: "granit",
        tabLabel: "Büyük Ebat",
        badge: "1055 GRANİTECH / C2TE",
        product: "1055 Granitech (C2TE)",
        shortProduct: "1055 Granitech",
        groutProduct: "2300 Fugaflex",
        note: "Su emmesi düşük iç mekan granit ve 60x120 / 120x120 porselen karolar için C2TE harç",
        adhRate: 4.5,
        groutRate: 0.35,
        guideHash: "buyuk-ebat-granit"
      },
      {
        id: "havuz",
        tabLabel: "Havuz & Islak",
        badge: "3024 PLUS + 1054 / S1",
        product: "3024 İzolatex Plus + 1054 S1",
        shortProduct: "3024 Plus + 1054 S1",
        groutProduct: "2300 Fugaflex",
        note: "Yüzme havuzu ve yoğun ıslak hacimler için tam esnek su yalıtımı ve S1 yapıştırıcı",
        adhRate: 4.5,
        groutRate: 0.6,
        guideHash: "havuz-su-deposu"
      }
    ];
    const initScen = kkScenarios[0];
    const initArea = 50;
    const initBags = Math.ceil((initArea * initScen.adhRate) / 25);
    const initGroutKg = Math.ceil(initArea * initScen.groutRate);
    const initWaMsg = `Merhaba, ${initArea} m² ${initScen.tabLabel} uygulaması için ${initScen.shortProduct} (tahmini ${initBags} torba 25 kg) ve ${initScen.groutProduct} ${initGrout.name} (tahmini ${initGroutKg} kg) için Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const initGuideHref = `${catalog.guidePage || "/uygulama/kalekim"}#${initScen.guideHash}`;
    const kkTabsHtml = kkScenarios
      .map((s, idx) => `        <button type="button" class="rx-tab-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-kk-scen="${escapeHtml(s.id)}">${escapeHtml(s.tabLabel)}</button>`)
      .join("\n");
    const kkSwatchesHtml = rawGrouts
      .map((g) => {
        const isAct = g.slug === initGrout.slug;
        return `       <button type="button" class="rx-tile${isAct ? " is-active" : ""}" data-kk-grout="${escapeHtml(g.slug)}" title="${escapeHtml(g.name)} (${escapeHtml(g.code)})" aria-label="${escapeHtml(g.name)} derz rengi" aria-pressed="${isAct ? "true" : "false"}">
        <span class="rx-tile-color" style="background-color:${escapeHtml(g.hex)}" aria-hidden="true"></span>
        <span class="rx-tile-label">${escapeHtml(g.name)}</span>
       </button>`;
      })
      .join("\n");
    const kkDataJson = JSON.stringify({ scenarios: kkScenarios, grouts: rawGrouts }).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room kk-room" data-kk-room>
    <div class="rx-room-wall" aria-hidden="true"></div>
    <img src="assets/kalekim-tile-grout-shadow.webp?v=1" alt="" class="rx-room-shadow kk-layer" width="1120" height="840" loading="lazy" decoding="async" aria-hidden="true" />
    <img src="assets/kalekim-tile-light-fg.webp?v=2" alt="${escapeHtml(sc.mosaic.darkImageAlt)}" class="rx-room-fg kk-layer kk-fg kk-fg--light is-visible" data-kk-fg="light" width="1120" height="840" loading="lazy" decoding="async" />
    <img src="assets/kalekim-tile-dark-fg.webp?v=2" alt="" class="rx-room-fg kk-layer kk-fg kk-fg--dark" data-kk-fg="dark" width="1120" height="840" loading="lazy" decoding="async" aria-hidden="true" />
    <div class="rx-room-bar">
     <span class="rx-room-badge" data-kk-badge>${escapeHtml(initScen.badge)}</span>
     <div class="rx-light-switch" role="group" aria-label="Karo zemini seçimi">
      <button type="button" class="rx-light-btn is-active" data-kk-tile="light" aria-pressed="true"><span>Açık Taş</span></button>
      <button type="button" class="rx-light-btn" data-kk-tile="dark" aria-pressed="false"><span>Koyu Bazalt</span></button>
     </div>
    </div>
   </div>

   <div class="rx-deck kk-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-kk-name>${escapeHtml(initScen.product)}</h2>
      <p class="rx-active-mood" data-kk-note>${escapeHtml(initScen.note)}</p>
     </div>
     <span class="rx-lrv-pill" data-kk-bag-pill title="Tahmini 25 kg yapıştırıcı torba adedi">${initBags} TORBA (25 KG)</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="Kalekim yüzey ve yapıştırıcı sınıfı">
${kkTabsHtml}
      </div>
     </div>

     <div class="rx-strip-viewport" data-kk-viewport>
      <button type="button" class="rx-nav-btn rx-nav-prev" data-kk-prev aria-label="Önceki derz renkleri">${kkPrevIcon}</button>
      <div class="rx-wall is-featured" data-kk-wall role="group" aria-label="Kalekim canlı derz renk şeridi">
${kkSwatchesHtml}
      </div>
      <button type="button" class="rx-nav-btn rx-nav-next" data-kk-next aria-label="Sonraki derz renkleri">${kkNextIcon}</button>
     </div>

     <div class="kk-area-bar">
      <div class="kk-area-presets" role="group" aria-label="Tahmini uygulama alanı">
       <span class="kk-area-label">Alan</span>
       <button type="button" class="kk-area-btn" data-kk-area="20" aria-pressed="false">20 m²</button>
       <button type="button" class="kk-area-btn is-active" data-kk-area="50" aria-pressed="true">50 m²</button>
       <button type="button" class="kk-area-btn" data-kk-area="100" aria-pressed="false">100 m²</button>
      </div>
      <div class="kk-area-summary" data-kk-summary>
       <span><strong>${initBags}</strong> torba 25 kg</span>
       <span class="kk-summary-sep" aria-hidden="true">/</span>
       <span><strong>${initGroutKg} kg</strong> ${escapeHtml(initScen.groutProduct)} (${escapeHtml(initGrout.name)})</span>
      </div>
     </div>
    </div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <a href="${escapeHtml(initGuideHref)}" class="rx-pin-btn kk-guide-btn" data-kk-guide-link>m² Reçetesini Aç &rarr;</a>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-kk-wa target="_blank" rel="noopener">${waIcon}<span data-kk-wa-label>${escapeHtml(initScen.shortProduct)} + ${escapeHtml(initGrout.name)} (${initBags} torba) stok sor &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">Ekran derz tonları referanstır. 32 renkli fiziksel Kalekim Fugaflex kartelasını Balçova ve Urla mağazalarımızda inceleyebilirsiniz.</p>
    </div>
   </div>
   <script type="application/json" id="kkStudioData">${kkDataJson}</script>`;
  } else if (mosaicPhysics === "cimentas") {
    const cmScenarios = [
      {
        id: "betonarme",
        tabLabel: "Betonarme",
        badge: "CEM I 42,5 R / TS EN 197-1",
        product: "Çimentaş CEM I 42,5 R",
        shortProduct: "CEM I 42,5 R",
        note: "Kolon, kiriş, tabliye ve taşıyıcı yapı betonları için yüksek erken dayanım",
        dosage: 350,
        thickCm: 10,
        specLine: "2 gün >= 20 MPa / 28 gün 42,5 - 62,5 MPa / priz >= 60 dk",
        scene: "assets/dk-cimentas-sys-betonarme.webp",
        sceneAlt: "Brüt betonarme kolon ve teras tabliyesi uygulaması",
        guideHash: "betonarme-yapi"
      },
      {
        id: "sap",
        tabLabel: "Şap & Saha",
        badge: "CEM II/B-M 42,5 R / TS EN 197-1",
        product: "Çimentaş CEM II/B-M (L-W) 42,5 R",
        shortProduct: "CEM II/B-M 42,5 R",
        note: "Konut şapı, teras eğim şapı ve saha betonları için yüksek işlenebilirlik",
        dosage: 300,
        thickCm: 5,
        specLine: "2 gün >= 20 MPa / 28 gün 42,5 - 62,5 MPa / düşük rötre",
        scene: "assets/dk-cimentas-sys-sap.webp",
        sceneAlt: "Düzgün perdahlanmış zemin şapı ve saha betonu uygulaması",
        guideHash: "sap-saha-betonu"
      },
      {
        id: "siva",
        tabLabel: "Sıva & Duvar",
        badge: "CEM II/B-M 32,5 N / TS EN 197-1",
        product: "Çimentaş CEM II/B-M (P-L) 32,5 N",
        shortProduct: "CEM II/B-M 32,5 N",
        note: "Tuğla, bims duvar örgüsü ve kaba sıva harçları için çatlamayan uzun priz",
        dosage: 250,
        thickCm: 2,
        specLine: "7 gün >= 16 MPa / 28 gün 32,5 - 52,5 MPa / priz >= 75 dk",
        scene: "assets/dk-cimentas-sys-siva.webp",
        sceneAlt: "Kaba duvar sıvası ve taş tuğla duvar örgüsü uygulaması",
        guideHash: "siva-duvar-harci"
      },
      {
        id: "sahil",
        tabLabel: "Sahil & Temel",
        badge: "CEM IV/B 32,5 R-SR / SÜLFAT SR",
        product: "Çimentaş CEM IV/B (P) 32,5 R-SR",
        shortProduct: "CEM IV/B 32,5 R-SR",
        note: "Deniz suyu, kıyı temeli, bodrum perde ve sülfatlı zeminler için puzolanik koruma",
        dosage: 350,
        thickCm: 10,
        specLine: "2 gün >= 10 MPa / 28 gün 32,5 - 52,5 MPa / sülfat dirençli SR",
        scene: "assets/dk-cimentas-sys-sahil.webp",
        sceneAlt: "Kıyı şeridinde deniz suyuna dayanıklı temel ve istinat betonu",
        guideHash: "sahil-temel-sr"
      }
    ];
    const initCm = cmScenarios[0];
    const initVol = 3;
    const initBagKg = 50;
    const initTotalKg = initVol * initCm.dosage;
    const initBags = Math.ceil(initTotalKg / initBagKg);
    const initAreaEq = Math.round((initVol * 100) / initCm.thickCm);
    const initTotalKgStr = initTotalKg.toLocaleString("tr-TR");
    const initWaMsg = `Merhaba, ${initVol} m³ ${initCm.tabLabel} işi için ${initCm.shortProduct} (tahmini ${initBags} adet ${initBagKg} kg kraft torba, ${initTotalKgStr} kg) Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const initGuideHref = `${catalog.guidePage || "/uygulama/cimentas"}#${initCm.guideHash}`;
    const cmScenesHtml = cmScenarios
      .map((s, idx) => `    <img src="${escapeHtml(s.scene)}?v=1" alt="${idx === 0 ? escapeHtml(s.sceneAlt) : ""}" class="cm-scene${idx === 0 ? " is-visible" : ""}" data-cm-scene="${escapeHtml(s.id)}" width="1120" height="840" loading="lazy" decoding="async"${idx === 0 ? "" : ' aria-hidden="true"'} />`)
      .join("\n");
    const cmTabsHtml = cmScenarios
      .map((s, idx) => `        <button type="button" class="rx-tab-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-cm-scen="${escapeHtml(s.id)}">${escapeHtml(s.tabLabel)}</button>`)
      .join("\n");
    const cmDataJson = JSON.stringify({ scenarios: cmScenarios }).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room cm-room" data-cm-room>
${cmScenesHtml}
    <div class="rx-room-bar">
     <span class="rx-room-badge" data-cm-badge>${escapeHtml(initCm.badge)}</span>
     <div class="rx-light-switch" role="group" aria-label="Kraft torba ağırlığı seçimi">
      <button type="button" class="rx-light-btn is-active" data-cm-weight="50" aria-pressed="true"><span>50 kg Torba</span></button>
      <button type="button" class="rx-light-btn" data-cm-weight="25" aria-pressed="false"><span>25 kg Torba</span></button>
     </div>
    </div>
   </div>

   <div class="rx-deck cm-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-cm-name>${escapeHtml(initCm.product)}</h2>
      <p class="rx-active-mood" data-cm-note>${escapeHtml(initCm.note)}</p>
     </div>
     <span class="rx-lrv-pill" data-cm-bag-pill title="Tahmini kraft torba adedi">${initBags} TORBA (${initBagKg} KG)</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="Çimentaş uygulama senaryosu">
${cmTabsHtml}
      </div>
     </div>

     <div class="cm-spec-strip" data-cm-spec>
      <span class="cm-spec-tag">Referans Dozaj: <strong>${initCm.dosage} kg/m³</strong></span>
      <span class="kk-summary-sep" aria-hidden="true">/</span>
      <span class="cm-spec-val">${escapeHtml(initCm.specLine)}</span>
     </div>

     <div class="kk-area-bar cm-vol-bar">
      <div class="kk-area-presets" role="group" aria-label="Tahmini harç veya beton hacmi">
       <span class="kk-area-label">Hacim</span>
       <button type="button" class="kk-area-btn" data-cm-vol="1" aria-pressed="false">1 m³</button>
       <button type="button" class="kk-area-btn is-active" data-cm-vol="3" aria-pressed="true">3 m³</button>
       <button type="button" class="kk-area-btn" data-cm-vol="5" aria-pressed="false">5 m³</button>
       <button type="button" class="kk-area-btn" data-cm-vol="10" aria-pressed="false">10 m³</button>
      </div>
      <div class="kk-area-summary" data-cm-summary>
       <span><strong>${initBags}</strong> adet ${initBagKg} kg torba</span>
       <span class="kk-summary-sep" aria-hidden="true">/</span>
       <span><strong>${initTotalKgStr} kg</strong></span>
       <span class="kk-summary-sep" aria-hidden="true">/</span>
       <span>~${initAreaEq} m² (${initCm.thickCm} cm)</span>
      </div>
     </div>
    </div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <a href="${escapeHtml(initGuideHref)}" class="rx-pin-btn kk-guide-btn" data-cm-guide-link>Dozaj Rehberini Aç &rarr;</a>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-cm-wa target="_blank" rel="noopener">${waIcon}<span data-cm-wa-label>${escapeHtml(initCm.shortProduct)} (${initBags} adet ${initBagKg} kg) stok sor &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">Taşıyıcı betonarme dökümlerinde statik proje reçetesi esastır. Balçova ve Urla depolarımızdan 50 kg ve 25 kg kraft torba perakende veya paletli teslimat yapılır.</p>
    </div>
   </div>
   <script type="application/json" id="cmStudioData">${cmDataJson}</script>`;
  } else if (mosaicPhysics === "weber") {
    const wbScenarios = [
      {
        id: "porselen",
        tabLabel: "Büyük Porselen",
        badge: "WEBERKOL FLEX KONFOR / C2TE S1",
        product: "Weberkol Flex Konfor + Weberjoint Flex",
        shortProduct: "Flex Konfor + Weberjoint Flex",
        note: "60x120 ve 120x120 cm porselen, granit ve alttan ısıtmalı salon zeminleri için tozsuz S1 sistemi",
        primaryName: "Weberkol Flex Konfor",
        primaryRate: 5.0,
        primaryUnitKg: 25,
        primaryUnitLabel: "torba (25 kg)",
        secondaryName: "Weberjoint Flex",
        secondaryRate: 0.5,
        secondaryUnitLabel: "kg",
        specLine: "EN 12004 C2TE S1 (tozsuz) / 4 - 6 kg/m² / EN 13888 CG2WA derz",
        scene: "assets/dk-weber-sys-porselen.jpg",
        sceneAlt: "Büyük ebat honlu porselen zemin karoları ve hassas derz uygulaması",
        guideHash: "buyuk-ebat-porselen"
      },
      {
        id: "havuz",
        tabLabel: "Havuz & Islak",
        badge: "WEBERDRY SS-10 / CMO2P 30 KG SET",
        product: "Weberdry SS-10 + Weberkol Flex Pool",
        shortProduct: "SS-10 + Flex Pool",
        note: "Yüzme havuzu, su deposu ve teras seramik altı için içme suyu belgeli 30 kg set tam elastik yalıtım",
        primaryName: "Weberdry SS-10",
        primaryRate: 3.5,
        primaryUnitKg: 30,
        primaryUnitLabel: "set (30 kg)",
        secondaryName: "Weberkol Flex Pool",
        secondaryRate: 5.0,
        secondaryUnitLabel: "kg",
        specLine: "EN 14891 CMO2P (20+10 kg set) / 3,0 - 3,8 kg/m² / + Flex Pool",
        scene: "assets/dk-weber-sys-havuz.jpg",
        sceneAlt: "Weberdry SS-10 ve weberkol flex pool uygulanmış yüzme havuzu",
        guideHash: "havuz-su-deposu"
      },
      {
        id: "teras",
        tabLabel: "Açık Teras",
        badge: "WEBERDRY PUR SEAL / UV POLİÜRETAN",
        product: "Weber.prim EP 2K + Weberdry PUR Seal",
        shortProduct: "EP 2K + PUR Seal",
        note: "Üzeri açık kalacak teras ve çatılarda güneş, yağmur ve yaya trafiğine dayanıklı eksiz likit membran",
        primaryName: "Weberdry PUR Seal",
        primaryRate: 1.8,
        primaryUnitKg: 25,
        primaryUnitLabel: "kova (25 kg)",
        secondaryName: "Weber.prim EP 2K",
        secondaryRate: 0.3,
        secondaryUnitLabel: "kg",
        specLine: "1K UV dayanımlı poliüretan / 2 kat 1,5 - 2,0 kg/m² / + Pah Bandı",
        scene: "assets/dk-weber-sys-teras.jpg",
        sceneAlt: "UV dayanımlı poliüretan membran kaplı açık teras",
        guideHash: "acik-teras-yalitimi"
      },
      {
        id: "temel",
        tabLabel: "Temel & Perde",
        badge: "WEBERDRY 706 PLUS / 32 KG SET",
        product: "Weberep MA 200 + Weberdry 706 Plus",
        shortProduct: "MA 200 + 706 Plus",
        note: "Toprak altı temel ve bodrum perdelerinde R3 köşe pahı ve 2K kalın bitüm-kauçuk basınçlı su koruması",
        primaryName: "Weberdry 706 Plus",
        primaryRate: 4.5,
        primaryUnitKg: 32,
        primaryUnitLabel: "set (32 kg)",
        secondaryName: "Weberep MA 200",
        secondaryRate: 2.0,
        secondaryUnitLabel: "kg",
        specLine: "EN 15814 2K bitüm-kauçuk (24+8 kg set) / 4,0 - 5,5 kg/m² / R3 pah",
        scene: "assets/dk-weber-sys-temel.jpg",
        sceneAlt: "Temel ve istinat perdesinde kalın bitüm-kauçuk su yalıtımı uygulaması",
        guideHash: "temel-perde-bitum"
      },
      {
        id: "zemin",
        tabLabel: "Zemin Şapı",
        badge: "WEBERFLOOR FLEX / CT-C30-F7",
        product: "Weberprim TG 5 + Weberfloor Flex",
        shortProduct: "TG 5 + Weberfloor Flex",
        note: "Yerden ısıtma boru üzeri ve 3 - 30 mm kot farkları için fiber takviyeli kendiliğinden yayılan şap",
        primaryName: "Weberfloor Flex",
        primaryRate: 8.5,
        primaryUnitKg: 25,
        primaryUnitLabel: "torba (25 kg)",
        secondaryName: "Weberprim TG 5",
        secondaryRate: 0.12,
        secondaryUnitLabel: "kg",
        specLine: "EN 13813 CT-C30-F7 (5 mm baz: 8,5 kg/m²) / 1,7 kg/m²/mm / + TG 5",
        scene: "assets/dk-weber-sys-zemin.jpg",
        sceneAlt: "Pürüzsüz kendiliğinden yayılan mineral tesviye şapı uygulanmış zemin",
        guideHash: "beton-tamir-tesviye"
      }
    ];
    const initWb = wbScenarios[0];
    const initArea = 50;
    const initUnits = Math.ceil((initArea * initWb.primaryRate) / initWb.primaryUnitKg);
    const initSecKg = Math.ceil(initArea * initWb.secondaryRate);
    const initWaMsg = `Merhaba, ${initArea} m² ${initWb.tabLabel} uygulaması için ${initWb.primaryName} (tahmini ${initUnits} ${initWb.primaryUnitLabel}) ve ${initWb.secondaryName} (tahmini ${initSecKg} ${initWb.secondaryUnitLabel}) Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const initGuideHref = `${catalog.guidePage || "/uygulama/weber"}#${initWb.guideHash}`;
    const wbScenesHtml = wbScenarios
      .map((s, idx) => `    <img src="${escapeHtml(s.scene)}?v=1" alt="${idx === 0 ? escapeHtml(s.sceneAlt) : ""}" class="cm-scene${idx === 0 ? " is-visible" : ""}" data-wb-scene="${escapeHtml(s.id)}" width="1200" height="900" loading="lazy" decoding="async"${idx === 0 ? "" : ' aria-hidden="true"'} />`)
      .join("\n");
    const wbTabsHtml = wbScenarios
      .map((s, idx) => `        <button type="button" class="rx-tab-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-wb-scen="${escapeHtml(s.id)}">${escapeHtml(s.tabLabel)}</button>`)
      .join("\n");
    const wbDataJson = JSON.stringify({ scenarios: wbScenarios }).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room cm-room" data-wb-room>
${wbScenesHtml}
    <div class="rx-room-bar">
     <span class="rx-room-badge" data-wb-badge>${escapeHtml(initWb.badge)}</span>
    </div>
   </div>

   <div class="rx-deck cm-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-wb-name>${escapeHtml(initWb.product)}</h2>
      <p class="rx-active-mood" data-wb-note>${escapeHtml(initWb.note)}</p>
     </div>
     <span class="rx-lrv-pill" data-wb-unit-pill title="Tahmini ana ürün ambalaj adedi">${initUnits} ${escapeHtml(initWb.primaryUnitLabel.toUpperCase())}</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="Saint-Gobain Weber uygulama senaryosu">
${wbTabsHtml}
      </div>
     </div>

     <div class="cm-spec-strip wb-spec-strip" data-wb-spec>
      <span class="cm-spec-tag">Sistem TDS:</span>
      <span class="cm-spec-val">${escapeHtml(initWb.specLine)}</span>
     </div>

     <div class="kk-area-bar wb-area-bar">
      <div class="kk-area-presets" role="group" aria-label="Tahmini uygulama alanı">
       <span class="kk-area-label">Alan</span>
       <button type="button" class="kk-area-btn" data-wb-area="20" aria-pressed="false">20 m²</button>
       <button type="button" class="kk-area-btn is-active" data-wb-area="50" aria-pressed="true">50 m²</button>
       <button type="button" class="kk-area-btn" data-wb-area="100" aria-pressed="false">100 m²</button>
      </div>
      <div class="kk-area-summary" data-wb-summary>
       <span><strong>${initUnits}</strong> ${escapeHtml(initWb.primaryUnitLabel)} ${escapeHtml(initWb.primaryName)}</span>
       <span class="kk-summary-sep" aria-hidden="true">/</span>
       <span><strong>${initSecKg} ${escapeHtml(initWb.secondaryUnitLabel)}</strong> ${escapeHtml(initWb.secondaryName)}</span>
      </div>
     </div>
    </div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <a href="${escapeHtml(initGuideHref)}" class="rx-pin-btn kk-guide-btn" data-wb-guide-link>m² Reçetesini Aç &rarr;</a>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-wb-wa target="_blank" rel="noopener">${waIcon}<span data-wb-wa-label>${escapeHtml(initWb.shortProduct)} (${initUnits} ${escapeHtml(initWb.primaryUnitLabel.split(" ")[0])}) stok sor &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">Sarfiyat değerleri resmi Saint-Gobain Weber TDS ortalamalarıdır. 30 Weber ürününün tamamı Balçova ve Urla depolarımızda stokludur.</p>
    </div>
   </div>
   <script type="application/json" id="wbStudioData">${wbDataJson}</script>`;
  } else if (mosaicPhysics === "marshall") {
    const mrScenarios = [
      {
        id: "silinebilir",
        tabLabel: "Silinebilir Salon",
        badge: "SİL-PAK PLUS / 2 KAT",
        product: "Saten Alçı Astarı + SİL-PAK Plus",
        shortProduct: "SİL-PAK Plus",
        note: "Çocuk odası, koridor ve mutfaklarda su ve yağ bazlı lekeleri iten, çizilmeye dirençli mat iç cephe sistemi",
        primaryName: "SİL-PAK Plus",
        primaryRate: 0.21,
        primaryUnitQty: 15,
        primaryUnitLabel: "kova (15 L)",
        secondaryName: "Saten Alçı Astarı",
        secondaryRate: 0.05,
        secondaryUnitLabel: "L",
        specLine: "2 kat ~0,21 L/m² (15 L kova ~70 m²) / + Saten Alçı Astarı (20-25 m²/L)",
        scene: "assets/dk-marshall-sys-silinebilir.jpg",
        sceneAlt: "Gün ışığı alan ipeksi mat beyaz boyalı salon duvarları",
        guideHash: "silinebilir-ic-cephe"
      },
      {
        id: "renkgecis",
        tabLabel: "Renk Dönüşüm",
        badge: "GEÇİŞ ASTARI + LUKSİMA",
        product: "Geçiş Astarı + Luksima Özel Mat",
        shortProduct: "Geçiş Astarı + Luksima",
        note: "Koyu duvardan açığa veya eski yağlı boyadan su bazlı kadifemsi özel mat dokuya geçiş reçetesi",
        primaryName: "Luksima Özel Mat",
        primaryRate: 0.19,
        primaryUnitQty: 15,
        primaryUnitLabel: "kova (15 L)",
        secondaryName: "Geçiş Astarı",
        secondaryRate: 0.08,
        secondaryUnitLabel: "L",
        specLine: "2 kat ~0,19 L/m² (15 L kova ~80 m²) / Tek kat Geçiş Astarı (24 saat)",
        scene: "assets/dk-marshall-sys-renk-gecis.jpg",
        sceneAlt: "Lacivert ve sıcak taş beyazı özel mat iç mekan duvar köşesi",
        guideHash: "renk-donusum-gecis"
      },
      {
        id: "akrikor",
        tabLabel: "Sahil Dış Cephe",
        badge: "AKRİKOR %100 SAF AKRİLİK",
        product: "Anti Alkali Astar + Akrikor Saf Akrilik",
        shortProduct: "Akrikor Saf Akrilik",
        note: "Urla ve Çeşme cephelerinde deniz tuzuna ve UV ışınlarına dirençli %100 saf akrilik dış cephe boyası",
        primaryName: "Akrikor Saf Akrilik",
        primaryRate: 0.16,
        primaryUnitQty: 15,
        primaryUnitLabel: "kova (15 L)",
        secondaryName: "Anti Alkali Astar",
        secondaryRate: 0.08,
        secondaryUnitLabel: "L",
        specLine: "2 kat ~0,16 L/m² (15 L kova ~90 m²) / + Akrikor Anti Alkali+Örtücü Astar",
        scene: "assets/dk-marshall-sys-akrikor.jpg",
        sceneAlt: "Çeşme'de güneş ve deniz nemine dayanıklı mat beyaz boyalı dış cephe",
        guideHash: "sahil-dis-cephe-akrikor"
      },
      {
        id: "sukalkani",
        tabLabel: "Cephe Su Kalkanı",
        badge: "ELASTİK SU YALITIMI / 20 KG",
        product: "Akrikor Silikonlu Astar + Su Kalkanı",
        shortProduct: "Akrikor Su Kalkanı",
        note: "Lodos yağmuru alan güney-batı cephelerde kılcal sıva çatlaklarını kapatıp su geçişini kesen elastik sistem",
        primaryName: "Akrikor Su Kalkanı",
        primaryRate: 0.9,
        primaryUnitQty: 20,
        primaryUnitLabel: "kova (20 kg)",
        secondaryName: "Akrikor Silikonlu Astar",
        secondaryRate: 0.08,
        secondaryUnitLabel: "L",
        specLine: "2-3 kat ~0,9 kg/m² (20 kg kova ~22 m²) / Katlar arası 24 saat kuruma",
        scene: "assets/dk-marshall-sys-su-kalkani.jpg",
        sceneAlt: "Yağmur sonrası su itici elastik kaplamalı beyaz İzmir sahil konutu",
        guideHash: "cephe-su-kalkani"
      },
      {
        id: "metal",
        tabLabel: "Metal & Ahşap",
        badge: "HAMMERİTE / DİREKT PAS ÜSTÜNE",
        product: "Hammerite Düz Metal / Cuprinol Ultra",
        shortProduct: "Hammerite Metal",
        note: "Paslı demir kapı ve ferforjelere ayrı antipas çekmeden direkt 2 kat uygulanan korozyon dirençli metal boyası",
        primaryName: "Hammerite Düz Metal",
        primaryRate: 0.2,
        primaryUnitQty: 2.5,
        primaryUnitLabel: "kutu (2,5 L)",
        secondaryName: "Cuprinol Ultra (Ahşap)",
        secondaryRate: 0.16,
        secondaryUnitLabel: "L",
        specLine: "Direct to Rust 2 kat ~5 m²/L (0,20 L/m²) / 250 ml, 750 ml, 2,5 L",
        scene: "assets/dk-marshall-sys-hammerite.jpg",
        sceneAlt: "Urla villasında antrasit pürüzsüz metal boyalı giriş kapısı ve bahçe korkuluğu",
        guideHash: "pas-ustu-hammerite"
      }
    ];
    const initMr = mrScenarios[0];
    const initArea = 60;
    const initUnits = Math.ceil((initArea * initMr.primaryRate) / initMr.primaryUnitQty);
    const initSecQty = Math.max(1, Math.ceil(initArea * initMr.secondaryRate));
    const initWaMsg = `Merhaba, ${initArea} m² ${initMr.tabLabel} uygulaması için ${initMr.primaryName} (tahmini ${initUnits} ${initMr.primaryUnitLabel}) ve ${initMr.secondaryName} (tahmini ${initSecQty} ${initMr.secondaryUnitLabel}) Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const initGuideHref = `${catalog.guidePage || "/uygulama/marshall"}#${initMr.guideHash}`;
    const mrScenesHtml = mrScenarios
      .map((s, idx) => `    <img src="${escapeHtml(s.scene)}?v=1" alt="${idx === 0 ? escapeHtml(s.sceneAlt) : ""}" class="cm-scene${idx === 0 ? " is-visible" : ""}" data-mr-scene="${escapeHtml(s.id)}" width="1200" height="900" loading="lazy" decoding="async"${idx === 0 ? "" : ' aria-hidden="true"'} />`)
      .join("\n");
    const mrTabsHtml = mrScenarios
      .map((s, idx) => `        <button type="button" class="rx-tab-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-mr-scen="${escapeHtml(s.id)}">${escapeHtml(s.tabLabel)}</button>`)
      .join("\n");
    const mrDataJson = JSON.stringify({ scenarios: mrScenarios }).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room cm-room" data-mr-room>
${mrScenesHtml}
    <div class="rx-room-bar">
     <span class="rx-room-badge" data-mr-badge>${escapeHtml(initMr.badge)}</span>
    </div>
   </div>

   <div class="rx-deck cm-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-mr-name>${escapeHtml(initMr.product)}</h2>
      <p class="rx-active-mood" data-mr-note>${escapeHtml(initMr.note)}</p>
     </div>
     <span class="rx-lrv-pill" data-mr-unit-pill title="Tahmini ana ürün ambalaj adedi">${initUnits} ${escapeHtml(initMr.primaryUnitLabel.toUpperCase())}</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="Marshall boya uygulama senaryosu">
${mrTabsHtml}
      </div>
     </div>

     <div class="cm-spec-strip wb-spec-strip" data-mr-spec>
      <span class="cm-spec-tag">Sistem Verisi:</span>
      <span class="cm-spec-val">${escapeHtml(initMr.specLine)}</span>
     </div>

     <div class="kk-area-bar wb-area-bar">
      <div class="kk-area-presets" role="group" aria-label="Tahmini uygulama alanı">
       <span class="kk-area-label">Alan</span>
       <button type="button" class="kk-area-btn" data-mr-area="25" aria-pressed="false">25 m²</button>
       <button type="button" class="kk-area-btn is-active" data-mr-area="60" aria-pressed="true">60 m²</button>
       <button type="button" class="kk-area-btn" data-mr-area="120" aria-pressed="false">120 m²</button>
      </div>
      <div class="kk-area-summary" data-mr-summary>
       <span><strong>${initUnits}</strong> ${escapeHtml(initMr.primaryUnitLabel)} ${escapeHtml(initMr.primaryName)}</span>
       <span class="kk-summary-sep" aria-hidden="true">/</span>
       <span><strong>${initSecQty} ${escapeHtml(initMr.secondaryUnitLabel)}</strong> ${escapeHtml(initMr.secondaryName)}</span>
      </div>
     </div>
    </div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <a href="${escapeHtml(initGuideHref)}" class="rx-pin-btn kk-guide-btn" data-mr-guide-link>m² Reçetesini Aç &rarr;</a>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-mr-wa target="_blank" rel="noopener">${waIcon}<span data-mr-wa-label>${escapeHtml(initMr.shortProduct)} (${initUnits} ${escapeHtml(initMr.primaryUnitLabel.split(" ")[0])}) stok sor &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">Sarfiyat değerleri Marshall teknik veri ortalamalarıdır. 45 Marshall ürününü Balçova ve Urla şubelerimizden tedarik edebilirsiniz.</p>
    </div>
   </div>
   <script type="application/json" id="mrStudioData">${mrDataJson}</script>`;
  } else if (mosaicPhysics === "fawori") {
    const fwScenarios = [
      {
        id: "kozmik",
        tabLabel: "Kozmik İpek",
        badge: "RENK MAKİNESİ / 2 KAT",
        product: "Fawori Pro Astar + Kozmik İpek",
        shortProduct: "Kozmik İpek",
        note: "Fawori renk makinesinde karteladan anında hazırlanan, tam silinebilir ipeksi mat iç cephe sistemi",
        primaryName: "Kozmik İpek",
        primaryRate: 0.14,
        primaryUnitQty: 15,
        primaryUnitLabel: "kova (15 L)",
        secondaryName: "Fawori Pro Astar",
        secondaryRate: 0.11,
        secondaryUnitLabel: "kg",
        specLine: "2 kat ~0,14 L/m² (15 L kova ~105 m²) / + Pro Astar (7,8 - 11 m²/kg)",
        scene: "assets/dk-fawori-sys-ic-cephe.jpg",
        sceneAlt: "Sabah ışığında ipeksi mat sıcak fildişi boyalı çağdaş İzmir salonu",
        guideHash: "kozmik-ipek-ic-cephe"
      },
      {
        id: "fenomen",
        tabLabel: "Fenomen Cephe",
        badge: "%100 SAF AKRİLİK / SAHİL",
        product: "Premium Dış Astar + Fenomen Saf Akrilik",
        shortProduct: "Fenomen Saf Akrilik",
        note: "Urla ve Çeşme dış cephelerinde UV ışınlarına ve deniz nemine direnen saf akrilik dış cephe boyası",
        primaryName: "Fenomen Saf Akrilik",
        primaryRate: 0.21,
        primaryUnitQty: 15,
        primaryUnitLabel: "kova (15 L)",
        secondaryName: "Premium Dış Astar",
        secondaryRate: 0.16,
        secondaryUnitLabel: "kg",
        specLine: "2 kat ~0,21 L/m² (15 L kova ~70 m²) / Renk makinesiyle özel dış tonlar",
        scene: "assets/dk-fawori-sys-dis-cephe.jpg",
        sceneAlt: "Urla'da taş kaide üzerinde mat sıcak beyaz boyalı villa cephesi",
        guideHash: "fenomen-sahil-dis-cephe"
      },
      {
        id: "optimix",
        tabLabel: "Optimix Mantolama",
        badge: "KARBONLU EPS / λ 0,031",
        product: "Optimix Karbonlu EPS + Harç & File Paketi",
        shortProduct: "Optimix Mantolama",
        note: "Karbonlu EPS levha, yapıştırma-sıva harcı, F160 file, dübel ve mineral kaplamadan oluşan 17 kalem sistem",
        primaryName: "Optimix Sıva & Yapıştırma Harcı",
        primaryRate: 8.5,
        primaryUnitQty: 25,
        primaryUnitLabel: "torba (25 kg)",
        secondaryName: "Karbonlu EPS Levha",
        secondaryRate: 2.05,
        secondaryUnitLabel: "levha",
        specLine: "4,25 kg yapıştırma + 4,25 kg sıva (toplam ~8,5 kg/m²) / 2 levha + 6 dübel/m²",
        scene: "assets/dk-fawori-sys-optimix.jpg",
        sceneAlt: "İzmir'de mineral kaplamalı ve keskin köşe profilli mantolamalı modern konut cephesi",
        guideHash: "optimix-karbonlu-mantolama"
      },
      {
        id: "seramik",
        tabLabel: "Seramik Üstü",
        badge: "KIRMADAN DÖNÜŞÜM",
        product: "Fawori Seramik Üstü / Dönüşüm Astarı",
        shortProduct: "Seramik Üstü Astar",
        note: "Mutfak ve banyo fayanslarında kırım yapmadan yüksek aderans sağlayan dönüşüm ve kapı boyası paketi",
        primaryName: "Seramik Üstü Astar",
        primaryRate: 0.08,
        primaryUnitQty: 3.5,
        primaryUnitLabel: "kova (3,5 kg)",
        secondaryName: "Panel Kapı / Son Kat",
        secondaryRate: 0.13,
        secondaryUnitLabel: "L",
        specLine: "Tek kat ~0,08 kg/m² (3,5 kg ~40 m²) / 4 - 6 saat sonra son kata hazır",
        scene: "assets/dk-fawori-sys-donusum.jpg",
        sceneAlt: "Fayans kırılmadan mat sıcak taş beyazına dönüştürülmüş modern İzmir mutfağı",
        guideHash: "seramik-ustu-donusum"
      },
      {
        id: "marin",
        tabLabel: "Marin & Metal",
        badge: "ÜRETAN ALKİD / UV KORUMA",
        product: "Wood Stain + Marin Yat Vernik / Antipas",
        shortProduct: "Marin Yat Vernik",
        note: "Kıyı pergole ve ahşap deckler için yüksek parlaklıklı marin vernik; demir korkuluklar için antipas + sentetik",
        primaryName: "Marin Yat Vernik",
        primaryRate: 0.16,
        primaryUnitQty: 2.5,
        primaryUnitLabel: "teneke (2,5 L)",
        secondaryName: "Wood Stain Alt Kat",
        secondaryRate: 0.18,
        secondaryUnitLabel: "L",
        specLine: "2 kat ~0,16 L/m² (2,5 L ~16 m²) / Sentetik Tiner ile %5 - %10 ilk kat",
        scene: "assets/dk-fawori-sys-marin.jpg",
        sceneAlt: "Çeşme kıyısında marin yat vernikli tik ahşap teras ve siyah metal korkuluk",
        guideHash: "marin-ahsap-sentetik-metal"
      }
    ];
    const initFw = fwScenarios[0];
    const initArea = 60;
    const initUnits = Math.ceil((initArea * initFw.primaryRate) / initFw.primaryUnitQty);
    const initSecQty = Math.max(1, Math.ceil(initArea * initFw.secondaryRate));
    const initWaMsg = `Merhaba, ${initArea} m² ${initFw.tabLabel} uygulaması için ${initFw.primaryName} (tahmini ${initUnits} ${initFw.primaryUnitLabel}) ve ${initFw.secondaryName} (tahmini ${initSecQty} ${initFw.secondaryUnitLabel}) Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const initGuideHref = `${catalog.guidePage || "/uygulama/fawori"}#${initFw.guideHash}`;
    const fwScenesHtml = fwScenarios
      .map((s, idx) => `    <img src="${escapeHtml(s.scene)}?v=1" alt="${idx === 0 ? escapeHtml(s.sceneAlt) : ""}" class="cm-scene${idx === 0 ? " is-visible" : ""}" data-fw-scene="${escapeHtml(s.id)}" width="1200" height="900" loading="lazy" decoding="async"${idx === 0 ? "" : ' aria-hidden="true"'} />`)
      .join("\n");
    const fwTabsHtml = fwScenarios
      .map((s, idx) => `        <button type="button" class="rx-tab-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-fw-scen="${escapeHtml(s.id)}">${escapeHtml(s.tabLabel)}</button>`)
      .join("\n");
    const fwDataJson = JSON.stringify({ scenarios: fwScenarios }).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room cm-room" data-fw-room>
${fwScenesHtml}
    <div class="rx-room-bar">
     <span class="rx-room-badge" data-fw-badge>${escapeHtml(initFw.badge)}</span>
    </div>
   </div>

   <div class="rx-deck cm-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-fw-name>${escapeHtml(initFw.product)}</h2>
      <p class="rx-active-mood" data-fw-note>${escapeHtml(initFw.note)}</p>
     </div>
     <span class="rx-lrv-pill" data-fw-unit-pill title="Tahmini ana ürün ambalaj adedi">${initUnits} ${escapeHtml(initFw.primaryUnitLabel.toUpperCase())}</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="Fawori boya ve Optimix uygulama senaryosu">
${fwTabsHtml}
      </div>
     </div>

     <div class="cm-spec-strip wb-spec-strip" data-fw-spec>
      <span class="cm-spec-tag">Sistem Verisi:</span>
      <span class="cm-spec-val">${escapeHtml(initFw.specLine)}</span>
     </div>

     <div class="kk-area-bar wb-area-bar">
      <div class="kk-area-presets" role="group" aria-label="Tahmini uygulama alanı">
       <span class="kk-area-label">Alan</span>
       <button type="button" class="kk-area-btn" data-fw-area="25" aria-pressed="false">25 m²</button>
       <button type="button" class="kk-area-btn is-active" data-fw-area="60" aria-pressed="true">60 m²</button>
       <button type="button" class="kk-area-btn" data-fw-area="120" aria-pressed="false">120 m²</button>
      </div>
      <div class="kk-area-summary" data-fw-summary>
       <span><strong>${initUnits}</strong> ${escapeHtml(initFw.primaryUnitLabel)} ${escapeHtml(initFw.primaryName)}</span>
       <span class="kk-summary-sep" aria-hidden="true">/</span>
       <span><strong>${initSecQty} ${escapeHtml(initFw.secondaryUnitLabel)}</strong> ${escapeHtml(initFw.secondaryName)}</span>
      </div>
     </div>
    </div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <a href="${escapeHtml(initGuideHref)}" class="rx-pin-btn kk-guide-btn" data-fw-guide-link>m² Reçetesini Aç &rarr;</a>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-fw-wa target="_blank" rel="noopener">${waIcon}<span data-fw-wa-label>${escapeHtml(initFw.shortProduct)} (${initUnits} ${escapeHtml(initFw.primaryUnitLabel.split(" ")[0])}) stok sor &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">Sarfiyat değerleri Betek Fawori ve Optimix teknik ortalamalarıdır. 76 ürün ve Fawori renk makinesi Balçova ile Urla şubelerimizdedir.</p>
    </div>
   </div>
   <script type="application/json" id="fwStudioData">${fwDataJson}</script>`;
  } else if (mosaicPhysics === "tekboya") {
    const tkScenarios = [
      {
        id: "yat-vernik",
        tabLabel: "403 Yat Vernik",
        badge: "MARİN ÜRETAN ALKİD / 2-3 KAT",
        product: "TEK 403 Özel Yat Vernik",
        shortProduct: "403 Yat Vernik",
        note: "Çeşme, Alaçatı ve Urla ahşap pergole, güverte ve teknelerde UV ve deniz suyuna dayanıklı parlak koruma.",
        primaryName: "TEK 403 Özel Yat Vernik",
        primaryRate: 0.21,
        primaryUnitQty: 2.5,
        primaryUnitLabel: "kutu (2,5 L)",
        secondaryName: "402 Vernikli Ahşap Koruyucu",
        secondaryRate: 0.14,
        secondaryUnitLabel: "L",
        specLine: "2 - 3 kat ~0,21 L/m² (2,5 L ~12 m²) / İlk kat %10 sentetik tinerli",
        scene: "assets/dk-tekboya-sys-yat-vernik.jpg",
        sceneAlt: "Çeşme kıyısında parlak marin yat vernikli tik ahşap pergola ve güverte",
        guideHash: "yat-vernik-ahsap"
      },
      {
        id: "mukavim",
        tabLabel: "113 Mukavim",
        badge: "KOKUSUZ SU BAZLI / 2 KAT",
        product: "TEK 113 Mukavim Su Bazlı Yağlı Boya",
        shortProduct: "113 Mukavim",
        note: "Solvent kokusu olmadan yağlı boya parlaklığı ve tam silinebilirlik sunan saf akrilik iç cephe son katı.",
        primaryName: "TEK 113 Mukavim",
        primaryRate: 0.15,
        primaryUnitQty: 15,
        primaryUnitLabel: "kova (15 L)",
        secondaryName: "509 Alçı Astarı",
        secondaryRate: 0.09,
        secondaryUnitLabel: "L",
        specLine: "2 kat ~0,15 L/m² (15 L kova ~100 m²) / + 509 Alçı Astarı (10 - 12 m²/L)",
        scene: "assets/dk-tekboya-sys-mukavim.jpg",
        sceneAlt: "Gün ışığı alan ipeksi silinebilir beyaz duvarlı modern İzmir salonu",
        guideHash: "mukavim-ic-cephe"
      },
      {
        id: "dis-cephe",
        tabLabel: "202 Flexible",
        badge: "1,5 MM ÇATLAK KÖPRÜ / 2 KAT",
        product: "TEK 202 Flexible Mat Dış Cephe",
        shortProduct: "202 Flexible Mat",
        note: "1,5 mm kılcal sıva çatlaklarını köprüleyen, UV ve alkali dirençli saf akrilik dış cephe boyası.",
        primaryName: "TEK 202 Flexible Mat",
        primaryRate: 0.24,
        primaryUnitQty: 15,
        primaryUnitLabel: "kova (15 L)",
        secondaryName: "502 Silikonlu Dış Astar",
        secondaryRate: 0.17,
        secondaryUnitLabel: "kg",
        specLine: "2 kat ~0,24 L/m² (15 L kova ~62 m²) / + 502 Silikonlu Dış Astar",
        scene: "assets/dk-tekboya-sys-dis-cephe.jpg",
        sceneAlt: "Urla'da pürüzsüz beyaz boyalı konut dış cephesi",
        guideHash: "sahil-dis-cephe"
      },
      {
        id: "izolan",
        tabLabel: "508 Su Kes",
        badge: "ELYAFLI SU YALITIMI / 2 KAT",
        product: "TEK 508 Elyaflı Su Kes & 506 İzolan",
        shortProduct: "508 Elyaflı Su Kes",
        note: "Teras parapetleri, yağmur dereleri ve rutubetli yüzeylerde silikonlu mikro elyaf takviyeli elastik su yalıtımı.",
        primaryName: "TEK 508 Elyaflı Su Kes",
        primaryRate: 1.25,
        primaryUnitQty: 20,
        primaryUnitLabel: "kova (20 kg)",
        secondaryName: "506 İzolan Astar",
        secondaryRate: 0.11,
        secondaryUnitLabel: "kg",
        specLine: "2 çapraz kat ~1,25 kg/m² (20 kg ~16 m²) / Öncesinde 506 İzolan Astar",
        scene: "assets/dk-tekboya-sys-izolan.jpg",
        sceneAlt: "İzmir teras parapeti üzerinde nem ve su yalıtımlı temiz mineral duvar yüzeyi",
        guideHash: "izolan-rutubet"
      },
      {
        id: "metal-yol",
        tabLabel: "302 Sentetik",
        badge: "ANTİPAS + PARLAK METAL / 2 KAT",
        product: "TEK 302 Süper Lüks Sentetik & 303 Antipas",
        shortProduct: "302 Sentetik",
        note: "Bahçe kapısı, ferforje korkuluk ve çelik pergolalarda pas önleyici 303 Antipas üzeri kurşunsuz parlak son kat.",
        primaryName: "TEK 302 Süper Lüks Sentetik",
        primaryRate: 0.16,
        primaryUnitQty: 2.5,
        primaryUnitLabel: "kutu (2,5 L)",
        secondaryName: "303 Antipas",
        secondaryRate: 0.16,
        secondaryUnitLabel: "L",
        specLine: "2 kat ~0,16 L/m² (2,5 L ~16 m²) / Çıplak demirde 2 kat 303 Antipas",
        scene: "assets/dk-tekboya-sys-metal.jpg",
        sceneAlt: "İzmir taş bahçe duvarında mat koyu grafit sentetik boyalı ferforje kapı",
        guideHash: "sentetik-metal-yol"
      }
    ];
    const initTk = tkScenarios[0];
    const initArea = 60;
    const initUnits = Math.ceil((initArea * initTk.primaryRate) / initTk.primaryUnitQty);
    const initSecQty = Math.max(1, Math.ceil(initArea * initTk.secondaryRate));
    const initWaMsg = `Merhaba, ${initArea} m² ${initTk.tabLabel} uygulaması için ${initTk.primaryName} (tahmini ${initUnits} ${initTk.primaryUnitLabel}) ve ${initTk.secondaryName} (tahmini ${initSecQty} ${initTk.secondaryUnitLabel}) Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const initGuideHref = `${catalog.guidePage || "/uygulama/tek-boya"}#${initTk.guideHash}`;
    const tkScenesHtml = tkScenarios
      .map((s, idx) => `    <img src="${escapeHtml(s.scene)}?v=1" alt="${idx === 0 ? escapeHtml(s.sceneAlt) : ""}" class="cm-scene${idx === 0 ? " is-visible" : ""}" data-tk-scene="${escapeHtml(s.id)}" width="1200" height="900" loading="lazy" decoding="async"${idx === 0 ? "" : ' aria-hidden="true"'} />`)
      .join("\n");
    const tkTabsHtml = tkScenarios
      .map((s, idx) => `        <button type="button" class="rx-tab-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-tk-scen="${escapeHtml(s.id)}">${escapeHtml(s.tabLabel)}</button>`)
      .join("\n");
    const tkDataJson = JSON.stringify({ scenarios: tkScenarios }).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room cm-room" data-tk-room>
${tkScenesHtml}
    <div class="rx-room-bar">
     <span class="rx-room-badge" data-tk-badge>${escapeHtml(initTk.badge)}</span>
    </div>
   </div>

   <div class="rx-deck cm-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-tk-name>${escapeHtml(initTk.product)}</h2>
      <p class="rx-active-mood" data-tk-note>${escapeHtml(initTk.note)}</p>
     </div>
     <span class="rx-lrv-pill" data-tk-unit-pill title="Tahmini ana ürün ambalaj adedi">${initUnits} ${escapeHtml(initTk.primaryUnitLabel.toUpperCase())}</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="TEK Boya uygulama senaryosu">
${tkTabsHtml}
      </div>
     </div>

     <div class="cm-spec-strip wb-spec-strip" data-tk-spec>
      <span class="cm-spec-tag">Sistem Verisi:</span>
      <span class="cm-spec-val">${escapeHtml(initTk.specLine)}</span>
     </div>

     <div class="kk-area-bar wb-area-bar">
      <div class="kk-area-presets" role="group" aria-label="Tahmini uygulama alanı">
       <span class="kk-area-label">Alan</span>
       <button type="button" class="kk-area-btn" data-tk-area="25" aria-pressed="false">25 m²</button>
       <button type="button" class="kk-area-btn is-active" data-tk-area="60" aria-pressed="true">60 m²</button>
       <button type="button" class="kk-area-btn" data-tk-area="120" aria-pressed="false">120 m²</button>
      </div>
      <div class="kk-area-summary" data-tk-summary>
       <span><strong>${initUnits}</strong> ${escapeHtml(initTk.primaryUnitLabel)} ${escapeHtml(initTk.primaryName)}</span>
       <span class="kk-summary-sep" aria-hidden="true">/</span>
       <span><strong>${initSecQty} ${escapeHtml(initTk.secondaryUnitLabel)}</strong> ${escapeHtml(initTk.secondaryName)}</span>
      </div>
     </div>
    </div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <a href="${escapeHtml(initGuideHref)}" class="rx-pin-btn kk-guide-btn" data-tk-guide-link>m² Reçetesini Aç &rarr;</a>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-tk-wa target="_blank" rel="noopener">${waIcon}<span data-tk-wa-label>${escapeHtml(initTk.shortProduct)} (${initUnits} ${escapeHtml(initTk.primaryUnitLabel.split(" ")[0])}) stok sor &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">Sarfiyat değerleri TEK Boya teknik ortalamalarıdır. 61 ürünün tamamı Balçova ve Urla depolarımızda hazırdır.</p>
    </div>
   </div>
   <script type="application/json" id="tkStudioData">${tkDataJson}</script>`;
  } else if (mosaicPhysics === "formul") {
    const fmScenarios = [
      {
        id: "kompozit",
        tabLabel: "PPRC Kolon",
        badge: "DIN 8077/8078 / TIRAŞSIZ PN25",
        product: "Formül Cam Elyaf Kompozit PN25 & Ek Parçalar",
        shortProduct: "Cam Elyaf PN25",
        note: "Hidroforlu ana kolon ve sıcak su hatlarında %75 düşük termal genleşme, 260°C tıraşsız direkt füzyon kaynağı.",
        measureLabel: "Hat",
        measureUnit: "m",
        presets: [40, 80, 160],
        defaultMeasure: 80,
        primaryName: "Cam Elyaf PN25 Boru",
        primaryRate: 0.26,
        primaryUnitQty: 1,
        primaryUnitLabel: "boy (4 m)",
        secondaryName: "90° Füzyon Dirsek",
        secondaryRate: 0.3,
        secondaryUnitLabel: "adet",
        specLine: "4 m boy bağ paket / %75 düşük genleşme / Ø20 - Ø110 mm stok",
        scene: "assets/dk-formul-sys-kompozit.jpg",
        sceneAlt: "Mimari tesisat şaftında kelepçelenmiş cam elyaf PPRC borular ve köprü geçişi",
        guideHash: "kompozit-kolon"
      },
      {
        id: "metal-gecis",
        tabLabel: "Pirinç Geçiş",
        badge: "MS 58 PİRİNÇ / 150 MM ŞABLON",
        product: "Formül 150 mm Batarya Şablonu & MS 58 Rakorlar",
        shortProduct: "MS 58 Pirinç Seri",
        note: "Anahtar torkunda dönmeyen çift kanallı CW617N pirinç enjeksiyon ve sıva öncesi ekseni kilitleyen galvaniz şablon.",
        measureLabel: "Hat",
        measureUnit: "m",
        presets: [20, 40, 80],
        defaultMeasure: 40,
        primaryName: "150 mm Çiftli Şablon",
        primaryRate: 0.06,
        primaryUnitQty: 1,
        primaryUnitLabel: "adet",
        secondaryName: "MS 58 İç Dişli Dirsek",
        secondaryRate: 0.2,
        secondaryUnitLabel: "adet",
        specLine: "DIN 2999 CNC diş / 150 mm sabit aks / Ø20×1/2\" - Ø63×2\"",
        scene: "assets/dk-formul-sys-pirinc.jpg",
        sceneAlt: "Duvar nişinde galvaniz 150 mm çiftli batarya şablonu ve MS 58 pirinç geçişler",
        guideHash: "pirinc-batarya"
      },
      {
        id: "vanalar",
        tabLabel: "Vana & Filtre",
        badge: "DIN EN 13828 / PTFE YATAK",
        product: "Formül Küresel, Gizli Krom Ankastre & Y Filtre",
        shortProduct: "PPRC Vana Grubu",
        note: "Kireç tutmayan teflon yataklı tam geçişli küresel vana, teleskopik boyunlu krom ankastre vana ve AISI 304 pislik tutucu.",
        measureLabel: "Hat",
        measureUnit: "m",
        presets: [30, 60, 120],
        defaultMeasure: 60,
        primaryName: "Tam Geçişli Küresel Vana",
        primaryRate: 0.06,
        primaryUnitQty: 1,
        primaryUnitLabel: "adet",
        secondaryName: "Gizli Krom Ankastre Vana",
        secondaryRate: 0.05,
        secondaryUnitLabel: "adet",
        specLine: "PN25 tam geçiş / teleskopik krom rozet / Ø20 - Ø75 mm",
        scene: "assets/dk-formul-sys-vanalar.jpg",
        sceneAlt: "Traverten banyo duvarında krom ankastre vanalar ve tesisat şaftında PPRC küresel vanalar",
        guideHash: "vana-akis"
      },
      {
        id: "pvc-gider",
        tabLabel: "PVC Atık Su",
        badge: "TS EN 1329-1 / 3,2 MM TİP 2",
        product: "Formül Tip 2 Ağır Seri Contalı PVC Kolon Sistemi",
        shortProduct: "Tip 2 PVC (3,2 mm)",
        note: "3,2 mm kalın etli ağır seri yapısıyla düşey şaftta akış sesini düşürür; dudaklı elastomer contasıyla koku geçirmez.",
        measureLabel: "Hat",
        measureUnit: "m",
        presets: [25, 50, 100],
        defaultMeasure: 50,
        primaryName: "Tip 2 PVC Boru (3 m)",
        primaryRate: 0.35,
        primaryUnitQty: 1,
        primaryUnitLabel: "boy (3 m)",
        secondaryName: "45° Contalı Tek Çatal",
        secondaryRate: 0.15,
        secondaryUnitLabel: "adet",
        specLine: "3,2 mm ağır seri / dudaklı conta / Ø50 - Ø200 mm tam seri",
        scene: "assets/dk-formul-sys-pvc.jpg",
        sceneAlt: "Tesisat şaftında 3,2 mm ağır seri contalı gri PVC atık su kolonu ve 45 derece çatal",
        guideHash: "pvc-atik-su"
      },
      {
        id: "yerden-isitma",
        tabLabel: "Yerden Isıtma",
        badge: "DIN 4726 / 5 KATMAN EVOH PE-RT",
        product: "Formül EVOH PE-RT 16×2,0 & Debili Pirinç Kollektör",
        shortProduct: "EVOH PE-RT Sistem",
        note: "Oksijen difüzyonunu önleyen 5 katmanlı 16×2,0 mm PE-RT kangal, 30 dansite EPS mantarlı modül ve cam debimetreli pirinç kollektör.",
        measureLabel: "Alan",
        measureUnit: "m²",
        presets: [60, 100, 180],
        defaultMeasure: 100,
        primaryName: "EVOH PE-RT Kangal",
        primaryRate: 6.8,
        primaryUnitQty: 240,
        primaryUnitLabel: "kangal (240 m)",
        secondaryName: "EPS 30 Mantarlı Modül",
        secondaryRate: 0.125,
        secondaryUnitLabel: "paket (8,64 m²)",
        specLine: "15 cm aralık ~6,8 m/m² / 160-240-600 m kangal / 2-12 ağız kollektör",
        scene: "assets/dk-formul-sys-yerden-isitma.jpg",
        sceneAlt: "Mantar başlıklı EPS izolasyon plakası üzerine döşenmiş kırmızı EVOH PE-RT borular ve pirinç kollektör",
        guideHash: "yerden-isitma-pert"
      }
    ];
    const initFm = fmScenarios[0];
    const initMeasure = initFm.defaultMeasure;
    const initUnits = Math.max(1, Math.ceil((initMeasure * initFm.primaryRate) / initFm.primaryUnitQty));
    const initSecQty = Math.max(1, Math.ceil(initMeasure * initFm.secondaryRate));
    const initWaMsg = `Merhaba, ${initMeasure} ${initFm.measureUnit} ${initFm.tabLabel} hattı için ${initFm.primaryName} (tahmini ${initUnits} ${initFm.primaryUnitLabel}) ve ${initFm.secondaryName} (tahmini ${initSecQty} ${initFm.secondaryUnitLabel}) Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const initGuideHref = `${catalog.guidePage || "/uygulama/formul-plastik"}#${initFm.guideHash}`;
    const fmScenesHtml = fmScenarios
      .map((s, idx) => `    <img src="${escapeHtml(s.scene)}?v=1" alt="${idx === 0 ? escapeHtml(s.sceneAlt) : ""}" class="cm-scene${idx === 0 ? " is-visible" : ""}" data-fm-scene="${escapeHtml(s.id)}" width="1200" height="900" loading="lazy" decoding="async"${idx === 0 ? "" : ' aria-hidden="true"'} />`)
      .join("\n");
    const fmTabsHtml = fmScenarios
      .map((s, idx) => `        <button type="button" class="rx-tab-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-fm-scen="${escapeHtml(s.id)}">${escapeHtml(s.tabLabel)}</button>`)
      .join("\n");
    const fmPresetsHtml = initFm.presets
      .map((val, idx) => `        <button type="button" class="kk-area-btn${val === initMeasure ? " is-active" : ""}" data-fm-preset-idx="${idx}" data-fm-measure="${val}" aria-pressed="${val === initMeasure ? "true" : "false"}">${val} ${escapeHtml(initFm.measureUnit)}</button>`)
      .join("\n");
    const fmDataJson = JSON.stringify({ scenarios: fmScenarios }).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room cm-room" data-fm-room>
${fmScenesHtml}
    <div class="rx-room-bar">
     <span class="rx-room-badge" data-fm-badge>${escapeHtml(initFm.badge)}</span>
    </div>
   </div>

   <div class="rx-deck cm-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-fm-name>${escapeHtml(initFm.product)}</h2>
      <p class="rx-active-mood" data-fm-note>${escapeHtml(initFm.note)}</p>
     </div>
     <span class="rx-lrv-pill" data-fm-unit-pill title="Tahmini ana ürün miktarı">${initUnits} ${escapeHtml(initFm.primaryUnitLabel.toUpperCase())}</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="Formül Plastik tesisat senaryosu">
${fmTabsHtml}
      </div>
     </div>

     <div class="cm-spec-strip wb-spec-strip" data-fm-spec>
      <span class="cm-spec-tag">Sistem Verisi:</span>
      <span class="cm-spec-val">${escapeHtml(initFm.specLine)}</span>
     </div>

     <div class="kk-area-bar wb-area-bar">
      <div class="kk-area-presets" role="group" aria-label="Tahmini hat metrajı veya alan">
       <span class="kk-area-label" data-fm-measure-label>${escapeHtml(initFm.measureLabel)}</span>
${fmPresetsHtml}
      </div>
      <div class="kk-area-summary" data-fm-summary>
       <span><strong>${initUnits}</strong> ${escapeHtml(initFm.primaryUnitLabel)} ${escapeHtml(initFm.primaryName)}</span>
       <span class="kk-summary-sep" aria-hidden="true">/</span>
       <span><strong>${initSecQty} ${escapeHtml(initFm.secondaryUnitLabel)}</strong> ${escapeHtml(initFm.secondaryName)}</span>
      </div>
     </div>
    </div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <a href="${escapeHtml(initGuideHref)}" class="rx-pin-btn kk-guide-btn" data-fm-guide-link>Hat Reçetesini Aç &rarr;</a>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-fm-wa target="_blank" rel="noopener">${waIcon}<span data-fm-wa-label>${escapeHtml(initFm.shortProduct)} (${initUnits} ${escapeHtml(initFm.primaryUnitLabel.split(" ")[0])}) stok sor &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">Metraj değerleri saha ortalamasıdır; nihai parça listesi tesisat projesine göre belirlenir. 47 ürün Balçova ve Urla depolarımızda stokludur.</p>
    </div>
   </div>
   <script type="application/json" id="fmStudioData">${fmDataJson}</script>`;
  } else if (mosaicPhysics === "hakan") {
    const hkScenarios = [
      {
        id: "silenta",
        tabLabel: "Silenta Akustik",
        badge: "FRAUNHOFER IBP / 12-18 dB(A)",
        product: "GF Hakan Silenta Premium 13 dB & Akustik Ek Parçalar",
        shortProduct: "Silenta Sessiz Seri",
        note: "3 katmanlı mineral katkılı gövde, 45° akustik çatal, 2×45° sessiz taban dönüşü ve EPDM lastikli kelepçeyle 12-18 dB(A) sessiz kolon.",
        measureLabel: "Hat",
        measureUnit: "m",
        presets: [25, 45, 90],
        defaultMeasure: 45,
        primaryName: "Silenta Premium Boru",
        primaryRate: 0.35,
        primaryUnitQty: 1,
        primaryUnitLabel: "boy (3 m)",
        secondaryName: "EPDM Akustik Kelepçe",
        secondaryRate: 0.65,
        secondaryUnitLabel: "adet",
        specLine: "12-18 dB(A) @ 4 L/s / 95°C dayanım / Ø50 - Ø200 mm tam stok",
        scene: "assets/dk-hakan-sys-silenta.jpg",
        sceneAlt: "Mimari akustik şaftta açık mavi Silenta sessiz atık su borusu, 45 derece çatal ve EPDM lastikli kelepçeler",
        guideHash: "silenta-akustik-kolon"
      },
      {
        id: "aquasystem",
        tabLabel: "Aquasystem PP-RCT",
        badge: "TİP 4 PP-RCT / %20 YÜKSEK DEBİ",
        product: "GF Hakan Aquasystem PP-RCT Cam Elyaf Kompozit & Pirinç",
        shortProduct: "Aquasystem PP-RCT",
        note: "Beta kristal yapılı PP-RCT cam elyaf boru, %75 düşük genleşme ve tıraşsız 260°C soket füzyon kaynağıyla yüksek akış kesiti.",
        measureLabel: "Hat",
        measureUnit: "m",
        presets: [40, 80, 160],
        defaultMeasure: 80,
        primaryName: "PP-RCT Kompozit Boru",
        primaryRate: 0.26,
        primaryUnitQty: 1,
        primaryUnitLabel: "boy (4 m)",
        secondaryName: "90° Füzyon Dirsek",
        secondaryRate: 0.3,
        secondaryUnitLabel: "adet",
        specLine: "4 m boy bağ paket / %20 geniş iç kesit / Ø20 - Ø160 mm stok",
        scene: "assets/dk-hakan-sys-aquasystem.jpg",
        sceneAlt: "Modern teknik hacimde mavi şeritli beyaz Aquasystem PP-RCT temiz su kollektör, pirinç rakor ve küresel vanalar",
        guideHash: "aquasystem-pprct-hat"
      },
      {
        id: "htpp-oluk",
        tabLabel: "HT-PP & Oluk",
        badge: "EN 607 UV OLUK / 95°C HT-PP",
        product: "GF Hakan UV PVC Yağmur Oluğu & 95°C HT-PP Gider",
        shortProduct: "UV Oluk & HT-PP",
        note: "Tuzlu kıyı havasında paslanmayan UV PVC yarım daire çatı yağmur oluğu, EPDM contalı iniş hunisi ve 95°C dayanımlı HT-PP gider hattı.",
        measureLabel: "Saçak",
        measureUnit: "m",
        presets: [20, 40, 80],
        defaultMeasure: 40,
        primaryName: "150 mm PVC Yağmur Oluğu",
        primaryRate: 0.28,
        primaryUnitQty: 1,
        primaryUnitLabel: "boy (4 m)",
        secondaryName: "Askı Kelepçesi & Ek",
        secondaryRate: 2.0,
        secondaryUnitLabel: "parça",
        specLine: "EN 607 UV katkılı 4 m boy / 50-60 cm askı aralığı / Ø75-Ø100 iniş",
        scene: "assets/dk-hakan-sys-htpp-oluk.jpg",
        sceneAlt: "Taş villa saçağında gri UV PVC yarım daire yağmur oluğu, iniş hunisi ve kelepçeli iniş borusu",
        guideHash: "htpp-ve-yagmur-olugu"
      },
      {
        id: "koruge-pe100",
        tabLabel: "Koruge & PE 100",
        badge: "TS EN 13476 SN8 / PE 100 PN16",
        product: "GF Hakan SN8 Koruge, PE Rögar, Drenaj & PE 100 Şebeke",
        shortProduct: "SN8 Koruge Altyapı",
        note: "Araç yoluna dayanıklı SN8 çift cidarlı koruge, yeraltı suyu sızdırmayan PE muayene bacası, delikli temel drenajı ve PE 100 besleme.",
        measureLabel: "Hat",
        measureUnit: "m",
        presets: [30, 60, 120],
        defaultMeasure: 60,
        primaryName: "SN8 Koruge Boru (6 m)",
        primaryRate: 0.18,
        primaryUnitQty: 1,
        primaryUnitLabel: "boy (6 m)",
        secondaryName: "Delikli Temel Drenaj",
        secondaryRate: 1.0,
        secondaryUnitLabel: "metre",
        specLine: "SN8 (8 kN/m²) / Ø150 - Ø1000 mm / PE 100 & DIN 4925 Derinkuyu",
        scene: "assets/dk-hakan-sys-koruge.jpg",
        sceneAlt: "Villa parsel hendeğinde çakıl yataklı siyah SN8 koruge kanalizasyon borusu, mavi şeritli PE 100 ve sarı delikli drenaj borusu",
        guideHash: "koruge-pe100-altyapi"
      },
      {
        id: "pexa-isitma",
        tabLabel: "PE-Xa Isıtma",
        badge: "DIN 4726 / EVOH PE-Xa & PE-RT",
        product: "GF Hakan EVOH PE-Xa 16×2,0 & Debi Ayarlı Kollektör",
        shortProduct: "PE-Xa Yerden Isıtma",
        note: "Peroksit çapraz bağlı hafızalı PE-Xa boru, siyah HIPS kaplı 30 dansite mantarlı EPS modül ve paslanmaz debimetreli kollektör seti.",
        measureLabel: "Alan",
        measureUnit: "m²",
        presets: [80, 120, 200],
        defaultMeasure: 120,
        primaryName: "EVOH PE-Xa Kangal",
        primaryRate: 6.8,
        primaryUnitQty: 240,
        primaryUnitLabel: "kangal (240 m)",
        secondaryName: "HIPS Mantarlı Panel",
        secondaryRate: 1.07,
        secondaryUnitLabel: "m²",
        specLine: "15 cm adım ~6,8 m/m² / 200-240-600 m kangal / 2-12 ağız kollektör",
        scene: "assets/dk-hakan-sys-yerden-isitma.jpg",
        sceneAlt: "Gün ışıklı villa zemininde siyah mantarlı EPS paneller üzerinde kırmızı EVOH PE-Xa yerden ısıtma devreleri ve paslanmaz kollektör",
        guideHash: "yerden-isitma-pexa"
      }
    ];
    const initHk = hkScenarios[0];
    const initMeasure = initHk.defaultMeasure;
    const initUnits = Math.max(1, Math.ceil((initMeasure * initHk.primaryRate) / initHk.primaryUnitQty));
    const initSecQty = Math.max(1, Math.ceil(initMeasure * initHk.secondaryRate));
    const initWaMsg = `Merhaba, ${initMeasure} ${initHk.measureUnit} ${initHk.tabLabel} hattı için ${initHk.primaryName} (tahmini ${initUnits} ${initHk.primaryUnitLabel}) ve ${initHk.secondaryName} (tahmini ${initSecQty} ${initHk.secondaryUnitLabel}) Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const initGuideHref = `${catalog.guidePage || "/uygulama/gf-hakan-plastik"}#${initHk.guideHash}`;
    const hkScenesHtml = hkScenarios
      .map((s, idx) => `    <img src="${escapeHtml(s.scene)}?v=1" alt="${idx === 0 ? escapeHtml(s.sceneAlt) : ""}" class="cm-scene${idx === 0 ? " is-visible" : ""}" data-hk-scene="${escapeHtml(s.id)}" width="1200" height="900" loading="lazy" decoding="async"${idx === 0 ? "" : ' aria-hidden="true"'} />`)
      .join("\n");
    const hkTabsHtml = hkScenarios
      .map((s, idx) => `        <button type="button" class="rx-tab-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-hk-scen="${escapeHtml(s.id)}">${escapeHtml(s.tabLabel)}</button>`)
      .join("\n");
    const hkPresetsHtml = initHk.presets
      .map((val, idx) => `        <button type="button" class="kk-area-btn${val === initMeasure ? " is-active" : ""}" data-hk-preset-idx="${idx}" data-hk-measure="${val}" aria-pressed="${val === initMeasure ? "true" : "false"}">${val} ${escapeHtml(initHk.measureUnit)}</button>`)
      .join("\n");
    const hkDataJson = JSON.stringify({ scenarios: hkScenarios }).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room cm-room" data-hk-room>
${hkScenesHtml}
    <div class="rx-room-bar">
     <span class="rx-room-badge" data-hk-badge>${escapeHtml(initHk.badge)}</span>
    </div>
   </div>

   <div class="rx-deck cm-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-hk-name>${escapeHtml(initHk.product)}</h2>
      <p class="rx-active-mood" data-hk-note>${escapeHtml(initHk.note)}</p>
     </div>
     <span class="rx-lrv-pill" data-hk-unit-pill title="Tahmini ana ürün miktarı">${initUnits} ${escapeHtml(initHk.primaryUnitLabel.toUpperCase())}</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="GF Hakan Plastik tesisat ve altyapı senaryosu">
${hkTabsHtml}
      </div>
     </div>

     <div class="cm-spec-strip wb-spec-strip" data-hk-spec>
      <span class="cm-spec-tag">Sistem Verisi:</span>
      <span class="cm-spec-val">${escapeHtml(initHk.specLine)}</span>
     </div>

     <div class="kk-area-bar wb-area-bar">
      <div class="kk-area-presets" role="group" aria-label="Tahmini hat metrajı veya alan">
       <span class="kk-area-label" data-hk-measure-label>${escapeHtml(initHk.measureLabel)}</span>
${hkPresetsHtml}
      </div>
      <div class="kk-area-summary" data-hk-summary>
       <span><strong>${initUnits}</strong> ${escapeHtml(initHk.primaryUnitLabel)} ${escapeHtml(initHk.primaryName)}</span>
       <span class="kk-summary-sep" aria-hidden="true">/</span>
       <span><strong>${initSecQty} ${escapeHtml(initHk.secondaryUnitLabel)}</strong> ${escapeHtml(initHk.secondaryName)}</span>
      </div>
     </div>
    </div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <a href="${escapeHtml(initGuideHref)}" class="rx-pin-btn kk-guide-btn" data-hk-guide-link>Hat Reçetesini Aç &rarr;</a>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-hk-wa target="_blank" rel="noopener">${waIcon}<span data-hk-wa-label>${escapeHtml(initHk.shortProduct)} (${initUnits} ${escapeHtml(initHk.primaryUnitLabel.split(" ")[0])}) stok sor &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">Metraj değerleri saha ortalamasıdır; nihai parça listesi tesisat ve altyapı projesine göre belirlenir. 36 ürün Balçova ve Urla depolarımızda stokludur.</p>
    </div>
   </div>
   <script type="application/json" id="hkStudioData">${hkDataJson}</script>`;
  } else if (mosaicPhysics === "akcali") {
    const akScenarios = [
      {
        id: "akcali-68",
        tabLabel: "Akçalı 68 Renk",
        badge: "400 ML / 2,5 - 3 M² TEK KAT",
        product: "Akçalı Mat & Parlak Sprey Boya + Astar / Vernik",
        shortProduct: "Akçalı 68 Renk",
        note: "68 renk kartelası, kurşunsuz modifiye akrilik formül, 25 - 30 cm mesafeden 2 - 3 ince çapraz katla fırça izi olmadan yenileme.",
        measureLabel: "Alan",
        measureUnit: "m²",
        presets: [2, 4, 8],
        defaultMeasure: 4,
        primaryName: "Akçalı 400 ml Sprey",
        primaryRate: 0.78,
        primaryUnitQty: 1,
        primaryUnitLabel: "kutu",
        secondaryName: "Astar / Vernik (400 ml)",
        secondaryRate: 0.42,
        secondaryUnitLabel: "kutu",
        specLine: "68 resmi renk / 2,5 - 3 m² tek kat / dokunma 20 dk / tam kuruma 24 saat",
        scene: "assets/dk-akcali-sys-mobilya-v3.jpg",
        sceneAlt: "Tasarım atölyesinde mat boyanmış ahşap sandalye, metal sehpa ayağı ve sprey boya kutuları",
        guideHash: "mobilya-ahsap-metal"
      },
      {
        id: "vual-ral",
        tabLabel: "Vual RAL",
        badge: "10 RAL KODU / 12 RENK & BİTİŞ",
        product: "Vual RAL 7016 Antrasit, 9010 Beyaz & 9005 Siyah",
        shortProduct: "Vual RAL Serisi",
        note: "Alüminyum doğrama, pergola, çelik kapı ve çoklu dekoratif objelerde uluslararası RAL Classic koduyla tekrar edilebilir renk uyumu.",
        measureLabel: "Alan",
        measureUnit: "m²",
        presets: [2, 4, 8],
        defaultMeasure: 4,
        primaryName: "Vual RAL 400 ml Sprey",
        primaryRate: 0.78,
        primaryUnitQty: 1,
        primaryUnitLabel: "kutu",
        secondaryName: "Vual Uyumlu Astar",
        secondaryRate: 0.4,
        secondaryUnitLabel: "kutu",
        specLine: "RAL 7016, 9010, 9005, 7035, 9006 / 2,5 - 3 m² / dokunma 5 - 20 dk",
        scene: "assets/dk-akcali-sys-vual-ral-v3.jpg",
        sceneAlt: "Modern çalışma alanında birebir RAL 7016 antrasit ve RAL 9010 mat beyaz eşleştirilmiş raf ve objeler",
        guideHash: "vual-ral-eslestirme"
      },
      {
        id: "carat-gu",
        tabLabel: "Carat Dekoratif",
        badge: "10 / 45 / 75+ GU / 60 DK KURUMA",
        product: "MOTIP Carat Colours Mat, Parlak & Metal Efekt",
        shortProduct: "Carat Colours",
        note: "Mat (10 GU), Yarı Parlak (45 GU) ve Parlak (75+ GU) parlaklık kontrollü dekoratif seri; dikeyde akma direnci ve 60 dk tam kuruma.",
        measureLabel: "Alan",
        measureUnit: "m²",
        presets: [1.5, 3, 6],
        defaultMeasure: 3,
        primaryName: "Carat Colours (400 ml)",
        primaryRate: 0.75,
        primaryUnitQty: 1,
        primaryUnitLabel: "kutu",
        secondaryName: "Carat Plastik / Metal Astar",
        secondaryRate: 0.6,
        secondaryUnitLabel: "kutu",
        specLine: "1,25 - 1,75 m² / toz tutmama 5 dk / tam kuruma 60 dk / Krom-Altın-Bakır",
        scene: "assets/dk-akcali-sys-carat-efekt-v3.jpg",
        sceneAlt: "Galeri ışığında mat 10 GU seramik vazo ile parlak, krom ve bakır efektli tasarım objeleri",
        guideHash: "carat-dekoratif-gu"
      },
      {
        id: "jant-soba",
        tabLabel: "Jant & Soba",
        badge: "OTO JANT, TAMPON & YÜKSEK ISI",
        product: "Akçalı Jant, Tampon ve Yüksek Hararet Soba Boyası",
        shortProduct: "Jant & Soba Serisi",
        note: "Fren tozuna dayanıklı alüminyum/bronz jant boyası, esnek plastik tampon serisi ve astarsız uygulanan silikonlu soba boyası.",
        measureLabel: "Alan",
        measureUnit: "m²",
        presets: [1.5, 3, 6],
        defaultMeasure: 3,
        primaryName: "Jant / Soba Spreyi (400 ml)",
        primaryRate: 0.78,
        primaryUnitQty: 1,
        primaryUnitLabel: "kutu",
        secondaryName: "MOTIP Balata Temizleyici",
        secondaryRate: 0.45,
        secondaryUnitLabel: "kutu",
        specLine: "4 jant için ~2 kutu / sobada astarsız soğuk metale 2 ince kat",
        scene: "assets/dk-akcali-sys-oto-soba-v3.jpg",
        sceneAlt: "Temiz atölyede taze boyanmış alüminyum otomobil jantı ve mat siyah yüksek hararet döküm soba",
        guideHash: "oto-jant-tampon-soba"
      },
      {
        id: "motip-bakim",
        tabLabel: "MOTIP Bakım",
        badge: "MOTIP TEKNİK & OTO SERVİS",
        product: "MOTIP Çinko/Inox, Pas Sökücü, Gres & Temizleyici",
        shortProduct: "MOTIP Teknik Set",
        note: "Kaynak dikişlerinde soğuk galvaniz çinko koruma, kalıntısız balata ve kontak temizleyici, PTFE beyaz gres ve araç altı pütür.",
        measureLabel: "Alan",
        measureUnit: "m²",
        presets: [2, 5, 10],
        defaultMeasure: 5,
        primaryName: "MOTIP Çinko / Inox (400 ml)",
        primaryRate: 0.72,
        primaryUnitQty: 1,
        primaryUnitLabel: "kutu",
        secondaryName: "Pas Sökücü / Gres (500 ml)",
        secondaryRate: 0.3,
        secondaryUnitLabel: "kutu",
        specLine: "DIN 50021 çinko koruma / 360° valfli 500 ml bakım / silikonsuz kaynak",
        scene: "assets/dk-akcali-sys-motip-teknik-v3.jpg",
        sceneAlt: "Düzenli mekanik servis tezgahında çinko kaplı metal parça, fren diski ve MOTIP teknik bakım spreyleri",
        guideHash: "motip-teknik-servis"
      }
    ];
    const initAk = akScenarios[0];
    const initMeasure = initAk.defaultMeasure;
    const initUnits = Math.max(1, Math.ceil((initMeasure * initAk.primaryRate) / initAk.primaryUnitQty));
    const initSecQty = Math.max(1, Math.ceil(initMeasure * initAk.secondaryRate));
    const initWaMsg = `Merhaba, ${initMeasure} ${initAk.measureUnit} ${initAk.tabLabel} uygulaması için ${initAk.primaryName} (tahmini ${initUnits} ${initAk.primaryUnitLabel}) ve ${initAk.secondaryName} (tahmini ${initSecQty} ${initAk.secondaryUnitLabel}) Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`;
    const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
    const initGuideHref = `${catalog.guidePage || "/uygulama/akcali-sprey"}#${initAk.guideHash}`;
    const akScenesHtml = akScenarios
      .map((s, idx) => `    <img src="${escapeHtml(s.scene)}?v=1" alt="${idx === 0 ? escapeHtml(s.sceneAlt) : ""}" class="cm-scene${idx === 0 ? " is-visible" : ""}" data-ak-scene="${escapeHtml(s.id)}" width="1200" height="900" loading="lazy" decoding="async"${idx === 0 ? "" : ' aria-hidden="true"'} />`)
      .join("\n");
    const akTabsHtml = akScenarios
      .map((s, idx) => `        <button type="button" class="rx-tab-btn${idx === 0 ? " is-active" : ""}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}" data-ak-scen="${escapeHtml(s.id)}">${escapeHtml(s.tabLabel)}</button>`)
      .join("\n");
    const akPresetsHtml = initAk.presets
      .map((val, idx) => `        <button type="button" class="kk-area-btn${val === initMeasure ? " is-active" : ""}" data-ak-preset-idx="${idx}" data-ak-measure="${val}" aria-pressed="${val === initMeasure ? "true" : "false"}">${String(val).replace(".", ",")} ${escapeHtml(initAk.measureUnit)}</button>`)
      .join("\n");
    const akDataJson = JSON.stringify({ scenarios: akScenarios }).replace(/<\/script>/gi, "<\\/script>");
    mosaicDarkBodyHtml = `   <div class="rx-room cm-room" data-ak-room>
${akScenesHtml}
    <div class="rx-room-bar">
     <span class="rx-room-badge" data-ak-badge>${escapeHtml(initAk.badge)}</span>
    </div>
   </div>

   <div class="rx-deck cm-deck">
    <div class="rx-info-row">
     <div class="rx-info-main">
      <h2 class="rx-active-name" data-ak-name>${escapeHtml(initAk.product)}</h2>
      <p class="rx-active-mood" data-ak-note>${escapeHtml(initAk.note)}</p>
     </div>
     <span class="rx-lrv-pill" data-ak-unit-pill title="Tahmini ana ürün kutu adedi">${initUnits} ${escapeHtml(initAk.primaryUnitLabel.toUpperCase())}</span>
    </div>

    <div class="rx-controls">
     <div class="rx-tabs-bar">
      <div class="rx-tabs" role="tablist" aria-label="Akçalı Sprey, Vual, Carat ve MOTIP uygulama senaryosu">
${akTabsHtml}
      </div>
     </div>

     <div class="cm-spec-strip wb-spec-strip" data-ak-spec>
      <span class="cm-spec-tag">Sistem Verisi:</span>
      <span class="cm-spec-val">${escapeHtml(initAk.specLine)}</span>
     </div>

     <div class="kk-area-bar wb-area-bar">
      <div class="kk-area-presets" role="group" aria-label="Tahmini boyama alanı">
       <span class="kk-area-label" data-ak-measure-label>${escapeHtml(initAk.measureLabel)}</span>
${akPresetsHtml}
      </div>
      <div class="kk-area-summary" data-ak-summary>
       <span><strong>${initUnits}</strong> ${escapeHtml(initAk.primaryUnitLabel)} ${escapeHtml(initAk.primaryName)}</span>
       <span class="kk-summary-sep" aria-hidden="true">/</span>
       <span><strong>${initSecQty} ${escapeHtml(initAk.secondaryUnitLabel)}</strong> ${escapeHtml(initAk.secondaryName)}</span>
      </div>
     </div>
    </div>

    <div class="rx-foot">
     <div class="rx-action-row">
      <a href="${escapeHtml(initGuideHref)}" class="rx-pin-btn kk-guide-btn" data-ak-guide-link>Uygulama Reçetesini Aç &rarr;</a>
      <a href="${escapeHtml(initWaHref)}" class="rx-wa-btn" data-ak-wa target="_blank" rel="noopener">${waIcon}<span data-ak-wa-label>${escapeHtml(initAk.shortProduct)} (${initUnits} ${escapeHtml(initAk.primaryUnitLabel.split(" ")[0])}) stok sor &rarr;</span></a>
     </div>
     <p class="rx-foot-meta">Kutu hesapları 2 - 3 ince kat saha ortalamasıdır; emici yüzeylerde ve koyudan açığa geçişte astar katı önerilir. 36 ürün Balçova ve Urla depolarımızda stokludur.</p>
    </div>
   </div>
   <script type="application/json" id="akStudioData">${akDataJson}</script>`;
  } else {
    mosaicDarkBodyHtml = `   <h2 class="dk-mosaic-dark-title">${escapeHtml(sc.mosaic.darkTitle)}</h2>
   <div class="dk-mosaic-dark-media">
    <img src="${escapeHtml(mosaicImgRel)}" alt="${escapeHtml(sc.mosaic.darkImageAlt)}" width="${mosaicImgW}" height="${mosaicImgH}" loading="lazy" decoding="async" />
   </div>`;
  }

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="${escapeHtml(themeColorMeta)}" />

<title>${escapeHtml(landing.seoTitle)}</title>
<meta name="description" content="${escapeHtml(landing.seoDescription)}" />
<meta name="author" content="Pervan Yapı Market &amp; Taahhüt" />
<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />

<!-- Open Graph -->
<meta property="og:type" content="website" />
<meta property="og:locale" content="tr_TR" />
<meta property="og:site_name" content="Pervan Yapı Market" />
<meta property="og:title" content="${escapeHtml(landing.seoTitle)}" />
<meta property="og:description" content="${escapeHtml(landing.seoDescription)}" />
<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
<meta property="og:image" content="${escapeHtml(ogImageAbs)}" />
<meta property="og:image:secure_url" content="${escapeHtml(ogImageAbs)}" />
<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escapeHtml(`Pervan Yapı | ${catalog.brand}`)}" />

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(landing.seoTitle)}" />
<meta name="twitter:description" content="${escapeHtml(landing.seoDescription)}" />
<meta name="twitter:image" content="${escapeHtml(ogImageAbs)}" />${hasDedicatedShareOg ? `\n<meta name="twitter:image:alt" content="${escapeHtml(`Pervan Yapı | ${catalog.brand}`)}" />` : ""}

<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap" />

${heroImgMobileRel
  ? `<link rel="preload" as="image" href="${escapeHtml(heroImgMobileRel)}" media="(max-width: 767px)" fetchpriority="high" />\n<link rel="preload" as="image" href="${escapeHtml(heroImgRel)}" media="(min-width: 768px)" fetchpriority="high" />`
  : `<link rel="preload" as="image" href="${escapeHtml(heroImgRel)}" fetchpriority="high" />`}
${heroLogoRel ? `<link rel="preload" as="image" href="${escapeHtml(heroLogoRel)}" fetchpriority="high" />\n` : ""}<link rel="stylesheet" href="css/pervan.css?v=37.1.0" />
<link rel="stylesheet" href="css/pervan-brand-landing.css?v=27.50.0" />

<script type="application/ld+json">
${buildLandingJsonLd(catalog, featuredProducts)}
</script>
</head>
<body class="rf-brand-page rf-showcase-page${bodyHeroClass}" data-root-prefix="" data-catalog-url="${escapeHtml(catalogPage)}" data-dept-ids="${escapeHtml(deptIdList)}"${bodyThemeAttr}>

${renderHeader(catalog)}

<main class="bl-main">

 <!-- 1. FULL-VIEWPORT 100SVH ARCHITECTURAL HERO (Pure visual + animated scroll cue) -->
 <section class="dk-hero${heroToneClass}" id="dkHero" aria-label="${escapeHtml(catalog.brandFull)}">
${heroImgMobileRel
  ? `  <picture class="dk-hero-picture">\n   <source media="(max-width: 767px)" srcset="${escapeHtml(heroImgMobileRel)}" />\n   <img src="${escapeHtml(heroImgRel)}" alt="${escapeHtml(landing.heroImageAlt)}" class="dk-hero-bg" width="1376" height="768" fetchpriority="high" decoding="async" />\n  </picture>`
  : `  <img src="${escapeHtml(heroImgRel)}" alt="${escapeHtml(landing.heroImageAlt)}" class="dk-hero-bg" width="1376" height="768" fetchpriority="high" decoding="async" />`}
  <div class="dk-hero-scrim" aria-hidden="true"></div>
  <h1 class="dk-hero-lockup">
${heroMarkHtml}
   <span class="dk-hero-tagline">${escapeHtml(sc.heroTagline)}</span>
  </h1>
  <a href="#manifesto" class="dk-hero-scroll" aria-label="Aşağı kaydır">${scrollChevIcon}</a>
 </section>

 <!-- 2. PURE WHITE EDITORIAL MANIFESTO -->
 <section class="dk-manifesto dk-reveal" id="manifesto" aria-label="${escapeHtml(sc.manifestoEyebrow)}">
  <div class="dk-wrap">
   <div class="dk-manifesto-inner">
    <nav aria-label="Sayfa Yolu">
     <ol class="bl-crumb bl-crumb--landing">
      <li><a href="/">Ana Sayfa</a></li>
      <li aria-hidden="true">/</li>
      <li><a href="/yetkili-bayilikler">Yetkili Bayilikler</a></li>
      <li aria-hidden="true">/</li>
      <li aria-current="page">${escapeHtml(catalog.brand)}</li>
     </ol>
    </nav>
${manifestoMarkHtml}
    <h2 class="dk-manifesto-title">${escapeHtml(sc.manifestoTitle)}</h2>
${manifestoParagraphsHtml}
   </div>
  </div>
 </section>

 <!-- 3. SIGNATURE 4-QUADRANT COLOR-BLOCK MOSAIC -->
 <section class="dk-mosaic dk-reveal" aria-label="${escapeHtml(sc.mosaic.darkTitle)}">
  <div class="dk-mosaic-dark"${mosaicIdAttr}${mosaicPhysicsAttr}>
${mosaicDarkBodyHtml}
  </div>
  <div class="dk-mosaic-right">
${mosaicTilesHtml}
  </div>
 </section>

 <!-- 4. 50/50 FULL-BLEED SPLIT FLAGSHIP WORLDS -->
 <section class="dk-splits dk-reveal" aria-label="Öne Çıkan Sistem Aileleri">
${splitsHtml}
 </section>

 <!-- 5. GIANT UPPERCASE TYPOGRAPHIC + ACCORDION -->
 <section class="dk-why dk-reveal" aria-label="${escapeHtml(sc.whyEyebrow)}">
  <div class="dk-wrap">
   <p class="dk-eyebrow">${escapeHtml(sc.whyEyebrow)}</p>
   <div class="dk-why-list" id="dkWhyList">
    <details class="dk-why-item">
     <summary>
      <span>${escapeHtml(whyLabels.advantages)}</span>
      <span class="dk-why-plus" aria-hidden="true"></span>
     </summary>
     <div class="dk-why-body">
      <div class="dk-why-grid">
${whyAdvHtml}
      </div>
     </div>
    </details>

    <details class="dk-why-item">
     <summary>
      <span>${escapeHtml(whyLabels.options)}</span>
      <span class="dk-why-plus" aria-hidden="true"></span>
     </summary>
     <div class="dk-why-body">
      <div class="dk-why-links">
${whyDeptLinksHtml}
      </div>
     </div>
    </details>

    <details class="dk-why-item">
     <summary>
      <span>${escapeHtml(whyLabels.surfaceGuide || "İKLİM VE YÜZEY UYUMU")}</span>
      <span class="dk-why-plus" aria-hidden="true"></span>
     </summary>
     <div class="dk-why-body">
      <div class="dk-why-grid">
${whySurfaceHtml}
      </div>
     </div>
    </details>
   </div>
  </div>
 </section>

${bannerHtml}${processHtml} <!-- 8. PORTRAIT 3:4 APPLICATIONS STRIP (Tap photo -> Calm Recipe Sheet) -->
 <section class="dk-apps dk-reveal" id="sistem-secici" aria-label="${escapeHtml(sc.appsEyebrow)}">
  <div class="dk-wrap">
   <div class="dk-apps-head">
    <div>
     <p class="dk-eyebrow">${escapeHtml(sc.appsEyebrow)}</p>
     <h2 class="dk-section-title">${escapeHtml(sc.appsTitle)}</h2>
    </div>
    <div class="dk-rail-nav" id="dkAppNav">
     <button type="button" class="dk-rail-btn" id="dkAppPrev" aria-label="Önceki yüzeyler">${chevLeftIcon}</button>
     <button type="button" class="dk-rail-btn" id="dkAppNext" aria-label="Sonraki yüzeyler">${chevRightIcon}</button>
    </div>
   </div>
  </div>

  <div class="dk-app-rail" id="dkAppRail">
${appCardsHtml}
  </div>${appsFootHtml}
 </section>

 <!-- 9. INTERACTIVE TABBED FLAGSHIP RELEASES SHOWCASE -->
 <section class="dk-releases dk-reveal" id="one-cikanlar" aria-label="${escapeHtml(sc.releasesTitle)}">
  <div class="dk-wrap">
   <div class="dk-rel-head">
    <div>
     <p class="dk-eyebrow">${escapeHtml(sc.releasesEyebrow)}</p>
     <h2 class="dk-section-title">${escapeHtml(sc.releasesTitle)}</h2>
    </div>
   </div>

   <div class="dk-rel-stage-wrap">
    <button type="button" class="dk-rel-arrow dk-rel-arrow--prev" id="dkRelPrev" aria-label="Önceki ürün">${chevLeftIcon}</button>
    <div class="dk-rel-stage" id="dkRelStage">
${relPanelsHtml}
    </div>
    <button type="button" class="dk-rel-arrow dk-rel-arrow--next" id="dkRelNext" aria-label="Sonraki ürün">${chevRightIcon}</button>
   </div>

   <div class="dk-rel-footer">
    <div class="dk-rel-footer-copy">
     <h3 class="dk-rel-footer-title">${escapeHtml(landing.catalogCtaTitle)}</h3>
     <p class="dk-rel-footer-text">${escapeHtml(landing.catalogCtaSub)}</p>
    </div>
    <a href="${escapeHtml(catalogPage)}" class="bl-btn dk-btn-catalog">Tüm ${catalog.products.length} Ürün Kataloğu &rarr;</a>
   </div>
  </div>
 </section>

 <!-- 10. PERVAN AUTHORIZED IZMIR DEALER CLOSE + BOXED WHITE-CARD FAQ -->
 <section class="dk-faq dk-reveal" id="tedarik" aria-label="${escapeHtml(sc.dealerTitle || "İzmir Yetkili Satış ve Stok")}">
  <div class="dk-wrap">
   <div class="dk-dealer">
    <p class="dk-eyebrow">${escapeHtml(sc.dealerEyebrow || "İZMİR STOK")}</p>
    <h2 class="dk-section-title">${escapeHtml(sc.dealerTitle || "İzmir'de Balçova mağaza ve Urla şantiye stoğu")}</h2>
    <div class="dk-dealer-list">
     <article class="dk-dealer-row">
      <div class="dk-dealer-media">
       <img src="${escapeHtml(balcovaImgRel)}" alt="Pervan Balçova Yapı Market" width="688" height="387" loading="lazy" decoding="async" />
      </div>
      <div class="dk-dealer-body">
       <p class="dk-dealer-kicker"><span class="dk-dealer-num">01</span><span>Balçova Mağaza ve Depo</span></p>
       <h3 class="dk-dealer-name"><a href="/balcova-showroom">Balçova Yapı Market</a></h3>
       <p class="dk-dealer-addr">Eğitim Mah. Dalya 1 Sk. No:5/A, Balçova</p>
       <p class="dk-dealer-hours">Her gün 08:30 - 19:30 (Pazar açık)</p>
      </div>
      <div class="dk-dealer-cta-col">
       <a href="${escapeHtml(waHref)}" class="dk-dealer-wa-btn" data-wa-direct="balcova" target="_blank" rel="noopener">${waIcon}<span>WhatsApp&#39;tan Yaz &rarr;</span></a>
       <div class="dk-dealer-sublinks">
        <a href="tel:${escapeHtml(catalog.balcovaPhone)}" class="dk-dealer-tel" data-tel-direct="balcova">${escapeHtml(catalog.balcovaPhoneDisplay)}</a>
        <a href="https://maps.app.goo.gl/kzQmwcW6uG4f1mGN6" class="dk-dealer-map" target="_blank" rel="noopener">Yol Tarifi &#8599;</a>
       </div>
      </div>
     </article>

     <article class="dk-dealer-row">
      <div class="dk-dealer-media">
       <img src="${escapeHtml(urlaImgRel)}" alt="Pervan Urla Yapı Market" width="688" height="387" loading="lazy" decoding="async" />
      </div>
      <div class="dk-dealer-body">
       <p class="dk-dealer-kicker"><span class="dk-dealer-num">02</span><span>Urla Mağaza ve Depo</span></p>
       <h3 class="dk-dealer-name"><a href="/urla-lojistik-depo">Urla Yapı Market</a></h3>
       <p class="dk-dealer-addr">Kalabak Mah. 3004 Sk. No:2, Urla</p>
       <p class="dk-dealer-hours">Pzt - Cmt 07:30 - 18:30</p>
      </div>
      <div class="dk-dealer-cta-col">
       <a href="${escapeHtml(urlaWaHref)}" class="dk-dealer-wa-btn" data-wa-direct="urla" target="_blank" rel="noopener">${waIcon}<span>WhatsApp&#39;tan Yaz &rarr;</span></a>
       <div class="dk-dealer-sublinks">
        <a href="tel:${escapeHtml(catalog.urlaPhone)}" class="dk-dealer-tel" data-tel-direct="urla">${escapeHtml(catalog.urlaPhoneDisplay)}</a>
        <a href="https://www.google.com/maps/dir/?api=1&amp;destination=38.3540547,26.8064487" class="dk-dealer-map" target="_blank" rel="noopener">Yol Tarifi &#8599;</a>
       </div>
      </div>
     </article>
    </div>
   </div>

   <div class="dk-faq-inner" id="faq">
    <p class="dk-eyebrow">${escapeHtml(sc.faqEyebrow || "SSS")}</p>
    <h2 class="dk-section-title">${escapeHtml(sc.faqTitle || "En çok sorulanlar")}</h2>
    <div class="dk-faq-stack">
${faqsHtml}
    </div>
   </div>
  </div>
 </section>

</main>

<!-- QUIET POST-HERO FLOATING CORNER CTA -->
<a href="${escapeHtml(waHref)}" class="dk-float-cta" id="dkFloatCta" target="_blank" rel="noopener" aria-label="${escapeHtml(floatCtaLabel)}">
 ${waIcon}<span>${escapeHtml(floatCtaLabel)}</span>
</a>
${sheetDrawerHtml}
${renderFooter(catalog)}

<script src="js/pervan.js?v=37.3.0" defer></script>
<script src="js/pervan-brand-landing.js?v=20.16.0" defer></script>
</body>
</html>
`;
}

function renderBrandCatalogHtml(catalog) {
  const landing = catalog.landing;
  const canonicalUrl = `${SITE_ORIGIN}${catalog.catalogPage}`;
  const ogImageAbs = `${SITE_ORIGIN}/${(landing.shareOgImage || landing.ogImage).replace(/^\/+/, "")}`;
  const brandLogoRel = landing.logo ? landing.logo.replace(/^\/+/, "") : "";
  const logoW = landing.logoWidth || 1120;
  const logoH = landing.logoHeight || 249;
  const profile = getBrandMeasureProfile(catalog);
  const catalogSearchPlaceholder = landing.catalogSearchPlaceholder || "Ürün adı veya yüzey ara (örn: Liquid Glass, havuz, nem)";
  const catalogSystemsSummary = ((landing.systems || []).map((s) => s.tabLabel.toLocaleLowerCase("tr-TR")).slice(0, 5).join(", ")) || "yüzey";
  const bodyThemeAttr = buildThemeStyleAttr(catalog);

  const byDept = new Map();
  for (const dept of landing.departments) {
    byDept.set(dept.id, []);
  }
  for (const p of catalog.products) {
    if (!byDept.has(p.deptId)) {
      throw new Error(`[catalog:${catalog.brand}] Product "${p.id}" references undeclared deptId "${p.deptId}"`);
    }
    byDept.get(p.deptId).push(p);
  }

  const waHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(landing.whatsappText)}`;
  const waIcon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>`;
  const searchIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`;

  const filterBtnsHtml = [
    `    <button type="button" class="bl-index-link active" role="tab" aria-selected="true" data-filter="all">Tümü</button>`,
    ...landing.departments.map(
      (dept) => `    <button type="button" class="bl-index-link" role="tab" aria-selected="false" data-filter="${escapeHtml(dept.id)}">${escapeHtml(dept.navLabel || dept.title)}</button>`
    )
  ].join("\n");

  const allCardsHtml = landing.departments
    .flatMap((dept) => byDept.get(dept.id))
    .map((p) => {
      const imgRel = `../${resolveDisplayImage(p.image, catalog)}`;
      const imgClass = isOpaqueProductImage(catalog, p) ? ` class="bl-img--jpg"` : "";
      const searchHay = normalizeTrSearch([
        p.name,
        p.tag,
        p.badge,
        p.categoryLabel,
        p.summary,
        (p.usageAreas || []).join(" "),
        (p.highlights || []).join(" ")
      ].join(" "));

      return `     <a href="/urun/${escapeHtml(p.id)}" class="bl-card" data-dept="${escapeHtml(p.deptId)}" data-product-id="${escapeHtml(p.id)}" data-search="${escapeHtml(searchHay)}">
      <div class="bl-card-stage">
       <img src="${escapeHtml(imgRel)}"${imgClass} alt="${escapeHtml(p.name)}" width="240" height="240" loading="lazy" decoding="async" />
      </div>
      <h2 class="bl-card-name">${escapeHtml(p.name)}</h2>
      <div class="bl-card-tag">${escapeHtml(p.tag)}</div>
     </a>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#FFFFFF" />

<title>${escapeHtml(landing.catalogSeoTitle || `${catalog.brand} Ürün Kataloğu | Pervan Yapı`)}</title>
<meta name="description" content="${escapeHtml(landing.catalogSeoDescription || landing.seoDescription)}" />
<meta name="author" content="Pervan Yapı Market &amp; Taahhüt" />
<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />

<!-- Open Graph -->
<meta property="og:type" content="website" />
<meta property="og:locale" content="tr_TR" />
<meta property="og:site_name" content="Pervan Yapı Market" />
<meta property="og:title" content="${escapeHtml(landing.catalogSeoTitle || `${catalog.brand} Ürün Kataloğu | Pervan Yapı`)}" />
<meta property="og:description" content="${escapeHtml(landing.catalogSeoDescription || landing.seoDescription)}" />
<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
<meta property="og:image" content="${escapeHtml(ogImageAbs)}" />
<meta property="og:image:secure_url" content="${escapeHtml(ogImageAbs)}" />
<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escapeHtml(`Pervan Yapı | ${catalog.brand} Ürün Kataloğu`)}" />

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(landing.catalogSeoTitle || `${catalog.brand} Ürün Kataloğu | Pervan Yapı`)}" />
<meta name="twitter:description" content="${escapeHtml(landing.catalogSeoDescription || landing.seoDescription)}" />
<meta name="twitter:image" content="${escapeHtml(ogImageAbs)}" />

<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap" />

<link rel="stylesheet" href="../css/pervan.css?v=37.1.0" />
<link rel="stylesheet" href="../css/pervan-brand-landing.css?v=27.50.0" />

<script type="application/ld+json">
${buildCatalogJsonLd(catalog)}
</script>
</head>
<body class="rf-brand-page rf-catalog-page" data-root-prefix="../"${bodyThemeAttr}>

${renderHeader(catalog)}

<main class="bl-main">

 <header class="bl-cat-hero" id="katalog">
  <div class="bl-wrap">
   <nav aria-label="Sayfa Yolu">
    <ol class="bl-crumb">
     <li><a href="/">Ana Sayfa</a></li>
     <li aria-hidden="true">/</li>
     <li><a href="${escapeHtml(catalog.brandPage)}">${escapeHtml(catalog.brandFull)}</a></li>
     <li aria-hidden="true">/</li>
     <li aria-current="page">Ürün Kataloğu</li>
    </ol>
   </nav>
   <div class="bl-cat-hero-row">
    <div>
${brandLogoRel ? `     <div class="bl-cat-brand"><a href="${escapeHtml(catalog.brandPage)}" class="bl-cat-brand-link" aria-label="${escapeHtml(catalog.brandFull)} Vitrini"><img src="../${escapeHtml(brandLogoRel)}" alt="${escapeHtml(catalog.brand)}" class="bl-cat-logo" width="${logoW}" height="${logoH}" decoding="async" /></a></div>\n     <h1 class="bl-cat-h1"><span class="sr-only">${escapeHtml(catalog.brand)} </span>Ürün Kataloğu</h1>` : `     <h1 class="bl-cat-h1">${escapeHtml(catalog.brand)} Ürün Kataloğu</h1>`}
     <p class="bl-chapter-sub" id="blCatalogCount">${catalog.products.length} ürün, Balçova ve Urla stoklarında</p>${landing.catalogIntro ? `\n     <p class="bl-cat-intro">${escapeHtml(landing.catalogIntro)}</p>` : ""}
    </div>
    <div class="bl-cat-hero-actions">
     <a href="${escapeHtml(catalog.guidePage || `${catalog.brandPage}#sistem-secici`)}" class="bl-chapter-action">${catalog.guidePage ? `${escapeHtml(landing.guideHeading || "Uygulama rehberi ve m² hesabı")} &rarr;` : "Uygulama rehberine dön"}</a>
    </div>
   </div>
  </div>
 </header>

 <nav class="bl-index" id="blIndex" aria-label="${escapeHtml(catalog.brand)} Ürün Grupları">
  <div class="bl-wrap bl-index-inner">
   <div class="bl-index-links" id="blIndexLinks" role="tablist" aria-label="${escapeHtml(catalog.brand)} Kategorileri">
${filterBtnsHtml}
   </div>
   <button type="button" class="bl-index-search-btn" id="blIndexSearchBtn" aria-expanded="false" aria-controls="blSearchDrawer" aria-label="Ürün Ara">
    ${searchIcon}
    <span class="bl-index-search-label">Ara</span>
   </button>
  </div>
  <div class="bl-search-drawer" id="blSearchDrawer">
   <div class="bl-wrap bl-search-drawer-inner">
    ${searchIcon}
    <input type="search" id="blSearchInput" class="bl-search-input" placeholder="${escapeHtml(catalogSearchPlaceholder)}" aria-label="${escapeHtml(catalog.brand)} ürünlerinde ara" autocomplete="off" spellcheck="false" />
    <button type="button" class="bl-search-clear" id="blSearchClear">Kapat</button>
   </div>
  </div>
 </nav>

 <section class="bl-catalog-body" id="blCatalogBody" aria-label="${escapeHtml(catalog.brand)} Ürün Listesi">
  <div class="bl-wrap">
   <div class="bl-search-status" id="blSearchStatus" role="status" aria-live="polite">
    <span id="blSearchStatusText"></span>
    <button type="button" class="bl-search-reset" id="blSearchReset">Tüm ürünleri göster</button>
   </div>

   <div class="bl-grid" id="blCatalogGrid">
${allCardsHtml}
   </div>

   <div class="bl-empty-state" id="blEmptyState">Seçili kategoride eşleşen ürün bulunamadı.</div>
  </div>
 </section>

 <section class="bl-cat-foot" aria-label="Teknik Destek ve Sistem Seçimi">
  <div class="bl-wrap bl-cat-foot-inner">
   <div>
    <h2 class="bl-chapter-title">${escapeHtml(profile.catFootTitle)}</h2>
    <p class="bl-chapter-sub">${escapeHtml(catalogSystemsSummary.charAt(0).toLocaleUpperCase("tr-TR") + catalogSystemsSummary.slice(1))} reçeteleri için uygulama rehberine bakın veya WhatsApp&#39;tan sorun.</p>
   </div>
   <div class="bl-cat-foot-actions">
    <a href="${escapeHtml(catalog.guidePage || `${catalog.brandPage}#sistem-secici`)}" class="bl-btn bl-btn-outline">${catalog.guidePage ? escapeHtml(landing.guideHeading || "Uygulama Rehberi & m² Hesabı") : "Uygulama Rehberi"}</a>
    <a href="${escapeHtml(waHref)}" class="bl-btn bl-btn-primary" target="_blank" rel="noopener">${waIcon}<span>WhatsApp Stok Sor</span></a>
    <a href="${escapeHtml(catalog.brandPage)}" class="bl-cat-hub-link">${escapeHtml(catalog.brandFull)} Vitrini</a>
   </div>
  </div>
 </section>

</main>

${renderFooter(catalog)}

<script src="../js/pervan.js?v=37.3.0" defer></script>
<script src="../js/pervan-brand-landing.js?v=20.16.0" defer></script>
</body>
</html>
`;
}

function buildGuideFaqs(catalog) {
  const profile = getBrandMeasureProfile(catalog);
  const systems = (catalog.landing && catalog.landing.systems) || [];
  const surfaceList = systems.map((s) => s.tabLabel).join(", ");

  let q1;
  let a1;
  if (profile.unitType === "volume") {
    q1 = `${catalog.brand} dozaj rehberindeki kg ve torba değerleri nasıl hesaplanır?`;
    a1 = `Hesaplayıcı her TS EN 197-1 çimento sınıfı için referans döküm kalınlığını ve kg/m³ dozaj aralığını baz alır. Taşıyıcı betonarme işlerde statik proje reçetesi esastır; kesin torba ve palet sayısı için metrajınızı Balçova (${catalog.balcovaPhoneDisplay}) veya Urla (${catalog.urlaPhoneDisplay}) ekibimizle paylaşabilirsiniz.`;
  } else if (profile.unitType === "linear") {
    q1 = `${catalog.brand} uygulama rehberindeki metraj ve parça adetleri nasıl hesaplanır?`;
    a1 = `Hesaplayıcı hat uzunluğuna veya ısıtma alanına göre boru boyu, kangal metrajı ve ortalama ek parça tüketimini baz alır. Nihai parça listesi tesisat projesindeki dirsek, çatal ve vana sayısına göre değişir; proje metrajınızı Balçova (${catalog.balcovaPhoneDisplay}) veya Urla (${catalog.urlaPhoneDisplay}) ekibimize ileterek kesin liste alabilirsiniz.`;
  } else if (profile.unitType === "can") {
    q1 = `${catalog.brand} sprey reçetelerindeki kutu adetleri nasıl hesaplanır?`;
    a1 = `Hesaplayıcı her 400 ml veya 500 ml spreyin teknik veri föyündeki (TDS) kat sayısı ve kaplama aralığını esas alır. Emici ahşap, koyudan açığa renk geçişi veya çok parçalı objeler için gereken kutu ve astar adedini Balçova (${catalog.balcovaPhoneDisplay}) ya da Urla (${catalog.urlaPhoneDisplay}) ekibimizle netleştirebilirsiniz.`;
  } else {
    q1 = `${catalog.brand} uygulama reçetelerindeki m² sarfiyat değerleri nasıl hesaplanır?`;
    a1 = `Hesaplayıcı her ürünün teknik veri föyündeki (TDS) önerilen kat sayısı ve m² sarfiyat aralığını esas alır. Yüzeyin emiciliği, çatlak yoğunluğu ve eski kaplama durumuna göre net ambalaj adedi teyidi için ölçünüzü Balçova (${catalog.balcovaPhoneDisplay}) veya Urla (${catalog.urlaPhoneDisplay}) ekibimizle paylaşabilirsiniz.`;
  }

  return [
    { q: q1, a: a1 },
    {
      q: `Katman sırası ile alternatif ürünler arasındaki fark nedir?`,
      a: `01, 02, 03 olarak numaralanan ürünler aynı uygulamada sırayla birlikte kullanılan ana kalemlerdir. ALT olarak ayrılan ürünler ise farklı yüzey, çap veya çalışma koşulları için tek başına ya da tamamlayıcı olarak seçilir.`
    },
    {
      q: `${catalog.brand} sistem ürünleri İzmir, Balçova, Urla ve Çeşme'ye stoktan teslim edilir mi?`,
      a: `${surfaceList} uygulamalarına ait tüm ${catalog.brand} ürünleri Pervan Yapı'nın Balçova (her gün 08:30 - 19:30) ve Urla (Pzt - Cmt 07:30 - 18:30) depolarında stokludur. Balçova, Narlıdere, Güzelbahçe, Urla, Seferihisar, Alaçatı ve Çeşme şantiyelerine stoklu siparişlerde aynı gün sevkiyat çıkarıyoruz.`
    }
  ];
}

function buildGuideJsonLd(catalog, guideFaqs) {
  const landing = catalog.landing;
  const canonicalUrl = `${SITE_ORIGIN}${catalog.guidePage}`;
  const brandUrl = `${SITE_ORIGIN}${catalog.brandPage}`;
  const ogImageUrl = `${SITE_ORIGIN}/${landing.ogImage.replace(/^\/+/, "")}`;
  const systems = landing.systems || [];

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Ana Sayfa",
            "item": `${SITE_ORIGIN}/`
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": catalog.brandFull,
            "item": brandUrl
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": `${catalog.brand} Uygulama Rehberi`,
            "item": canonicalUrl
          }
        ]
      },
      {
        "@type": "CollectionPage",
        "@id": `${canonicalUrl}#guide`,
        "name": landing.guideSeoTitle || `${catalog.brand} Uygulama Rehberi ve m² Sarfiyat Hesabı`,
        "description": landing.guideSeoDescription || landing.seoDescription,
        "url": canonicalUrl,
        "isPartOf": {
          "@type": "WebPage",
          "@id": `${brandUrl}#webpage`
        }
      },
      {
        "@type": "ItemList",
        "@id": `${canonicalUrl}#systems`,
        "name": `${catalog.brand} Yüzey Uygulama Çözümleri`,
        "image": ogImageUrl,
        "numberOfItems": systems.length,
        "itemListElement": systems.map((sys, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "name": sys.tabLabel,
          "description": sys.desc,
          "url": `${canonicalUrl}#${sys.id}`
        }))
      },
      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#faq`,
        "mainEntity": guideFaqs.map((f) => ({
          "@type": "Question",
          "name": f.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": f.a
          }
        }))
      },
      ...buildStoreEntities(catalog, true)
    ]
  };

  return JSON.stringify(graph, null, 2).replace(/<\/script>/gi, "<\\/script>");
}

function renderBrandGuideHtml(catalog, productMap) {
  const landing = catalog.landing;
  const systems = landing.systems || [];
  const canonicalUrl = `${SITE_ORIGIN}${catalog.guidePage}`;
  const catalogPage = catalog.catalogPage || catalog.brandPage;
  const ogImageAbs = `${SITE_ORIGIN}/${(landing.shareOgImage || landing.ogImage).replace(/^\/+/, "")}`;
  const profile = getBrandMeasureProfile(catalog);
  const guideHeading = landing.guideHeading || "Uygulama Rehberi ve m² Hesabı";
  const brandLogoRel = landing.logo ? landing.logo.replace(/^\/+/, "") : "";
  const logoW = landing.logoWidth || 1120;
  const logoH = landing.logoHeight || 249;
  const bodyThemeAttr = buildThemeStyleAttr(catalog);

  const waHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(landing.whatsappText)}`;
  const waIcon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>`;
  const chevDownIcon = `<svg class="dk-faq-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

  const navLinksHtml = systems
    .map((sys, idx) => `    <button type="button" class="bl-index-link${idx === 0 ? " active" : ""}" role="tab" id="gd-tab-${escapeHtml(sys.id)}" aria-controls="${escapeHtml(sys.id)}" aria-selected="${idx === 0 ? "true" : "false"}" data-guide-tab="${escapeHtml(sys.id)}">${escapeHtml(sys.tabLabel)}</button>`)
    .join("\n");

  const sysTotalPad = String(systems.length).padStart(2, "0");
  const firstSysId = systems[0] ? systems[0].id : "";
  const validSysMap = {};
  for (const sys of systems) {
    validSysMap[sys.id] = 1;
  }
  const headHashGuardScript = `<script>(function(){var h=(location.hash||"").replace(/^#/,"");var ok=${JSON.stringify(validSysMap)};if(h&&ok[h]&&h!==${JSON.stringify(firstSysId)}){document.documentElement.setAttribute("data-gd-pending","1");}})();</script>`;
  const prePaintActivateScript = `<script>(function(){var r=document.documentElement,h=(location.hash||"").replace(/^#/,"");if(h){var secs=document.querySelectorAll("[data-guide-sys]"),hit=null,i;for(i=0;i<secs.length;i++){if(secs[i].getAttribute("data-guide-sys")===h){hit=secs[i];break;}}if(hit){for(i=0;i<secs.length;i++){secs[i].classList.toggle("is-active",secs[i]===hit);}var imgs=hit.querySelectorAll("img[loading]");for(i=0;i<imgs.length;i++){imgs[i].removeAttribute("loading");if(i===0)imgs[i].setAttribute("fetchpriority","high");}var tabs=document.querySelectorAll("[data-guide-tab]"),wrap=document.getElementById("blGuideNavLinks");for(i=0;i<tabs.length;i++){var m=tabs[i].getAttribute("data-guide-tab")===h;tabs[i].classList.toggle("active",m);tabs[i].setAttribute("aria-selected",m?"true":"false");if(m&&wrap&&wrap.scrollWidth>wrap.clientWidth){wrap.scrollLeft=Math.max(0,tabs[i].offsetLeft-(wrap.clientWidth-tabs[i].offsetWidth)/2);}}}}r.removeAttribute("data-gd-pending");})();</script>`;

  const renderStepRow = (st, area, isPrimaryGroup) => {
    const sp = productMap.get(st.productId);
    if (!sp) {
      throw new Error(`[guide:${catalog.brand}] Unknown productId "${st.productId}"`);
    }
    const spImgRel = `../${resolveDisplayImage(sp.image, catalog)}`;
    const spImgClass = isOpaqueProductImage(catalog, sp) ? ` class="bl-img--jpg"` : "";
    const isSeq = /^\d+$/.test(String(st.stepNum || "").trim());
    const codeLabel = isSeq ? String(st.stepNum).padStart(2, "0") : "ALT";
    const initQty = formatStepQty(st, area);
    const hasNumericRate = Number.isFinite(Number(st.rateMin)) && Number(st.rateMin) > 0;
    const qtyClass = hasNumericRate ? "gd-step-qty" : "gd-step-qty is-note";
    const dataAttrs = [
      `data-step-qty`,
      hasNumericRate ? `data-rate-min="${escapeHtml(st.rateMin)}"` : "",
      hasNumericRate && Number.isFinite(Number(st.rateMax)) ? `data-rate-max="${escapeHtml(st.rateMax)}"` : "",
      st.unit ? `data-unit="${escapeHtml(st.unit)}"` : "",
      st.calcNote ? `data-calc-note="${escapeHtml(st.calcNote)}"` : "",
      `data-step-name="${escapeHtml(sp.name)}"`,
      `data-step-primary="${isPrimaryGroup ? "1" : "0"}"`
    ].filter(Boolean).join(" ");

    return `       <a href="/urun/${escapeHtml(sp.id)}" class="gd-step">
        <span class="gd-step-code">${codeLabel}</span>
        <div class="gd-step-thumb">
         <img src="${escapeHtml(spImgRel)}"${spImgClass} alt="${escapeHtml(sp.name)}" width="52" height="52" loading="lazy" decoding="async" />
        </div>
        <div class="gd-step-info">
         <div class="gd-step-role">${escapeHtml(st.role)}</div>
         <div class="gd-step-name">${escapeHtml(sp.name)}</div>
         <div class="gd-step-note">${escapeHtml(st.note)}</div>
        </div>
        <div class="gd-step-right">
         <span class="${qtyClass}" ${dataAttrs}>${escapeHtml(initQty)}</span>
         <span class="gd-step-pack">${escapeHtml(sp.specs.packaging)}</span>
        </div>
       </a>`;
  };

  const sectionsHtml = systems
    .map((sys, idx) => {
      const numPad = String(idx + 1).padStart(2, "0");
      const area = Math.max(1, Math.round(Number(sys.defaultArea) || 50));
      const areaUnit = sys.areaUnit || "m²";
      const isLinearUnit = areaUnit !== "m²";
      const isVolumeBrand = profile.unitType === "volume";
      const isCanBrand = profile.unitType === "can";
      const calcRegionLabel = isLinearUnit
        ? `${sys.tabLabel} Hat Metraj Hesaplayıcı`
        : (isVolumeBrand
          ? `${sys.tabLabel} Dozaj ve Torba Hesaplayıcı`
          : (isCanBrand ? `${sys.tabLabel} Kutu Adedi Hesaplayıcı` : `${sys.tabLabel} m² Sarfiyat Hesaplayıcı`));
      const calcEyebrow = isLinearUnit
        ? "Canlı Hat Metraj Hesabı"
        : (isVolumeBrand
          ? "Canlı Dozaj ve Torba Hesabı"
          : (isCanBrand ? "Canlı Kutu Adedi Hesabı" : "Canlı m² Sarfiyat Hesabı"));
      const calcSub = isLinearUnit
        ? "Tahmini boru hattı uzunluğunu girin, ana parça adetleri anında güncellensin."
        : (isVolumeBrand
          ? "Döküm alanını girin, referans kalınlık için gereken kg miktarı anında güncellensin."
          : (isCanBrand
            ? "Boyayacağınız alanı girin, gereken sprey kutu adedi anında güncellensin."
            : "Uygulama alanını girin, ana katman miktarları anında güncellensin."));
      const presets = getAreaPresets(area);
      const { primarySteps, altSteps, isSequentialPackage } = classifySystemSteps(sys);
      const typeLabel = isSequentialPackage ? "UYGULAMA PAKETİ" : "YÜZEY ÇÖZÜMÜ";
      const sysImgRel = `../${sys.image.replace(/^\/+/, "")}`;

      const presetsHtml = presets
        .map((val) => `         <button type="button" class="gd-preset-btn${val === area ? " active" : ""}" data-area-preset="${val}" aria-pressed="${val === area ? "true" : "false"}">${val} ${escapeHtml(areaUnit)}</button>`)
        .join("\n");

      const primaryRowsHtml = primarySteps.map((st) => renderStepRow(st, area, true)).join("\n");
      const altRowsHtml = altSteps.map((st) => renderStepRow(st, area, false)).join("\n");

      const primarySummaryRowsHtml = primarySteps
        .map((st) => {
          const sp = productMap.get(st.productId);
          const initQty = formatStepQty(st, area);
          const hasNumericRate = Number.isFinite(Number(st.rateMin)) && Number(st.rateMin) > 0;
          const sumQtyClass = hasNumericRate ? "gd-calc-sum-qty" : "gd-calc-sum-qty is-note";
          const sumAttrs = [
            `data-sum-qty`,
            hasNumericRate ? `data-rate-min="${escapeHtml(st.rateMin)}"` : "",
            hasNumericRate && Number.isFinite(Number(st.rateMax)) ? `data-rate-max="${escapeHtml(st.rateMax)}"` : "",
            st.unit ? `data-unit="${escapeHtml(st.unit)}"` : "",
            st.calcNote ? `data-calc-note="${escapeHtml(st.calcNote)}"` : ""
          ].filter(Boolean).join(" ");
          return `        <div class="gd-calc-sum-row"><span class="gd-calc-sum-name">${escapeHtml(sp.name)}</span><span class="${sumQtyClass}" ${sumAttrs}>${escapeHtml(initQty)}</span></div>`;
        })
        .join("\n");

      const primaryLabel = primarySteps.length >= 2 ? "KATMAN SIRASI" : "ANA ÜRÜN";
      const groupsHtml = [
        `      <div class="gd-group">
       <p class="gd-group-label">${primaryLabel}</p>
${primaryRowsHtml}
      </div>`,
        altSteps.length > 0
          ? `      <div class="gd-group">
       <p class="gd-group-label">ALTERNATİF VE EK SEÇENEKLER</p>
${altRowsHtml}
      </div>`
          : ""
      ].filter(Boolean).join("\n");

      const primarySummaryLines = primarySteps
        .map((st) => {
          const sp = productMap.get(st.productId);
          const q = formatStepQty(st, area);
          return sp && q ? `- ${sp.name}: ${q}` : "";
        })
        .filter(Boolean);
      const initWaMsg = [
        `Merhaba, "${sys.tabLabel}" (${area} ${areaUnit}) uygulaması için Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.`,
        primarySummaryLines.length ? `\nTahmini sarfiyat:\n${primarySummaryLines.join("\n")}` : "",
        `\nRehber: ${canonicalUrl}#${sys.id}`
      ].filter(Boolean).join("\n");
      const initWaHref = `https://wa.me/${catalog.whatsappNumber}?text=${encodeURIComponent(initWaMsg)}`;
      const catDeptHref = sys.deptTarget ? `${catalogPage}#${sys.deptTarget}` : catalogPage;

      return `  <section class="gd-section${idx === 0 ? " is-active" : ""}" id="${escapeHtml(sys.id)}" role="tabpanel" aria-labelledby="gd-tab-${escapeHtml(sys.id)}" data-guide-sys="${escapeHtml(sys.id)}" data-sys-label="${escapeHtml(sys.tabLabel)}" data-default-area="${area}" data-area-unit="${escapeHtml(areaUnit)}" data-wa-phone="${escapeHtml(catalog.whatsappNumber)}">
   <div class="gd-stage-hero">
    <img src="${escapeHtml(sysImgRel)}" alt="${escapeHtml(sys.imageAlt)}" class="gd-stage-hero-img" width="864" height="1152" ${idx === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />
    <div class="gd-stage-hero-scrim" aria-hidden="true"></div>
    <div class="gd-stage-hero-inner">
     <div class="bl-wrap">
      <div class="gd-hero-copy">
       <p class="gd-hero-eyebrow"><span>${numPad} / ${sysTotalPad}</span><span>${typeLabel}</span></p>
       <h2 class="gd-hero-title">${escapeHtml(sys.tabLabel)}</h2>
       <p class="gd-hero-desc">${escapeHtml(sys.desc)}</p>
       <p class="gd-hero-meta">${escapeHtml(sys.surfaceNote)}</p>
      </div>
     </div>
    </div>
   </div>

   <div class="gd-workbench">
    <div class="bl-wrap">
     <div class="gd-workbench-grid">
      <div class="gd-calc-panel" role="region" aria-label="${escapeHtml(calcRegionLabel)}">
       <div class="gd-calc-head">
        <p class="gd-calc-eyebrow">${escapeHtml(calcEyebrow)}</p>
        <p class="gd-calc-sub">${escapeHtml(calcSub)}</p>
       </div>
       <div class="gd-calc-controls">
        <div class="gd-stepper">
         <button type="button" class="gd-step-btn" data-area-step="-1" aria-label="${isLinearUnit ? "Metrajı azalt" : "Alanı azalt"}">&minus;</button>
         <input type="number" class="gd-area-input" value="${area}" min="1" max="5000" inputmode="numeric" aria-label="${escapeHtml(sys.tabLabel)} ${isLinearUnit ? "hat uzunluğu metre" : "uygulama alanı metrekare"}" />
         <span class="gd-area-unit" aria-hidden="true">${escapeHtml(areaUnit)}</span>
         <button type="button" class="gd-step-btn" data-area-step="1" aria-label="${isLinearUnit ? "Metrajı artır" : "Alanı artır"}">+</button>
        </div>
        <div class="gd-presets" role="group" aria-label="${isLinearUnit ? "Hazır metraj seçenekleri" : "Hazır alan seçenekleri"}">
${presetsHtml}
        </div>
       </div>
       <div class="gd-calc-summary" aria-live="polite">
${primarySummaryRowsHtml}
       </div>
       <div class="gd-calc-actions">
        <a href="${escapeHtml(initWaHref)}" class="gd-wa-btn" target="_blank" rel="noopener">${waIcon}<span class="gd-wa-label">${area} ${escapeHtml(areaUnit)} için WhatsApp Stok ve Fiyat Sor</span></a>
        <a href="${escapeHtml(catDeptHref)}" class="gd-cat-link">Katalogda bu grubu gör &rarr;</a>
       </div>
      </div>

      <div class="gd-products-col">
${groupsHtml}
      </div>
     </div>
    </div>
   </div>
  </section>`;
    })
    .join("\n\n");

  const guideFaqs = buildGuideFaqs(catalog);
  const guideFaqsHtml = guideFaqs
    .map((f, idx) => `     <details class="gd-faq-item"${idx === 0 ? " open" : ""}>
      <summary>
       <span>${escapeHtml(f.q)}</span>
       ${chevDownIcon}
      </summary>
      <div class="gd-faq-body">
       <p>${escapeHtml(f.a)}</p>
      </div>
     </details>`)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#FFFFFF" />

<title>${escapeHtml(landing.guideSeoTitle || `${catalog.brand} Uygulama Rehberi ve m² Hesabı | İzmir Pervan`)}</title>
<meta name="description" content="${escapeHtml(landing.guideSeoDescription || landing.seoDescription)}" />
<meta name="author" content="Pervan Yapı Market &amp; Taahhüt" />
<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />

<!-- Open Graph -->
<meta property="og:type" content="website" />
<meta property="og:locale" content="tr_TR" />
<meta property="og:site_name" content="Pervan Yapı Market" />
<meta property="og:title" content="${escapeHtml(landing.guideSeoTitle || `${catalog.brand} Uygulama Rehberi ve m² Hesabı | İzmir Pervan`)}" />
<meta property="og:description" content="${escapeHtml(landing.guideSeoDescription || landing.seoDescription)}" />
<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
<meta property="og:image" content="${escapeHtml(ogImageAbs)}" />
<meta property="og:image:secure_url" content="${escapeHtml(ogImageAbs)}" />
<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escapeHtml(`Pervan Yapı | ${catalog.brand} ${guideHeading}`)}" />

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(landing.guideSeoTitle || `${catalog.brand} Uygulama Rehberi ve m² Hesabı | İzmir Pervan`)}" />
<meta name="twitter:description" content="${escapeHtml(landing.guideSeoDescription || landing.seoDescription)}" />
<meta name="twitter:image" content="${escapeHtml(ogImageAbs)}" />

<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap" />

<link rel="stylesheet" href="../css/pervan.css?v=37.1.0" />
<link rel="stylesheet" href="../css/pervan-brand-landing.css?v=27.50.0" />

<script type="application/ld+json">
${buildGuideJsonLd(catalog, guideFaqs)}
</script>
${headHashGuardScript}
</head>
<body class="rf-brand-page rf-catalog-page rf-guide-page" data-root-prefix="../" data-guide-canonical="${escapeHtml(canonicalUrl)}"${bodyThemeAttr}>

${renderHeader(catalog)}

<main class="bl-main">

 <header class="gd-context-bar" id="uygulama-rehberi">
  <div class="bl-wrap">
   <nav aria-label="Sayfa Yolu">
    <ol class="bl-crumb">
     <li><a href="/">Ana Sayfa</a></li>
     <li aria-hidden="true">/</li>
     <li><a href="${escapeHtml(catalog.brandPage)}">${escapeHtml(catalog.brandFull)}</a></li>
     <li aria-hidden="true">/</li>
     <li aria-current="page">Uygulama Rehberi</li>
    </ol>
   </nav>
   <div class="gd-context-row">
    <div class="gd-context-left">
${brandLogoRel ? `     <a href="${escapeHtml(catalog.brandPage)}" class="gd-brand-link" aria-label="${escapeHtml(catalog.brandFull)} Vitrini"><img src="../${escapeHtml(brandLogoRel)}" alt="${escapeHtml(catalog.brand)}" class="gd-brand-mini" width="${logoW}" height="${logoH}" decoding="async" /></a>\n     <span class="gd-context-sep" aria-hidden="true">/</span>\n     <h1 class="gd-context-h1"><span class="sr-only">${escapeHtml(catalog.brand)} </span>${escapeHtml(guideHeading)}</h1>` : `     <h1 class="gd-context-h1">${escapeHtml(catalog.brand)} ${escapeHtml(guideHeading)}</h1>`}
    </div>
    <a href="${escapeHtml(catalogPage)}" class="gd-context-catalog">Tüm ${catalog.products.length} Ürün Kataloğu &rarr;</a>
   </div>
  </div>
 </header>

 <nav class="bl-index" id="blGuideNav" aria-label="${escapeHtml(catalog.brand)} Uygulama Yüzeyleri">
  <div class="bl-wrap bl-index-inner">
   <div class="bl-index-links" id="blGuideNavLinks" role="tablist" aria-label="${escapeHtml(catalog.brand)} Yüzey Seçici">
${navLinksHtml}
   </div>
  </div>
 </nav>

 <div class="gd-body">
${sectionsHtml}
 </div>
 ${prePaintActivateScript}

 <section class="gd-faq" aria-label="${escapeHtml(catalog.brand)} Uygulama Rehberi Sıkça Sorulan Sorular">
  <div class="bl-wrap">
   <div class="gd-faq-grid">
    <div>
     <h2 class="gd-faq-title">Sıkça Sorulan Sorular</h2>
     <p class="gd-faq-lead">${profile.unitType === "volume" ? "Dozaj hesabı, çimento sınıfı seçimi ve Balçova, Urla, Çeşme şantiye teslimatı hakkında temel bilgiler." : (profile.unitType === "linear" ? "Hat metrajı, boru sınıfı seçimi ve Balçova, Urla, Çeşme şantiye teslimatı hakkında temel bilgiler." : (profile.unitType === "can" ? "Kutu hesabı, astar sırası ve Balçova, Urla, Çeşme stok teslimatı hakkında temel bilgiler." : "Sarfiyat hesabı, katman sırası ve Balçova, Urla, Çeşme şantiye teslimatı hakkında temel bilgiler."))}</p>
    </div>
    <div class="gd-faq-list">
${guideFaqsHtml}
    </div>
   </div>
  </div>
 </section>

 <section class="bl-cat-foot" aria-label="Katalog ve Stok Desteği">
  <div class="bl-wrap bl-cat-foot-inner">
   <div>
    <h2 class="bl-chapter-title">Metrajı paylaşın, ambalaj adedini çıkaralım</h2>
    <p class="bl-chapter-sub">Tüm ${catalog.products.length} ${escapeHtml(catalog.brand)} ürününü katalogda karşılaştırın veya Balçova ve Urla ekiplerimizden stok teyidi alın.</p>
   </div>
   <div class="bl-cat-foot-actions">
    <a href="${escapeHtml(catalogPage)}" class="bl-btn bl-btn-outline">Tüm ${catalog.products.length} Ürün Kataloğu</a>
    <a href="${escapeHtml(waHref)}" class="bl-btn bl-btn-primary" target="_blank" rel="noopener">${waIcon}<span>WhatsApp Stok Sor</span></a>
    <a href="${escapeHtml(catalog.brandPage)}" class="bl-cat-hub-link">${escapeHtml(catalog.brandFull)} Vitrini</a>
   </div>
  </div>
 </section>

</main>

${renderFooter(catalog)}

<script src="../js/pervan.js?v=37.3.0" defer></script>
<script src="../js/pervan-brand-landing.js?v=20.16.0" defer></script>
</body>
</html>
`;
}

function build() {
  const outDir = path.join(ROOT_DIR, "urun");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const manifestEntries = {};
  const migratedBrandPages = new Set();
  const allSeoCheckPages = [];
  const catalogPaths = [];
  const guidePaths = [];
  const seenManifestoTitles = new Map();
  const seenStatementOpeners = new Map();
  let totalGenerated = 0;
  let totalLandings = 0;
  let totalCatalogs = 0;
  let totalGuides = 0;

  for (const relFile of DATA_FILES) {
    const absFile = path.join(ROOT_DIR, relFile);
    const catalog = JSON.parse(fs.readFileSync(absFile, "utf8"));
    assertCatalog(catalog, relFile);
    if (catalog.brandPage) migratedBrandPages.add(catalog.brandPage.replace(/\.html$/, ""));

    // Cross-brand clone guard: prevent recycled manifesto titles and identical statementBody openers
    const mTitle = String((catalog.landing && catalog.landing.showcase && catalog.landing.showcase.manifestoTitle) || "").trim();
    if (mTitle) {
      const mNorm = mTitle.toLocaleLowerCase("tr-TR");
      if (seenManifestoTitles.has(mNorm)) {
        throw new Error(`[editorial:cross-brand] Cloned manifestoTitle "${mTitle}" shared by ${seenManifestoTitles.get(mNorm)} and ${catalog.brand}`);
      }
      seenManifestoTitles.set(mNorm, catalog.brand);
    }
    const sBody = String((catalog.landing && catalog.landing.statementBody) || "").trim();
    if (sBody) {
      const opener = sBody.split(/\s+/).slice(0, 4).join(" ").toLocaleLowerCase("tr-TR");
      if (seenStatementOpeners.has(opener)) {
        throw new Error(`[editorial:cross-brand] Cloned statementBody opener ("${opener}") shared by ${seenStatementOpeners.get(opener)} and ${catalog.brand}`);
      }
      seenStatementOpeners.set(opener, catalog.brand);
    }

    const productMap = new Map(catalog.products.map((p) => [p.id, p]));
    const brandPagesForGraph = [];

    for (const p of catalog.products) {
      const html = renderPdpHtml(catalog, p, productMap);

      // Structural guard: asset/css/js links inside /urun/ must use ../ so both file:// preview and /urun/<slug> HTTP resolve cleanly
      if (/(?:href|src)="(?:\/)?(?:css|js|assets)\//.test(html)) {
        throw new Error(`[${p.id}] Non-parent-relative asset path detected in generated PDP HTML`);
      }

      const pdpMain = (html.match(/<main[\s\S]*?<\/main>/) || [""])[0];
      if (!pdpMain.includes(`href="${catalog.brandPage}"`)) {
        throw new Error(`[${p.id}] PDP <main> missing return link to brand hub ${catalog.brandPage}`);
      }
      if (catalog.catalogPage && !pdpMain.includes(`href="${catalog.catalogPage}`)) {
        throw new Error(`[${p.id}] PDP <main> missing link to catalog ${catalog.catalogPage}`);
      }
      if (catalog.guidePage && !pdpMain.includes(`href="${catalog.guidePage}`)) {
        throw new Error(`[${p.id}] PDP <main> missing link to application guide ${catalog.guidePage}`);
      }

      const outPath = path.join(outDir, `${p.id}.html`);
      fs.writeFileSync(outPath, html, "utf8");
      brandPagesForGraph.push({ label: `pdp:${p.id}`, html });
      totalGenerated++;

      manifestEntries[p.id] = {
        brand: catalog.brand,
        brandPage: catalog.brandPage,
        catalogPage: catalog.catalogPage || null,
        guidePage: catalog.guidePage || null,
        canonical: `/urun/${p.id}`,
        title: p.seoTitle
      };
    }

    if (catalog.landing && catalog.landing.outputFile) {
      const landingHtml = renderBrandLandingHtml(catalog, productMap);

      if (/pervan-catalog\.css|pv-menu-pill|pv-filter-chip|pv-subnav/.test(landingHtml)) {
        throw new Error(`[landing:${catalog.brand}] Legacy catalog or chip navigation detected in generated landing HTML`);
      }
      const expectedReleases = (catalog.landing.showcase && catalog.landing.showcase.releases || []).length;
      const releaseCount = (landingHtml.match(/class="dk-rel-panel/g) || []).length;
      if (releaseCount !== expectedReleases) {
        throw new Error(`[landing:${catalog.brand}] Expected ${expectedReleases} flagship release panels, got ${releaseCount}`);
      }
      const landingMain = (landingHtml.match(/<main[\s\S]*?<\/main>/) || [""])[0];
      if (catalog.catalogPage && !landingMain.includes(`href="${catalog.catalogPage}"`)) {
        throw new Error(`[landing:${catalog.brand}] Missing link to full catalog ${catalog.catalogPage}`);
      }
      if (catalog.guidePage) {
        if (!landingMain.includes(`href="${catalog.guidePage}"`)) {
          throw new Error(`[landing:${catalog.brand}] Missing root link to application guide ${catalog.guidePage} inside <main>`);
        }
        for (const sys of catalog.landing.systems || []) {
          if (!landingMain.includes(`href="${catalog.guidePage}#${sys.id}"`)) {
            throw new Error(`[landing:${catalog.brand}] Missing direct Band 6 link to ${catalog.guidePage}#${sys.id}`);
          }
        }
      }

      const landingOutPath = path.join(ROOT_DIR, catalog.landing.outputFile);
      fs.writeFileSync(landingOutPath, landingHtml, "utf8");
      brandPagesForGraph.push({ label: `landing:${catalog.brand}`, html: landingHtml });
      totalLandings++;
    }

    if (catalog.landing && catalog.landing.catalogOutputFile && catalog.catalogPage) {
      const catalogHtml = renderBrandCatalogHtml(catalog);

      if (/pervan-catalog\.css|pv-menu-pill|pv-filter-chip|pv-subnav/.test(catalogHtml)) {
        throw new Error(`[catalog:${catalog.brand}] Legacy catalog or chip navigation detected in generated catalog HTML`);
      }
      if (/(?:href|src)="(?:\/)?(?:css|js|assets)\//.test(catalogHtml)) {
        throw new Error(`[catalog:${catalog.brand}] Non-parent-relative asset path detected in generated catalog HTML`);
      }
      const cardCount = (catalogHtml.match(/class="bl-card"/g) || []).length;
      if (cardCount !== catalog.products.length) {
        throw new Error(`[catalog:${catalog.brand}] Expected ${catalog.products.length} cards, got ${cardCount}`);
      }
      const catalogMain = (catalogHtml.match(/<main[\s\S]*?<\/main>/) || [""])[0];
      if ((catalogMain.match(new RegExp(`href="${catalog.brandPage}"`, "g")) || []).length < 2) {
        throw new Error(`[catalog:${catalog.brand}] Catalog <main> must have at least 2 return links to ${catalog.brandPage}`);
      }
      if (catalog.guidePage && !catalogMain.includes(`href="${catalog.guidePage}"`)) {
        throw new Error(`[catalog:${catalog.brand}] Catalog <main> missing link to ${catalog.guidePage}`);
      }

      const catalogOutPath = path.join(ROOT_DIR, catalog.landing.catalogOutputFile);
      fs.mkdirSync(path.dirname(catalogOutPath), { recursive: true });
      fs.writeFileSync(catalogOutPath, catalogHtml, "utf8");
      brandPagesForGraph.push({ label: `catalog:${catalog.brand}`, html: catalogHtml });
      catalogPaths.push(catalog.catalogPage);
      totalCatalogs++;
    }

    if (
      catalog.landing &&
      catalog.landing.guideOutputFile &&
      catalog.guidePage &&
      Array.isArray(catalog.landing.systems) &&
      catalog.landing.systems.length > 0
    ) {
      const guideHtml = renderBrandGuideHtml(catalog, productMap);

      if (/pervan-catalog\.css|pv-menu-pill|pv-filter-chip|pv-subnav/.test(guideHtml)) {
        throw new Error(`[guide:${catalog.brand}] Legacy catalog or chip navigation detected in generated guide HTML`);
      }
      if (/(?:href|src)="(?:\/)?(?:css|js|assets)\//.test(guideHtml)) {
        throw new Error(`[guide:${catalog.brand}] Non-parent-relative asset path detected in generated guide HTML`);
      }
      const sysSectionCount = (guideHtml.match(/class="gd-section(?:\s|")/g) || []).length;
      if (sysSectionCount !== catalog.landing.systems.length) {
        throw new Error(`[guide:${catalog.brand}] Expected ${catalog.landing.systems.length} guide sections, got ${sysSectionCount}`);
      }
      const guideMain = (guideHtml.match(/<main[\s\S]*?<\/main>/) || [""])[0];
      if ((guideMain.match(new RegExp(`href="${catalog.brandPage}"`, "g")) || []).length < 2) {
        throw new Error(`[guide:${catalog.brand}] Guide <main> must have at least 2 return links to ${catalog.brandPage}`);
      }
      if (catalog.catalogPage && !guideMain.includes(`href="${catalog.catalogPage}"`)) {
        throw new Error(`[guide:${catalog.brand}] Guide <main> missing link to ${catalog.catalogPage}`);
      }

      const guideOutPath = path.join(ROOT_DIR, catalog.landing.guideOutputFile);
      fs.mkdirSync(path.dirname(guideOutPath), { recursive: true });
      fs.writeFileSync(guideOutPath, guideHtml, "utf8");
      brandPagesForGraph.push({ label: `guide:${catalog.brand}`, html: guideHtml });
      guidePaths.push(catalog.guidePage);
      totalGuides++;
    }

    // Verify closed JSON-LD @id hierarchy and guard against invalid Product snippets
    const definedIds = new Set();
    const refIds = [];
    const PRODUCT_SCHEMA_TYPES = new Set(["Product", "ProductModel", "ProductGroup"]);
    const hasValidOfferPrice = (offers) => {
      const list = Array.isArray(offers) ? offers : [offers];
      return list.length > 0 && list.every((o) => {
        if (!o || typeof o !== "object") return false;
        const price = o.price ?? o.lowPrice ?? (o.priceSpecification && o.priceSpecification.price);
        return price !== undefined && price !== null && String(price).trim() !== "" && Number(price) > 0;
      });
    };
    const assertValidProductNodes = (val, label) => {
      if (!val || typeof val !== "object") return;
      if (Array.isArray(val)) {
        for (const item of val) assertValidProductNodes(item, label);
        return;
      }
      const types = Array.isArray(val["@type"]) ? val["@type"] : (val["@type"] ? [val["@type"]] : []);
      if (types.some((t) => PRODUCT_SCHEMA_TYPES.has(t))) {
        const hasValidOffers = Boolean(val.offers) && hasValidOfferPrice(val.offers);
        const hasReview = Boolean(val.review) || Boolean(val.aggregateRating);
        if (!hasValidOffers && !hasReview) {
          throw new Error(
            `[${label}] Invalid Product JSON-LD: Product schema requires priced offers (> 0), review, or aggregateRating`
          );
        }
      }
      for (const child of Object.values(val)) {
        if (child && typeof child === "object") assertValidProductNodes(child, label);
      }
    };
    const assertNoUiBullets = (html, label) => {
      const visible = html
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/kg\/m²·h⁰·⁵/g, "");
      if (/&middot;|&bull;|•|\s·\s/.test(visible)) {
        const hit = visible.match(/.{0,35}(?:&middot;|&bull;|•|\s·\s).{0,35}/);
        throw new Error(`[${label}] Disallowed UI bullet/middot separator detected: "${hit ? hit[0].trim() : ""}"`);
      }
    };
    const assertNoEmptyTextTags = (html, label) => {
      const mainPart = (html.match(/<main\b[\s\S]*?<\/main>/i) || [""])[0];
      const mainHit = mainPart.match(/<(h[1-6]|p|li|dt|dd)\b[^>]*>\s*<\/\1>/i);
      if (mainHit) {
        throw new Error(`[${label}] Empty <${mainHit[1]}> tag detected inside <main>: "${mainHit[0]}"`);
      }
      const outsideMain = mainPart ? html.replace(mainPart, "") : html;
      const sanitizedOutside = outsideMain
        .replace(/<h2\s+class="bl-sheet-title"\s+id="blSheetTitle"><\/h2>/gi, "")
        .replace(/<p\s+class="bl-sheet-surface"\s+id="blSheetSurface"><\/p>/gi, "");
      const outHit = sanitizedOutside.match(/<(h[1-6]|p|li|dt|dd)\b[^>]*>\s*<\/\1>/i);
      if (outHit) {
        throw new Error(`[${label}] Empty <${outHit[1]}> tag detected: "${outHit[0]}"`);
      }
    };
    for (const pg of brandPagesForGraph) {
      assertNoUiBullets(pg.html, pg.label);
      assertNoEmptyTextTags(pg.html, pg.label);
      const ldMatch = pg.html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
      if (!ldMatch) throw new Error(`[${pg.label}] Missing JSON-LD block`);
      const parsed = JSON.parse(ldMatch[1]);
      assertValidProductNodes(parsed, pg.label);
      for (const node of parsed["@graph"] || []) {
        if (node["@id"]) definedIds.add(node["@id"]);
        if (node.isPartOf && node.isPartOf["@id"]) {
          refIds.push({ from: pg.label, rel: "isPartOf", target: node.isPartOf["@id"] });
        }
        if (node.mainEntity && node.mainEntity["@id"]) {
          refIds.push({ from: pg.label, rel: "mainEntity", target: node.mainEntity["@id"] });
        }
        if (node.breadcrumb && node.breadcrumb["@id"]) {
          refIds.push({ from: pg.label, rel: "breadcrumb", target: node.breadcrumb["@id"] });
        }
        if (Array.isArray(node.hasPart)) {
          for (const hp of node.hasPart) {
            if (hp && hp["@id"]) refIds.push({ from: pg.label, rel: "hasPart", target: hp["@id"] });
          }
        }
      }
    }
    for (const ref of refIds) {
      if (!definedIds.has(ref.target)) {
        throw new Error(`[graph:${catalog.brand}] Dangling JSON-LD ${ref.rel} @id from ${ref.from} -> ${ref.target}`);
      }
    }
    const brandPhysics = catalog.landing && catalog.landing.showcase && catalog.landing.showcase.mosaic && catalog.landing.showcase.mosaic.physics;
    const isNonM2Brand = brandPhysics === "cimentas" || brandPhysics === "formul" || brandPhysics === "hakan";
    for (const pg of brandPagesForGraph) {
      allSeoCheckPages.push({
        label: pg.label,
        html: pg.html,
        brand: catalog.brand,
        forbidM2Heading: isNonM2Brand
      });
    }
  }

  const manifestPath = path.join(ROOT_DIR, "data", "pdp-manifest.json");
  fs.writeFileSync(
    manifestPath,
    JSON.stringify({ generatedCount: totalGenerated, catalogs: catalogPaths, guides: guidePaths, slugs: manifestEntries }, null, 2) + "\n",
    "utf8"
  );

  // Emit ES module slug Set for worker.js canonical 301 engine
  const slugList = Object.keys(manifestEntries).sort();
  assertNoOrphanStubs(outDir, new Set(slugList), migratedBrandPages);
  const pdpSlugsJs = `// Auto-generated by scripts/build-pdp.js — do not edit manually.\nexport default new Set(${JSON.stringify(slugList, null, 2)});\n`;
  fs.writeFileSync(path.join(ROOT_DIR, "pdp-slugs.js"), pdpSlugsJs, "utf8");

  // Sync brand landing lastmod dates + catalog + guide + PDP product URLs into sitemap.xml
  syncSitemap([...migratedBrandPages], [...catalogPaths, ...guidePaths], slugList);

  // Sync single-source DEALERS nav & footer across all 32 root HTML pages
  const rootSync = syncRootDealerMenus(ROOT_DIR);

  // Include 13 governed root pages under full SEO/NAP/OG/editorial guard, yetkili-bayilikler hub under entity/hub guard, and remaining roots in global uniqueness check
  const generatedLandingFiles = new Set([...migratedBrandPages].map((bp) => `${bp.replace(/^\/+/, "")}.html`));
  const entityLockedRoots = new Set(["yetkili-bayilikler.html"]);
  for (const rootFile of rootSync.rootFiles) {
    if (generatedLandingFiles.has(rootFile)) continue;
    const abs = path.join(ROOT_DIR, rootFile);
    const isGovernedRoot = GOVERNED_ROOT_PAGES.has(rootFile);
    const isRootEntityOnly = !isGovernedRoot && entityLockedRoots.has(rootFile);
    allSeoCheckPages.push({
      label: `root:${rootFile}`,
      rootFile,
      html: fs.readFileSync(abs, "utf8"),
      isGovernedRoot,
      isRootEntityOnly,
      isUniquenessOnly: !isGovernedRoot && !isRootEntityOnly
    });
  }
  assertSeoStandards(allSeoCheckPages, {
    migratedBrandPages: [...migratedBrandPages],
    rootFiles: rootSync.rootFiles
  });

  console.log(`Built ${totalLandings} brand showcase(s), ${totalCatalogs} full catalog(s), ${totalGuides} application guide(s), and ${totalGenerated} static PDP pages; guarded ${GOVERNED_ROOT_PAGES.size} governed root pages; synced ${rootSync.totalRootFiles} root HTML dealer menus (${rootSync.updatedCount} updated); updated data/pdp-manifest.json, pdp-slugs.js, and sitemap.xml.`);
}

function syncSitemap(landingPaths, catalogPaths, slugList) {
  const sitemapPath = path.join(ROOT_DIR, "sitemap.xml");
  if (!fs.existsSync(sitemapPath)) return;

  const today = new Date().toISOString().slice(0, 10);
  const blockLines = [
    "  <!-- PDP_PRODUCTS_START -->",
    ...catalogPaths.map(
      (catPath) => `  <url>
    <loc>${SITE_ORIGIN}${catPath}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>`
    ),
    ...slugList.map(
      (slug) => `  <url>
    <loc>${SITE_ORIGIN}/urun/${slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.80</priority>
  </url>`
    ),
    "  <!-- PDP_PRODUCTS_END -->"
  ];
  const newBlock = blockLines.join("\n");

  let xml = fs.readFileSync(sitemapPath, "utf8");
  for (const lp of landingPaths || []) {
    const escapedLoc = `${SITE_ORIGIN}${lp}`.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const landingRe = new RegExp(`(<loc>${escapedLoc}<\\/loc>\\s*<lastmod>)\\d{4}-\\d{2}-\\d{2}(<\\/lastmod>)`);
    xml = xml.replace(landingRe, `$1${today}$2`);
  }
  const markerRegex = /[ \t]*<!-- PDP_PRODUCTS_START -->[\s\S]*?<!-- PDP_PRODUCTS_END -->/;
  if (markerRegex.test(xml)) {
    xml = xml.replace(markerRegex, newBlock);
  } else {
    xml = xml.replace(/<\/urlset>\s*$/, `\n${newBlock}\n</urlset>\n`);
  }

  fs.writeFileSync(sitemapPath, xml, "utf8");
}

if (require.main === module) {
  build();
}

module.exports = {
  CANONICAL_STORES,
  GOVERNED_ROOT_PAGES,
  EDITORIAL_FORBIDDEN_RULES,
  assertSeoStandards,
  assertPageMainEditorialClean,
  checkEditorialTextRules,
  build
};

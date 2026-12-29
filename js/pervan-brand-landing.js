/* ==========================================================================
   PERVAN BRAND SHOWCASE, CATALOG & APPLICATION GUIDE CONTROLLER (v19.5)
   Powers /<brand-slug> (Hydrostatic cutaway, Cobalt flagship podium, Recipe sheet),
   /katalog/<brand> (In-place filtering + search), and /uygulama/<brand> (Live m²
   consumption calculator + sticky section scroll-spy).
   ========================================================================== */
(function () {
  "use strict";

  var rootPrefix = (document.body && document.body.getAttribute("data-root-prefix")) || "";

  /* Local file:// preview helper (zero effect on https://pervanyapi.com) */
  function toLocalHref(href) {
    if (window.location.protocol !== "file:") return href;
    if (!href || href.charAt(0) !== "/" || href.indexOf("//") === 0) return href;
    var hashIdx = href.indexOf("#");
    var hash = hashIdx !== -1 ? href.slice(hashIdx) : "";
    var noHash = hashIdx !== -1 ? href.slice(0, hashIdx) : href;
    var qIdx = noHash.indexOf("?");
    var query = qIdx !== -1 ? noHash.slice(qIdx) : "";
    var p = qIdx !== -1 ? noHash.slice(0, qIdx) : noHash;
    if (p === "/") return rootPrefix + "index.html" + query + hash;
    if (/\.[a-z0-9]+$/i.test(p)) return rootPrefix + p.slice(1) + query + hash;
    return rootPrefix + p.slice(1) + ".html" + query + hash;
  }

  if (window.location.protocol === "file:") {
    document.querySelectorAll('a[href^="/"]').forEach(function (a) {
      a.setAttribute("href", toLocalHref(a.getAttribute("href")));
    });
  }

  /* Application Scenario -> Calm Recipe Sheet / Drawer */
  var sheetBackdrop = document.getElementById("blSheetBackdrop");
  var sheetClose = document.getElementById("blSheetClose");
  var sheetTitle = document.getElementById("blSheetTitle");
  var sheetSurface = document.getElementById("blSheetSurface");
  var sheetWa = document.getElementById("blSheetWa");
  var sheetCatLink = document.getElementById("blSheetCatLink");
  var sheetPanels = Array.prototype.slice.call(
    document.querySelectorAll("[data-sheet-panel]")
  );
  var lastTrigger = null;

  function openRecipeSheet(sysId, triggerEl) {
    if (!sheetBackdrop) return;
    var matched = null;
    sheetPanels.forEach(function (panel) {
      var isMatch = panel.getAttribute("data-sheet-panel") === sysId;
      panel.classList.toggle("active", isMatch);
      if (isMatch) matched = panel;
    });
    if (!matched) return;

    lastTrigger = triggerEl || null;
    if (sheetTitle) sheetTitle.textContent = matched.getAttribute("data-title") || "";
    if (sheetSurface) sheetSurface.textContent = matched.getAttribute("data-surface") || "";
    if (sheetWa) sheetWa.setAttribute("href", matched.getAttribute("data-wa-href") || "#");
    if (sheetCatLink) {
      var directGuideHref = matched.getAttribute("data-guide-href") || "";
      var guideHref = directGuideHref || matched.getAttribute("data-cat-href") || "";
      if (guideHref) {
        sheetCatLink.setAttribute("href", toLocalHref(guideHref));
        if (directGuideHref) {
          var sysTitle = matched.getAttribute("data-title") || "";
          sheetCatLink.textContent = (sysTitle ? sysTitle + " " : "") + "m\u00b2 Hesaplay\u0131c\u0131y\u0131 A\u00e7 \u2192";
        }
        sheetCatLink.style.display = "";
      } else {
        sheetCatLink.style.display = "none";
      }
    }

    sheetBackdrop.classList.add("is-open");
    sheetBackdrop.setAttribute("aria-hidden", "false");
    document.body.classList.add("bl-sheet-open");
    if (sheetClose) sheetClose.focus();
  }

  function closeRecipeSheet() {
    if (!sheetBackdrop) return;
    sheetBackdrop.classList.remove("is-open");
    sheetBackdrop.setAttribute("aria-hidden", "true");
    document.body.classList.remove("bl-sheet-open");
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  document.querySelectorAll("[data-open-sys]").forEach(function (trigger) {
    trigger.addEventListener("click", function (e) {
      if (!sheetBackdrop) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      e.preventDefault();
      openRecipeSheet(trigger.getAttribute("data-open-sys"), trigger);
    });
  });

  if (sheetClose) sheetClose.addEventListener("click", closeRecipeSheet);
  if (sheetBackdrop) {
    sheetBackdrop.addEventListener("click", function (e) {
      if (e.target === sheetBackdrop) closeRecipeSheet();
    });
  }
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && sheetBackdrop && sheetBackdrop.classList.contains("is-open")) {
      closeRecipeSheet();
    }
  });

  /* Band 5: Giant Typographic Accordion (keep single row open for clean rhythm) */
  var whyItems = Array.prototype.slice.call(document.querySelectorAll("#dkWhyList .dk-why-item"));
  whyItems.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      whyItems.forEach(function (other) {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  /* Band 8: Portrait Applications Rail Arrows */
  var appRail = document.getElementById("dkAppRail");
  var appPrev = document.getElementById("dkAppPrev");
  var appNext = document.getElementById("dkAppNext");
  function scrollAppRail(dir) {
    if (!appRail) return;
    var step = Math.max(280, Math.round(appRail.clientWidth * 0.52));
    appRail.scrollBy({ left: dir * step, behavior: "smooth" });
  }
  if (appPrev) appPrev.addEventListener("click", function () { scrollAppRail(-1); });
  if (appNext) appNext.addEventListener("click", function () { scrollAppRail(1); });

  /* Band 9: Native Horizontal Touch/Trackpad/Drag Scroll-Snap Flagship Carousel + Prev/Next + Counter */
  var relStage = document.getElementById("dkRelStage");
  var relPanels = Array.prototype.slice.call(document.querySelectorAll("#dkRelStage [data-rel-panel]"));
  var relCounterStrong = document.querySelector("#dkRelCounter strong");
  var relPrev = document.getElementById("dkRelPrev");
  var relNext = document.getElementById("dkRelNext");
  var activeRelIdx = 0;

  function syncReleaseState(idx) {
    if (!relPanels.length) return;
    var clamped = Math.max(0, Math.min(relPanels.length - 1, idx));
    if (clamped === activeRelIdx) return;
    activeRelIdx = clamped;
    if (relCounterStrong) {
      relCounterStrong.textContent = (activeRelIdx + 1 < 10 ? "0" : "") + (activeRelIdx + 1);
    }
    relPanels.forEach(function (panel, i) {
      panel.classList.toggle("is-active", i === activeRelIdx);
    });
  }

  function scrollToRelease(nextIdx) {
    if (!relStage || !relPanels.length) return;
    var wrapped = ((nextIdx % relPanels.length) + relPanels.length) % relPanels.length;
    var targetLeft = wrapped * relStage.clientWidth;
    relStage.scrollTo({ left: targetLeft, behavior: prefersReduced ? "auto" : "smooth" });
    syncReleaseState(wrapped);
  }

  if (relPrev) relPrev.addEventListener("click", function () { scrollToRelease(activeRelIdx - 1); });
  if (relNext) relNext.addEventListener("click", function () { scrollToRelease(activeRelIdx + 1); });

  if (relStage && relPanels.length > 1) {
    /* Sync counter & active state live during native touch/trackpad horizontal scroll */
    var relScrollTick = false;
    relStage.addEventListener("scroll", function () {
      if (relScrollTick) return;
      relScrollTick = true;
      window.requestAnimationFrame(function () {
        relScrollTick = false;
        var w = relStage.clientWidth || 1;
        syncReleaseState(Math.round(relStage.scrollLeft / w));
      });
    }, { passive: true });

    /* Desktop mouse click-and-drag horizontal scrolling (preserves CTA link clicks) */
    var mouseDown = false;
    var mouseMoved = false;
    var startX = 0;
    var startScroll = 0;
    relStage.addEventListener("mousedown", function (e) {
      if (e.button !== 0 || e.target.closest("a, button")) return;
      mouseDown = true;
      mouseMoved = false;
      startX = e.clientX;
      startScroll = relStage.scrollLeft;
      relStage.classList.add("is-dragging");
    });
    window.addEventListener("mousemove", function (e) {
      if (!mouseDown) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) mouseMoved = true;
      relStage.scrollLeft = startScroll - dx;
    }, { passive: true });
    window.addEventListener("mouseup", function () {
      if (!mouseDown) return;
      mouseDown = false;
      relStage.classList.remove("is-dragging");
      if (mouseMoved) {
        var w = relStage.clientWidth || 1;
        var snapIdx = Math.round(relStage.scrollLeft / w);
        relStage.scrollTo({ left: snapIdx * w, behavior: "smooth" });
        syncReleaseState(snapIdx);
      }
    }, { passive: true });

    /* Subtle desktop 3D studio tilt on the active packaging bucket */
    var relCards = Array.prototype.slice.call(relStage.querySelectorAll(".dk-rel-card"));
    relCards.forEach(function (card) {
      var pack = card.querySelector(".dk-rel-pack");
      if (!pack) return;
      card.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" || mouseDown || prefersReduced) return;
        var rect = card.getBoundingClientRect();
        var nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
        var ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
        pack.style.setProperty("--dk-tilt-x", (-ny * 4.5).toFixed(2) + "deg");
        pack.style.setProperty("--dk-tilt-y", (nx * 5.5).toFixed(2) + "deg");
      }, { passive: true });
      card.addEventListener("pointerleave", function () {
        pack.style.setProperty("--dk-tilt-x", "0deg");
        pack.style.setProperty("--dk-tilt-y", "0deg");
      }, { passive: true });
    });
  }

  /* Quiet Post-Hero Floating Conversion Pill (Cosentino Corner Pattern) */
  var heroEl = document.getElementById("dkHero");
  var floatCta = document.getElementById("dkFloatCta");
  if (heroEl && floatCta && "IntersectionObserver" in window) {
    var heroObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          floatCta.classList.toggle("is-visible", !entry.isIntersecting);
        });
      },
      { threshold: 0.12 }
    );
    heroObs.observe(heroEl);
  }

  /* Calm Editorial Scroll Reveal (Reduced-Motion Safe) */
  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealNodes = Array.prototype.slice.call(document.querySelectorAll(".dk-reveal"));
  if (revealNodes.length > 0 && "IntersectionObserver" in window && !prefersReduced) {
    document.documentElement.classList.add("dk-js");
    var revObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -24px 0px" }
    );
    revealNodes.forEach(function (node) {
      var rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        node.classList.add("is-in");
      } else {
        revObs.observe(node);
      }
    });
  }

  /* Unified Catalog: In-Place Category Filtering + On-Demand Search (Zero Downward Jump) */
  var catalogAnchor = document.getElementById("katalog");
  var indexBar = document.getElementById("blIndex");
  var catalogBody = document.getElementById("blCatalogBody");
  var filterLinksWrap = document.getElementById("blIndexLinks");
  var filterBtns = Array.prototype.slice.call(
    document.querySelectorAll("#blIndexLinks [data-filter]")
  );
  var cards = Array.prototype.slice.call(
    document.querySelectorAll("#blCatalogGrid .bl-card")
  );
  var countEl = document.getElementById("blCatalogCount");
  var emptyEl = document.getElementById("blEmptyState");

  var searchToggle = document.getElementById("blIndexSearchBtn");
  var searchDrawer = document.getElementById("blSearchDrawer");
  var searchInput = document.getElementById("blSearchInput");
  var searchClear = document.getElementById("blSearchClear");
  var statusEl = document.getElementById("blSearchStatus");
  var statusText = document.getElementById("blSearchStatusText");
  var resetBtn = document.getElementById("blSearchReset");

  var activeFilter = "all";
  var activeFilterLabel = "Tümü";
  var activeSearch = "";

  function normalizeTr(str) {
    return (str || "")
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

  function renderCatalogState() {
    var normQ = normalizeTr(activeSearch);
    var hasQuery = normQ.length > 0;
    var tokens = hasQuery ? normQ.split(" ").filter(Boolean) : [];
    var visibleCount = 0;

    cards.forEach(function (card) {
      var dept = card.getAttribute("data-dept") || "";
      var hay = card.getAttribute("data-search") || "";
      var matchDept = activeFilter === "all" || dept === activeFilter;
      var matchQuery = !hasQuery || tokens.every(function (t) {
        return hay.indexOf(t) !== -1;
      });
      var show = matchDept && matchQuery;
      card.classList.toggle("is-hidden", !show);
      if (show) visibleCount++;
    });

    if (countEl) {
      if (activeFilter === "all" && !hasQuery) {
        countEl.textContent = cards.length + " ürün, Balçova ve Urla stoklarında";
      } else if (activeFilter !== "all" && !hasQuery) {
        countEl.textContent = visibleCount + " ürün (" + activeFilterLabel + ")";
      } else {
        countEl.textContent = visibleCount + " ürün listeleniyor";
      }
    }

    if (emptyEl) {
      emptyEl.classList.toggle("visible", visibleCount === 0);
    }

    if (statusEl && statusText) {
      statusEl.classList.toggle("visible", hasQuery);
      if (hasQuery) {
        statusText.textContent =
          visibleCount > 0
            ? '"' + activeSearch.trim() + '" için ' + visibleCount + " ürün"
            : '"' + activeSearch.trim() + '" için ürün bulunamadı';
      }
    }
  }

  function setFilter(filterId, keepScrollNearTop) {
    var matchedBtn = null;
    filterBtns.forEach(function (btn) {
      var isMatch = btn.getAttribute("data-filter") === filterId;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
      if (isMatch) {
        matchedBtn = btn;
        activeFilter = filterId;
        activeFilterLabel = btn.textContent.trim();
        if (filterLinksWrap && filterLinksWrap.scrollWidth > filterLinksWrap.clientWidth) {
          var targetLeft = btn.offsetLeft - (filterLinksWrap.clientWidth - btn.offsetWidth) / 2;
          filterLinksWrap.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
        }
      }
    });

    if (!matchedBtn) return;
    renderCatalogState();

    /* Only restore row 1 below the sticky bar if user scrolled deep into the grid */
    if (keepScrollNearTop && catalogBody) {
      var headerEl = document.getElementById("pvHeader");
      var barH = indexBar ? indexBar.offsetHeight : 54;
      var headerH = headerEl ? headerEl.offsetHeight : 0;
      var currentClearance = indexBar
        ? Math.max(indexBar.getBoundingClientRect().bottom, barH)
        : barH;
      var bodyTop = catalogBody.getBoundingClientRect().top;
      if (bodyTop < currentClearance - 4) {
        var rawTarget = Math.max(0, window.pageYOffset + bodyTop - barH);
        var scrollUpDist = window.pageYOffset - rawTarget;
        var headerWillShow =
          (headerEl && !headerEl.classList.contains("header--hidden")) ||
          scrollUpDist >= 24 ||
          rawTarget <= 60;
        var clearance = barH + (headerWillShow ? headerH : 0);
        window.scrollTo({
          top: Math.max(0, window.pageYOffset + bodyTop - clearance),
          behavior: "smooth"
        });
      }
    }
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setFilter(btn.getAttribute("data-filter") || "all", true);
    });
  });

  if (searchToggle && searchDrawer) {
    searchToggle.addEventListener("click", function () {
      var nextOpen = !searchDrawer.classList.contains("is-open");
      searchDrawer.classList.toggle("is-open", nextOpen);
      searchToggle.setAttribute("aria-expanded", nextOpen ? "true" : "false");
      if (nextOpen && searchInput) {
        searchInput.focus();
      } else if (!nextOpen) {
        activeSearch = "";
        if (searchInput) searchInput.value = "";
        renderCatalogState();
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", function (e) {
      var prevEmpty = normalizeTr(activeSearch).length === 0;
      activeSearch = e.target.value || "";
      var nowNonEmpty = normalizeTr(activeSearch).length > 0;
      if (prevEmpty && nowNonEmpty && activeFilter !== "all") {
        setFilter("all", false);
      } else {
        renderCatalogState();
      }
    });
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        activeSearch = "";
        searchInput.value = "";
        renderCatalogState();
        if (searchDrawer) searchDrawer.classList.remove("is-open");
        if (searchToggle) searchToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  if (searchClear) {
    searchClear.addEventListener("click", function () {
      activeSearch = "";
      if (searchInput) searchInput.value = "";
      renderCatalogState();
      if (searchDrawer) searchDrawer.classList.remove("is-open");
      if (searchToggle) searchToggle.setAttribute("aria-expanded", "false");
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      activeSearch = "";
      if (searchInput) searchInput.value = "";
      setFilter("all", false);
    });
  }

  /* Deep-link compatibility: #urun-<slug> redirect & #<deptId> category activation */
  var initialHash = (window.location.hash || "").replace(/^#/, "");
  if (initialHash.indexOf("urun-") === 0) {
    var legacySlug = initialHash.replace(/^urun-/, "");
    if (/^[a-z0-9-]+$/.test(legacySlug)) {
      window.location.replace(toLocalHref("/urun/" + legacySlug));
    }
  } else if (initialHash) {
    var deptBtn = filterBtns.find(function (b) {
      return b.getAttribute("data-filter") === initialHash;
    });
    if (deptBtn) {
      setFilter(initialHash, false);
    } else if (filterBtns.length === 0 && document.body) {
      var catalogUrl = document.body.getAttribute("data-catalog-url") || "";
      var deptIds = (document.body.getAttribute("data-dept-ids") || "").split(",");
      if (catalogUrl && deptIds.indexOf(initialHash) !== -1) {
        window.location.replace(toLocalHref(catalogUrl + "#" + initialHash));
      }
    }
  }

  /* Band 3: 2.5D Studio Architectural Hydrostatic Cutaway (Yalıtımsız vs. İsonem Bariyeri) */
  function initHydrophobicStages() {
    var stages = Array.prototype.slice.call(
      document.querySelectorAll('[data-dk-physics="hydrophobic"]')
    );
    if (!stages.length) return;

    function clamp(val, lo, hi) {
      return val < lo ? lo : val > hi ? hi : val;
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function rand(min, max) {
      return min + Math.random() * (max - min);
    }

    function makeSeededRand(seedInit) {
      var s = seedInit || 1337;
      return function () {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    }

    function roundRectPath(ctx, x, y, w, h, r) {
      var rad = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }

    /* Pre-bake multi-scale realistic concrete aggregate (gravel stones, sand, air voids, subtle hatching) */
    function makeConcreteTexture(isWet) {
      var sz = 144;
      var off = document.createElement("canvas");
      off.width = sz;
      off.height = sz;
      var c = off.getContext("2d");
      if (!c) return null;
      var rng = makeSeededRand(isWet ? 4219 : 4219);

      c.fillStyle = isWet ? "#19304B" : "#5E7186";
      c.fillRect(0, 0, sz, sz);

      /* Soft cementitious tonal mottling */
      for (var m = 0; m < 22; m++) {
        var mx = rng() * sz;
        var my = rng() * sz;
        var mr = 14 + rng() * 28;
        var mg = c.createRadialGradient(mx, my, 1, mx, my, mr);
        if (isWet) {
          mg.addColorStop(0, m % 2 === 0 ? "rgba(10, 24, 44, 0.24)" : "rgba(48, 86, 128, 0.14)");
        } else {
          mg.addColorStop(0, m % 2 === 0 ? "rgba(255, 255, 255, 0.065)" : "rgba(18, 34, 54, 0.11)");
        }
        mg.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = mg;
        c.fillRect(0, 0, sz, sz);
      }

      /* Coarse angular gravel aggregate pebbles with top highlight & underside pocket shadow */
      for (var p = 0; p < 34; p++) {
        var px = rng() * sz;
        var py = rng() * sz;
        var pr = 2.0 + rng() * 4.2;
        var sides = 5 + Math.floor(rng() * 3);
        var rot = rng() * Math.PI * 2;
        c.beginPath();
        for (var k = 0; k < sides; k++) {
          var ang = rot + (k / sides) * Math.PI * 2;
          var rr = pr * (0.68 + rng() * 0.42);
          var vx = px + Math.cos(ang) * rr;
          var vy = py + Math.sin(ang) * rr;
          if (k === 0) c.moveTo(vx, vy);
          else c.lineTo(vx, vy);
        }
        c.closePath();
        if (isWet) {
          c.fillStyle = p % 3 === 0 ? "rgba(62, 98, 138, 0.34)" : "rgba(10, 24, 42, 0.48)";
        } else {
          c.fillStyle = p % 3 === 0 ? "rgba(168, 186, 206, 0.26)" : "rgba(38, 54, 72, 0.34)";
        }
        c.fill();
        c.strokeStyle = isWet ? "rgba(120, 188, 255, 0.08)" : "rgba(255, 255, 255, 0.11)";
        c.lineWidth = 0.6;
        c.stroke();
      }

      /* Fine sand grains and microscopic air voids */
      for (var g = 0; g < 320; g++) {
        var gx = rng() * sz;
        var gy = rng() * sz;
        var gr = 0.45 + rng() * 1.15;
        if (g % 9 === 0) {
          /* Concrete air-void pinhole */
          c.fillStyle = isWet ? "rgba(4, 12, 24, 0.55)" : "rgba(16, 28, 44, 0.36)";
          c.beginPath();
          c.arc(gx, gy, gr * 0.9, 0, Math.PI * 2);
          c.fill();
        } else {
          c.fillStyle = g % 2 === 0
            ? (isWet ? "rgba(110, 182, 248, 0.07)" : "rgba(255, 255, 255, 0.09)")
            : (isWet ? "rgba(4, 14, 28, 0.28)" : "rgba(12, 26, 44, 0.16)");
          c.fillRect(gx, gy, gr, gr);
        }
      }

      /* Whisper-subtle architectural 45-degree section hatching */
      c.strokeStyle = isWet ? "rgba(115, 192, 255, 0.032)" : "rgba(255, 255, 255, 0.036)";
      c.lineWidth = 0.75;
      c.beginPath();
      for (var d = -sz; d < sz * 2; d += 14) {
        c.moveTo(d, 0);
        c.lineTo(d + sz, sz);
      }
      c.stroke();
      return off;
    }

    /* Pre-bake sandy mortar screed texture */
    function makeScreedTexture(isWet) {
      var sz = 96;
      var off = document.createElement("canvas");
      off.width = sz;
      off.height = sz;
      var c = off.getContext("2d");
      if (!c) return null;
      var rng = makeSeededRand(7823);
      c.fillStyle = isWet ? "#284566" : "#8698AD";
      c.fillRect(0, 0, sz, sz);
      for (var i = 0; i < 340; i++) {
        var x = rng() * sz, y = rng() * sz, r = 0.5 + rng() * 1.1;
        c.fillStyle = i % 2 === 0
          ? (isWet ? "rgba(130, 205, 255, 0.09)" : "rgba(255, 255, 255, 0.14)")
          : (isWet ? "rgba(6, 18, 36, 0.30)" : "rgba(24, 38, 56, 0.16)");
        c.fillRect(x, y, r, r);
      }
      return off;
    }

    /* Pre-bake warm Aegean travertine horizontal mineral veining texture */
    function makeTravertineTexture(isWet) {
      var w = 160, h = 64;
      var off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      var c = off.getContext("2d");
      if (!c) return null;
      var rng = makeSeededRand(9103);
      c.fillStyle = isWet ? "#97A8BC" : "#DFE6EE";
      c.fillRect(0, 0, w, h);

      /* Horizontal laminated travertine mineral veins */
      for (var v = 0; v < 26; v++) {
        var vy = rng() * h;
        var vh = 0.8 + rng() * 2.4;
        c.fillStyle = v % 2 === 0
          ? (isWet ? "rgba(42, 66, 94, 0.16)" : "rgba(120, 138, 160, 0.14)")
          : (isWet ? "rgba(200, 224, 248, 0.10)" : "rgba(255, 255, 255, 0.34)");
        c.fillRect(0, vy, w, vh);
      }
      /* Delicate travertine pores */
      for (var p = 0; p < 60; p++) {
        var px = rng() * w, py = rng() * h, pw = 1.5 + rng() * 5.0;
        c.fillStyle = isWet ? "rgba(24, 46, 72, 0.18)" : "rgba(105, 122, 142, 0.14)";
        c.fillRect(px, py, pw, 0.9);
      }
      return off;
    }

    var dryConcreteTile = makeConcreteTexture(false);
    var wetConcreteTile = makeConcreteTexture(true);
    var dryScreedTile = makeScreedTexture(false);
    var wetScreedTile = makeScreedTexture(true);
    var dryTravTile = makeTravertineTexture(false);
    var wetTravTile = makeTravertineTexture(true);

    stages.forEach(function (stage) {
      var canvas = stage.querySelector(".dk-physics-canvas");
      if (!canvas) return;
      var ctx = canvas.getContext("2d");
      if (!ctx) return;

      var titleEl = stage.querySelector(".dk-mosaic-dark-title");
      var hudEl = stage.querySelector(".dk-cutaway-hud");

      var dryConcPat = dryConcreteTile ? ctx.createPattern(dryConcreteTile, "repeat") : "#5E7186";
      var wetConcPat = wetConcreteTile ? ctx.createPattern(wetConcreteTile, "repeat") : "#19304B";
      var dryScrPat = dryScreedTile ? ctx.createPattern(dryScreedTile, "repeat") : "#8698AD";
      var wetScrPat = wetScreedTile ? ctx.createPattern(wetScreedTile, "repeat") : "#284566";
      var dryTravPat = dryTravTile ? ctx.createPattern(dryTravTile, "repeat") : "#DFE6EE";
      var wetTravPat = wetTravTile ? ctx.createPattern(wetTravTile, "repeat") : "#97A8BC";

      var width = 0;
      var height = 0;
      var dpr = 1;
      var isVisible = true;
      var rafId = 0;
      var lastTs = 0;
      var elapsed = 0;

      var splitFrac = 0.46;
      var targetFrac = 0.46;
      var userInteracted = false;
      var isPointerOver = false;
      var isDragging = false;
      var dragStartX = 0;
      var dragStartY = 0;
      var handleHover = 0;

      var geom = {
        sx: 24,
        sw: 320,
        perspInset: 20,
        deckTop: 220,
        deckDepth: 30,
        rainTop: 150,
        tileTop: 250,
        tileH: 26,
        screedTop: 276,
        screedH: 26,
        slabTop: 302,
        slabH: 112,
        slabBot: 414,
        pillY: 165,
        tileCount: 4,
        jointW: 8,
        joints: [],
        rebars: [],
        fissures: [],
        efflorescence: [],
        blisters: [],
        compact: false
      };

      var rainDrops = [];
      var beads = [];
      var edgeRunoff = [];
      var splashes = [];
      var soffitDrips = [];
      var soffitRipples = [];
      var seepagePulses = [];

      /* Project a normalized top-deck point (u: 0..1 across width, z: 0=back..1=front lip) into 2.5D canvas px */
      function deckPoint(u, z) {
        var inset = geom.perspInset * (1 - z);
        var x = geom.sx + inset + u * (geom.sw - inset * 2);
        var y = lerp(geom.deckTop, geom.tileTop, z);
        return { x: x, y: y, scale: lerp(0.68, 1.0, z) };
      }

      function computeGeometry() {
        var titleH = titleEl ? titleEl.offsetHeight : (width >= 960 ? 156 : 138);
        var hudH = hudEl ? hudEl.offsetHeight : 56;
        var padX = width >= 960 ? 52 : 22;
        geom.compact = width < 480;

        var safeTop = titleH + (width >= 960 ? 18 : 10);
        var safeBot = height - hudH - (width >= 960 ? 24 : 14);
        var availH = Math.max(250, safeBot - safeTop);

        geom.sx = padX;
        geom.sw = Math.max(220, width - padX * 2);
        geom.perspInset = width >= 620 ? 28 : 16;

        var rainH = availH * 0.19;
        geom.deckDepth = Math.round(clamp(availH * 0.105, 24, 38));
        geom.tileH = Math.round(clamp(availH * 0.085, 20, 30));
        geom.screedH = Math.round(clamp(availH * 0.088, 20, 30));
        geom.slabH = Math.round(clamp(availH * 0.34, 86, 148));
        var dripSpace = Math.round(clamp(availH * 0.115, 34, 56));

        var blockH = 32 + rainH + geom.deckDepth + geom.tileH + geom.screedH + geom.slabH + dripSpace;
        var startY = safeTop + Math.max(0, (availH - blockH) * 0.42);

        geom.pillY = Math.round(startY + 12);
        geom.rainTop = Math.round(startY + 32);
        geom.deckTop = Math.round(geom.rainTop + rainH);
        geom.tileTop = geom.deckTop + geom.deckDepth;
        geom.screedTop = geom.tileTop + geom.tileH;
        geom.slabTop = geom.screedTop + geom.screedH;
        geom.slabBot = geom.slabTop + geom.slabH;

        geom.tileCount = width >= 620 ? 5 : 4;
        geom.jointW = width >= 620 ? 9 : 7;
        var totalJointW = geom.jointW * (geom.tileCount - 1);
        var tileW = (geom.sw - totalJointW) / geom.tileCount;

        geom.joints = [];
        for (var i = 0; i < geom.tileCount - 1; i++) {
          var jx = geom.sx + tileW * (i + 1) + geom.jointW * i;
          geom.joints.push({
            x: jx,
            cx: jx + geom.jointW * 0.5,
            u: (jx + geom.jointW * 0.5 - geom.sx) / geom.sw,
            w: geom.jointW,
            phase: i * 1.45 + 0.3
          });
        }

        /* Deterministic branching micro-fissures & mineral efflorescence under each joint */
        var rng = makeSeededRand(5501);
        geom.fissures = [];
        geom.efflorescence = [];
        geom.blisters = [];
        for (var j = 0; j < geom.joints.length; j++) {
          var jt = geom.joints[j];
          /* 3 organic jagged capillary paths per grout joint */
          for (var b = -1; b <= 1; b++) {
            var pts = [{ x: jt.cx + b * 1.5, y: geom.screedTop + 2 }];
            var cx = jt.cx + b * 2.5;
            var cy = geom.screedTop + 2;
            var segs = 7;
            var stepY = (geom.slabBot - cy - 4) / segs;
            for (var s = 1; s <= segs; s++) {
              cx += b * (2.5 + rng() * 4.5) + (rng() - 0.5) * 9.5;
              cy += stepY;
              pts.push({ x: cx, y: cy });
            }
            geom.fissures.push({
              jointIdx: j,
              pts: pts,
              width: b === 0 ? 1.25 : 0.85,
              alpha: b === 0 ? 0.52 : 0.34
            });
          }
          /* Mineral salt efflorescence specks near damp concrete zone */
          for (var e = 0; e < 10; e++) {
            var ang = rng() * Math.PI;
            var dist = geom.slabH * (0.34 + rng() * 0.54);
            geom.efflorescence.push({
              x: jt.cx + Math.cos(ang) * dist * 0.82,
              y: geom.slabTop + Math.min(geom.slabH - 6, Math.sin(ang) * dist * 0.88),
              r: 1.0 + rng() * 2.6,
              alpha: 0.14 + rng() * 0.24
            });
          }
          /* Subtle blistering damp soffit swellings directly under leaking zones */
          geom.blisters.push({
            x: jt.cx + (rng() - 0.5) * 14,
            w: 22 + rng() * 26,
            h: 2.2 + rng() * 2.4
          });
        }

        geom.rebars = [];
        var rebarCount = width >= 620 ? 7 : 5;
        var rebarMargin = geom.sw * 0.085;
        var rebarStep = (geom.sw - rebarMargin * 2) / Math.max(1, rebarCount - 1);
        var rebarY = geom.slabTop + geom.slabH * 0.67;
        for (var r = 0; r < rebarCount; r++) {
          geom.rebars.push({
            x: geom.sx + rebarMargin + rebarStep * r,
            y: rebarY,
            r: width >= 620 ? 4.8 : 4.0
          });
        }
      }

      function seedParticles() {
        rainDrops = [];
        var rainCount = width >= 620 ? 38 : 26;
        for (var i = 0; i < rainCount; i++) {
          rainDrops.push({
            u: rand(0.03, 0.97),
            z: rand(0.12, 0.96),
            y: rand(0, 1),
            speed: rand(0.95, 1.55),
            len: rand(12, 22),
            alpha: rand(0.22, 0.54),
            thick: rand(0.85, 1.45)
          });
        }

        /* 2.5D top-deck hydrophobic crystal water beads */
        beads = [];
        for (var b = 0; b < 18; b++) {
          beads.push({
            u: rand(0.48, 0.95),
            z: rand(0.14, 0.94),
            r: rand(2.3, 4.9),
            vx: rand(0.008, 0.022),
            vz: rand(0.015, 0.045),
            wobble: rand(0, Math.PI * 2)
          });
        }

        edgeRunoff = [];
        splashes = [];
        soffitRipples = [];

        soffitDrips = [];
        for (var d = 0; d < 6; d++) {
          soffitDrips.push({
            jointIdx: d % Math.max(1, geom.joints.length),
            offset: rand(-16, 16),
            phase: rand(0, 1),
            speed: rand(0.22, 0.36),
            size: rand(2.8, 4.4)
          });
        }

        seepagePulses = [];
        for (var s = 0; s < 16; s++) {
          seepagePulses.push({
            fissureIdx: s % Math.max(1, geom.fissures.length),
            prog: rand(0, 1),
            speed: rand(0.18, 0.34),
            rad: rand(1.4, 2.7)
          });
        }
      }

      function spawnRainImpact(u, z, onDrySide) {
        var pt = deckPoint(u, z);
        if (splashes.length < 30) {
          if (onDrySide) {
            for (var k = 0; k < 2; k++) {
              splashes.push({
                x: pt.x,
                y: pt.y - 2,
                vx: rand(-26, 44),
                vy: rand(-52, -24),
                r: rand(1.0, 1.9) * pt.scale,
                age: 0,
                maxAge: rand(0.32, 0.54),
                dry: true,
                floorY: pt.y - 1
              });
            }
          } else {
            splashes.push({
              x: pt.x,
              y: pt.y,
              vx: 0,
              vy: 0,
              r: 2 * pt.scale,
              age: 0,
              maxAge: 0.44,
              dry: false,
              floorY: pt.y
            });
          }
        }
        if (onDrySide && beads.length < 26 && Math.random() < 0.38) {
          beads.push({
            u: clamp(u, 0.04, 0.96),
            z: clamp(z, 0.12, 0.95),
            r: rand(2.0, 3.8),
            vx: rand(0.008, 0.022),
            vz: rand(0.012, 0.036),
            wobble: rand(0, Math.PI * 2)
          });
        }
      }

      function resizeStage() {
        width = stage.clientWidth || 0;
        height = stage.clientHeight || 0;
        if (width < 10 || height < 10) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        computeGeometry();
        if (!rainDrops.length) seedParticles();
      }

      /* Trace a crisp 2.5D top-deck trapezoid path for clipping or filling */
      function deckPath(ctx) {
        var tl = deckPoint(0, 0);
        var tr = deckPoint(1, 0);
        var br = deckPoint(1, 1);
        var bl = deckPoint(0, 1);
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.lineTo(bl.x, bl.y);
        ctx.closePath();
      }

      /* Build an organic multi-lobed damp moisture plume path under a leaking grout joint */
      function organicPlumePath(ctx, cx, topY, rx, ry, phase) {
        ctx.beginPath();
        var steps = 28;
        for (var i = 0; i <= steps; i++) {
          var a = (i / steps) * Math.PI * 2;
          var lobe = 1.0
            + 0.14 * Math.sin(a * 3.0 + phase)
            + 0.09 * Math.cos(a * 5.0 - phase * 1.4 + elapsed * 0.45)
            + 0.05 * Math.sin(a * 7.0 + elapsed * 0.8);
          var px = cx + Math.cos(a) * rx * lobe;
          var py = topY + Math.sin(a) * ry * lobe;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }

      function drawBackdropStudio() {
        ctx.save();
        /* Soft top-left directional studio key light cone */
        var keyLight = ctx.createRadialGradient(
          geom.sx + geom.sw * 0.18,
          geom.rainTop - 30,
          10,
          geom.sx + geom.sw * 0.42,
          geom.slabTop,
          geom.sw * 0.92
        );
        keyLight.addColorStop(0, "rgba(64, 168, 255, 0.15)");
        keyLight.addColorStop(0.5, "rgba(0, 92, 184, 0.08)");
        keyLight.addColorStop(1, "rgba(2, 20, 44, 0)");
        ctx.fillStyle = keyLight;
        ctx.fillRect(0, 0, width, height);

        /* Whisper-subtle architectural coordinate grid */
        ctx.strokeStyle = "rgba(150, 210, 255, 0.038)";
        ctx.lineWidth = 1;
        var step = width >= 720 ? 48 : 36;
        ctx.beginPath();
        for (var gx = geom.sx; gx <= geom.sx + geom.sw; gx += step) {
          ctx.moveTo(Math.round(gx) + 0.5, geom.rainTop - 16);
          ctx.lineTo(Math.round(gx) + 0.5, geom.slabBot + 42);
        }
        for (var gy = geom.rainTop; gy <= geom.slabBot + 38; gy += step) {
          ctx.moveTo(geom.sx, Math.round(gy) + 0.5);
          ctx.lineTo(geom.sx + geom.sw, Math.round(gy) + 0.5);
        }
        ctx.stroke();
        ctx.restore();
      }

      /* Draw one realistic domed crystal bead on the 2.5D terrace top deck */
      function drawCrystalBead(x, y, r, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;
        /* Grounded dark refraction shadow + tiny forward caustic glow */
        ctx.fillStyle = "rgba(2, 34, 72, 0.42)";
        ctx.beginPath();
        ctx.ellipse(x + r * 0.12, y + r * 0.18, r * 1.05, r * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(140, 236, 255, 0.36)";
        ctx.beginPath();
        ctx.ellipse(x + r * 0.28, y + r * 0.24, r * 0.62, r * 0.20, 0, 0, Math.PI * 2);
        ctx.fill();

        /* High-contact-angle crystal water dome */
        var cy = y - r * 0.42;
        var bg = ctx.createRadialGradient(x - r * 0.30, cy - r * 0.26, r * 0.10, x, cy, r * 1.15);
        bg.addColorStop(0, "rgba(255, 255, 255, 0.98)");
        bg.addColorStop(0.28, "rgba(198, 244, 255, 0.84)");
        bg.addColorStop(0.68, "rgba(0, 146, 222, 0.52)");
        bg.addColorStop(0.92, "rgba(145, 232, 255, 0.86)");
        bg.addColorStop(1, "rgba(255, 255, 255, 0.55)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(x, cy, r * 1.06, r * 0.84, 0, 0, Math.PI * 2);
        ctx.fill();

        /* Internal lower refracted bounce arc */
        ctx.strokeStyle = "rgba(175, 242, 255, 0.72)";
        ctx.lineWidth = Math.max(0.7, r * 0.16);
        ctx.beginPath();
        ctx.arc(x, cy + r * 0.05, r * 0.72, 0.32, Math.PI - 0.32);
        ctx.stroke();

        /* Razor-sharp studio key catchlight */
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(x - r * 0.34, cy - r * 0.28, Math.max(0.85, r * 0.24), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      /* Draw a realistic pendant teardrop with surface-tension neck clinging to wet soffit */
      function drawPendantDrop(x, ceilingY, size, phase) {
        ctx.save();
        if (phase < 0.48) {
          var t = phase / 0.48;
          var r = size * (0.34 + 0.66 * t);
          var neckLen = r * (0.6 + 1.45 * t * t);
          var bulbY = ceilingY + neckLen + r * 0.35;

          var g = ctx.createRadialGradient(x - r * 0.25, bulbY - r * 0.2, r * 0.1, x, bulbY, r * 1.2);
          g.addColorStop(0, "rgba(235, 250, 255, 0.92)");
          g.addColorStop(0.5, "rgba(96, 198, 250, 0.78)");
          g.addColorStop(1, "rgba(22, 108, 186, 0.65)");
          ctx.fillStyle = g;

          ctx.beginPath();
          ctx.moveTo(x - r * 0.92, ceilingY);
          ctx.bezierCurveTo(
            x - r * 0.22, ceilingY + neckLen * 0.55,
            x - r * 0.98, bulbY - r * 0.35,
            x, bulbY + r * 0.92
          );
          ctx.bezierCurveTo(
            x + r * 0.98, bulbY - r * 0.35,
            x + r * 0.22, ceilingY + neckLen * 0.55,
            x + r * 0.92, ceilingY
          );
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
          ctx.beginPath();
          ctx.arc(x - r * 0.28, bulbY - r * 0.15, Math.max(0.7, r * 0.22), 0, Math.PI * 2);
          ctx.fill();
        } else {
          var ft = (phase - 0.48) / 0.52;
          var dy = ceilingY + 6 + ft * ft * 44;
          var alpha = clamp((1 - ft) * 1.15, 0, 0.9);
          var r2 = size * 0.78;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = "rgba(155, 228, 255, 0.88)";
          ctx.beginPath();
          ctx.moveTo(x, dy - r2 * 1.85);
          ctx.bezierCurveTo(x + r2 * 0.95, dy - r2 * 0.2, x + r2 * 0.9, dy + r2, x, dy + r2);
          ctx.bezierCurveTo(x - r2 * 0.9, dy + r2, x - r2 * 0.95, dy - r2 * 0.2, x, dy - r2 * 1.85);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      /* Draw 2.5D perspective top terrace deck + front architectural cross-section for ONE side */
      function drawSectionState(isProtected, splitX) {
        var sx = geom.sx;
        var sw = geom.sw;
        var tileCount = geom.tileCount;
        var jointW = geom.jointW;
        var tileW = (sw - jointW * (tileCount - 1)) / tileCount;

        ctx.save();
        /* Perspective-accurate split clip across both the 2.5D top deck and vertical front cutaway */
        var splitTop = deckPoint(splitFrac, 0);
        ctx.beginPath();
        if (!isProtected) {
          ctx.moveTo(0, 0);
          ctx.lineTo(splitTop.x, 0);
          ctx.lineTo(splitTop.x, geom.deckTop);
          ctx.lineTo(splitX, geom.tileTop);
          ctx.lineTo(splitX, height);
          ctx.lineTo(0, height);
        } else {
          ctx.moveTo(splitTop.x, 0);
          ctx.lineTo(width, 0);
          ctx.lineTo(width, height);
          ctx.lineTo(splitX, height);
          ctx.lineTo(splitX, geom.tileTop);
          ctx.lineTo(splitTop.x, geom.deckTop);
        }
        ctx.closePath();
        ctx.clip();

        /* Grounded architectural drop shadow beneath slab soffit */
        var shGrad = ctx.createLinearGradient(0, geom.slabBot, 0, geom.slabBot + 36);
        shGrad.addColorStop(0, "rgba(1, 10, 24, 0.58)");
        shGrad.addColorStop(1, "rgba(1, 10, 24, 0)");
        ctx.fillStyle = shGrad;
        ctx.fillRect(sx + 6, geom.slabBot, sw - 12, 36);

        /* === 2.5D PERSPECTIVE TOP TERRACE DECK === */
        ctx.save();
        deckPath(ctx);
        ctx.clip();
        ctx.fillStyle = isProtected ? dryTravPat : wetTravPat;
        ctx.fillRect(sx, geom.deckTop, sw, geom.deckDepth);

        /* Perspective aerial-depth shading across top terrace tiles */
        var deckLight = ctx.createLinearGradient(0, geom.deckTop, 0, geom.tileTop);
        if (isProtected) {
          deckLight.addColorStop(0, "rgba(18, 42, 74, 0.34)");
          deckLight.addColorStop(0.55, "rgba(255, 255, 255, 0.14)");
          deckLight.addColorStop(1, "rgba(255, 255, 255, 0.28)");
        } else {
          deckLight.addColorStop(0, "rgba(10, 28, 54, 0.54)");
          deckLight.addColorStop(0.6, "rgba(22, 54, 92, 0.26)");
          deckLight.addColorStop(1, "rgba(32, 78, 128, 0.20)");
        }
        ctx.fillStyle = deckLight;
        ctx.fillRect(sx, geom.deckTop, sw, geom.deckDepth);

        /* Horizontal foreshortened tile course seam at ~52% depth */
        var midL = deckPoint(0, 0.52);
        var midR = deckPoint(1, 0.52);
        ctx.strokeStyle = isProtected ? "rgba(116, 136, 158, 0.52)" : "rgba(16, 48, 86, 0.82)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(midL.x, midL.y);
        ctx.lineTo(midR.x, midR.y);
        ctx.stroke();

        /* Receding perspective grout lines matching exact front-face grout joints */
        for (var gj = 0; gj < geom.joints.length; gj++) {
          var uJ = geom.joints[gj].u;
          var backP = deckPoint(uJ, 0);
          var frontP = deckPoint(uJ, 1);
          ctx.strokeStyle = isProtected ? "rgba(130, 148, 168, 0.65)" : "rgba(14, 48, 88, 0.92)";
          ctx.lineWidth = geom.jointW * 0.52;
          ctx.beginPath();
          ctx.moveTo(backP.x, backP.y);
          ctx.lineTo(frontP.x, frontP.y);
          ctx.stroke();

          if (!isProtected) {
            /* Darkened pooling water sheen collecting along unprotected perspective grout lines */
            ctx.strokeStyle = "rgba(96, 194, 255, 0.44)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(backP.x, backP.y);
            ctx.lineTo(frontP.x, frontP.y);
            ctx.stroke();
          }
        }

        if (!isProtected) {
          /* Spreading dark standing wet puddle across unprotected terrace top deck */
          var puddle = ctx.createRadialGradient(
            sx + sw * 0.25, geom.deckTop + geom.deckDepth * 0.65, 8,
            sx + sw * 0.28, geom.deckTop + geom.deckDepth * 0.65, sw * 0.48
          );
          puddle.addColorStop(0, "rgba(28, 92, 162, 0.44)");
          puddle.addColorStop(0.6, "rgba(44, 126, 206, 0.28)");
          puddle.addColorStop(1, "rgba(20, 62, 114, 0.14)");
          ctx.fillStyle = puddle;
          ctx.fillRect(sx, geom.deckTop, sw, geom.deckDepth);
        } else {
          /* Transparent İsonem Liquid Glass optical glaze + gliding studio reflection across top deck */
          var glaze = ctx.createLinearGradient(0, geom.deckTop, 0, geom.tileTop);
          glaze.addColorStop(0, "rgba(0, 184, 244, 0.14)");
          glaze.addColorStop(0.55, "rgba(180, 240, 255, 0.18)");
          glaze.addColorStop(1, "rgba(0, 198, 255, 0.34)");
          ctx.fillStyle = glaze;
          ctx.fillRect(sx, geom.deckTop, sw, geom.deckDepth);

          /* Diagonal studio gloss band sweeping gently over liquid-glass surface */
          var glossU = (elapsed * 0.20) % 1.6 - 0.3;
          var glossX = sx + sw * glossU;
          var glossGrad = ctx.createLinearGradient(glossX - 64, geom.deckTop, glossX + 64, geom.tileTop);
          glossGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
          glossGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.42)");
          glossGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = glossGrad;
          ctx.fillRect(sx, geom.deckTop, sw, geom.deckDepth);
        }
        ctx.restore();

        /* Crisp rim stroke along top back edge of terrace deck */
        ctx.strokeStyle = isProtected ? "rgba(180, 238, 255, 0.34)" : "rgba(160, 196, 232, 0.18)";
        ctx.lineWidth = 1;
        deckPath(ctx);
        ctx.stroke();

        /* === LAYER 3: REINFORCED CONCRETE SLAB (BETONARME) === */
        ctx.save();
        roundRectPath(ctx, sx, geom.slabTop - 2, sw, geom.slabH + 2, 7);
        ctx.clip();
        ctx.fillStyle = dryConcPat;
        ctx.fillRect(sx, geom.slabTop, sw, geom.slabH);

        /* Contact ambient occlusion right below screed bed + subtle underside depth */
        var concAO = ctx.createLinearGradient(0, geom.slabTop, 0, geom.slabBot);
        concAO.addColorStop(0, "rgba(4, 14, 30, 0.42)");
        concAO.addColorStop(0.11, "rgba(4, 14, 30, 0)");
        concAO.addColorStop(0.75, "rgba(4, 14, 30, 0.08)");
        concAO.addColorStop(1, "rgba(3, 12, 26, 0.44)");
        ctx.fillStyle = concAO;
        ctx.fillRect(sx, geom.slabTop, sw, geom.slabH);

        if (!isProtected) {
          /* Organic multi-lobed advancing dampness front under every unprotected grout joint */
          for (var j = 0; j < geom.joints.length; j++) {
            var jt = geom.joints[j];
            var breath = 0.90 + 0.10 * Math.sin(elapsed * 1.05 + jt.phase);
            var rx = geom.slabH * 0.72 * breath;
            var ry = geom.slabH * 0.92 * breath;

            ctx.save();
            organicPlumePath(ctx, jt.cx, geom.slabTop + geom.slabH * 0.14, rx, ry, jt.phase);
            ctx.clip();
            ctx.fillStyle = wetConcPat;
            ctx.globalAlpha = 0.92;
            ctx.fillRect(sx, geom.slabTop, sw, geom.slabH);

            var wetCore = ctx.createRadialGradient(
              jt.cx, geom.slabTop + 4, 4,
              jt.cx, geom.slabTop + geom.slabH * 0.32, ry * 1.05
            );
            wetCore.addColorStop(0, "rgba(10, 32, 62, 0.76)");
            wetCore.addColorStop(0.62, "rgba(18, 48, 86, 0.45)");
            wetCore.addColorStop(0.92, "rgba(245, 158, 11, 0.14)");
            wetCore.addColorStop(1, "rgba(18, 48, 86, 0)");
            ctx.fillStyle = wetCore;
            ctx.fillRect(sx, geom.slabTop, sw, geom.slabH);
            ctx.restore();
          }

          /* Organic branching micro-fissures carrying capillary water through concrete */
          for (var f = 0; f < geom.fissures.length; f++) {
            var fis = geom.fissures[f];
            ctx.strokeStyle = "rgba(116, 202, 255, " + fis.alpha.toFixed(2) + ")";
            ctx.lineWidth = fis.width;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.beginPath();
            for (var k = 0; k < fis.pts.length; k++) {
              if (k === 0) ctx.moveTo(fis.pts[k].x, fis.pts[k].y);
              else ctx.lineTo(fis.pts[k].x, fis.pts[k].y);
            }
            ctx.stroke();
          }

          /* Animated travelling water molecules following the exact branching micro-fissures */
          for (var sp = 0; sp < seepagePulses.length; sp++) {
            var p = seepagePulses[sp];
            var pf = geom.fissures[p.fissureIdx];
            if (!pf || pf.pts.length < 2) continue;
            var segFloat = p.prog * (pf.pts.length - 1);
            var segIdx = Math.min(pf.pts.length - 2, Math.floor(segFloat));
            var segT = segFloat - segIdx;
            var px = lerp(pf.pts[segIdx].x, pf.pts[segIdx + 1].x, segT);
            var py = lerp(pf.pts[segIdx].y, pf.pts[segIdx + 1].y, segT);
            var pAlpha = Math.sin(p.prog * Math.PI) * 0.78;
            ctx.fillStyle = "rgba(155, 224, 255, " + pAlpha.toFixed(3) + ")";
            ctx.beginPath();
            ctx.arc(px, py, p.rad, 0, Math.PI * 2);
            ctx.fill();
          }

          /* Mineral salt efflorescence (tuz kusması) specks crystallizing in damp concrete */
          for (var ef = 0; ef < geom.efflorescence.length; ef++) {
            var eff = geom.efflorescence[ef];
            ctx.fillStyle = "rgba(226, 238, 250, " + eff.alpha.toFixed(2) + ")";
            ctx.beginPath();
            ctx.arc(eff.x, eff.y, eff.r, 0, Math.PI * 2);
            ctx.fill();
          }

          /* Darkened damp soffit ceiling band */
          var sofGrad = ctx.createLinearGradient(0, geom.slabBot - 18, 0, geom.slabBot);
          sofGrad.addColorStop(0, "rgba(10, 26, 48, 0)");
          sofGrad.addColorStop(1, "rgba(8, 24, 46, 0.78)");
          ctx.fillStyle = sofGrad;
          ctx.fillRect(sx, geom.slabBot - 18, sw, 18);
        }

        /* Embedded tension reinforcement bar + steel cross-section rebars with metallic highlight */
        ctx.strokeStyle = isProtected ? "rgba(220, 234, 250, 0.24)" : "rgba(245, 158, 11, 0.28)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx + 10, geom.slabTop + geom.slabH * 0.67);
        ctx.lineTo(sx + sw - 10, geom.slabTop + geom.slabH * 0.67);
        ctx.stroke();

        for (var rb = 0; rb < geom.rebars.length; rb++) {
          var bar = geom.rebars[rb];
          if (!isProtected) {
            var rust = ctx.createRadialGradient(bar.x, bar.y, bar.r * 0.5, bar.x, bar.y, bar.r * 3.6);
            rust.addColorStop(0, "rgba(245, 148, 20, 0.44)");
            rust.addColorStop(1, "rgba(245, 148, 20, 0)");
            ctx.fillStyle = rust;
            ctx.beginPath();
            ctx.arc(bar.x, bar.y, bar.r * 3.6, 0, Math.PI * 2);
            ctx.fill();
          }
          /* Rebar socket shadow */
          ctx.fillStyle = "rgba(4, 12, 24, 0.55)";
          ctx.beginPath();
          ctx.arc(bar.x + 0.8, bar.y + 1.0, bar.r + 0.8, 0, Math.PI * 2);
          ctx.fill();

          var barG = ctx.createRadialGradient(bar.x - bar.r * 0.3, bar.y - bar.r * 0.3, 0.5, bar.x, bar.y, bar.r);
          if (isProtected) {
            barG.addColorStop(0, "#8DA4BE");
            barG.addColorStop(1, "#223246");
          } else {
            barG.addColorStop(0, "#C48046");
            barG.addColorStop(1, "#442818");
          }
          ctx.fillStyle = barG;
          ctx.beginPath();
          ctx.arc(bar.x, bar.y, bar.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        /* Blistering damp plaster swellings + real pendant neck ceiling drips on unprotected soffit */
        if (!isProtected) {
          for (var bl = 0; bl < geom.blisters.length; bl++) {
            var bItem = geom.blisters[bl];
            ctx.fillStyle = "rgba(18, 44, 76, 0.85)";
            ctx.beginPath();
            ctx.ellipse(bItem.x, geom.slabBot + 0.5, bItem.w * 0.5, bItem.h, 0, 0, Math.PI);
            ctx.fill();
            ctx.strokeStyle = "rgba(155, 205, 245, 0.22)";
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
          for (var sd = 0; sd < soffitDrips.length; sd++) {
            var dr = soffitDrips[sd];
            var dj = geom.joints[dr.jointIdx];
            if (!dj) continue;
            var dx = dj.cx + dr.offset;
            if (dx >= splitX - 8) continue;
            drawPendantDrop(dx, geom.slabBot + 1, dr.size, dr.phase);
          }
          /* Delicate vanishing drip impact rings below soffit */
          for (var sr = 0; sr < soffitRipples.length; sr++) {
            var rip = soffitRipples[sr];
            if (rip.x >= splitX - 6) continue;
            var rk = clamp(1 - rip.age / 0.55, 0, 1);
            ctx.strokeStyle = "rgba(145, 218, 255, " + (rk * 0.38).toFixed(2) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(rip.x, rip.y, 2 + (1 - rk) * 14, 1 + (1 - rk) * 3.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        /* === LAYER 2: SCREED & SERRATED TILE-ADHESIVE BED (ŞAP VE YAPIŞTIRICI) === */
        ctx.save();
        ctx.fillStyle = dryScrPat;
        ctx.fillRect(sx, geom.screedTop, sw, geom.screedH);

        if (!isProtected) {
          for (var j2 = 0; j2 < geom.joints.length; j2++) {
            var jt2 = geom.joints[j2];
            ctx.save();
            ctx.beginPath();
            ctx.rect(jt2.cx - 48, geom.screedTop, 96, geom.screedH);
            ctx.clip();
            ctx.fillStyle = wetScrPat;
            ctx.globalAlpha = 0.84;
            ctx.fillRect(sx, geom.screedTop, sw, geom.screedH);
            ctx.restore();

            var sGrad = ctx.createRadialGradient(jt2.cx, geom.screedTop, 2, jt2.cx, geom.screedTop + geom.screedH * 0.5, 60);
            sGrad.addColorStop(0, "rgba(16, 48, 88, 0.88)");
            sGrad.addColorStop(0.65, "rgba(28, 68, 114, 0.50)");
            sGrad.addColorStop(1, "rgba(28, 68, 114, 0)");
            ctx.fillStyle = sGrad;
            ctx.fillRect(sx, geom.screedTop, sw, geom.screedH);
          }
        }

        /* Subtle serrated adhesive trowel comb tooth detail along tile-to-screed bond line */
        ctx.fillStyle = isProtected ? "rgba(20, 34, 52, 0.24)" : "rgba(6, 20, 40, 0.42)";
        for (var tooth = sx + 4; tooth < sx + sw - 6; tooth += 10) {
          ctx.fillRect(tooth, geom.screedTop, 5, 3.2);
        }
        /* Contact AO shadow beneath tiles */
        var scrAO = ctx.createLinearGradient(0, geom.screedTop, 0, geom.screedTop + 8);
        scrAO.addColorStop(0, "rgba(4, 14, 30, 0.36)");
        scrAO.addColorStop(1, "rgba(4, 14, 30, 0)");
        ctx.fillStyle = scrAO;
        ctx.fillRect(sx, geom.screedTop, sw, 8);
        ctx.restore();

        /* === LAYER 1: FRONT TRAVERTINE CERAMIC TILES + GROUT JOINTS === */
        ctx.fillStyle = isProtected ? "#9AAAB9" : "#1B3F66";
        ctx.fillRect(sx, geom.tileTop + 1, sw, geom.tileH - 1);

        for (var t = 0; t < tileCount; t++) {
          var tx = sx + t * (tileW + jointW);
          ctx.save();
          roundRectPath(ctx, tx, geom.tileTop, tileW, geom.tileH, 2.5);
          ctx.clip();
          ctx.fillStyle = isProtected ? dryTravPat : wetTravPat;
          ctx.fillRect(tx, geom.tileTop, tileW, geom.tileH);

          /* Studio directional bevel lighting across tile front edge */
          var bevel = ctx.createLinearGradient(tx, geom.tileTop, tx, geom.tileTop + geom.tileH);
          if (isProtected) {
            bevel.addColorStop(0, "rgba(255, 255, 255, 0.48)");
            bevel.addColorStop(0.2, "rgba(255, 255, 255, 0.05)");
            bevel.addColorStop(1, "rgba(18, 34, 54, 0.24)");
          } else {
            bevel.addColorStop(0, "rgba(180, 215, 245, 0.16)");
            bevel.addColorStop(0.25, "rgba(16, 38, 66, 0.12)");
            bevel.addColorStop(1, "rgba(10, 26, 48, 0.36)");
          }
          ctx.fillStyle = bevel;
          ctx.fillRect(tx, geom.tileTop, tileW, geom.tileH);
          ctx.restore();

          /* Crisp recessed grout chamfer shadow on tile edges */
          ctx.fillStyle = isProtected ? "rgba(255, 255, 255, 0.72)" : "rgba(180, 218, 250, 0.24)";
          ctx.fillRect(tx + 1.5, geom.tileTop, tileW - 3, 1.4);
        }

        if (!isProtected) {
          /* Active water stream penetrating exposed porous grout joints */
          for (var j3 = 0; j3 < geom.joints.length; j3++) {
            var jt3 = geom.joints[j3];
            var gStream = ctx.createLinearGradient(jt3.cx, geom.tileTop, jt3.cx, geom.screedTop + 14);
            gStream.addColorStop(0, "rgba(128, 216, 255, 0.90)");
            gStream.addColorStop(0.55, "rgba(42, 138, 222, 0.74)");
            gStream.addColorStop(1, "rgba(18, 68, 128, 0.12)");
            ctx.fillStyle = gStream;
            ctx.fillRect(jt3.x + 1.5, geom.tileTop, jt3.w - 3, geom.tileH + 11);
          }
        } else {
          /* Front lip of crystal-clear İsonem Liquid Glass membrane sealing tiles & grout */
          var filmY = geom.tileTop - 3.5;
          var filmGrad = ctx.createLinearGradient(0, filmY, 0, filmY + 5);
          filmGrad.addColorStop(0, "rgba(230, 250, 255, 0.96)");
          filmGrad.addColorStop(0.5, "rgba(0, 188, 246, 0.82)");
          filmGrad.addColorStop(1, "rgba(0, 122, 206, 0.45)");
          roundRectPath(ctx, sx, filmY, sw, 4.8, 2);
          ctx.fillStyle = filmGrad;
          ctx.fill();

          /* Render 2.5D depth-sorted crystal water beads sitting & rolling across the terrace deck */
          var sortedBeads = beads.slice().sort(function (a, b) { return a.z - b.z; });
          for (var b = 0; b < sortedBeads.length; b++) {
            var bd = sortedBeads[b];
            var bp = deckPoint(bd.u, bd.z);
            var splitAtZ = deckPoint(splitFrac, bd.z).x;
            if (bp.x < splitAtZ + 3 || bp.x > geom.sx + geom.sw - 2) continue;
            var br = bd.r * bp.scale * (0.95 + 0.05 * Math.sin(elapsed * 5 + bd.wobble));
            drawCrystalBead(bp.x, bp.y, br, 0.96);
          }
        }

        /* Crisp architectural front cutaway frame border */
        ctx.strokeStyle = isProtected ? "rgba(190, 236, 255, 0.26)" : "rgba(175, 208, 240, 0.16)";
        ctx.lineWidth = 1;
        roundRectPath(ctx, sx + 0.5, geom.tileTop + 0.5, sw - 1, geom.slabBot - geom.tileTop - 1, 6.5);
        ctx.stroke();

        ctx.restore();
      }

      function drawRainRunoffAndSplashes(splitX) {
        ctx.save();
        /* Falling rainwater micro-streaks targeting exact 2.5D top-deck coordinates */
        for (var i = 0; i < rainDrops.length; i++) {
          var rd = rainDrops[i];
          var targetPt = deckPoint(rd.u, rd.z);
          var fallH = Math.max(36, targetPt.y - geom.rainTop);
          var ry = geom.rainTop + rd.y * fallH;
          var rx = targetPt.x - (1 - rd.y) * 4.5;
          var splitAtZ = deckPoint(splitFrac, rd.z).x;
          var isDry = targetPt.x >= splitAtZ;
          var topY = Math.max(geom.rainTop - 8, ry - rd.len * targetPt.scale);

          var g = ctx.createLinearGradient(rx - 2, topY, rx, ry);
          g.addColorStop(0, "rgba(195, 236, 255, 0)");
          g.addColorStop(1, isDry
            ? "rgba(220, 246, 255, " + (rd.alpha * 1.12).toFixed(2) + ")"
            : "rgba(162, 214, 248, " + (rd.alpha * 0.90).toFixed(2) + ")"
          );
          ctx.strokeStyle = g;
          ctx.lineWidth = rd.thick * targetPt.scale;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(rx - 2.0, topY);
          ctx.lineTo(rx, ry);
          ctx.stroke();
        }

        /* Clean rainwater beads rolling off the right waterproof terrace drainage edge */
        for (var er = 0; er < edgeRunoff.length; er++) {
          var ro = edgeRunoff[er];
          var rk = clamp(1 - ro.age / 0.65, 0, 1);
          ctx.fillStyle = "rgba(196, 244, 255, " + (rk * 0.92).toFixed(2) + ")";
          ctx.beginPath();
          ctx.ellipse(ro.x, ro.y, ro.r * 0.72, ro.r * 1.25, 0.15, 0, Math.PI * 2);
          ctx.fill();
        }

        /* Impact rebounds & ripples */
        for (var s = 0; s < splashes.length; s++) {
          var sp = splashes[s];
          var k = clamp(1 - sp.age / sp.maxAge, 0, 1);
          if (sp.dry) {
            ctx.fillStyle = "rgba(230, 250, 255, " + (k * 0.9).toFixed(2) + ")";
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r * (0.5 + 0.5 * k), 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.strokeStyle = "rgba(145, 212, 250, " + (k * 0.44).toFixed(2) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(sp.x, sp.y, 2 + (1 - k) * 10, 0.8 + (1 - k) * 2.4, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      function drawArchitecturalLabels(splitX) {
        ctx.save();
        var fontStack = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif";

        function drawPill(text, cx, cy, isDry, alpha) {
          if (alpha < 0.05) return;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = "600 " + (geom.compact ? "10px " : "11px ") + fontStack;
          var tw = ctx.measureText(text).width;
          var pw = tw + (geom.compact ? 18 : 22);
          var ph = geom.compact ? 22 : 25;
          var px = clamp(cx - pw * 0.5, geom.sx, geom.sx + geom.sw - pw);
          var py = cy - ph * 0.5;

          roundRectPath(ctx, px, py, pw, ph, ph * 0.5);
          ctx.fillStyle = isDry ? "rgba(0, 159, 227, 0.22)" : "rgba(16, 36, 62, 0.76)";
          ctx.fill();
          ctx.strokeStyle = isDry ? "rgba(0, 196, 255, 0.74)" : "rgba(245, 158, 11, 0.54)";
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = "#FFFFFF";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(text, px + pw * 0.5, py + ph * 0.5 + 0.5);
          ctx.restore();
        }

        var leftSpan = splitX - geom.sx;
        var rightSpan = geom.sx + geom.sw - splitX;
        drawPill("YALITIMSIZ", geom.sx + leftSpan * 0.5, geom.pillY, false, clamp((leftSpan - 58) / 48, 0, 1));
        drawPill("İSONEM BARİYERİ", splitX + rightSpan * 0.5, geom.pillY, true, clamp((rightSpan - 78) / 48, 0, 1));

        /* Clean architectural layer callouts + hairline depth ticks on dry right side */
        if (rightSpan > 118) {
          var lAlpha = clamp((rightSpan - 118) / 52, 0, 0.86);
          ctx.globalAlpha = lAlpha;
          ctx.font = "600 " + (geom.compact ? "8.5px " : "9.5px ") + fontStack;
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          var lx = geom.sx + geom.sw - 10;
          var rightEdge = geom.sx + geom.sw;

          /* Barrier callout cleanly lifted above the 2.5D top terrace deck */
          var deckBackR = deckPoint(1, 0);
          var barLabelX = Math.min(lx, deckBackR.x);
          ctx.fillStyle = "#7CE2FF";
          ctx.fillText("SIVI CAM BARİYER", barLabelX, geom.deckTop - 13);
          ctx.strokeStyle = "rgba(124, 226, 255, 0.55)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(barLabelX - 2, geom.deckTop - 6);
          ctx.lineTo(barLabelX - 2, geom.deckTop + 4);
          ctx.stroke();

          /* Architectural section layer ticks along right outer margin (desktop) */
          if (!geom.compact) {
            ctx.strokeStyle = "rgba(170, 224, 255, 0.34)";
            ctx.lineWidth = 1;
            var tickX = rightEdge + 6;
            ctx.beginPath();
            ctx.moveTo(tickX, geom.tileTop);
            ctx.lineTo(tickX, geom.slabBot);
            ctx.moveTo(tickX - 3, geom.tileTop);
            ctx.lineTo(tickX + 3, geom.tileTop);
            ctx.moveTo(tickX - 3, geom.screedTop);
            ctx.lineTo(tickX + 3, geom.screedTop);
            ctx.moveTo(tickX - 3, geom.slabTop);
            ctx.lineTo(tickX + 3, geom.slabTop);
            ctx.moveTo(tickX - 3, geom.slabBot);
            ctx.lineTo(tickX + 3, geom.slabBot);
            ctx.stroke();
          }

          ctx.fillStyle = "rgba(10, 28, 54, 0.82)";
          ctx.fillText(geom.compact ? "SERAMİK" : "SERAMİK / DERZ", lx, geom.tileTop + geom.tileH * 0.5 + 0.5);

          ctx.fillStyle = "rgba(235, 246, 255, 0.88)";
          ctx.fillText("ŞAP", lx, geom.screedTop + geom.screedH * 0.5 + 0.5);

          ctx.fillStyle = "rgba(230, 244, 255, 0.84)";
          ctx.fillText("BETONARME", lx, geom.slabTop + 16);
        }
        ctx.restore();
      }

      function drawSplitHandle(splitX) {
        ctx.save();
        var splitTop = deckPoint(splitFrac, 0);
        var topY = geom.rainTop - 4;
        var botY = geom.slabBot + 20;

        /* Perspective-bent glass divider line tracking top deck cleanly into front cutaway */
        var lineGrad = ctx.createLinearGradient(0, topY, 0, botY);
        lineGrad.addColorStop(0, "rgba(0, 196, 255, 0)");
        lineGrad.addColorStop(0.12, "rgba(215, 246, 255, 0.94)");
        lineGrad.addColorStop(0.88, "rgba(215, 246, 255, 0.94)");
        lineGrad.addColorStop(1, "rgba(0, 196, 255, 0)");
        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(splitTop.x, topY);
        ctx.lineTo(splitTop.x, geom.deckTop);
        ctx.lineTo(splitX, geom.tileTop);
        ctx.lineTo(splitX, botY);
        ctx.stroke();

        /* Optical glass refraction flare right at the barrier cut intersection */
        var flare = ctx.createRadialGradient(splitX, geom.tileTop - 1, 1, splitX, geom.tileTop - 1, 18);
        flare.addColorStop(0, "rgba(230, 250, 255, 0.95)");
        flare.addColorStop(0.4, "rgba(0, 196, 255, 0.42)");
        flare.addColorStop(1, "rgba(0, 196, 255, 0)");
        ctx.fillStyle = flare;
        ctx.beginPath();
        ctx.arc(splitX, geom.tileTop - 1, 18, 0, Math.PI * 2);
        ctx.fill();

        /* Tactile circular architectural comparison handle */
        var hy = geom.slabTop + geom.slabH * 0.26;
        var hr = (geom.compact ? 16 : 19) + handleHover * 2.5;

        ctx.save();
        ctx.shadowColor = "rgba(0, 174, 240, 0.48)";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#04224A";
        ctx.beginPath();
        ctx.arc(splitX, hy, hr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(splitX, hy, hr, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.7;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(splitX - 4, hy - 4);
        ctx.lineTo(splitX - 8, hy);
        ctx.lineTo(splitX - 4, hy + 4);
        ctx.moveTo(splitX + 4, hy - 4);
        ctx.lineTo(splitX + 8, hy);
        ctx.lineTo(splitX + 4, hy + 4);
        ctx.stroke();

        ctx.restore();
      }

      function updatePhysics(dt) {
        var speedScale = prefersReduced ? 0.45 : 1.0;
        var sdt = dt * speedScale;
        elapsed += sdt;

        if (!userInteracted) {
          targetFrac = 0.48 + 0.16 * Math.sin(elapsed * 0.52);
        }
        splitFrac += (targetFrac - splitFrac) * (1 - Math.exp(-8.5 * dt));
        handleHover += ((isPointerOver || isDragging ? 1 : 0) - handleHover) * (1 - Math.exp(-9 * dt));

        /* Update 2.5D rainwater streaks */
        for (var i = 0; i < rainDrops.length; i++) {
          var rd = rainDrops[i];
          rd.y += rd.speed * sdt;
          if (rd.y >= 1) {
            spawnRainImpact(rd.u, rd.z, rd.u >= splitFrac);
            rd.y = rand(-0.22, 0);
            rd.u = rand(0.03, 0.97);
            rd.z = rand(0.12, 0.96);
          }
        }

        /* Update hydrophobic beads with gravity-mass acceleration & true surface-tension coalescence */
        for (var b = beads.length - 1; b >= 0; b--) {
          var bd = beads[b];
          var massBoost = 0.65 + (bd.r / 4.5) * 0.95;
          bd.u += bd.vx * massBoost * sdt;
          bd.z += bd.vz * massBoost * sdt;

          /* Off right drainage edge -> spawn crisp falling runoff drop */
          if (bd.u > 0.985 || bd.z > 0.985) {
            if (bd.u >= splitFrac && edgeRunoff.length < 14) {
              var ep = deckPoint(clamp(bd.u, 0, 1), clamp(bd.z, 0, 1));
              edgeRunoff.push({
                x: ep.x + 2,
                y: ep.y,
                vx: bd.u > 0.985 ? rand(18, 36) : rand(4, 14),
                vy: rand(12, 34),
                r: clamp(bd.r * 0.68, 1.8, 3.8),
                age: 0
              });
            }
            bd.u = clamp(splitFrac + rand(0.04, Math.max(0.08, 0.92 - splitFrac)), 0.06, 0.95);
            bd.z = rand(0.12, 0.62);
            bd.r = rand(2.1, 4.0);
            bd.vx = rand(0.008, 0.022);
            bd.vz = rand(0.014, 0.038);
          } else if (bd.u < splitFrac + 0.01) {
            /* Keep beads repelled cleanly onto protected side when slider moves */
            bd.u = clamp(splitFrac + rand(0.03, Math.max(0.08, 0.90 - splitFrac)), 0.06, 0.94);
          }
        }

        /* Pairwise droplet coalescence: nearby beads fuse by conserving area (r = sqrt(r1^2 + r2^2)) */
        for (var a = 0; a < beads.length; a++) {
          var ba = beads[a];
          var pa = deckPoint(ba.u, ba.z);
          for (var c = beads.length - 1; c > a; c--) {
            var bc = beads[c];
            var pc = deckPoint(bc.u, bc.z);
            var dist = Math.hypot(pa.x - pc.x, pa.y - pc.y);
            if (dist < (ba.r + bc.r) * 0.92 && ba.r < 6.4) {
              ba.r = Math.min(6.6, Math.sqrt(ba.r * ba.r + bc.r * bc.r));
              ba.vx = Math.max(ba.vx, bc.vx) * 1.12;
              ba.vz = Math.max(ba.vz, bc.vz) * 1.12;
              beads.splice(c, 1);
            }
          }
        }

        /* Update terrace right-edge runoff droplets */
        for (var er = edgeRunoff.length - 1; er >= 0; er--) {
          var ro = edgeRunoff[er];
          ro.age += sdt;
          ro.vy += 240 * sdt;
          ro.x += ro.vx * sdt;
          ro.y += ro.vy * sdt;
          if (ro.age >= 0.65) edgeRunoff.splice(er, 1);
        }

        /* Update impact rebounds & ripples */
        for (var s = splashes.length - 1; s >= 0; s--) {
          var sp = splashes[s];
          sp.age += sdt;
          if (sp.age >= sp.maxAge) {
            splashes.splice(s, 1);
            continue;
          }
          if (sp.dry) {
            sp.vy += 210 * sdt;
            sp.x += sp.vx * sdt;
            sp.y += sp.vy * sdt;
            if (sp.y > sp.floorY) {
              sp.y = sp.floorY;
              sp.vy *= -0.25;
            }
          }
        }

        /* Update branching micro-fissure seepage pulses */
        for (var p = 0; p < seepagePulses.length; p++) {
          var pp = seepagePulses[p];
          pp.prog += pp.speed * sdt;
          if (pp.prog >= 1) pp.prog = 0;
        }

        /* Update wet soffit pendant drips + floor ripples */
        for (var d = 0; d < soffitDrips.length; d++) {
          var dr = soffitDrips[d];
          dr.phase += dr.speed * sdt;
          if (dr.phase >= 1) {
            var dj = geom.joints[dr.jointIdx];
            if (dj && soffitRipples.length < 10) {
              soffitRipples.push({ x: dj.cx + dr.offset, y: geom.slabBot + 48, age: 0 });
            }
            dr.phase = 0;
            dr.offset = rand(-16, 16);
          }
        }
        for (var sr = soffitRipples.length - 1; sr >= 0; sr--) {
          soffitRipples[sr].age += sdt;
          if (soffitRipples[sr].age >= 0.55) soffitRipples.splice(sr, 1);
        }
      }

      function renderFrame() {
        if (width < 10 || height < 10) return;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        var splitX = geom.sx + geom.sw * splitFrac;

        drawBackdropStudio();
        drawSectionState(false, splitX);
        drawSectionState(true, splitX);
        drawRainRunoffAndSplashes(splitX);
        drawArchitecturalLabels(splitX);
        drawSplitHandle(splitX);

        ctx.restore();
      }

      function step(ts) {
        if (!isVisible) {
          rafId = 0;
          return;
        }
        rafId = window.requestAnimationFrame(step);
        if (!lastTs) lastTs = ts;
        var dt = Math.min((ts - lastTs) / 1000, 0.05);
        lastTs = ts;
        updatePhysics(dt);
        renderFrame();
      }

      function startLoop() {
        if (!isVisible || document.hidden) return;
        resizeStage();
        renderFrame();
        if (rafId) return;
        lastTs = 0;
        rafId = window.requestAnimationFrame(step);
      }

      function stopLoop() {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }

      function setSplitFromClientX(clientX) {
        var rect = stage.getBoundingClientRect();
        var localX = clientX - rect.left;
        var frac = (localX - geom.sx) / Math.max(1, geom.sw);
        targetFrac = clamp(frac, 0.14, 0.86);
        userInteracted = true;
      }

      stage.addEventListener("pointerenter", function () {
        isPointerOver = true;
      }, { passive: true });

      stage.addEventListener("pointermove", function (e) {
        isPointerOver = true;
        if (e.pointerType === "mouse") {
          setSplitFromClientX(e.clientX);
        } else if (isDragging) {
          var dx = Math.abs(e.clientX - dragStartX);
          var dy = Math.abs(e.clientY - dragStartY);
          if (dx > dy * 0.9) {
            setSplitFromClientX(e.clientX);
          }
        }
      }, { passive: true });

      stage.addEventListener("pointerdown", function (e) {
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        setSplitFromClientX(e.clientX);
        for (var k = 0; k < 6; k++) {
          var u = rand(0.08, 0.92);
          var z = rand(0.18, 0.90);
          spawnRainImpact(u, z, u >= splitFrac);
        }
      }, { passive: true });

      window.addEventListener("pointerup", function () {
        isDragging = false;
      }, { passive: true });

      stage.addEventListener("pointerleave", function () {
        isPointerOver = false;
        isDragging = false;
      }, { passive: true });

      if ("ResizeObserver" in window) {
        var ro = new ResizeObserver(function () {
          resizeStage();
          renderFrame();
        });
        ro.observe(stage);
      } else {
        window.addEventListener("resize", function () {
          resizeStage();
          renderFrame();
        }, { passive: true });
      }

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) stopLoop();
        else startLoop();
      });

      resizeStage();
      renderFrame();
      stage.classList.add("dk-physics-webgl");

      if ("IntersectionObserver" in window) {
        var stageObs = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              isVisible = entry.isIntersecting;
              if (isVisible) startLoop();
              else stopLoop();
            });
          },
          { threshold: 0.01, rootMargin: "200px 0px" }
        );
        stageObs.observe(stage);
      } else {
        isVisible = true;
        startLoop();
      }
    });
  }

  /* Application Guide (/uygulama/<brand>): In-Place Surface Tabs + Live m² Calculator */
  function initApplicationGuide() {
    var sections = Array.prototype.slice.call(
      document.querySelectorAll("[data-guide-sys]")
    );
    if (!sections.length) return;

    var tabBtns = Array.prototype.slice.call(
      document.querySelectorAll("[data-guide-tab]")
    );
    var navWrap = document.getElementById("blGuideNavLinks");
    var guideBar = document.getElementById("blGuideNav");
    var guideBody = document.querySelector(".gd-body");
    var canonicalBase = (document.body && document.body.getAttribute("data-guide-canonical")) || window.location.href.split("#")[0];

    function formatQty(val) {
      var rounded;
      if (val >= 10) {
        rounded = Math.round(val);
      } else if (val >= 1) {
        rounded = Math.round(val * 10) / 10;
      } else {
        rounded = Math.round(val * 100) / 100;
      }
      return rounded.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
    }

    function computeQtyText(el, area) {
      var rMin = parseFloat(el.getAttribute("data-rate-min"));
      var rMax = parseFloat(el.getAttribute("data-rate-max"));
      var unit = el.getAttribute("data-unit") || "";
      var calcNote = el.getAttribute("data-calc-note") || "";
      if (isFinite(rMin) && rMin > 0) {
        var qMin = area * rMin;
        var qMax = isFinite(rMax) && rMax > rMin ? area * rMax : qMin;
        return qMax > qMin
          ? formatQty(qMin) + " - " + formatQty(qMax) + " " + unit
          : formatQty(qMin) + " " + unit;
      }
      return calcNote;
    }

    function activateGuideTab(sysId, opts) {
      opts = opts || {};
      var matchedSec = null;
      sections.forEach(function (sec) {
        var isMatch = sec.getAttribute("data-guide-sys") === sysId;
        sec.classList.toggle("is-active", isMatch);
        if (isMatch) matchedSec = sec;
      });
      if (!matchedSec) return;

      matchedSec.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
        img.loading = "eager";
        img.removeAttribute("loading");
      });

      tabBtns.forEach(function (btn) {
        var isMatch = btn.getAttribute("data-guide-tab") === sysId;
        btn.classList.toggle("active", isMatch);
        btn.setAttribute("aria-selected", isMatch ? "true" : "false");
        if (isMatch && navWrap && navWrap.scrollWidth > navWrap.clientWidth) {
          var targetLeft = Math.max(0, btn.offsetLeft - (navWrap.clientWidth - btn.offsetWidth) / 2);
          if (opts.instant) {
            navWrap.scrollLeft = targetLeft;
          } else {
            navWrap.scrollTo({ left: targetLeft, behavior: "smooth" });
          }
        }
      });

      if (opts.updateHash && window.history && window.history.replaceState) {
        window.history.replaceState(null, "", "#" + sysId);
      }

      if (opts.scrollIfPastTop && guideBody) {
        var headerEl = document.getElementById("pvHeader");
        var barH = guideBar ? guideBar.offsetHeight : 54;
        var headerH = headerEl ? headerEl.offsetHeight : 0;
        var barBottom = guideBar
          ? Math.max(guideBar.getBoundingClientRect().bottom, barH)
          : barH;
        var bodyTop = guideBody.getBoundingClientRect().top;
        if (bodyTop < barBottom - 4) {
          var rawTarget = Math.max(0, window.pageYOffset + bodyTop - barH);
          var scrollUpDist = window.pageYOffset - rawTarget;
          var headerWillShow =
            (headerEl && !headerEl.classList.contains("header--hidden")) ||
            scrollUpDist >= 24 ||
            rawTarget <= 60;
          var clearance = barH + (headerWillShow ? headerH : 0);
          window.scrollTo({
            top: Math.max(0, window.pageYOffset + bodyTop - clearance),
            behavior: "smooth"
          });
        }
      }
    }

    sections.forEach(function (sec) {
      var sysId = sec.getAttribute("data-guide-sys") || "";
      var sysLabel = sec.getAttribute("data-sys-label") || "";
      var defaultArea = parseFloat(sec.getAttribute("data-default-area")) || 50;
      var areaUnit = sec.getAttribute("data-area-unit") || "m²";
      var waPhone = sec.getAttribute("data-wa-phone") || "905323844497";
      var areaInput = sec.querySelector(".gd-area-input");
      var minusBtn = sec.querySelector("[data-area-step='-1']");
      var plusBtn = sec.querySelector("[data-area-step='1']");
      var presetBtns = Array.prototype.slice.call(sec.querySelectorAll("[data-area-preset]"));
      var qtyEls = Array.prototype.slice.call(sec.querySelectorAll("[data-step-qty]"));
      var sumQtyEls = Array.prototype.slice.call(sec.querySelectorAll("[data-sum-qty]"));
      var waBtn = sec.querySelector(".gd-wa-btn");
      var waLabelEl = sec.querySelector(".gd-wa-label");

      function updateCalc(rawArea, syncInput) {
        var area = Math.round(parseFloat(rawArea));
        if (!isFinite(area) || area < 1) area = 1;
        if (area > 5000) area = 5000;

        if (syncInput && areaInput) {
          areaInput.value = String(area);
        }

        presetBtns.forEach(function (btn) {
          var presetVal = parseInt(btn.getAttribute("data-area-preset"), 10);
          btn.classList.toggle("active", presetVal === area);
          btn.setAttribute("aria-pressed", presetVal === area ? "true" : "false");
        });

        var primaryLines = [];
        qtyEls.forEach(function (el) {
          var stepName = el.getAttribute("data-step-name") || "";
          var isPrimary = el.getAttribute("data-step-primary") === "1";
          var displayText = computeQtyText(el, area);
          el.textContent = displayText;
          if (isPrimary && stepName && displayText) {
            primaryLines.push("- " + stepName + ": " + displayText);
          }
        });

        sumQtyEls.forEach(function (el) {
          el.textContent = computeQtyText(el, area);
        });

        if (waLabelEl) {
          waLabelEl.textContent = area + " " + areaUnit + " için WhatsApp Stok ve Fiyat Sor";
        }

        if (waBtn) {
          var msg = 'Merhaba, "' + sysLabel + '" (' + area + " " + areaUnit + ") uygulaması için Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
          if (primaryLines.length) {
            msg += "\n\nTahmini sarfiyat:\n" + primaryLines.join("\n");
          }
          msg += "\n\nRehber: " + canonicalBase + "#" + sysId;
          waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
        }
      }

      if (areaInput) {
        areaInput.addEventListener("input", function () {
          var val = parseFloat(areaInput.value);
          if (isFinite(val) && val >= 1) {
            updateCalc(val, false);
          }
        });
        areaInput.addEventListener("blur", function () {
          updateCalc(areaInput.value || defaultArea, true);
        });
      }

      function stepDelta(dir) {
        var cur = parseInt((areaInput && areaInput.value) || defaultArea, 10) || defaultArea;
        var delta = cur >= 100 ? 25 : (cur >= 30 ? 10 : 5);
        updateCalc(cur + dir * delta, true);
      }

      if (minusBtn) minusBtn.addEventListener("click", function () { stepDelta(-1); });
      if (plusBtn) plusBtn.addEventListener("click", function () { stepDelta(1); });

      presetBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          updateCalc(btn.getAttribute("data-area-preset"), true);
        });
      });

      updateCalc(defaultArea, true);
    });

    tabBtns.forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-guide-tab");
        if (targetId) activateGuideTab(targetId, { updateHash: true, scrollIfPastTop: true });
      });
      btn.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        var nextIdx = (idx + (e.key === "ArrowRight" ? 1 : -1) + tabBtns.length) % tabBtns.length;
        var nextBtn = tabBtns[nextIdx];
        if (!nextBtn) return;
        nextBtn.focus();
        var nextId = nextBtn.getAttribute("data-guide-tab");
        if (nextId) activateGuideTab(nextId, { updateHash: true, scrollIfPastTop: false });
      });
    });

    function syncFromHash(isInit) {
      var hashId = (window.location.hash || "").replace(/^#/, "");
      var hasMatch = hashId && sections.some(function (s) { return s.getAttribute("data-guide-sys") === hashId; });
      if (hasMatch) {
        activateGuideTab(hashId, { updateHash: false, scrollIfPastTop: false, instant: !!isInit });
      }
      document.documentElement.removeAttribute("data-gd-pending");
    }

    syncFromHash(true);
    window.addEventListener("hashchange", function () { syncFromHash(false); });
  }

  /* Band 3 Mode B: RenXMatik Live Architectural Room Wall Visualizer + 2D Color Wall */
  function initRenxmatikStage() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="renxmatik"]');
    if (!stage) return;

    var indexEl = document.getElementById("rxColorIndex");
    var allColors = [];
    if (indexEl) {
      try {
        allColors = JSON.parse(indexEl.textContent || "[]");
      } catch (e) {
        allColors = [];
      }
    }

    var roomEl = stage.querySelector("[data-rx-room]");
    var lightBtns = Array.prototype.slice.call(stage.querySelectorAll("[data-rx-light]"));
    var tabBtns = Array.prototype.slice.call(stage.querySelectorAll("[data-rx-tab]"));
    var nameEl = stage.querySelector("[data-rx-name]");
    var moodEl = stage.querySelector("[data-rx-mood]");
    var lrvValEl = stage.querySelector("[data-rx-lrv-val]");
    var viewportEl = stage.querySelector("[data-rx-viewport]");
    var wallEl = stage.querySelector("[data-rx-wall]");
    var prevBtn = stage.querySelector("[data-rx-prev]");
    var nextBtn = stage.querySelector("[data-rx-next]");
    var emptyEl = stage.querySelector("[data-rx-empty]");
    var searchToggle = stage.querySelector("[data-rx-search-toggle]");
    var searchDrawer = stage.querySelector("[data-rx-search-drawer]");
    var searchInput = stage.querySelector("[data-rx-search]");
    var clearBtn = stage.querySelector("[data-rx-clear]");
    var shortlistEl = stage.querySelector("[data-rx-shortlist]");
    var pinBtn = stage.querySelector("[data-rx-pin]");
    var waBtn = stage.querySelector("[data-rx-wa]");
    var waLabelEl = stage.querySelector("[data-rx-wa-label]");

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var activeSlug = stage.getAttribute("data-rx-default") || "";
    var activeTab = "2026";
    var activeColorObj = null;
    var shortlist = [];
    var MAX_SHORTLIST = 3;
    var pinCheckSvg = '<svg width="8" height="8" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 8.5 6.5 12 13 4.5"/></svg>';

    function normalizeTr(str) {
      return String(str || "")
        .replace(/İ/g, "i")
        .replace(/I/g, "i")
        .replace(/ı/g, "i")
        .replace(/Ğ/g, "g")
        .replace(/ğ/g, "g")
        .replace(/Ü/g, "u")
        .replace(/ü/g, "u")
        .replace(/Ş/g, "s")
        .replace(/ş/g, "s")
        .replace(/Ö/g, "o")
        .replace(/ö/g, "o")
        .replace(/Ç/g, "c")
        .replace(/ç/g, "c")
        .toLowerCase();
    }

    function hexToRgbObj(hex) {
      var h = String(hex || "").replace(/^#/, "");
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var num = parseInt(h, 16);
      if (!isFinite(num)) return { r: 64, g: 94, b: 102 };
      return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    }

    function computeLrv(rgb) {
      function lin(c) {
        var v = c / 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      }
      var y = 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
      return Math.max(1, Math.min(99, Math.round(y * 100)));
    }

    function rgbToHsl(rgb) {
      var r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
      var max = Math.max(r, g, b), min = Math.min(r, g, b);
      var l = (max + min) / 2;
      var d = max - min;
      var s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
      var h = 0;
      if (d !== 0) {
        if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        else if (max === g) h = ((b - r) / d + 2) * 60;
        else h = ((r - g) / d + 4) * 60;
      }
      return { h: h, s: s, l: l };
    }

    function formatTitleCaseTr(str) {
      return String(str || "")
        .split(/\s+/)
        .map(function (w) {
          if (!w) return "";
          if (/^\d+$/.test(w)) return w;
          return w.charAt(0).toLocaleUpperCase("tr-TR") + w.slice(1).toLocaleLowerCase("tr-TR");
        })
        .join(" ");
    }

    function lrvGuidance(lrv, fam) {
      var toneHint = fam === "mavi-yesil" ? "Serin ton" : (fam === "sicak" ? "Sıcak alt ton" : "Dengeli nötr");
      if (lrv < 25) return toneHint + ", derin vurgu duvarları ve aydınlık salonlar için";
      if (lrv < 55) return toneHint + ", oturma odası, çalışma ve antre yüzeyleri için";
      return toneHint + ", kuzey cepheli ve ferah yaşam alanları için";
    }

    // Enrich all 133 colors with real CIE LRV, HSL family, and 2D Color Wall coordinates
    allColors.forEach(function (c) {
      var rgb = hexToRgbObj(c.hex);
      var hsl = rgbToHsl(rgb);
      c._lrv = typeof c.lrv === "number" ? c.lrv : computeLrv(rgb);
      c._h = hsl.h;
      c._s = hsl.s;
      c._l = hsl.l;
      c._fam = (hsl.s < 0.14 || hsl.l > 0.88) ? "notr" : (hsl.h >= 70 && hsl.h <= 255 ? "mavi-yesil" : "sicak");
      if (c._fam === "notr") {
        c._x = (hsl.h < 90 || hsl.h > 300) ? (1 - hsl.s) : (2 + hsl.s);
      } else if (c._fam === "mavi-yesil") {
        c._x = hsl.h;
      } else {
        c._x = 360 - ((hsl.h + 50) % 360);
      }
      c._display = c.displayName || formatTitleCaseTr(c.name);
      c._search = normalizeTr(c.name + " " + c._display + " " + c.hex);
    });

    function syncPinnedTiles() {
      if (!wallEl) return;
      var pinnedSet = {};
      shortlist.forEach(function (item) { pinnedSet[item.slug] = true; });
      wallEl.querySelectorAll(".rx-tile").forEach(function (tile) {
        tile.classList.toggle("is-pinned", Boolean(pinnedSet[tile.getAttribute("data-rx-slug")]));
      });
    }

    function updateActions() {
      if (!activeColorObj) return;
      var isPinned = shortlist.some(function (x) { return x.slug === activeColorObj.slug; });
      if (pinBtn) {
        pinBtn.classList.toggle("is-pinned", isPinned);
        pinBtn.setAttribute("aria-pressed", isPinned ? "true" : "false");
        if (isPinned) {
          pinBtn.textContent = "Listede (" + shortlist.length + "/" + MAX_SHORTLIST + ")";
        } else if (shortlist.length >= MAX_SHORTLIST) {
          pinBtn.textContent = "Liste dolu (3/3)";
        } else {
          pinBtn.textContent = "+ Numuneye Ekle";
        }
      }

      if (shortlistEl) {
        shortlistEl.innerHTML = "";
        shortlistEl.classList.toggle("has-items", shortlist.length > 0);
        shortlist.forEach(function (item) {
          var chip = document.createElement("span");
          chip.className = "rx-shortlist-chip";
          var dot = document.createElement("span");
          dot.className = "rx-chip-dot";
          dot.style.backgroundColor = item.hex;
          var lbl = document.createElement("span");
          lbl.textContent = item._display;
          var rm = document.createElement("button");
          rm.type = "button";
          rm.className = "rx-chip-rm";
          rm.setAttribute("aria-label", item._display + " rengini listeden çıkar");
          rm.textContent = "×";
          rm.addEventListener("click", function () {
            shortlist = shortlist.filter(function (x) { return x.slug !== item.slug; });
            updateActions();
          });
          chip.appendChild(dot);
          chip.appendChild(lbl);
          chip.appendChild(rm);
          shortlistEl.appendChild(chip);
        });
      }

      syncPinnedTiles();

      if (waLabelEl && waBtn) {
        var targets = shortlist.length > 0 ? shortlist : [activeColorObj];
        if (shortlist.length > 1) {
          waLabelEl.textContent = "Seçili " + shortlist.length + " renk için 100 ml numune iste →";
        } else {
          waLabelEl.textContent = targets[0]._display + " için 100 ml numune iste →";
        }
        var colorListText = targets.map(function (t) { return t._display + " (" + t.hex.toUpperCase() + ")"; }).join(", ");
        var msg = "Merhaba, Filli Boya RenXMatik " + colorListText + " için 100 ml deneme numunesi ve Balçova / Urla anında renk hazırlama bilgisi almak istiyorum.";
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
      }
    }

    function syncEdges() {
      if (!viewportEl || !wallEl) return;
      if (wallEl.classList.contains("is-featured")) {
        viewportEl.classList.remove("can-left", "can-right");
        return;
      }
      var maxScroll = wallEl.scrollWidth - wallEl.clientWidth;
      viewportEl.classList.toggle("can-left", wallEl.scrollLeft > 4);
      viewportEl.classList.toggle("can-right", maxScroll > 4 && wallEl.scrollLeft < maxScroll - 4);
    }

    function selectColor(colorObj, opts) {
      if (!colorObj || !colorObj.hex) return;
      opts = opts || {};
      activeColorObj = colorObj;
      activeSlug = colorObj.slug || "";
      var hexUp = colorObj.hex.toUpperCase();

      stage.style.setProperty("--rx-wall", hexUp);
      if (nameEl) nameEl.textContent = colorObj._display;
      if (moodEl) moodEl.textContent = colorObj.mood || lrvGuidance(colorObj._lrv, colorObj._fam);
      if (lrvValEl) lrvValEl.textContent = "LRV %" + colorObj._lrv;

      if (wallEl) {
        wallEl.querySelectorAll(".rx-tile").forEach(function (tile) {
          var isMatch = tile.getAttribute("data-rx-slug") === activeSlug;
          tile.classList.toggle("is-active", isMatch);
          tile.setAttribute("aria-pressed", isMatch ? "true" : "false");
          if (isMatch && opts.scrollIntoView && wallEl.scrollWidth > wallEl.clientWidth) {
            var left = Math.max(0, tile.offsetLeft - (wallEl.clientWidth - tile.offsetWidth) / 2);
            if (opts.instantScroll) {
              wallEl.scrollLeft = left;
            } else {
              wallEl.scrollTo({ left: left, behavior: "smooth" });
            }
          }
        });
      }
      syncEdges();
      updateActions();
    }

    function getFilteredColors(query) {
      var q = normalizeTr(query || "").trim();
      if (q) {
        return allColors.filter(function (c) { return c._search.indexOf(q) !== -1; });
      }
      if (activeTab === "2026") {
        return allColors.filter(function (c) { return Boolean(c.featured); });
      }
      var list = allColors.filter(function (c) { return c._fam === activeTab; });
      list.sort(function (a, b) {
        return b._lrv - a._lrv;
      });
      return list;
    }

    function renderWall(query) {
      if (!wallEl) return;
      var q = String(query || "").trim();
      var matches = getFilteredColors(q);
      var isFeaturedMode = !q && activeTab === "2026";
      wallEl.classList.toggle("is-featured", isFeaturedMode);
      wallEl.innerHTML = "";

      if (!matches.length) {
        if (emptyEl) emptyEl.classList.add("is-visible");
        syncEdges();
        return;
      }
      if (emptyEl) emptyEl.classList.remove("is-visible");

      var pinnedSet = {};
      shortlist.forEach(function (item) { pinnedSet[item.slug] = true; });

      var frag = document.createDocumentFragment();
      matches.forEach(function (c) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "rx-tile" + (c.slug === activeSlug ? " is-active" : "") + (pinnedSet[c.slug] ? " is-pinned" : "");
        btn.setAttribute("data-rx-slug", c.slug);
        btn.setAttribute("title", c._display);
        btn.setAttribute("aria-label", c._display + " (LRV %" + c._lrv + ")");
        btn.setAttribute("aria-pressed", c.slug === activeSlug ? "true" : "false");

        var sw = document.createElement("span");
        sw.className = "rx-tile-color";
        sw.style.backgroundColor = c.hex;
        sw.setAttribute("aria-hidden", "true");

        var pinBadge = document.createElement("span");
        pinBadge.className = "rx-tile-pin";
        pinBadge.innerHTML = pinCheckSvg;
        sw.appendChild(pinBadge);

        var lbl = document.createElement("span");
        lbl.className = "rx-tile-label";
        lbl.textContent = c._display;

        btn.appendChild(sw);
        btn.appendChild(lbl);
        btn.addEventListener("click", function () {
          selectColor(c, { scrollIntoView: !isFeaturedMode });
        });
        frag.appendChild(btn);
      });
      wallEl.appendChild(frag);
      requestAnimationFrame(syncEdges);
    }

    if (prevBtn && wallEl) {
      prevBtn.addEventListener("click", function () {
        wallEl.scrollBy({ left: -240, behavior: "smooth" });
      });
    }

    if (nextBtn && wallEl) {
      nextBtn.addEventListener("click", function () {
        wallEl.scrollBy({ left: 240, behavior: "smooth" });
      });
    }

    if (wallEl) {
      wallEl.addEventListener("scroll", syncEdges, { passive: true });
      window.addEventListener("resize", syncEdges, { passive: true });
    }

    lightBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-rx-light");
        if (roomEl) roomEl.classList.toggle("is-evening", mode === "evening");
        lightBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
      });
    });

    tabBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeTab = btn.getAttribute("data-rx-tab") || "2026";
        tabBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        if (searchInput && searchInput.value) {
          searchInput.value = "";
          if (clearBtn) clearBtn.classList.remove("is-visible");
        }
        renderWall("");
        var list = getFilteredColors("");
        if (!list.length) return;
        var existing = list.find(function (c) { return c.slug === activeSlug; });
        var target = existing || list.find(function (c) { return Boolean(c.featured); }) || list[Math.floor(list.length / 2)] || list[0];
        selectColor(target, { scrollIntoView: activeTab !== "2026", instantScroll: true });
      });
    });

    if (searchToggle && searchDrawer) {
      searchToggle.addEventListener("click", function () {
        var open = !searchDrawer.classList.contains("is-open");
        searchDrawer.classList.toggle("is-open", open);
        searchToggle.setAttribute("aria-expanded", open ? "true" : "false");
        if (open && searchInput) {
          searchInput.focus();
        } else if (!open && searchInput && searchInput.value) {
          searchInput.value = "";
          if (clearBtn) clearBtn.classList.remove("is-visible");
          renderWall("");
        }
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        var val = searchInput.value || "";
        if (clearBtn) clearBtn.classList.toggle("is-visible", val.length > 0);
        renderWall(val);
        var list = getFilteredColors(val);
        if (val.trim() && list.length && !list.some(function (c) { return c.slug === activeSlug; })) {
          selectColor(list[0]);
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (searchInput) {
          searchInput.value = "";
          searchInput.focus();
        }
        clearBtn.classList.remove("is-visible");
        renderWall("");
      });
    }

    if (pinBtn) {
      pinBtn.addEventListener("click", function () {
        if (!activeColorObj) return;
        var idx = shortlist.findIndex(function (x) { return x.slug === activeColorObj.slug; });
        if (idx !== -1) {
          shortlist.splice(idx, 1);
        } else if (shortlist.length < MAX_SHORTLIST) {
          shortlist.push(activeColorObj);
        }
        updateActions();
      });
    }

    // Prevent floating pill CTA from colliding with RenXMatik visualizer controls
    if ("IntersectionObserver" in window) {
      var rxObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      rxObs.observe(stage);
    }

    renderWall("");
    if (allColors.length) {
      var initial = allColors.find(function (c) { return c.slug === activeSlug; }) || allColors[0];
      selectColor(initial);
    }
  }

  /* Band 3 Mode C: Bianca Stella Kitchen Before/After + Official Color Studio */
  function initStellaStudio() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="stella"]');
    if (!stage) return;

    var indexEl = document.getElementById("stColorIndex");
    var allColors = [];
    if (indexEl) {
      try {
        allColors = JSON.parse(indexEl.textContent || "[]");
      } catch (e) {
        allColors = [];
      }
    }

    var roomEl = stage.querySelector("[data-st-room]");
    var handleEl = stage.querySelector("[data-st-handle]");
    var tagBefore = stage.querySelector("[data-st-tag-before]");
    var tagAfter = stage.querySelector("[data-st-tag-after]");
    var viewBtns = Array.prototype.slice.call(stage.querySelectorAll("[data-st-view]"));
    var tabBtns = Array.prototype.slice.call(stage.querySelectorAll("[data-st-tab]"));
    var nameEl = stage.querySelector("[data-st-name]");
    var moodEl = stage.querySelector("[data-st-mood]");
    var codeEl = stage.querySelector("[data-st-code]");
    var viewportEl = stage.querySelector("[data-st-viewport]");
    var wallEl = stage.querySelector("[data-st-wall]");
    var prevBtn = stage.querySelector("[data-st-prev]");
    var nextBtn = stage.querySelector("[data-st-next]");
    var emptyEl = stage.querySelector("[data-st-empty]");
    var searchToggle = stage.querySelector("[data-st-search-toggle]");
    var searchDrawer = stage.querySelector("[data-st-search-drawer]");
    var searchInput = stage.querySelector("[data-st-search]");
    var clearBtn = stage.querySelector("[data-st-clear]");
    var shortlistEl = stage.querySelector("[data-st-shortlist]");
    var pinBtn = stage.querySelector("[data-st-pin]");
    var waBtn = stage.querySelector("[data-st-wa]");
    var waLabelEl = stage.querySelector("[data-st-wa-label]");

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var activeSlug = stage.getAttribute("data-st-default") || "";
    var activeTab = "featured";
    var activeColorObj = null;
    var shortlist = [];
    var MAX_SHORTLIST = 3;
    var splitPct = 44;
    var pinCheckSvg = '<svg width="8" height="8" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 8.5 6.5 12 13 4.5"/></svg>';

    function normalizeTr(str) {
      return String(str || "")
        .replace(/İ/g, "i").replace(/I/g, "i").replace(/ı/g, "i")
        .replace(/Ğ/g, "g").replace(/ğ/g, "g")
        .replace(/Ü/g, "u").replace(/ü/g, "u")
        .replace(/Ş/g, "s").replace(/ş/g, "s")
        .replace(/Ö/g, "o").replace(/ö/g, "o")
        .replace(/Ç/g, "c").replace(/ç/g, "c")
        .toLowerCase();
    }

    allColors.forEach(function (c) {
      c._search = normalizeTr((c.name || "") + " " + (c.code || "") + " " + (c.group || "") + " " + (c.hex || ""));
    });

    function setSplit(pct) {
      splitPct = Math.max(0, Math.min(100, Math.round(pct)));
      if (roomEl) roomEl.style.setProperty("--st-split", splitPct + "%");
      if (handleEl) handleEl.setAttribute("aria-valuenow", String(splitPct));
      if (tagBefore) tagBefore.classList.toggle("is-hidden", splitPct < 14);
      if (tagAfter) tagAfter.classList.toggle("is-hidden", splitPct > 86);
      var mode = splitPct >= 92 ? "before" : (splitPct <= 8 ? "after" : "split");
      viewBtns.forEach(function (b) {
        var on = b.getAttribute("data-st-view") === mode;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    if (roomEl) {
      var dragging = false;
      var updateFromClientX = function (clientX) {
        var rect = roomEl.getBoundingClientRect();
        if (!rect.width) return;
        setSplit(((clientX - rect.left) / rect.width) * 100);
      };

      roomEl.addEventListener("pointerdown", function (e) {
        if (e.target && e.target.closest && e.target.closest(".rx-room-bar")) return;
        dragging = true;
        roomEl.classList.add("is-dragging");
        if (roomEl.setPointerCapture) {
          try { roomEl.setPointerCapture(e.pointerId); } catch (err) {}
        }
        updateFromClientX(e.clientX);
      });

      roomEl.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        updateFromClientX(e.clientX);
      });

      var endDrag = function (e) {
        if (!dragging) return;
        dragging = false;
        roomEl.classList.remove("is-dragging");
        if (roomEl.releasePointerCapture && e && typeof e.pointerId === "number") {
          try { roomEl.releasePointerCapture(e.pointerId); } catch (err) {}
        }
      };
      roomEl.addEventListener("pointerup", endDrag);
      roomEl.addEventListener("pointercancel", endDrag);
    }

    if (handleEl) {
      handleEl.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") { e.preventDefault(); setSplit(splitPct - 5); }
        else if (e.key === "ArrowRight") { e.preventDefault(); setSplit(splitPct + 5); }
        else if (e.key === "Home") { e.preventDefault(); setSplit(0); }
        else if (e.key === "End") { e.preventDefault(); setSplit(100); }
      });
    }

    viewBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var v = btn.getAttribute("data-st-view");
        if (v === "before") setSplit(100);
        else if (v === "after") setSplit(0);
        else setSplit(44);
      });
    });

    function formatCodeLabel(c) {
      if (c && c.code && /^\d+$/.test(String(c.code))) return "KOD " + c.code;
      return String((c && c.code) || "STELLA").toLocaleUpperCase("tr-TR");
    }

    function syncPinnedTiles() {
      if (!wallEl) return;
      var pinnedSet = {};
      shortlist.forEach(function (item) { pinnedSet[item.slug] = true; });
      wallEl.querySelectorAll(".rx-tile").forEach(function (tile) {
        tile.classList.toggle("is-pinned", Boolean(pinnedSet[tile.getAttribute("data-st-slug")]));
      });
    }

    function updateActions() {
      if (!activeColorObj) return;
      var isPinned = shortlist.some(function (x) { return x.slug === activeColorObj.slug; });
      if (pinBtn) {
        pinBtn.classList.toggle("is-pinned", isPinned);
        pinBtn.setAttribute("aria-pressed", isPinned ? "true" : "false");
        if (isPinned) pinBtn.textContent = "Kaydedildi (" + shortlist.length + "/" + MAX_SHORTLIST + ")";
        else if (shortlist.length >= MAX_SHORTLIST) pinBtn.textContent = "Liste dolu (3/3)";
        else pinBtn.textContent = "+ Rengi Kaydet";
        pinBtn.disabled = !isPinned && shortlist.length >= MAX_SHORTLIST;
      }

      if (shortlistEl) {
        shortlistEl.innerHTML = "";
        shortlistEl.classList.toggle("has-items", shortlist.length > 0);
        shortlist.forEach(function (item) {
          var chip = document.createElement("div");
          chip.className = "rx-chip";

          var sw = document.createElement("span");
          sw.className = "rx-chip-swatch";
          sw.style.backgroundColor = item.hex;
          if (item.swatchImage) {
            sw.style.backgroundImage = "url('" + item.swatchImage + "')";
            sw.style.backgroundSize = "cover";
          }

          var lbl = document.createElement("button");
          lbl.type = "button";
          lbl.className = "rx-chip-name";
          lbl.textContent = item.name;
          lbl.addEventListener("click", function () { selectColor(item); });

          var rm = document.createElement("button");
          rm.type = "button";
          rm.className = "rx-chip-remove";
          rm.setAttribute("aria-label", item.name + " rengini listeden çıkar");
          rm.innerHTML = "&times;";
          rm.addEventListener("click", function () {
            shortlist = shortlist.filter(function (x) { return x.slug !== item.slug; });
            updateActions();
          });

          chip.appendChild(sw);
          chip.appendChild(lbl);
          chip.appendChild(rm);
          shortlistEl.appendChild(chip);
        });
      }

      if (waBtn) {
        var waMsg, waLabel;
        if (shortlist.length >= 2) {
          var toneList = shortlist.map(function (x) { return x.name + (x.code ? " (" + x.code + ")" : ""); }).join(", ");
          waMsg = "Merhaba, Bianca Stella renk kartelasından seçtiğim " + shortlist.length + " ton (" + toneList + ") için dönüşüm seti ve Balçova / Urla güncel stok bilgisi almak istiyorum.";
          waLabel = shortlist.length + " Stella rengi için set & stok sor \u2192";
        } else {
          var single = shortlist.length === 1 ? shortlist[0] : activeColorObj;
          var codeSuffix = single.code ? " (" + single.code + ")" : "";
          waMsg = "Merhaba, Bianca Stella " + single.name + codeSuffix + " rengi ile mutfak/yüzey dönüşüm seti için Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
          waLabel = single.name + codeSuffix + " için dönüşüm seti sor \u2192";
        }
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(waMsg));
        if (waLabelEl) waLabelEl.textContent = waLabel;
      }
      syncPinnedTiles();
    }

    function updateStripNav() {
      if (!wallEl || !viewportEl) return;
      var overflow = wallEl.scrollWidth - wallEl.clientWidth > 6;
      viewportEl.classList.toggle("has-overflow", overflow);
      if (prevBtn) prevBtn.disabled = !overflow || wallEl.scrollLeft <= 2;
      if (nextBtn) nextBtn.disabled = !overflow || wallEl.scrollLeft >= wallEl.scrollWidth - wallEl.clientWidth - 2;
    }

    function selectColor(colorObj, opts) {
      if (!colorObj) return;
      activeColorObj = colorObj;
      activeSlug = colorObj.slug;
      stage.style.setProperty("--rx-wall", colorObj.hex);
      if (splitPct >= 92) setSplit(44);
      if (nameEl) nameEl.textContent = colorObj.name;
      if (moodEl) moodEl.textContent = colorObj.mood || "";
      if (codeEl) codeEl.textContent = formatCodeLabel(colorObj);

      var activeTile = null;
      if (wallEl) {
        wallEl.querySelectorAll(".rx-tile").forEach(function (tile) {
          var isAct = tile.getAttribute("data-st-slug") === colorObj.slug;
          tile.classList.toggle("is-active", isAct);
          tile.setAttribute("aria-pressed", isAct ? "true" : "false");
          if (isAct) activeTile = tile;
        });
      }
      if (activeTile && opts && opts.scrollIntoView && wallEl) {
        var targetLeft = activeTile.offsetLeft - (wallEl.clientWidth / 2) + (activeTile.offsetWidth / 2);
        wallEl.scrollTo({ left: Math.max(0, targetLeft), behavior: opts.instantScroll ? "auto" : "smooth" });
      }
      updateActions();
    }

    function getFilteredColors(query) {
      var q = normalizeTr(String(query || "").trim());
      if (q) {
        return allColors.filter(function (c) { return c._search.indexOf(q) !== -1; });
      }
      if (activeTab === "featured") {
        return allColors.filter(function (c) { return Boolean(c.featured); });
      }
      return allColors.filter(function (c) { return c.group === activeTab; });
    }

    function renderWall(query) {
      if (!wallEl) return;
      var q = String(query || "").trim();
      var list = getFilteredColors(q);
      var isFeaturedMode = !q && activeTab === "featured";
      wallEl.classList.toggle("is-featured", isFeaturedMode);
      wallEl.innerHTML = "";

      if (emptyEl) emptyEl.classList.toggle("is-visible", list.length === 0);

      var frag = document.createDocumentFragment();
      list.forEach(function (c) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "rx-tile" + (c.slug === activeSlug ? " is-active" : "");
        btn.setAttribute("data-st-slug", c.slug);
        btn.setAttribute("title", c.name + (c.code ? " (" + c.code + ")" : ""));
        btn.setAttribute("aria-label", c.name + (c.code ? " (" + c.code + ")" : ""));
        btn.setAttribute("aria-pressed", c.slug === activeSlug ? "true" : "false");

        var colorBox = document.createElement("span");
        colorBox.className = "rx-tile-color" + (c.swatchImage ? " has-swatch" : "");
        colorBox.style.backgroundColor = c.hex;
        if (c.swatchImage) {
          colorBox.style.backgroundImage = "url('" + c.swatchImage + "')";
        }
        colorBox.setAttribute("aria-hidden", "true");

        var pinBadge = document.createElement("span");
        pinBadge.className = "rx-tile-pin";
        pinBadge.innerHTML = pinCheckSvg;
        colorBox.appendChild(pinBadge);

        var lbl = document.createElement("span");
        lbl.className = "rx-tile-label";
        lbl.textContent = c.name;

        btn.appendChild(colorBox);
        btn.appendChild(lbl);
        btn.addEventListener("click", function () {
          selectColor(c, { scrollIntoView: true });
        });
        frag.appendChild(btn);
      });
      wallEl.appendChild(frag);
      syncPinnedTiles();
      wallEl.scrollLeft = 0;
      window.requestAnimationFrame(updateStripNav);
    }

    if (wallEl) {
      wallEl.addEventListener("scroll", updateStripNav, { passive: true });
      window.addEventListener("resize", updateStripNav, { passive: true });
    }

    if (prevBtn && wallEl) {
      prevBtn.addEventListener("click", function () {
        wallEl.scrollBy({ left: -Math.max(200, Math.round(wallEl.clientWidth * 0.72)), behavior: "smooth" });
      });
    }
    if (nextBtn && wallEl) {
      nextBtn.addEventListener("click", function () {
        wallEl.scrollBy({ left: Math.max(200, Math.round(wallEl.clientWidth * 0.72)), behavior: "smooth" });
      });
    }

    tabBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeTab = btn.getAttribute("data-st-tab") || "featured";
        tabBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        if (searchInput && searchInput.value) {
          searchInput.value = "";
          if (clearBtn) clearBtn.classList.remove("is-visible");
        }
        renderWall("");
        var list = getFilteredColors("");
        if (!list.length) return;
        var existing = list.find(function (c) { return c.slug === activeSlug; });
        var target = existing || list[0];
        selectColor(target, { scrollIntoView: activeTab !== "featured", instantScroll: true });
      });
    });

    if (searchToggle && searchDrawer) {
      searchToggle.addEventListener("click", function () {
        var open = !searchDrawer.classList.contains("is-open");
        searchDrawer.classList.toggle("is-open", open);
        searchToggle.setAttribute("aria-expanded", open ? "true" : "false");
        if (open && searchInput) searchInput.focus();
        else if (!open && searchInput && searchInput.value) {
          searchInput.value = "";
          if (clearBtn) clearBtn.classList.remove("is-visible");
          renderWall("");
        }
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        var val = searchInput.value || "";
        if (clearBtn) clearBtn.classList.toggle("is-visible", val.length > 0);
        renderWall(val);
        var list = getFilteredColors(val);
        if (val.trim() && list.length && !list.some(function (c) { return c.slug === activeSlug; })) {
          selectColor(list[0]);
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (searchInput) { searchInput.value = ""; searchInput.focus(); }
        clearBtn.classList.remove("is-visible");
        renderWall("");
      });
    }

    if (pinBtn) {
      pinBtn.addEventListener("click", function () {
        if (!activeColorObj) return;
        var idx = shortlist.findIndex(function (x) { return x.slug === activeColorObj.slug; });
        if (idx !== -1) shortlist.splice(idx, 1);
        else if (shortlist.length < MAX_SHORTLIST) shortlist.push(activeColorObj);
        updateActions();
      });
    }

    if ("IntersectionObserver" in window) {
      var stObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      stObs.observe(stage);
    }

    setSplit(44);
    renderWall("");
    if (allColors.length) {
      var initial = allColors.find(function (c) { return c.slug === activeSlug; }) || allColors[0];
      selectColor(initial);
    }
  }

  /* =====================================================================
     BAND 3 MODE D: KALEKIM EN 12004 + 2-TILE LIVE GROUT STUDIO
     ===================================================================== */
  function initKalekimStudio() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="kalekim"]');
    if (!stage) return;

    var dataEl = document.getElementById("kkStudioData");
    if (!dataEl) return;
    var payload = null;
    try { payload = JSON.parse(dataEl.textContent || "{}"); } catch (e) { return; }
    var scenarios = Array.isArray(payload.scenarios) ? payload.scenarios : [];
    var grouts = Array.isArray(payload.grouts) ? payload.grouts : [];
    if (!scenarios.length || !grouts.length) return;

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var guideBase = stage.getAttribute("data-kk-guide") || "/uygulama/kalekim";

    var badgeEl = stage.querySelector("[data-kk-badge]");
    var nameEl = stage.querySelector("[data-kk-name]");
    var noteEl = stage.querySelector("[data-kk-note]");
    var bagPillEl = stage.querySelector("[data-kk-bag-pill]");
    var summaryEl = stage.querySelector("[data-kk-summary]");
    var guideLinkEl = stage.querySelector("[data-kk-guide-link]");
    var waBtn = stage.querySelector("[data-kk-wa]");
    var waLabelEl = stage.querySelector("[data-kk-wa-label]");

    var tileBtns = stage.querySelectorAll("[data-kk-tile]");
    var fgLight = stage.querySelector('[data-kk-fg="light"]');
    var fgDark = stage.querySelector('[data-kk-fg="dark"]');
    var scenBtns = stage.querySelectorAll("[data-kk-scen]");
    var groutBtns = stage.querySelectorAll("[data-kk-grout]");
    var areaBtns = stage.querySelectorAll("[data-kk-area]");
    var viewportEl = stage.querySelector("[data-kk-viewport]");
    var wallEl = stage.querySelector("[data-kk-wall]");
    var prevBtn = stage.querySelector("[data-kk-prev]");
    var nextBtn = stage.querySelector("[data-kk-next]");

    var activeScen = scenarios[0];
    var defaultGroutSlug = stage.getAttribute("data-kk-default") || "antrasit";
    var activeGrout = grouts.find(function (g) { return g.slug === defaultGroutSlug; }) || grouts[0];
    var activeArea = 50;
    var activeTile = activeGrout.defaultTile || "light";
    var tilePinnedByUser = false;

    function setTileSurface(mode) {
      activeTile = mode === "dark" ? "dark" : "light";
      if (fgLight) fgLight.classList.toggle("is-visible", activeTile === "light");
      if (fgDark) fgDark.classList.toggle("is-visible", activeTile === "dark");
      tileBtns.forEach(function (btn) {
        var on = btn.getAttribute("data-kk-tile") === activeTile;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    function syncOutputs() {
      var bags = Math.ceil((activeArea * activeScen.adhRate) / 25);
      var groutKg = Math.ceil(activeArea * activeScen.groutRate);

      stage.style.setProperty("--rx-wall", activeGrout.hex);
      if (badgeEl) badgeEl.textContent = activeScen.badge;
      if (nameEl) nameEl.textContent = activeScen.product;
      if (noteEl) noteEl.textContent = activeScen.note;
      if (bagPillEl) bagPillEl.textContent = bags + " TORBA (25 KG)";

      if (summaryEl) {
        summaryEl.innerHTML =
          "<span><strong>" + bags + "</strong> torba 25 kg</span>" +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          "<span><strong>" + groutKg + " kg</strong> " + activeScen.groutProduct + " (" + activeGrout.name + ")</span>";
      }

      if (guideLinkEl) {
        guideLinkEl.setAttribute("href", guideBase + "#" + activeScen.guideHash);
      }

      if (waBtn) {
        var msg = "Merhaba, " + activeArea + " m² " + activeScen.tabLabel + " uygulaması için " +
          activeScen.shortProduct + " (tahmini " + bags + " torba 25 kg) ve " +
          activeScen.groutProduct + " " + activeGrout.name + " (tahmini " + groutKg + " kg) için Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
        if (waLabelEl) {
          waLabelEl.textContent = activeScen.shortProduct + " + " + activeGrout.name + " (" + bags + " torba) stok sor \u2192";
        }
      }
    }

    function updateStripNav() {
      if (!wallEl || !viewportEl) return;
      var overflow = wallEl.scrollWidth - wallEl.clientWidth > 6;
      viewportEl.classList.toggle("has-overflow", overflow);
      if (prevBtn) prevBtn.disabled = !overflow || wallEl.scrollLeft <= 2;
      if (nextBtn) nextBtn.disabled = !overflow || wallEl.scrollLeft >= wallEl.scrollWidth - wallEl.clientWidth - 2;
    }

    tileBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        tilePinnedByUser = true;
        setTileSurface(btn.getAttribute("data-kk-tile"));
      });
    });

    scenBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-kk-scen");
        var hit = scenarios.find(function (s) { return s.id === id; });
        if (!hit) return;
        activeScen = hit;
        scenBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    groutBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var slug = btn.getAttribute("data-kk-grout");
        var hit = grouts.find(function (g) { return g.slug === slug; });
        if (!hit) return;
        activeGrout = hit;
        groutBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        if (!tilePinnedByUser && hit.defaultTile) {
          setTileSurface(hit.defaultTile);
        }
        syncOutputs();
      });
    });

    areaBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var val = parseInt(btn.getAttribute("data-kk-area"), 10);
        if (!val) return;
        activeArea = val;
        areaBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    if (wallEl) {
      wallEl.addEventListener("scroll", updateStripNav, { passive: true });
      window.addEventListener("resize", updateStripNav, { passive: true });
    }
    if (prevBtn && wallEl) {
      prevBtn.addEventListener("click", function () {
        wallEl.scrollBy({ left: -Math.max(180, Math.round(wallEl.clientWidth * 0.72)), behavior: "smooth" });
      });
    }
    if (nextBtn && wallEl) {
      nextBtn.addEventListener("click", function () {
        wallEl.scrollBy({ left: Math.max(180, Math.round(wallEl.clientWidth * 0.72)), behavior: "smooth" });
      });
    }

    if ("IntersectionObserver" in window) {
      var kkObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      kkObs.observe(stage);
    }

    setTileSurface(activeTile);
    syncOutputs();
    window.requestAnimationFrame(updateStripNav);
  }

  /* =====================================================================
     BAND 3 MODE E: CIMENTAS TS EN 197-1 DOSAGE & 50/25 KG BAG STUDIO
     ===================================================================== */
  function initCimentasStudio() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="cimentas"]');
    if (!stage) return;

    var dataEl = document.getElementById("cmStudioData");
    if (!dataEl) return;
    var payload = null;
    try { payload = JSON.parse(dataEl.textContent || "{}"); } catch (e) { return; }
    var scenarios = Array.isArray(payload.scenarios) ? payload.scenarios : [];
    if (!scenarios.length) return;

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var guideBase = stage.getAttribute("data-cm-guide") || "/uygulama/cimentas";

    var badgeEl = stage.querySelector("[data-cm-badge]");
    var nameEl = stage.querySelector("[data-cm-name]");
    var noteEl = stage.querySelector("[data-cm-note]");
    var bagPillEl = stage.querySelector("[data-cm-bag-pill]");
    var specEl = stage.querySelector("[data-cm-spec]");
    var summaryEl = stage.querySelector("[data-cm-summary]");
    var guideLinkEl = stage.querySelector("[data-cm-guide-link]");
    var waBtn = stage.querySelector("[data-cm-wa]");
    var waLabelEl = stage.querySelector("[data-cm-wa-label]");

    var sceneImgs = stage.querySelectorAll("[data-cm-scene]");
    var weightBtns = stage.querySelectorAll("[data-cm-weight]");
    var scenBtns = stage.querySelectorAll("[data-cm-scen]");
    var volBtns = stage.querySelectorAll("[data-cm-vol]");

    var activeScen = scenarios[0];
    var activeWeight = 50;
    var activeVol = 3;

    function syncOutputs() {
      var totalKg = activeVol * activeScen.dosage;
      var bags = Math.ceil(totalKg / activeWeight);
      var areaEq = Math.round((activeVol * 100) / activeScen.thickCm);
      var totalKgStr = totalKg.toLocaleString("tr-TR");

      sceneImgs.forEach(function (img) {
        var on = img.getAttribute("data-cm-scene") === activeScen.id;
        img.classList.toggle("is-visible", on);
        if (on) {
          img.removeAttribute("aria-hidden");
          img.setAttribute("alt", activeScen.sceneAlt || "");
        } else {
          img.setAttribute("aria-hidden", "true");
          img.setAttribute("alt", "");
        }
      });

      if (badgeEl) badgeEl.textContent = activeScen.badge;
      if (nameEl) nameEl.textContent = activeScen.product;
      if (noteEl) noteEl.textContent = activeScen.note;
      if (bagPillEl) bagPillEl.textContent = bags + " TORBA (" + activeWeight + " KG)";

      if (specEl) {
        specEl.innerHTML =
          '<span class="cm-spec-tag">Referans Dozaj: <strong>' + activeScen.dosage + ' kg/m³</strong></span>' +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          '<span class="cm-spec-val">' + activeScen.specLine + "</span>";
      }

      if (summaryEl) {
        summaryEl.innerHTML =
          "<span><strong>" + bags + "</strong> adet " + activeWeight + " kg torba</span>" +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          "<span><strong>" + totalKgStr + " kg</strong></span>" +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          "<span>~" + areaEq + " m² (" + activeScen.thickCm + " cm)</span>";
      }

      if (guideLinkEl) {
        guideLinkEl.setAttribute("href", guideBase + "#" + activeScen.guideHash);
      }

      if (waBtn) {
        var msg = "Merhaba, " + activeVol + " m³ " + activeScen.tabLabel + " işi için " +
          activeScen.shortProduct + " (tahmini " + bags + " adet " + activeWeight + " kg kraft torba, " +
          totalKgStr + " kg) Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
        if (waLabelEl) {
          waLabelEl.textContent = activeScen.shortProduct + " (" + bags + " adet " + activeWeight + " kg) stok sor \u2192";
        }
      }
    }

    weightBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var w = parseInt(btn.getAttribute("data-cm-weight"), 10);
        if (w !== 25 && w !== 50) return;
        activeWeight = w;
        weightBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    scenBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-cm-scen");
        var hit = scenarios.find(function (s) { return s.id === id; });
        if (!hit) return;
        activeScen = hit;
        scenBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    volBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var v = parseInt(btn.getAttribute("data-cm-vol"), 10);
        if (!v) return;
        activeVol = v;
        volBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    if ("IntersectionObserver" in window) {
      var cmObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      cmObs.observe(stage);
    }

    syncOutputs();
  }

  /* =====================================================================
     BAND 3 MODE F: SAINT-GOBAIN WEBER LAYER & M2 SYSTEM STUDIO
     ===================================================================== */
  function initWeberStudio() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="weber"]');
    if (!stage) return;

    var dataEl = document.getElementById("wbStudioData");
    if (!dataEl) return;
    var payload = null;
    try { payload = JSON.parse(dataEl.textContent || "{}"); } catch (e) { return; }
    var scenarios = Array.isArray(payload.scenarios) ? payload.scenarios : [];
    if (!scenarios.length) return;

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var guideBase = stage.getAttribute("data-wb-guide") || "/uygulama/weber";

    var badgeEl = stage.querySelector("[data-wb-badge]");
    var nameEl = stage.querySelector("[data-wb-name]");
    var noteEl = stage.querySelector("[data-wb-note]");
    var unitPillEl = stage.querySelector("[data-wb-unit-pill]");
    var specEl = stage.querySelector("[data-wb-spec]");
    var summaryEl = stage.querySelector("[data-wb-summary]");
    var guideLinkEl = stage.querySelector("[data-wb-guide-link]");
    var waBtn = stage.querySelector("[data-wb-wa]");
    var waLabelEl = stage.querySelector("[data-wb-wa-label]");

    var sceneImgs = stage.querySelectorAll("[data-wb-scene]");
    var scenBtns = stage.querySelectorAll("[data-wb-scen]");
    var areaBtns = stage.querySelectorAll("[data-wb-area]");

    var activeScen = scenarios[0];
    var activeArea = 50;

    function syncOutputs() {
      var units = Math.ceil((activeArea * activeScen.primaryRate) / activeScen.primaryUnitKg);
      var secQty = Math.ceil(activeArea * activeScen.secondaryRate);
      var unitWord = String(activeScen.primaryUnitLabel || "torba").split(" ")[0];

      sceneImgs.forEach(function (img) {
        var on = img.getAttribute("data-wb-scene") === activeScen.id;
        img.classList.toggle("is-visible", on);
        if (on) {
          img.removeAttribute("aria-hidden");
          img.setAttribute("alt", activeScen.sceneAlt || "");
        } else {
          img.setAttribute("aria-hidden", "true");
          img.setAttribute("alt", "");
        }
      });

      if (badgeEl) badgeEl.textContent = activeScen.badge;
      if (nameEl) nameEl.textContent = activeScen.product;
      if (noteEl) noteEl.textContent = activeScen.note;
      if (unitPillEl) unitPillEl.textContent = units + " " + activeScen.primaryUnitLabel.toUpperCase();

      if (specEl) {
        specEl.innerHTML =
          '<span class="cm-spec-tag">Sistem TDS:</span>' +
          '<span class="cm-spec-val">' + activeScen.specLine + "</span>";
      }

      if (summaryEl) {
        summaryEl.innerHTML =
          "<span><strong>" + units + "</strong> " + activeScen.primaryUnitLabel + " " + activeScen.primaryName + "</span>" +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          "<span><strong>" + secQty + " " + activeScen.secondaryUnitLabel + "</strong> " + activeScen.secondaryName + "</span>";
      }

      if (guideLinkEl) {
        guideLinkEl.setAttribute("href", guideBase + "#" + activeScen.guideHash);
      }

      if (waBtn) {
        var msg = "Merhaba, " + activeArea + " m² " + activeScen.tabLabel + " uygulaması için " +
          activeScen.primaryName + " (tahmini " + units + " " + activeScen.primaryUnitLabel + ") ve " +
          activeScen.secondaryName + " (tahmini " + secQty + " " + activeScen.secondaryUnitLabel + ") " +
          "Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
        if (waLabelEl) {
          waLabelEl.textContent = activeScen.shortProduct + " (" + units + " " + unitWord + ") stok sor \u2192";
        }
      }
    }

    scenBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-wb-scen");
        var hit = scenarios.find(function (s) { return s.id === id; });
        if (!hit) return;
        activeScen = hit;
        scenBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    areaBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var a = parseInt(btn.getAttribute("data-wb-area"), 10);
        if (!a) return;
        activeArea = a;
        areaBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    if ("IntersectionObserver" in window) {
      var wbObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      wbObs.observe(stage);
    }

    syncOutputs();
  }

  /* =================================================================
     BAND 3 MODE G: MARSHALL SURFACE & LITRE / PRIMER CALCULATOR STUDIO
     ================================================================= */
  function initMarshallStudio() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="marshall"]');
    if (!stage) return;

    var dataEl = document.getElementById("mrStudioData");
    if (!dataEl) return;
    var payload = null;
    try { payload = JSON.parse(dataEl.textContent || "{}"); } catch (e) { return; }
    var scenarios = Array.isArray(payload.scenarios) ? payload.scenarios : [];
    if (!scenarios.length) return;

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var guideBase = stage.getAttribute("data-mr-guide") || "/uygulama/marshall";

    var badgeEl = stage.querySelector("[data-mr-badge]");
    var nameEl = stage.querySelector("[data-mr-name]");
    var noteEl = stage.querySelector("[data-mr-note]");
    var unitPillEl = stage.querySelector("[data-mr-unit-pill]");
    var specEl = stage.querySelector("[data-mr-spec]");
    var summaryEl = stage.querySelector("[data-mr-summary]");
    var guideLinkEl = stage.querySelector("[data-mr-guide-link]");
    var waBtn = stage.querySelector("[data-mr-wa]");
    var waLabelEl = stage.querySelector("[data-mr-wa-label]");

    var sceneImgs = stage.querySelectorAll("[data-mr-scene]");
    var scenBtns = stage.querySelectorAll("[data-mr-scen]");
    var areaBtns = stage.querySelectorAll("[data-mr-area]");

    var activeScen = scenarios[0];
    var activeArea = 60;

    function syncOutputs() {
      var units = Math.ceil((activeArea * activeScen.primaryRate) / activeScen.primaryUnitQty);
      var secQty = Math.max(1, Math.ceil(activeArea * activeScen.secondaryRate));
      var unitWord = String(activeScen.primaryUnitLabel || "kova").split(" ")[0];

      sceneImgs.forEach(function (img) {
        var on = img.getAttribute("data-mr-scene") === activeScen.id;
        img.classList.toggle("is-visible", on);
        if (on) {
          img.removeAttribute("aria-hidden");
          img.setAttribute("alt", activeScen.sceneAlt || "");
        } else {
          img.setAttribute("aria-hidden", "true");
          img.setAttribute("alt", "");
        }
      });

      if (badgeEl) badgeEl.textContent = activeScen.badge;
      if (nameEl) nameEl.textContent = activeScen.product;
      if (noteEl) noteEl.textContent = activeScen.note;
      if (unitPillEl) unitPillEl.textContent = units + " " + activeScen.primaryUnitLabel.toUpperCase();

      if (specEl) {
        specEl.innerHTML =
          '<span class="cm-spec-tag">Sistem Verisi:</span>' +
          '<span class="cm-spec-val">' + activeScen.specLine + "</span>";
      }

      if (summaryEl) {
        summaryEl.innerHTML =
          "<span><strong>" + units + "</strong> " + activeScen.primaryUnitLabel + " " + activeScen.primaryName + "</span>" +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          "<span><strong>" + secQty + " " + activeScen.secondaryUnitLabel + "</strong> " + activeScen.secondaryName + "</span>";
      }

      if (guideLinkEl) {
        guideLinkEl.setAttribute("href", guideBase + "#" + activeScen.guideHash);
      }

      if (waBtn) {
        var msg = "Merhaba, " + activeArea + " m² " + activeScen.tabLabel + " uygulaması için " +
          activeScen.primaryName + " (tahmini " + units + " " + activeScen.primaryUnitLabel + ") ve " +
          activeScen.secondaryName + " (tahmini " + secQty + " " + activeScen.secondaryUnitLabel + ") " +
          "Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
      }
      if (waLabelEl) {
        waLabelEl.textContent = activeScen.shortProduct + " (" + units + " " + unitWord + ") stok sor \u2192";
      }
    }

    scenBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-mr-scen");
        var found = scenarios.find(function (s) { return s.id === id; });
        if (!found) return;
        activeScen = found;
        scenBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    areaBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var a = parseInt(btn.getAttribute("data-mr-area"), 10);
        if (!a) return;
        activeArea = a;
        areaBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    if ("IntersectionObserver" in window) {
      var mrObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      mrObs.observe(stage);
    }

    syncOutputs();
  }

  /* =================================================================
     BAND 3 MODE H: FAWORI PAINT & OPTIMIX INSULATION CALCULATOR STUDIO
     ================================================================= */
  function initFaworiStudio() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="fawori"]');
    if (!stage) return;

    var dataEl = document.getElementById("fwStudioData");
    if (!dataEl) return;
    var payload = null;
    try { payload = JSON.parse(dataEl.textContent || "{}"); } catch (e) { return; }
    var scenarios = Array.isArray(payload.scenarios) ? payload.scenarios : [];
    if (!scenarios.length) return;

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var guideBase = stage.getAttribute("data-fw-guide") || "/uygulama/fawori";

    var badgeEl = stage.querySelector("[data-fw-badge]");
    var nameEl = stage.querySelector("[data-fw-name]");
    var noteEl = stage.querySelector("[data-fw-note]");
    var unitPillEl = stage.querySelector("[data-fw-unit-pill]");
    var specEl = stage.querySelector("[data-fw-spec]");
    var summaryEl = stage.querySelector("[data-fw-summary]");
    var guideLinkEl = stage.querySelector("[data-fw-guide-link]");
    var waBtn = stage.querySelector("[data-fw-wa]");
    var waLabelEl = stage.querySelector("[data-fw-wa-label]");

    var sceneImgs = stage.querySelectorAll("[data-fw-scene]");
    var scenBtns = stage.querySelectorAll("[data-fw-scen]");
    var areaBtns = stage.querySelectorAll("[data-fw-area]");

    var activeScen = scenarios[0];
    var activeArea = 60;

    function syncOutputs() {
      var units = Math.ceil((activeArea * activeScen.primaryRate) / activeScen.primaryUnitQty);
      var secQty = Math.max(1, Math.ceil(activeArea * activeScen.secondaryRate));
      var unitWord = String(activeScen.primaryUnitLabel || "kova").split(" ")[0];

      sceneImgs.forEach(function (img) {
        var on = img.getAttribute("data-fw-scene") === activeScen.id;
        img.classList.toggle("is-visible", on);
        if (on) {
          img.removeAttribute("aria-hidden");
          img.setAttribute("alt", activeScen.sceneAlt || "");
        } else {
          img.setAttribute("aria-hidden", "true");
          img.setAttribute("alt", "");
        }
      });

      if (badgeEl) badgeEl.textContent = activeScen.badge;
      if (nameEl) nameEl.textContent = activeScen.product;
      if (noteEl) noteEl.textContent = activeScen.note;
      if (unitPillEl) unitPillEl.textContent = units + " " + activeScen.primaryUnitLabel.toUpperCase();

      if (specEl) {
        specEl.innerHTML =
          '<span class="cm-spec-tag">Sistem Verisi:</span>' +
          '<span class="cm-spec-val">' + activeScen.specLine + "</span>";
      }

      if (summaryEl) {
        summaryEl.innerHTML =
          "<span><strong>" + units + "</strong> " + activeScen.primaryUnitLabel + " " + activeScen.primaryName + "</span>" +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          "<span><strong>" + secQty + " " + activeScen.secondaryUnitLabel + "</strong> " + activeScen.secondaryName + "</span>";
      }

      if (guideLinkEl) {
        guideLinkEl.setAttribute("href", guideBase + "#" + activeScen.guideHash);
      }

      if (waBtn) {
        var msg = "Merhaba, " + activeArea + " m² " + activeScen.tabLabel + " uygulaması için " +
          activeScen.primaryName + " (tahmini " + units + " " + activeScen.primaryUnitLabel + ") ve " +
          activeScen.secondaryName + " (tahmini " + secQty + " " + activeScen.secondaryUnitLabel + ") " +
          "Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
      }
      if (waLabelEl) {
        waLabelEl.textContent = activeScen.shortProduct + " (" + units + " " + unitWord + ") stok sor \u2192";
      }
    }

    scenBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-fw-scen");
        var found = scenarios.find(function (s) { return s.id === id; });
        if (!found) return;
        activeScen = found;
        scenBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    areaBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var a = parseInt(btn.getAttribute("data-fw-area"), 10);
        if (!a) return;
        activeArea = a;
        areaBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    if ("IntersectionObserver" in window) {
      var fwObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      fwObs.observe(stage);
    }

    syncOutputs();
  }

  /* =================================================================
     BAND 3 MODE I: TEK BOYA MARINE VARNISH & COATINGS CALCULATOR
     ================================================================= */
  function initTekBoyaStudio() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="tekboya"]');
    if (!stage) return;

    var dataEl = document.getElementById("tkStudioData");
    if (!dataEl) return;
    var payload = null;
    try { payload = JSON.parse(dataEl.textContent || "{}"); } catch (e) { return; }
    var scenarios = Array.isArray(payload.scenarios) ? payload.scenarios : [];
    if (!scenarios.length) return;

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var guideBase = stage.getAttribute("data-tk-guide") || "/uygulama/tek-boya";

    var badgeEl = stage.querySelector("[data-tk-badge]");
    var nameEl = stage.querySelector("[data-tk-name]");
    var noteEl = stage.querySelector("[data-tk-note]");
    var unitPillEl = stage.querySelector("[data-tk-unit-pill]");
    var specEl = stage.querySelector("[data-tk-spec]");
    var summaryEl = stage.querySelector("[data-tk-summary]");
    var guideLinkEl = stage.querySelector("[data-tk-guide-link]");
    var waBtn = stage.querySelector("[data-tk-wa]");
    var waLabelEl = stage.querySelector("[data-tk-wa-label]");

    var sceneImgs = stage.querySelectorAll("[data-tk-scene]");
    var scenBtns = stage.querySelectorAll("[data-tk-scen]");
    var areaBtns = stage.querySelectorAll("[data-tk-area]");

    var activeScen = scenarios[0];
    var activeArea = 60;

    function syncOutputs() {
      var units = Math.ceil((activeArea * activeScen.primaryRate) / activeScen.primaryUnitQty);
      var secQty = Math.max(1, Math.ceil(activeArea * activeScen.secondaryRate));
      var unitWord = String(activeScen.primaryUnitLabel || "kutu").split(" ")[0];

      sceneImgs.forEach(function (img) {
        var on = img.getAttribute("data-tk-scene") === activeScen.id;
        img.classList.toggle("is-visible", on);
        if (on) {
          img.removeAttribute("aria-hidden");
          img.setAttribute("alt", activeScen.sceneAlt || "");
        } else {
          img.setAttribute("aria-hidden", "true");
          img.setAttribute("alt", "");
        }
      });

      if (badgeEl) badgeEl.textContent = activeScen.badge;
      if (nameEl) nameEl.textContent = activeScen.product;
      if (noteEl) noteEl.textContent = activeScen.note;
      if (unitPillEl) unitPillEl.textContent = units + " " + activeScen.primaryUnitLabel.toUpperCase();

      if (specEl) {
        specEl.innerHTML =
          '<span class="cm-spec-tag">Sistem Verisi:</span>' +
          '<span class="cm-spec-val">' + activeScen.specLine + "</span>";
      }

      if (summaryEl) {
        summaryEl.innerHTML =
          "<span><strong>" + units + "</strong> " + activeScen.primaryUnitLabel + " " + activeScen.primaryName + "</span>" +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          "<span><strong>" + secQty + " " + activeScen.secondaryUnitLabel + "</strong> " + activeScen.secondaryName + "</span>";
      }

      if (guideLinkEl) {
        guideLinkEl.setAttribute("href", guideBase + "#" + activeScen.guideHash);
      }

      if (waBtn) {
        var msg = "Merhaba, " + activeArea + " m² " + activeScen.tabLabel + " uygulaması için " +
          activeScen.primaryName + " (tahmini " + units + " " + activeScen.primaryUnitLabel + ") ve " +
          activeScen.secondaryName + " (tahmini " + secQty + " " + activeScen.secondaryUnitLabel + ") " +
          "Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
      }
      if (waLabelEl) {
        waLabelEl.textContent = activeScen.shortProduct + " (" + units + " " + unitWord + ") stok sor \u2192";
      }
    }

    scenBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-tk-scen");
        var found = scenarios.find(function (s) { return s.id === id; });
        if (!found) return;
        activeScen = found;
        scenBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    areaBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var a = parseInt(btn.getAttribute("data-tk-area"), 10);
        if (!a) return;
        activeArea = a;
        areaBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        syncOutputs();
      });
    });

    if ("IntersectionObserver" in window) {
      var tkObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      tkObs.observe(stage);
    }

    syncOutputs();
  }

  /* =================================================================
     BAND 3 MODE J: FORMÜL PLASTİK PIPE METRAJ & PLUMBING CALCULATOR
     ================================================================= */
  function initFormulStudio() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="formul"]');
    if (!stage) return;

    var dataEl = document.getElementById("fmStudioData");
    if (!dataEl) return;
    var payload = null;
    try { payload = JSON.parse(dataEl.textContent || "{}"); } catch (e) { return; }
    var scenarios = Array.isArray(payload.scenarios) ? payload.scenarios : [];
    if (!scenarios.length) return;

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var guideBase = stage.getAttribute("data-fm-guide") || "/uygulama/formul-plastik";

    var badgeEl = stage.querySelector("[data-fm-badge]");
    var nameEl = stage.querySelector("[data-fm-name]");
    var noteEl = stage.querySelector("[data-fm-note]");
    var unitPillEl = stage.querySelector("[data-fm-unit-pill]");
    var specEl = stage.querySelector("[data-fm-spec]");
    var measureLabelEl = stage.querySelector("[data-fm-measure-label]");
    var summaryEl = stage.querySelector("[data-fm-summary]");
    var guideLinkEl = stage.querySelector("[data-fm-guide-link]");
    var waBtn = stage.querySelector("[data-fm-wa]");
    var waLabelEl = stage.querySelector("[data-fm-wa-label]");

    var sceneImgs = stage.querySelectorAll("[data-fm-scene]");
    var scenBtns = stage.querySelectorAll("[data-fm-scen]");
    var presetBtns = stage.querySelectorAll("[data-fm-preset-idx]");

    var activeScen = scenarios[0];
    var activePresetIdx = 1;

    function syncPresetsUI() {
      var presets = activeScen.presets || [40, 80, 160];
      if (activePresetIdx < 0 || activePresetIdx >= presets.length) activePresetIdx = 1;
      if (measureLabelEl) measureLabelEl.textContent = activeScen.measureLabel || "Hat";
      presetBtns.forEach(function (btn, idx) {
        var val = presets[idx] || presets[0];
        var on = idx === activePresetIdx;
        btn.textContent = val + " " + (activeScen.measureUnit || "m");
        btn.setAttribute("data-fm-measure", String(val));
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    function syncOutputs() {
      var presets = activeScen.presets || [40, 80, 160];
      var activeMeasure = presets[activePresetIdx] || activeScen.defaultMeasure || 80;
      var units = Math.max(1, Math.ceil((activeMeasure * activeScen.primaryRate) / activeScen.primaryUnitQty));
      var secQty = Math.max(1, Math.ceil(activeMeasure * activeScen.secondaryRate));
      var unitWord = String(activeScen.primaryUnitLabel || "adet").split(" ")[0];
      var mUnit = activeScen.measureUnit || "m";

      sceneImgs.forEach(function (img) {
        var on = img.getAttribute("data-fm-scene") === activeScen.id;
        img.classList.toggle("is-visible", on);
        if (on) {
          img.removeAttribute("aria-hidden");
          img.setAttribute("alt", activeScen.sceneAlt || "");
        } else {
          img.setAttribute("aria-hidden", "true");
          img.setAttribute("alt", "");
        }
      });

      if (badgeEl) badgeEl.textContent = activeScen.badge;
      if (nameEl) nameEl.textContent = activeScen.product;
      if (noteEl) noteEl.textContent = activeScen.note;
      if (unitPillEl) unitPillEl.textContent = units + " " + activeScen.primaryUnitLabel.toUpperCase();

      if (specEl) {
        specEl.innerHTML =
          '<span class="cm-spec-tag">Sistem Verisi:</span>' +
          '<span class="cm-spec-val">' + activeScen.specLine + "</span>";
      }

      if (summaryEl) {
        summaryEl.innerHTML =
          "<span><strong>" + units + "</strong> " + activeScen.primaryUnitLabel + " " + activeScen.primaryName + "</span>" +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          "<span><strong>" + secQty + " " + activeScen.secondaryUnitLabel + "</strong> " + activeScen.secondaryName + "</span>";
      }

      if (guideLinkEl) {
        guideLinkEl.setAttribute("href", guideBase + "#" + activeScen.guideHash);
      }

      if (waBtn) {
        var msg = "Merhaba, " + activeMeasure + " " + mUnit + " " + activeScen.tabLabel + " hattı için " +
          activeScen.primaryName + " (tahmini " + units + " " + activeScen.primaryUnitLabel + ") ve " +
          activeScen.secondaryName + " (tahmini " + secQty + " " + activeScen.secondaryUnitLabel + ") " +
          "Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
      }
      if (waLabelEl) {
        waLabelEl.textContent = activeScen.shortProduct + " (" + units + " " + unitWord + ") stok sor \u2192";
      }
    }

    scenBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-fm-scen");
        var found = scenarios.find(function (s) { return s.id === id; });
        if (!found) return;
        activeScen = found;
        activePresetIdx = 1;
        scenBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        syncPresetsUI();
        syncOutputs();
      });
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-fm-preset-idx"), 10);
        if (!isFinite(idx)) return;
        activePresetIdx = idx;
        syncPresetsUI();
        syncOutputs();
      });
    });

    if ("IntersectionObserver" in window) {
      var fmObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      fmObs.observe(stage);
    }

    syncPresetsUI();
    syncOutputs();
  }

  /* =================================================================
     GF HAKAN PLASTİK HAT METRAJ & SİSTEM SEÇİCİ (#hakan-studio)
     Silenta Akustik, Aquasystem PP-RCT, HT-PP & Oluk, Koruge & PE 100, PE-Xa
     ================================================================= */
  function initHakanStudio() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="hakan"]');
    if (!stage) return;

    var dataEl = document.getElementById("hkStudioData");
    if (!dataEl) return;
    var payload = null;
    try { payload = JSON.parse(dataEl.textContent || "{}"); } catch (e) { return; }
    var scenarios = Array.isArray(payload.scenarios) ? payload.scenarios : [];
    if (!scenarios.length) return;

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var guideBase = stage.getAttribute("data-hk-guide") || "/uygulama/gf-hakan-plastik";

    var badgeEl = stage.querySelector("[data-hk-badge]");
    var nameEl = stage.querySelector("[data-hk-name]");
    var noteEl = stage.querySelector("[data-hk-note]");
    var unitPillEl = stage.querySelector("[data-hk-unit-pill]");
    var specEl = stage.querySelector("[data-hk-spec]");
    var measureLabelEl = stage.querySelector("[data-hk-measure-label]");
    var summaryEl = stage.querySelector("[data-hk-summary]");
    var guideLinkEl = stage.querySelector("[data-hk-guide-link]");
    var waBtn = stage.querySelector("[data-hk-wa]");
    var waLabelEl = stage.querySelector("[data-hk-wa-label]");

    var sceneImgs = stage.querySelectorAll("[data-hk-scene]");
    var scenBtns = stage.querySelectorAll("[data-hk-scen]");
    var presetBtns = stage.querySelectorAll("[data-hk-preset-idx]");

    var activeScen = scenarios[0];
    var activePresetIdx = 1;

    function syncPresetsUI() {
      var presets = activeScen.presets || [25, 45, 90];
      if (activePresetIdx < 0 || activePresetIdx >= presets.length) activePresetIdx = 1;
      if (measureLabelEl) measureLabelEl.textContent = activeScen.measureLabel || "Hat";
      presetBtns.forEach(function (btn, idx) {
        var val = presets[idx] || presets[0];
        var on = idx === activePresetIdx;
        btn.textContent = val + " " + (activeScen.measureUnit || "m");
        btn.setAttribute("data-hk-measure", String(val));
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    function syncOutputs() {
      var presets = activeScen.presets || [25, 45, 90];
      var activeMeasure = presets[activePresetIdx] || activeScen.defaultMeasure || 45;
      var units = Math.max(1, Math.ceil((activeMeasure * activeScen.primaryRate) / activeScen.primaryUnitQty));
      var secQty = Math.max(1, Math.ceil(activeMeasure * activeScen.secondaryRate));
      var unitWord = String(activeScen.primaryUnitLabel || "adet").split(" ")[0];
      var mUnit = activeScen.measureUnit || "m";

      sceneImgs.forEach(function (img) {
        var on = img.getAttribute("data-hk-scene") === activeScen.id;
        img.classList.toggle("is-visible", on);
        if (on) {
          img.removeAttribute("aria-hidden");
          img.setAttribute("alt", activeScen.sceneAlt || "");
        } else {
          img.setAttribute("aria-hidden", "true");
          img.setAttribute("alt", "");
        }
      });

      if (badgeEl) badgeEl.textContent = activeScen.badge;
      if (nameEl) nameEl.textContent = activeScen.product;
      if (noteEl) noteEl.textContent = activeScen.note;
      if (unitPillEl) unitPillEl.textContent = units + " " + activeScen.primaryUnitLabel.toUpperCase();

      if (specEl) {
        specEl.innerHTML =
          '<span class="cm-spec-tag">Sistem Verisi:</span>' +
          '<span class="cm-spec-val">' + activeScen.specLine + "</span>";
      }

      if (summaryEl) {
        summaryEl.innerHTML =
          "<span><strong>" + units + "</strong> " + activeScen.primaryUnitLabel + " " + activeScen.primaryName + "</span>" +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          "<span><strong>" + secQty + " " + activeScen.secondaryUnitLabel + "</strong> " + activeScen.secondaryName + "</span>";
      }

      if (guideLinkEl) {
        guideLinkEl.setAttribute("href", guideBase + "#" + activeScen.guideHash);
      }

      if (waBtn) {
        var msg = "Merhaba, " + activeMeasure + " " + mUnit + " " + activeScen.tabLabel + " hattı için " +
          activeScen.primaryName + " (tahmini " + units + " " + activeScen.primaryUnitLabel + ") ve " +
          activeScen.secondaryName + " (tahmini " + secQty + " " + activeScen.secondaryUnitLabel + ") " +
          "Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
      }
      if (waLabelEl) {
        waLabelEl.textContent = activeScen.shortProduct + " (" + units + " " + unitWord + ") stok sor \u2192";
      }
    }

    scenBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-hk-scen");
        var found = scenarios.find(function (s) { return s.id === id; });
        if (!found) return;
        activeScen = found;
        activePresetIdx = 1;
        scenBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        syncPresetsUI();
        syncOutputs();
      });
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-hk-preset-idx"), 10);
        if (!isFinite(idx)) return;
        activePresetIdx = idx;
        syncPresetsUI();
        syncOutputs();
      });
    });

    if ("IntersectionObserver" in window) {
      var hkObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      hkObs.observe(stage);
    }

    syncPresetsUI();
    syncOutputs();
  }

  /* =================================================================
     AKÇALI SPREY, VUAL RAL, CARAT & MOTIP KUTU SEÇİCİ (#akcali-studio)
     ================================================================= */
  function initAkcaliStudio() {
    var stage = document.querySelector('.dk-mosaic-dark[data-dk-physics="akcali"]');
    if (!stage) return;

    var dataEl = document.getElementById("akStudioData");
    if (!dataEl) return;
    var payload = null;
    try { payload = JSON.parse(dataEl.textContent || "{}"); } catch (e) { return; }
    var scenarios = Array.isArray(payload.scenarios) ? payload.scenarios : [];
    if (!scenarios.length) return;

    var waPhone = stage.getAttribute("data-wa-phone") || "905323844497";
    var guideBase = stage.getAttribute("data-ak-guide") || "/uygulama/akcali-sprey";

    var badgeEl = stage.querySelector("[data-ak-badge]");
    var nameEl = stage.querySelector("[data-ak-name]");
    var noteEl = stage.querySelector("[data-ak-note]");
    var unitPillEl = stage.querySelector("[data-ak-unit-pill]");
    var specEl = stage.querySelector("[data-ak-spec]");
    var measureLabelEl = stage.querySelector("[data-ak-measure-label]");
    var summaryEl = stage.querySelector("[data-ak-summary]");
    var guideLinkEl = stage.querySelector("[data-ak-guide-link]");
    var waBtn = stage.querySelector("[data-ak-wa]");
    var waLabelEl = stage.querySelector("[data-ak-wa-label]");

    var sceneImgs = stage.querySelectorAll("[data-ak-scene]");
    var scenBtns = stage.querySelectorAll("[data-ak-scen]");
    var presetBtns = stage.querySelectorAll("[data-ak-preset-idx]");

    var activeScen = scenarios[0];
    var activePresetIdx = 1;

    function syncPresetsUI() {
      var presets = activeScen.presets || [2, 4, 8];
      if (activePresetIdx < 0 || activePresetIdx >= presets.length) activePresetIdx = 1;
      if (measureLabelEl) measureLabelEl.textContent = activeScen.measureLabel || "Alan";
      presetBtns.forEach(function (btn, idx) {
        var val = presets[idx] !== undefined ? presets[idx] : presets[0];
        var on = idx === activePresetIdx;
        btn.textContent = String(val).replace(".", ",") + " " + (activeScen.measureUnit || "m²");
        btn.setAttribute("data-ak-measure", String(val));
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    function syncOutputs() {
      var presets = activeScen.presets || [2, 4, 8];
      var activeMeasure = presets[activePresetIdx] !== undefined ? presets[activePresetIdx] : (activeScen.defaultMeasure || 4);
      var units = Math.max(1, Math.ceil((activeMeasure * activeScen.primaryRate) / activeScen.primaryUnitQty));
      var secQty = Math.max(1, Math.ceil(activeMeasure * activeScen.secondaryRate));
      var unitWord = String(activeScen.primaryUnitLabel || "kutu").split(" ")[0];
      var mUnit = activeScen.measureUnit || "m²";
      var mStr = String(activeMeasure).replace(".", ",");

      sceneImgs.forEach(function (img) {
        var on = img.getAttribute("data-ak-scene") === activeScen.id;
        img.classList.toggle("is-visible", on);
        if (on) {
          img.removeAttribute("aria-hidden");
          img.setAttribute("alt", activeScen.sceneAlt || "");
        } else {
          img.setAttribute("aria-hidden", "true");
          img.setAttribute("alt", "");
        }
      });

      if (badgeEl) badgeEl.textContent = activeScen.badge;
      if (nameEl) nameEl.textContent = activeScen.product;
      if (noteEl) noteEl.textContent = activeScen.note;
      if (unitPillEl) unitPillEl.textContent = units + " " + activeScen.primaryUnitLabel.toUpperCase();

      if (specEl) {
        specEl.innerHTML =
          '<span class="cm-spec-tag">Sistem Verisi:</span>' +
          '<span class="cm-spec-val">' + activeScen.specLine + "</span>";
      }

      if (summaryEl) {
        summaryEl.innerHTML =
          "<span><strong>" + units + "</strong> " + activeScen.primaryUnitLabel + " " + activeScen.primaryName + "</span>" +
          '<span class="kk-summary-sep" aria-hidden="true">/</span>' +
          "<span><strong>" + secQty + " " + activeScen.secondaryUnitLabel + "</strong> " + activeScen.secondaryName + "</span>";
      }

      if (guideLinkEl) {
        guideLinkEl.setAttribute("href", guideBase + "#" + activeScen.guideHash);
      }

      if (waBtn) {
        var msg = "Merhaba, " + mStr + " " + mUnit + " " + activeScen.tabLabel + " uygulaması için " +
          activeScen.primaryName + " (tahmini " + units + " " + activeScen.primaryUnitLabel + ") ve " +
          activeScen.secondaryName + " (tahmini " + secQty + " " + activeScen.secondaryUnitLabel + ") " +
          "Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.";
        waBtn.setAttribute("href", "https://wa.me/" + waPhone + "?text=" + encodeURIComponent(msg));
      }
      if (waLabelEl) {
        waLabelEl.textContent = activeScen.shortProduct + " (" + units + " " + unitWord + ") stok sor \u2192";
      }
    }

    scenBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-ak-scen");
        var found = scenarios.find(function (s) { return s.id === id; });
        if (!found) return;
        activeScen = found;
        activePresetIdx = 1;
        scenBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        syncPresetsUI();
        syncOutputs();
      });
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-ak-preset-idx"), 10);
        if (!isFinite(idx)) return;
        activePresetIdx = idx;
        syncPresetsUI();
        syncOutputs();
      });
    });

    if ("IntersectionObserver" in window) {
      var akObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            document.body.classList.toggle("rx-in-view", entry.isIntersecting);
          });
        },
        { threshold: 0.12 }
      );
      akObs.observe(stage);
    }

    syncPresetsUI();
    syncOutputs();
  }

  initApplicationGuide();
  initHydrophobicStages();
  initRenxmatikStage();
  initStellaStudio();
  initKalekimStudio();
  initCimentasStudio();
  initWeberStudio();
  initMarshallStudio();
  initFaworiStudio();
  initTekBoyaStudio();
  initFormulStudio();
  initHakanStudio();
  initAkcaliStudio();
})();

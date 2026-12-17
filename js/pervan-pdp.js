/* ==========================================================================
   PERVAN PRODUCT DETAIL PAGE (PDP) INTERACTION CONTROLLER — v1.3.0
   Handles packaging selector -> WhatsApp URL sync, scroll-gated mobile bar,
   and canonical URL sharing.
   ========================================================================== */
(function () {
  "use strict";

  function initLocalFilePreview() {
    if (window.location.protocol !== "file:") return;
    function toLocalHref(href) {
      if (!href || href.charAt(0) !== "/" || href.indexOf("//") === 0) return href;
      var hashIdx = href.indexOf("#");
      var hash = hashIdx !== -1 ? href.slice(hashIdx) : "";
      var noHash = hashIdx !== -1 ? href.slice(0, hashIdx) : href;
      var qIdx = noHash.indexOf("?");
      var query = qIdx !== -1 ? noHash.slice(qIdx) : "";
      var p = qIdx !== -1 ? noHash.slice(0, qIdx) : noHash;
      if (p === "/") return "../index.html" + query + hash;
      if (/\.[a-z0-9]+$/i.test(p)) return "../" + p.slice(1) + query + hash;
      return "../" + p.slice(1) + ".html" + query + hash;
    }
    document.querySelectorAll('a[href^="/"]').forEach(function (a) {
      a.setAttribute("href", toLocalHref(a.getAttribute("href")));
    });
  }

  function initPdp() {
    initLocalFilePreview();
    var root = document.querySelector("[data-pdp-root]");
    if (!root) return;

    var productName = root.getAttribute("data-product-name") || "";
    var canonicalUrl = root.getAttribute("data-canonical-url") || window.location.href;
    var whatsappNumber = root.getAttribute("data-whatsapp-number") || "905323844497";

    var sizeChips = root.querySelectorAll("[data-size-chip]");
    var waLinks = document.querySelectorAll("[data-pdp-wa]");
    var shareBtn = document.getElementById("pdpShareBtn");
    var shareLabel = document.getElementById("pdpShareLabel");

    var selectedSize = "";
    var activeChip = root.querySelector("[data-size-chip].active");
    if (activeChip) {
      selectedSize = activeChip.getAttribute("data-size-chip") || "";
    }

    function syncWhatsAppLinks() {
      var sizePart = selectedSize ? " (" + selectedSize + ")" : "";
      waLinks.forEach(function (a) {
        var directBranch = a.getAttribute("data-wa-direct");
        var targetPhone = a.getAttribute("data-wa-phone") || whatsappNumber;
        var msg;
        if (directBranch === "urla") {
          msg = "Merhaba, " + productName + sizePart + " için Urla mağaza ve depo stok ve fiyat bilgisi almak istiyorum.\n\nÜrün: " + canonicalUrl;
        } else if (directBranch === "balcova") {
          msg = "Merhaba, " + productName + sizePart + " için Balçova mağaza ve depo stok ve fiyat bilgisi almak istiyorum.\n\nÜrün: " + canonicalUrl;
        } else {
          msg = "Merhaba, " + productName + sizePart + " için Balçova / Urla güncel stok ve fiyat bilgisi almak istiyorum.\n\nÜrün: " + canonicalUrl;
        }
        a.setAttribute("href", "https://wa.me/" + targetPhone + "?text=" + encodeURIComponent(msg));
      });
    }

    sizeChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        sizeChips.forEach(function (other) {
          other.classList.remove("active");
          other.setAttribute("aria-pressed", "false");
        });
        chip.classList.add("active");
        chip.setAttribute("aria-pressed", "true");
        selectedSize = chip.getAttribute("data-size-chip") || "";
        syncWhatsAppLinks();
      });
    });

    syncWhatsAppLinks();

    var mobileBar = document.querySelector(".pdp-mobile-bar");
    var heroActions = root.querySelector(".pdp-actions");
    if (mobileBar && heroActions) {
      var setBarVisible = function (visible) {
        mobileBar.classList.toggle("is-visible", visible);
        mobileBar.setAttribute("aria-hidden", visible ? "false" : "true");
      };

      setBarVisible(false);

      if ("IntersectionObserver" in window) {
        var barObserver = new IntersectionObserver(
          function (entries) {
            var entry = entries[0];
            if (!entry) return;
            var passedHeroCta = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
            setBarVisible(passedHeroCta);
          },
          { threshold: 0 }
        );
        barObserver.observe(heroActions);
      } else {
        var onScrollFallback = function () {
          setBarVisible(heroActions.getBoundingClientRect().bottom < 0);
        };
        window.addEventListener("scroll", onScrollFallback, { passive: true });
        onScrollFallback();
      }
    }

    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        var shareData = {
          title: document.title,
          url: canonicalUrl
        };
        if (navigator.share && (!navigator.canShare || navigator.canShare(shareData))) {
          navigator.share(shareData).catch(function () {});
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(canonicalUrl).then(function () {
            if (!shareLabel) return;
            var prev = shareLabel.textContent;
            shareLabel.textContent = "Kopyalandı";
            setTimeout(function () {
              shareLabel.textContent = prev;
            }, 2200);
          }).catch(function () {});
        }
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPdp);
  } else {
    initPdp();
  }
})();

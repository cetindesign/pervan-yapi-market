/* ==========================================================================
   PERVAN ARCHITECTURAL DESIGN SYSTEM — MASTER JAVASCRIPT
   Mobile-First Drawer · Accordions · Modal · WhatsApp Routing · Configurator
   ========================================================================== */

(function() {
  "use strict";

  function initPervan() {

    // REFORM CPH EXACT HEADER & MOBILE DRAWER TOGGLE
    var headerEl = document.getElementById("pvHeader") || document.querySelector("header");
    var mobileBtn = document.getElementById("mobile-menu");
    var navbarContents = document.querySelector(".navbar-contents");
    if (mobileBtn && navbarContents) {
      mobileBtn.addEventListener("click", function(e) {
        e.preventDefault();
        e.stopPropagation();
        var isClosed = mobileBtn.classList.contains("closed");
        if (isClosed) {
          mobileBtn.classList.remove("closed");
          navbarContents.classList.add("opened");
          if (headerEl) {
            headerEl.classList.remove("header--hidden");
            document.body.classList.remove("header--hidden");
            headerEl.classList.add("header--menu-open");
          }
          document.body.style.overflow = "hidden";
        } else {
          mobileBtn.classList.add("closed");
          navbarContents.classList.remove("opened");
          if (headerEl) {
            headerEl.classList.remove("header--menu-open");
          }
          document.body.style.overflow = "";
        }
      });
    }

    // PERVAN ACCORDION TOGGLE ON MOBILE
    document.querySelectorAll(".navbar-menu .menu-item").forEach(function(item) {
      item.addEventListener("click", function(e) {
        if (window.innerWidth <= 1259) {
          // Allow clicks on links inside dropdown to navigate
          if (e.target.closest(".navbar-dropdown a") || e.target.tagName === "A") {
            return;
          }
          e.preventDefault();
          e.stopPropagation();
          item.classList.toggle("is-open");
        }
      });
    });

    // Close mobile drawer when clicking any link
    if (navbarContents) {
      navbarContents.querySelectorAll("a").forEach(function(link) {
        link.addEventListener("click", function() {
          if (mobileBtn) {
            mobileBtn.classList.add("closed");
          }
          navbarContents.classList.remove("opened");
          if (headerEl) {
            headerEl.classList.remove("header--menu-open");
          }
          document.body.style.overflow = "";
        });
      });
    }

    // PERVAN SMART SCROLL-DIRECTION HEADER (HEADROOM PATTERN)
    if (headerEl) {
      var lastScrollY = window.pageYOffset || window.scrollY || document.documentElement.scrollTop || 0;
      var accumulatedDelta = 0;
      var isTicking = false;
      var minDownThreshold = 15; // Requires 15px accumulated downward scroll to hide
      var minUpThreshold = -24;   // Requires deliberate 24px upward scroll so thumb jitter does not drop header over sticky subnav
      var topSafeZone = 60;      // Always visible when within top 60px of page

      function hideHeader() {
        headerEl.classList.add("header--hidden");
        document.body.classList.add("header--hidden");
        document.documentElement.style.setProperty("--header-actual-height", "0px");
      }

      function showHeader() {
        headerEl.classList.remove("header--hidden");
        document.body.classList.remove("header--hidden");
        var h = headerEl.offsetHeight || 74;
        document.documentElement.style.setProperty("--header-actual-height", h + "px");
      }

      // Initial clearance measurement
      showHeader();
      window.addEventListener("resize", function() {
        if (!headerEl.classList.contains("header--hidden")) {
          var h = headerEl.offsetHeight || 74;
          document.documentElement.style.setProperty("--header-actual-height", h + "px");
        }
      }, { passive: true });

      function onScrollUpdate() {
        var currentScrollY = window.pageYOffset || window.scrollY || document.documentElement.scrollTop || 0;
        var maxScrollY = (document.documentElement.scrollHeight || document.body.scrollHeight) - window.innerHeight;
        var delta = currentScrollY - lastScrollY;

        // Never hide while mobile menu drawer is open
        var isDrawerOpened = navbarContents && navbarContents.classList.contains("opened");
        if (isDrawerOpened) {
          showHeader();
          lastScrollY = currentScrollY;
          accumulatedDelta = 0;
          isTicking = false;
          return;
        }

        // Always show near the very top of the page
        if (currentScrollY <= topSafeZone) {
          showHeader();
          accumulatedDelta = 0;
        } else {
          if (delta > 0) {
            // Scrolling DOWN (ignore if rubber-banding past bottom)
            if (maxScrollY > 0 && currentScrollY >= maxScrollY - 5) {
              // Ignore bounce past bottom
            } else {
              if (accumulatedDelta < 0) {
                accumulatedDelta = 0;
              }
              accumulatedDelta += delta;

              if (accumulatedDelta >= minDownThreshold) {
                hideHeader();
              }
            }
          } else if (delta < 0) {
            // Scrolling UP: single tick / gentle flick immediately reveals
            if (accumulatedDelta > 0) {
              accumulatedDelta = 0;
            }
            accumulatedDelta += delta;

            if (accumulatedDelta <= minUpThreshold) {
              showHeader();
            }
          }
        }

        lastScrollY = currentScrollY;
        isTicking = false;
      }

      window.addEventListener("scroll", function() {
        if (!isTicking) {
          window.requestAnimationFrame(onScrollUpdate);
          isTicking = true;
        }
      }, { passive: true });
    }

    // PERVAN BACKGROUND AUTOPLAY VIDEO HELPER
    document.querySelectorAll("video.responsive-video").forEach(function(vid) {
      vid.muted = true;
      vid.setAttribute("muted", "");
      vid.setAttribute("playsinline", "");
      vid.setAttribute("webkit-playsinline", "");
      var promise = vid.play();
      if (promise !== undefined) {
        promise.catch(function() {
          // Low Power Mode or autoplay restriction: fallback poster stays visible
        });
      }
    });

    // 1. Mobile Consultation / Overlay Menu (Legacy compat)
    var rfToggle = document.getElementById("rfToggle");
    var rfMobileMenu = document.getElementById("rfMobileMenu");
    var rfMobileClose = document.getElementById("rfMobileClose");

    function openMobileMenu() {
      if (!rfMobileMenu) return;
      rfMobileMenu.classList.add("active");
      rfMobileMenu.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }

    function closeMobileMenu() {
      if (!rfMobileMenu) return;
      rfMobileMenu.classList.remove("active");
      rfMobileMenu.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    if (rfToggle) {
      rfToggle.addEventListener("click", openMobileMenu);
    }

    if (rfMobileClose) {
      rfMobileClose.addEventListener("click", closeMobileMenu);
    }

    // 2. Mobile Accordion Toggle Logic
    document.querySelectorAll(".rf-mob-accordion-btn").forEach(function(btn) {
      btn.addEventListener("click", function(e) {
        e.preventDefault();
        e.stopPropagation();
        var item = btn.closest(".rf-mob-item");
        if (item) {
          item.classList.toggle("open");
        }
      });
    });

    // Also toggle when clicking accordion parent row link if it contains an accordion
    document.querySelectorAll(".rf-mob-item").forEach(function(item) {
      var btn = item.querySelector(".rf-mob-accordion-btn");
      var mainLink = item.querySelector(".rf-mob-link");
      if (btn && mainLink) {
        mainLink.addEventListener("click", function(e) {
          // If on mobile, expand accordion first
          if (window.innerWidth <= 1024) {
            e.preventDefault();
            item.classList.toggle("open");
          }
        });
      }
    });

    // 3. Consultation Slide-Over Modal Logic
    var modal = document.getElementById("consultationModal");
    var closeModalBtn = document.getElementById("closeModalBtn");
    var formServiceSelect = document.getElementById("formServiceSelect");

    window.openConsultation = function(serviceName) {
      closeMobileMenu();
      if (!modal) return;
      if (serviceName && formServiceSelect) {
        for (var i = 0; i < formServiceSelect.options.length; i++) {
          if (formServiceSelect.options[i].text.toLowerCase().indexOf(serviceName.toLowerCase()) !== -1) {
            formServiceSelect.selectedIndex = i;
            break;
          }
        }
      }
      modal.classList.add("active");
      document.body.style.overflow = "hidden";
    };

    window.closeConsultation = function() {
      if (!modal) return;
      modal.classList.remove("active");
      document.body.style.overflow = "";
    };

    if (closeModalBtn) {
      closeModalBtn.addEventListener("click", window.closeConsultation);
    }

    if (modal) {
      modal.addEventListener("click", function(e) {
        if (e.target === modal) {
          window.closeConsultation();
        }
      });
    }

    document.querySelectorAll(".rf-consultation-trigger").forEach(function(btn) {
      btn.addEventListener("click", function(e) {
        e.preventDefault();
        var s = btn.getAttribute("data-service") || "";
        window.openConsultation(s);
      });
    });

  /* ==========================================================================
     PERVAN BOTTOM SHEET / DRAWER CORE PRIMITIVE CONTROLLER
     Native-Quality Touch Gestures, Momentum Dismiss, Safe-Area & A11y Lock
     ========================================================================== */
  var PervanSheet = (function() {
    var activeBackdrop = null;
    var lastFocusedElement = null;
    var savedScrollY = 0;

    function lockScroll() {
      if (document.body.classList.contains("pv-sheet-locked")) return;
      savedScrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
      document.documentElement.classList.add("pv-sheet-locked");
      document.body.classList.add("pv-sheet-locked");
    }

    function unlockScroll() {
      document.documentElement.classList.remove("pv-sheet-locked");
      document.body.classList.remove("pv-sheet-locked");
    }

    function resolveElements(target) {
      if (!target) return null;
      var backdrop = typeof target === "string" ? document.querySelector(target) : target;
      if (!backdrop) return null;

      var dialog = backdrop.querySelector(".pv-sheet-dialog, .pv-drawer-sheet, .pv-location-sheet, [role='dialog']");
      var handleZone = backdrop.querySelector(".pv-sheet-handle-zone, .pv-drawer-handle-zone, .pv-drawer-handle-bar, .pv-location-handle-zone");
      var contentArea = backdrop.querySelector(".pv-sheet-content, .pv-drawer-list, .pv-location-grid");

      return {
        backdrop: backdrop,
        dialog: dialog || backdrop.firstElementChild,
        handleZone: handleZone,
        contentArea: contentArea
      };
    }

    function open(target, options) {
      var elements = resolveElements(target);
      if (!elements || !elements.backdrop) return;

      var backdrop = elements.backdrop;
      var dialog = elements.dialog;

      // Close any previously open sheet
      if (activeBackdrop && activeBackdrop !== backdrop) {
        close(activeBackdrop);
      }

      lastFocusedElement = document.activeElement;
      activeBackdrop = backdrop;

      lockScroll();

      backdrop.classList.add("is-open");
      backdrop.setAttribute("aria-hidden", "false");

      if (dialog) {
        dialog.style.transform = "";
        bindGestures(backdrop, dialog, elements.handleZone, elements.contentArea);
        // Focus close button or container
        var closeBtn = backdrop.querySelector(".pv-sheet-close, .pv-drawer-close, .pv-drawer-close-btn, .pv-location-close, [data-sheet-close]");
        if (closeBtn) {
          setTimeout(function() {
            try { closeBtn.focus(); } catch (e) {}
          }, 50);
        }
      }

      if (options && typeof options.onOpen === "function") {
        options.onOpen(backdrop);
      }

      var event = new CustomEvent("pv:sheet:open", { bubbles: true, detail: { backdrop: backdrop, dialog: dialog } });
      backdrop.dispatchEvent(event);
    }

    function close(target, options) {
      var elements = resolveElements(target || activeBackdrop);
      if (!elements || !elements.backdrop) return;

      var backdrop = elements.backdrop;
      var dialog = elements.dialog;

      backdrop.classList.remove("is-open");
      backdrop.setAttribute("aria-hidden", "true");

      if (dialog) {
        dialog.style.transform = "";
        dialog.classList.remove("is-dragging");
      }

      // Check if any other sheet is open
      var remainingOpen = document.querySelectorAll(".pv-sheet-backdrop.is-open, .pv-drawer-backdrop.is-open, .pv-location-backdrop.is-open");
      if (!remainingOpen.length) {
        unlockScroll();
        activeBackdrop = null;
      } else {
        activeBackdrop = remainingOpen[remainingOpen.length - 1];
      }

      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        try { lastFocusedElement.focus(); } catch (e) {}
      }

      if (options && typeof options.onClose === "function") {
        options.onClose(backdrop);
      }

      var event = new CustomEvent("pv:sheet:close", { bubbles: true, detail: { backdrop: backdrop, dialog: dialog } });
      backdrop.dispatchEvent(event);
    }

    function toggle(target, options) {
      var elements = resolveElements(target);
      if (!elements || !elements.backdrop) return;
      if (elements.backdrop.classList.contains("is-open")) {
        close(elements.backdrop, options);
      } else {
        open(elements.backdrop, options);
      }
    }

    function bindGestures(backdrop, dialog, handleZone, contentArea) {
      if (!dialog || dialog._pvGestureBound) return;
      dialog._pvGestureBound = true;

      var startY = 0;
      var currentY = 0;
      var startTime = 0;
      var isDragging = false;
      var isHandleTouch = false;
      var sheetHeight = 0;

      function onTouchStart(e) {
        var touch = e.touches ? e.touches[0] : e;
        var target = e.target;

        isHandleTouch = handleZone && (handleZone === target || handleZone.contains(target));
        var isAtTop = !contentArea || contentArea.scrollTop <= 0;

        // Start dragging only if touching handle or if at top of scrollable content
        if (!isHandleTouch && !isAtTop) return;

        startY = touch.clientY;
        currentY = startY;
        startTime = Date.now();
        sheetHeight = dialog.offsetHeight || window.innerHeight * 0.8;
        isDragging = true;
      }

      function onTouchMove(e) {
        if (!isDragging) return;
        var touch = e.touches ? e.touches[0] : e;
        currentY = touch.clientY;
        var deltaY = currentY - startY;

        // If user is trying to scroll up content when not touching handle, let native scroll happen
        if (deltaY < 0 && !isHandleTouch) {
          return;
        }

        if (deltaY > 0) {
          // Dragging down: 1:1 hardware translation
          if (e.cancelable) e.preventDefault();
          dialog.classList.add("is-dragging");
          dialog.style.transform = "translateY(" + deltaY + "px)";
          var progress = Math.max(0.2, 1 - (deltaY / (sheetHeight * 1.2)));
          backdrop.style.opacity = progress;
        } else if (deltaY < 0 && isHandleTouch) {
          // Pulling up on handle bar: rubber band dampening
          if (e.cancelable) e.preventDefault();
          dialog.classList.add("is-dragging");
          dialog.style.transform = "translateY(" + (deltaY * 0.15) + "px)";
        }
      }

      function onTouchEnd(e) {
        if (!isDragging) return;
        isDragging = false;
        dialog.classList.remove("is-dragging");
        dialog.style.transform = "";
        backdrop.style.opacity = "";

        var deltaY = currentY - startY;
        var elapsed = Math.max(1, Date.now() - startTime);
        var velocity = deltaY / elapsed;

        // Dismiss threshold: dragged > 90px OR quick downward flick (> 0.35px/ms)
        if (deltaY > 90 || (deltaY > 30 && velocity > 0.35)) {
          close(backdrop);
        }
      }

      // Touch events
      dialog.addEventListener("touchstart", onTouchStart, { passive: true });
      window.addEventListener("touchmove", onTouchMove, { passive: false });
      window.addEventListener("touchend", onTouchEnd, { passive: true });
      window.addEventListener("touchcancel", onTouchEnd, { passive: true });

      // Pointer / Mouse drag support for handle bar
      if (handleZone) {
        handleZone.addEventListener("pointerdown", function(e) {
          onTouchStart(e);
          function onPointerMove(pe) {
            onTouchMove(pe);
          }
          function onPointerUp(pe) {
            onTouchEnd(pe);
            window.removeEventListener("pointermove", onPointerMove);
            window.removeEventListener("pointerup", onPointerUp);
          }
          window.addEventListener("pointermove", onPointerMove, { passive: false });
          window.addEventListener("pointerup", onPointerUp, { passive: true });
        });
      }
    }

    function init(context) {
      var root = context || document;

      // 1. Data-sheet-target triggers
      root.querySelectorAll("[data-sheet-target]").forEach(function(trigger) {
        if (trigger._pvSheetBound) return;
        trigger._pvSheetBound = true;
        trigger.addEventListener("click", function(e) {
          e.preventDefault();
          var targetSel = trigger.getAttribute("data-sheet-target");
          if (targetSel) open(targetSel);
        });
      });

      // 2. Close buttons & Backdrop clicks
      root.querySelectorAll(".pv-sheet-backdrop, .pv-drawer-backdrop, .pv-location-backdrop").forEach(function(backdrop) {
        if (backdrop._pvSheetInit) return;
        backdrop._pvSheetInit = true;

        // Backdrop click to close
        backdrop.addEventListener("click", function(e) {
          if (e.target === backdrop) {
            close(backdrop);
          }
        });

        // Close button click
        backdrop.querySelectorAll(".pv-sheet-close, .pv-drawer-close, .pv-drawer-close-btn, .pv-location-close, [data-sheet-close]").forEach(function(closeBtn) {
          closeBtn.addEventListener("click", function(e) {
            e.preventDefault();
            close(backdrop);
          });
        });

        // Pre-bind gestures
        var dialog = backdrop.querySelector(".pv-sheet-dialog, .pv-drawer-sheet, .pv-location-sheet, [role='dialog']");
        var handleZone = backdrop.querySelector(".pv-sheet-handle-zone, .pv-drawer-handle-zone, .pv-drawer-handle-bar, .pv-location-handle-zone");
        var contentArea = backdrop.querySelector(".pv-sheet-content, .pv-drawer-list, .pv-location-grid");
        if (dialog) {
          bindGestures(backdrop, dialog, handleZone, contentArea);
        }
      });
    }

    // Global Escape Key Listener
    document.addEventListener("keydown", function(e) {
      if (e.key === "Escape" || e.keyCode === 27) {
        if (activeBackdrop) {
          close(activeBackdrop);
        }
      }
    });

    return {
      open: open,
      close: close,
      toggle: toggle,
      init: init,
      bindGestures: bindGestures
    };
  })();

  // Export to global window
  window.PervanSheet = PervanSheet;

  PervanSheet.init();

  // 3.1. Location Navigation Modal / Bottom Sheet Logic
    window.openLocationSheet = function() {
      if (typeof closeMobileMenu === "function") {
        closeMobileMenu();
      }
      PervanSheet.open("#pvLocationModal");
    };

    window.closeLocationSheet = function() {
      PervanSheet.close("#pvLocationModal");
    };

    document.querySelectorAll(".pv-location-trigger, #openLocationSheetBtn").forEach(function(btn) {
      btn.addEventListener("click", function(e) {
        e.preventDefault();
        window.openLocationSheet();
      });
    });

    // 4. Form Submission -> WhatsApp
    var consultationForm = document.getElementById("consultationForm");
    if (consultationForm) {
      consultationForm.addEventListener("submit", function(e) {
        e.preventDefault();
        var srv = formServiceSelect ? formServiceSelect.value : "Genel Keşif / Malzeme";
        var nameInput = document.getElementById("formName");
        var phoneInput = document.getElementById("formPhone");
        var notesInput = document.getElementById("formNotes");

        var name = nameInput ? nameInput.value : "";
        var phone = phoneInput ? phoneInput.value : "";
        var notes = notesInput ? notesInput.value : "";

        var message = "Merhaba Pervan Yapı Market,\n" +
                      "İhtiyaç / Proje: " + srv + "\n" +
                      "İsim: " + name + "\n" +
                      "Telefon: " + phone + "\n" +
                      (notes ? "Notlar: " + notes : "");

        if (window.PervanWhatsApp && typeof window.PervanWhatsApp.open === "function") {
          window.closeConsultation();
          window.PervanWhatsApp.open(message);
        } else {
          var waUrl = "https://wa.me/905323844497?text=" + encodeURIComponent(message);
          window.open(waUrl, "_blank");
          window.closeConsultation();
        }
      });
    }

    // 5. Product Detail Configurator & Accordion System
    // Accordion Toggle
    document.querySelectorAll(".rf-acc-header").forEach(function(hdr) {
      hdr.addEventListener("click", function(e) {
        e.preventDefault();
        var item = hdr.closest(".rf-acc-item");
        if (item) {
          item.classList.toggle("active");
        }
      });
    });

    // Size Pill Selection & Dynamic WhatsApp Message
    var activeSize = "";
    var activeColor = "";
    var waBtn = document.getElementById("rfDetailWaBtn");

    var initialSizeBtn = document.querySelector(".rf-size-pill.active");
    if (initialSizeBtn) {
      activeSize = initialSizeBtn.getAttribute("data-size") || initialSizeBtn.innerText.trim();
    }
    var initialColorBtn = document.querySelector(".rf-swatch-btn.active");
    if (initialColorBtn) {
      activeColor = initialColorBtn.getAttribute("data-color-name") || "";
    }

    function updateWaMessage() {
      if (!waBtn) return;
      var pageTitle = document.querySelector("h1") ? document.querySelector("h1").innerText.trim() : "Malzeme / Hizmet";
      var msg = "Merhaba " + pageTitle + " siparişi / keşfi hakkında bilgi almak istiyorum.\n";
      if (activeSize) msg += "Seçilen Boyut / Kapsam: " + activeSize + "\n";
      if (activeColor) msg += "Seçilen Renk / Standart: " + activeColor + "\n";
      msg += "Balçova depodan stok, keşif ve güncel fiyat bilgisi alabilir miyim?";
      waBtn.href = "https://wa.me/905323844497?text=" + encodeURIComponent(msg);
    }

    document.querySelectorAll(".rf-size-pill").forEach(function(pill) {
      pill.addEventListener("click", function(e) {
        e.preventDefault();
        var parentGroup = pill.closest(".rf-config-group");
        if (parentGroup) {
          parentGroup.querySelectorAll(".rf-size-pill").forEach(function(p) { p.classList.remove("active"); });
        }
        pill.classList.add("active");
        activeSize = pill.getAttribute("data-size") || pill.innerText.trim();
        var labelTarget = document.getElementById("rfSelectedSizeLabel");
        if (labelTarget) labelTarget.innerText = activeSize;
        updateWaMessage();
      });
    });

    // Color Swatch Selection
    document.querySelectorAll(".rf-swatch-btn").forEach(function(swatch) {
      swatch.addEventListener("click", function(e) {
        e.preventDefault();
        var parentGroup = swatch.closest(".rf-config-group");
        if (parentGroup) {
          parentGroup.querySelectorAll(".rf-swatch-btn").forEach(function(s) { s.classList.remove("active"); });
        }
        swatch.classList.add("active");
        var cName = swatch.getAttribute("data-color-name") || "";
        var cCode = swatch.getAttribute("data-color-code") || "";
        activeColor = cCode ? cName + " (" + cCode + ")" : cName;
        var labelTarget = document.getElementById("rfSelectedColorLabel");
        if (labelTarget) labelTarget.innerText = activeColor;
        updateWaMessage();
      });
    });


    // 6. Interactive Before & After Transformation Slider
    document.querySelectorAll(".rf-compare-box").forEach(function(box) {
      var range = box.querySelector(".rf-compare-range");
      var beforeDiv = box.querySelector(".rf-compare-before");
      var handle = box.querySelector(".rf-compare-handle");
      var beforeImg = beforeDiv ? beforeDiv.querySelector("img") : null;

      function updateSlider(val) {
        if (!beforeDiv || !handle) return;
        beforeDiv.style.width = val + "%";
        handle.style.left = val + "%";
        if (beforeImg) {
          // Keep inner image full width so it reveals correctly
          beforeImg.style.width = box.offsetWidth + "px";
        }
      }

      if (range) {
        range.addEventListener("input", function(e) {
          updateSlider(e.target.value);
        });
        range.addEventListener("change", function(e) {
          updateSlider(e.target.value);
        });
      }

      var resizeTimer;
      window.addEventListener("resize", function() {
        if (!resizeTimer) {
          resizeTimer = requestAnimationFrame(function() {
            if (range) updateSlider(range.value);
            resizeTimer = null;
          });
        }
      }, { passive: true });

      // Initial alignment
      setTimeout(function() {
        if (range) updateSlider(range.value);
      }, 100);
    });

    // 7. Interactive Filli Boya Paint Estimator
    var calcBtns = document.querySelectorAll(".rf-calc-btn");
    var resWall = document.getElementById("rfResWall");
    var resCeil = document.getElementById("rfResCeil");
    var resPrimer = document.getElementById("rfResPrimer");
    var resTools = document.getElementById("rfResTools");
    var calcWaBtn = document.getElementById("rfCalcWaBtn");

    var calcData = {
      "1plus1": {
        name: "1+1 Daire (50 - 70 m²)",
        wall: "7.5 Litre (1 Kova)",
        ceil: "3.5 Litre Tavan Boyası",
        primer: "5 Litre Silikonlu Astar",
        tools: "1 Saten Rulo + 2 Maskeleme Bandı + 1 Koruma Örtüsü"
      },
      "2plus1": {
        name: "2+1 Daire (80 - 100 m²)",
        wall: "15 Litre (1 Büyük Kova)",
        ceil: "7.5 Litre Tavan Boyası",
        primer: "10 Litre Silikonlu Astar",
        tools: "2 Saten Rulo + 3 Maskeleme Bandı + 2 Koruma Örtüsü"
      },
      "3plus1": {
        name: "3+1 Daire (110 - 140 m²)",
        wall: "15 L + 2.5 L (2 Kova)",
        ceil: "10 Litre Tavan Boyası",
        primer: "15 Litre Silikonlu Astar",
        tools: "2 Saten Rulo + 1 Kestirme + 4 Bant + 3 Örtü"
      },
      "villa": {
        name: "Villa / Geniş Alan (180+ m²)",
        wall: "15 L x 2 Kova (30 Litre)",
        ceil: "15 Litre Tavan Boyası",
        primer: "20 Litre Silikonlu Astar",
        tools: "3 Saten Rulo + 2 Kestirme + 6 Bant + 4 Örtü"
      }
    };

    var currentCalcKey = "2plus1";

    function updateCalcOutput(key) {
      var d = calcData[key];
      if (!d) return;
      if (resWall) resWall.innerText = d.wall;
      if (resCeil) resCeil.innerText = d.ceil;
      if (resPrimer) resPrimer.innerText = d.primer;
      if (resTools) resTools.innerText = d.tools;
      if (calcWaBtn) {
        var msg = "Merhaba Pervan Yapı Filli Boya malzeme listesi için sipariş ve fiyat bilgisi almak istiyorum:\n" +
                  "Alan Tipi: " + d.name + "\n" +
                  "İç Cephe Boyası: " + d.wall + "\n" +
                  "Tavan Boyası: " + d.ceil + "\n" +
                  "Astar İhtiyacı: " + d.primer + "\n" +
                  "Sarf Malzemeler: " + d.tools + "\n" +
                  "Balçova mağazanızdan güncel paket fiyatı ve stok öğrenebilir miyim?";
        calcWaBtn.href = "https://wa.me/905323844497?text=" + encodeURIComponent(msg);
      }
    }

    calcBtns.forEach(function(btn) {
      btn.addEventListener("click", function() {
        calcBtns.forEach(function(b) { b.classList.remove("active"); });
        btn.classList.add("active");
        var key = btn.getAttribute("data-calc-key");
        updateCalcOutput(key);
      });
    });

    // 6. GLOBAL CONTACT BRANCH ROUTER (WhatsApp + Direct Call - Single Source of Truth: Balçova & Urla)
    var CONTACT_BRANCHES = [
      {
        id: "balcova",
        name: "Balçova Pervan Yapı",
        role: "Mağaza & Depo",
        meta: "Eğitim Mah., her gün 08:30 - 19:30, perakende ve toptan",
        phone: "905323844497",
        telHref: "tel:+905323844497",
        phoneDisplay: "0532 384 44 97",
        defaultText: "Merhaba, Balçova mağazanızdan fiyat ve stok bilgisi almak istiyorum."
      },
      {
        id: "urla",
        name: "Urla Pervan Yapı",
        role: "Mağaza & Depo",
        meta: "Kalabak Mah., Pzt - Cmt 07:30 - 18:30, perakende ve toptan",
        phone: "905323318763",
        telHref: "tel:+905323318763",
        phoneDisplay: "0532 331 87 63",
        defaultText: "Merhaba, Urla mağazanızdan fiyat ve stok bilgisi almak istiyorum."
      }
    ];

    var waBackdrop = null;
    var waEyebrowLabelEl = null;
    var waPreviewEl = null;
    var waPreviewTextEl = null;
    var waCloseBtn = null;
    var waBranchCards = [];
    var waLastFocus = null;

    var waSvgMarkup = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>';
    var telSvgMarkup = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
    var closeSvgMarkup = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

    function extractWaMessage(href) {
      if (!href) return "";
      try {
        var qIdx = href.indexOf("?");
        if (qIdx === -1) return "";
        var params = new URLSearchParams(href.slice(qIdx + 1));
        return (params.get("text") || "").trim();
      } catch (e) {
        var m = href.match(/[?&]text=([^&]+)/i);
        if (!m) return "";
        try { return decodeURIComponent(m[1].replace(/\+/g, " ")).trim(); } catch (e2) { return ""; }
      }
    }

    function ensureWaSheet() {
      if (waBackdrop) return waBackdrop;
      var el = document.createElement("div");
      el.className = "pv-wa-backdrop";
      el.id = "pvWaBackdrop";
      el.setAttribute("aria-hidden", "true");

      var cardsHtml = CONTACT_BRANCHES.map(function(b) {
        return '<div class="pv-wa-branch" data-wa-branch-id="' + b.id + '">' +
          '<div class="pv-wa-branch-head">' +
            '<span class="pv-wa-branch-name">' + b.name + '</span>' +
          '</div>' +
          '<div class="pv-wa-branch-sub">' +
            '<span class="pv-wa-branch-role">' + b.role + '</span>' +
            '<span class="pv-wa-branch-num">' + b.phoneDisplay + '</span>' +
          '</div>' +
          '<p class="pv-wa-branch-meta">' + b.meta + '</p>' +
          '<div class="pv-wa-branch-actions">' +
            '<a href="https://wa.me/' + b.phone + '" class="pv-wa-btn pv-wa-btn--wa" data-wa-direct="' + b.id + '" target="_blank" rel="noopener">' +
              waSvgMarkup + '<span class="pv-wa-btn-label">WhatsApp\x27tan Yaz</span>' +
            '</a>' +
            '<a href="' + b.telHref + '" class="pv-wa-btn pv-wa-btn--tel" data-tel-direct="' + b.id + '">' +
              telSvgMarkup + '<span class="pv-wa-btn-label">Ara</span>' +
            '</a>' +
          '</div>' +
        '</div>';
      }).join("");

      el.innerHTML =
        '<div class="pv-wa-sheet" role="dialog" aria-modal="true" aria-labelledby="pvWaTitle">' +
          '<div class="pv-wa-handle" aria-hidden="true"></div>' +
          '<div class="pv-wa-head">' +
            '<div>' +
              '<p class="pv-wa-eyebrow"><span class="pv-wa-eyebrow-dot" aria-hidden="true"></span><span id="pvWaEyebrowLabel">WHATSAPP HIZLI İLETİŞİM</span></p>' +
              '<h2 class="pv-wa-title" id="pvWaTitle">Hangi şubemizle görüşmek istersiniz?</h2>' +
            '</div>' +
            '<button type="button" class="pv-wa-close" id="pvWaClose" aria-label="Kapat">' + closeSvgMarkup + '</button>' +
          '</div>' +
          '<div class="pv-wa-preview" id="pvWaPreview">' +
            waSvgMarkup +
            '<span class="pv-wa-preview-text" id="pvWaPreviewText"></span>' +
          '</div>' +
          '<div class="pv-wa-branches">' + cardsHtml + '</div>' +
        '</div>';

      document.body.appendChild(el);
      waBackdrop = el;
      waEyebrowLabelEl = el.querySelector("#pvWaEyebrowLabel");
      waPreviewEl = el.querySelector("#pvWaPreview");
      waPreviewTextEl = el.querySelector("#pvWaPreviewText");
      waCloseBtn = el.querySelector("#pvWaClose");
      waBranchCards = Array.prototype.slice.call(el.querySelectorAll(".pv-wa-branch"));

      el.addEventListener("click", function(e) {
        if (e.target === el) closeWaSheet();
      });
      if (waCloseBtn) {
        waCloseBtn.addEventListener("click", closeWaSheet);
      }
      el.querySelectorAll(".pv-wa-btn").forEach(function(btn) {
        btn.addEventListener("click", function() {
          window.setTimeout(closeWaSheet, 140);
        });
      });

      return waBackdrop;
    }

    function openContactSheet(mode, message, triggerEl) {
      var backdrop = ensureWaSheet();
      var isCall = mode === "call";
      waLastFocus = triggerEl || document.activeElement || null;

      backdrop.classList.toggle("is-call-mode", isCall);
      if (waEyebrowLabelEl) {
        waEyebrowLabelEl.textContent = isCall ? "DOĞRUDAN TELEFON" : "WHATSAPP HIZLI İLETİŞİM";
      }

      var cleanMsg = isCall ? "" : (message || "").replace(/\s+/g, " ").trim();
      var firstPrimaryBtn = null;

      CONTACT_BRANCHES.forEach(function(b, idx) {
        var card = waBranchCards[idx];
        if (!card) return;
        var actionsEl = card.querySelector(".pv-wa-branch-actions");
        var waLink = card.querySelector(".pv-wa-btn--wa");
        var telLink = card.querySelector(".pv-wa-btn--tel");
        if (!actionsEl || !waLink || !telLink) return;

        var textToSend = (!isCall && message && message.trim()) ? message.trim() : b.defaultText;
        waLink.setAttribute("href", "https://wa.me/" + b.phone + "?text=" + encodeURIComponent(textToSend));
        telLink.setAttribute("href", b.telHref);

        var waLabel = waLink.querySelector(".pv-wa-btn-label");
        var telLabel = telLink.querySelector(".pv-wa-btn-label");

        if (isCall) {
          actionsEl.insertBefore(telLink, waLink);
          if (telLabel) telLabel.textContent = "Hemen Ara";
          if (waLabel) waLabel.textContent = "WhatsApp";
          if (idx === 0) firstPrimaryBtn = telLink;
        } else {
          actionsEl.insertBefore(waLink, telLink);
          if (waLabel) waLabel.textContent = "WhatsApp\x27tan Yaz";
          if (telLabel) telLabel.textContent = "Ara";
          if (idx === 0) firstPrimaryBtn = waLink;
        }
      });

      if (waPreviewEl && waPreviewTextEl) {
        if (!isCall && cleanMsg) {
          waPreviewTextEl.textContent = cleanMsg;
          waPreviewEl.classList.add("is-visible");
        } else {
          waPreviewTextEl.textContent = "";
          waPreviewEl.classList.remove("is-visible");
        }
      }

      backdrop.classList.add("is-open");
      backdrop.setAttribute("aria-hidden", "false");
      document.body.classList.add("pv-wa-open");
      if (firstPrimaryBtn) {
        window.setTimeout(function() { firstPrimaryBtn.focus(); }, 40);
      }
    }

    function openWaSheet(message, triggerEl) {
      openContactSheet("whatsapp", message, triggerEl);
    }

    function openCallSheet(triggerEl) {
      openContactSheet("call", "", triggerEl);
    }

    function closeWaSheet() {
      if (!waBackdrop || !waBackdrop.classList.contains("is-open")) return;
      waBackdrop.classList.remove("is-open");
      waBackdrop.setAttribute("aria-hidden", "true");
      document.body.classList.remove("pv-wa-open");
      if (waLastFocus && typeof waLastFocus.focus === "function") {
        waLastFocus.focus();
      }
    }

    document.addEventListener("keydown", function(e) {
      if ((e.key === "Escape" || e.keyCode === 27) && waBackdrop && waBackdrop.classList.contains("is-open")) {
        e.preventDefault();
        closeWaSheet();
      }
    });

    function isSheetStyled() {
      var backdrop = ensureWaSheet();
      if (!backdrop || !window.getComputedStyle) return false;
      return window.getComputedStyle(backdrop).position === "fixed";
    }

    /* Global click interceptor for generic wa.me and tel: links (skips explicit branch cards marked data-wa-direct / data-tel-direct) */
    document.addEventListener("click", function(e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      var link = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!link) return;

      var href = (link.getAttribute("href") || "").trim();
      if (!href) return;

      if (/^https?:\/\/(?:www\.)?wa\.me\/\d+/i.test(href)) {
        if (link.hasAttribute("data-wa-direct")) return;
        if (!isSheetStyled()) return;
        e.preventDefault();
        openWaSheet(extractWaMessage(href), link);
        return;
      }

      if (/^tel:/i.test(href)) {
        if (link.hasAttribute("data-tel-direct")) return;
        if (!isSheetStyled()) return;
        e.preventDefault();
        openCallSheet(link);
      }
    });

    window.PervanWhatsApp = {
      open: openWaSheet,
      openCall: openCallSheet,
      close: closeWaSheet,
      branches: CONTACT_BRANCHES
    };
    window.PervanContact = window.PervanWhatsApp;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPervan);
  } else {
    initPervan();
  }
})();

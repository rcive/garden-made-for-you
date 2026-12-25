/* ==========================================================================
   A GARDEN MADE OF YOU — 3D INTERACTIVE BOUQUET (bouquet3d.js) v1.3
   Phase 4 — Batch 4A: Reusable Flower Builders & Synchronized Wrap Themes
   Three.js r128 · Species-Accurate 3D Blooms · Live Progress Sync
   Reads window.GardenCatalog from interactions3d.js (Zero Duplicate Catalog)
   360° Orbit & Zoom · 3 Wrap Themes · Dedication Card · Composite PNG
   ========================================================================== */
(function () {
  "use strict";

  var THREE = window.THREE;
  if (!THREE) return;

  var warnedMissingCatalog = false;

  /* ------------------------------------------------------------------------
     Single Source of Truth Accessors (Backed by interactions3d.js)
     ------------------------------------------------------------------------ */
  function getCatalog() {
    return window.GardenCatalog || null;
  }

  function getFlowerCatalog() {
    var cat = getCatalog();
    return (cat && cat.flowerCatalog) ? cat.flowerCatalog : {};
  }

  function getStorageKey() {
    var cat = getCatalog();
    return (cat && cat.storageKey) ? cat.storageKey : "garden_made_of_you_progress_v1";
  }

  function getSamplePreview() {
    var cat = getCatalog();
    var map = getFlowerCatalog();
    var ids = (cat && Array.isArray(cat.samplePreviewIds)) ? cat.samplePreviewIds : [];
    var list = ids.map(function (id) { return map[id]; }).filter(Boolean);
    if (!list.length && cat && Array.isArray(cat.flowers)) {
      list = cat.flowers.slice(0, 7);
    }
    return list;
  }

  var WRAP_THEMES = {
    ivory: {
      label: "Ivory",
      outer: 0xf3e8dc,
      inner: 0xfffaf4,
      ribbon: 0xc97b92,
      emissive: 0x261d18,
      bgTop: "#241928",
      bgBottom: "#110c16"
    },
    blush: {
      label: "Blush",
      outer: 0xeec4d1,
      inner: 0xfdf1f5,
      ribbon: 0xf0d6bc,
      emissive: 0x2e1a22,
      bgTop: "#2b1826",
      bgBottom: "#120a14"
    },
    velvet: {
      label: "Velvet",
      outer: 0x482b4d,
      inner: 0xf4e8df,
      ribbon: 0xebd0a8,
      emissive: 0x241329,
      bgTop: "#231e33",
      bgBottom: "#090812"
    }
  };

  var VALID_SPECIES = ["rose", "tulip", "sunflower", "lily", "lavender", "daisy", "marigold"];

  function normalizeSpecies(species) {
    if (typeof species !== "string") return "marigold";
    var s = species.trim().toLowerCase();
    for (var i = 0; i < VALID_SPECIES.length; i++) {
      if (VALID_SPECIES[i] === s) return s;
    }
    return "marigold";
  }

  function parseColorHex(colorHex, fallback) {
    if (typeof colorHex === "number" && isFinite(colorHex)) {
      return (colorHex >>> 0) & 0xffffff;
    }
    if (typeof colorHex === "string") {
      var clean = colorHex.trim().replace(/^#|^0x/i, "");
      if (/^[0-9a-f]{6}$/i.test(clean)) return parseInt(clean, 16) & 0xffffff;
      if (/^[0-9a-f]{3}$/i.test(clean)) {
        return parseInt(clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2], 16) & 0xffffff;
      }
    }
    return typeof fallback === "number" ? (fallback & 0xffffff) : 0xf6b0c8;
  }

  function cloneWrapTheme(key) {
    var k = WRAP_THEMES[key] ? key : (WRAP_THEMES[wrapKey] ? wrapKey : "ivory");
    var src = WRAP_THEMES[k];
    return {
      key: k,
      label: src.label,
      outer: src.outer,
      inner: src.inner,
      ribbon: src.ribbon,
      emissive: src.emissive,
      bgTop: src.bgTop,
      bgBottom: src.bgBottom
    };
  }

  function getWrap() {
    return wrapKey;
  }

  function getWrapTheme(key) {
    return cloneWrapTheme(key || wrapKey);
  }

  function getWrapThemes() {
    var out = {};
    var keys = Object.keys(WRAP_THEMES);
    for (var i = 0; i < keys.length; i++) {
      out[keys[i]] = cloneWrapTheme(keys[i]);
    }
    return out;
  }

  function emitBouquetEvent(name, detail) {
    try {
      document.dispatchEvent(new CustomEvent(name, { detail: detail }));
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Runtime State
     ------------------------------------------------------------------------ */
  var styleEl = null;
  var modalEl, stageEl, canvasEl, cardEl, cardStatsEl, cardTagEl, titleSubEl;
  var autoBtnEl, cardBtnEl, scene3TriggerEl;
  var wrapButtons = [];
  var isOpen = false;
  var contextLost = false;
  var moduleInitialized = false;
  var moduleDisposed = false;
  var visibilityListenerBound = false;
  var wrapKey = "ivory";
  var autoSpin = true;
  var showCard = false;

  // WebGL handles (created on open, disposed cleanly on close)
  var renderer, scene, camera, bouquetGroup, sparklePts;
  var outerWrapMat, innerWrapMat, ribbonMat;
  var rafId = 0;
  var lastTime = 0;
  var elapsed = 0;

  // Orbit state
  var orbit = {
    yaw: 0.35,
    pitch: 0.24,
    dist: 4.95,
    targetYaw: 0.35,
    targetPitch: 0.24,
    targetDist: 4.95,
    dragging: false
  };
  var pointers = new Map();
  var lastPinch = 0;
  var drawerObserver = null;
  var observedDrawerEl = null;
  var drawerBodyObserver = null;
  var observedDrawerBody = null;
  var scene3Observer = null;
  var observedScene3El = null;
  var drawerOpenBtnEl = null;
  var drawerOpenBtnHandler = null;
  var drawerRetryTimer = 0;
  var drawerRetryCount = 0;
  var gardenReadyTimer1 = 0;
  var gardenReadyTimer2 = 0;
  var moduleListeners = [];
  var stageListeners = [];
  var ownedGeos = [];
  var ownedMats = [];
  var ownedTextures = [];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function addTrackedListener(list, target, type, handler, options, capture) {
    if (!target || typeof target.addEventListener !== "function" || !handler) return;
    target.addEventListener(type, handler, options !== undefined ? options : !!capture);
    list.push({
      target: target,
      type: type,
      handler: handler,
      capture: !!capture
    });
  }

  function clearTrackedListeners(list) {
    while (list.length > 0) {
      var rec = list.pop();
      if (rec && rec.target && typeof rec.target.removeEventListener === "function") {
        try {
          rec.target.removeEventListener(rec.type, rec.handler, rec.capture);
        } catch (_) {}
      }
    }
  }

  function trackResource(list, res) {
    if (res && list.indexOf(res) === -1) list.push(res);
    return res;
  }

  function trackGeo(geo) { return trackResource(ownedGeos, geo); }
  function trackMat(mat) { return trackResource(ownedMats, mat); }

  function disposeUnique(res, seen) {
    if (!res || seen.indexOf(res) !== -1) return;
    seen.push(res);
    if (typeof res.dispose === "function") {
      try { res.dispose(); } catch (_) {}
    }
  }

  function clearStagePointers() {
    pointers.clear();
    lastPinch = 0;
    orbit.dragging = false;
  }

  function cancelLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function clearDrawerTimers() {
    if (drawerRetryTimer) {
      clearInterval(drawerRetryTimer);
      drawerRetryTimer = 0;
    }
    if (gardenReadyTimer1) {
      clearTimeout(gardenReadyTimer1);
      gardenReadyTimer1 = 0;
    }
    if (gardenReadyTimer2) {
      clearTimeout(gardenReadyTimer2);
      gardenReadyTimer2 = 0;
    }
  }

  function notify(msg, ms) {
    if (window.Garden3D && typeof window.Garden3D.showToast === "function") {
      window.Garden3D.showToast(msg, ms || 2200);
    }
  }

  /* ------------------------------------------------------------------------
     Progress Reader
     ------------------------------------------------------------------------ */
  function readProgress() {
    var cat = getCatalog();
    var map = getFlowerCatalog();
    var fallbackTotalFlowers = (cat && typeof cat.totalFlowers === "number")
      ? cat.totalFlowers
      : Object.keys(map).length;
    var fallbackTotalNotes = (cat && typeof cat.totalNotes === "number")
      ? cat.totalNotes
      : 0;

    if (window.GardenProgress && Array.isArray(window.GardenProgress.flowers)) {
      var list = (Array.isArray(window.GardenProgress.flowerDetails) &&
                  window.GardenProgress.flowerDetails.length === window.GardenProgress.flowers.length)
        ? window.GardenProgress.flowerDetails.filter(Boolean)
        : window.GardenProgress.flowers.map(function (id) { return map[id]; }).filter(Boolean);
      return {
        flowers: list,
        count: window.GardenProgress.flowers.length,
        totalFlowers: window.GardenProgress.totalFlowers || fallbackTotalFlowers,
        notes: Array.isArray(window.GardenProgress.notes) ? window.GardenProgress.notes.length : 0,
        totalNotes: window.GardenProgress.totalNotes || fallbackTotalNotes,
        wishes: window.GardenProgress.wishes || 0
      };
    }

    try {
      var raw = localStorage.getItem(getStorageKey());
      if (raw) {
        var parsed = JSON.parse(raw);
        var ids = Array.isArray(parsed.flowers) ? parsed.flowers : [];
        return {
          flowers: ids.map(function (id) { return map[id]; }).filter(Boolean),
          count: ids.length,
          totalFlowers: fallbackTotalFlowers,
          notes: Array.isArray(parsed.notes) ? parsed.notes.length : 0,
          totalNotes: fallbackTotalNotes,
          wishes: typeof parsed.wishes === "number" ? parsed.wishes : 0
        };
      }
    } catch (_) {}

    return {
      flowers: [],
      count: 0,
      totalFlowers: fallbackTotalFlowers,
      notes: 0,
      totalNotes: fallbackTotalNotes,
      wishes: 0
    };
  }

  /* ------------------------------------------------------------------------
     Inject Luxury Smoked-Glass Styles
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById("bq3d-style")) return;
    var style = document.createElement("style");
    styleEl = style;
    style.id = "bq3d-style";
    style.textContent = [
      ".bq3d-modal{position:fixed;inset:0;z-index:970;display:flex;flex-direction:column;background:radial-gradient(circle at 50% 38%,#241928 0%,#110c16 72%);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .34s ease,visibility .34s ease;}",
      ".bq3d-modal.is-open{opacity:1;visibility:visible;pointer-events:auto;}",
      ".bq3d-topbar{position:relative;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:calc(14px + env(safe-area-inset-top,0px)) 16px 8px;}",
      ".bq3d-title-wrap{min-width:0;}",
      ".bq3d-title{margin:0;font-family:Georgia,'Cormorant Garamond',serif;font-size:1.26rem;font-weight:600;color:#fdf4eb;letter-spacing:.02em;line-height:1.15;}",
      ".bq3d-sub{margin:2px 0 0;font-family:'Hind Siliguri',sans-serif;font-size:.76rem;color:rgba(242,213,186,.86);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".bq3d-close{flex-shrink:0;appearance:none;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid rgba(246,226,214,.28);background:rgba(16,10,22,.62);color:#fdf4eb;font-family:'Hind Siliguri',sans-serif;font-size:.78rem;cursor:pointer;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transition:background .2s,border-color .2s;}",
      ".bq3d-close:hover{background:rgba(44,28,48,.82);border-color:rgba(246,226,214,.55);}",
      ".bq3d-stage{position:relative;flex:1;min-height:0;width:100%;touch-action:none;cursor:grab;}",
      ".bq3d-stage:active{cursor:grabbing;}",
      ".bq3d-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;}",
      ".bq3d-hint{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:3;padding:4px 12px;border-radius:999px;border:1px solid rgba(246,226,214,.16);background:rgba(14,9,20,.46);color:rgba(252,242,236,.74);font-family:'Hind Siliguri',sans-serif;font-size:.69rem;white-space:nowrap;pointer-events:none;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);}",

      ".bq3d-card{position:absolute;left:50%;bottom:16px;z-index:5;width:min(350px,88vw);padding:20px 22px 18px;border-radius:18px;border:1px solid rgba(242,213,186,.38);background:linear-gradient(160deg,rgba(252,244,236,.95),rgba(242,226,214,.94));color:#2b1c22;text-align:center;box-shadow:0 20px 48px rgba(4,2,10,.52);transform:translate3d(-50%,16px,0) scale(.96);opacity:0;pointer-events:none;transition:opacity .3s ease,transform .32s cubic-bezier(.22,1,.36,1);}",
      ".bq3d-card.is-visible{opacity:1;pointer-events:auto;transform:translate3d(-50%,0,0) scale(1);}",
      ".bq3d-card-close{position:absolute;top:10px;right:10px;appearance:none;width:28px;height:28px;border:none;border-radius:50%;background:rgba(138,79,98,.12);color:#5c2d3d;font-size:16px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background .2s,color .2s;}",
      ".bq3d-card-close:hover{background:rgba(138,79,98,.24);color:#2b1c22;}",
      ".bq3d-card-tag{font-size:.65rem;letter-spacing:.16em;text-transform:uppercase;color:#8a4f62;font-weight:700;margin:0 0 6px;}",
      ".bq3d-card-msg{margin:0 0 8px;font-family:Georgia,serif;font-size:.98rem;line-height:1.5;color:#2d1924;}",
      ".bq3d-card-bn{margin:0 0 10px;font-family:'Hind Siliguri',sans-serif;font-size:.84rem;line-height:1.6;color:#4a2b36;}",
      ".bq3d-card-stats{margin:0;padding-top:8px;border-top:1px solid rgba(138,79,98,.2);font-family:'Hind Siliguri',sans-serif;font-size:.74rem;color:#6c3d4c;}",

      ".bq3d-controls{position:relative;z-index:4;display:flex;flex-direction:column;align-items:center;gap:10px;padding:10px 14px calc(16px + env(safe-area-inset-bottom,0px));}",
      ".bq3d-row{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;}",
      ".bq3d-chip{appearance:none;display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:6px 13px;border-radius:999px;border:1px solid rgba(246,226,214,.22);background:rgba(16,10,22,.62);color:#fdf4eb;font-family:'Hind Siliguri',sans-serif;font-size:.76rem;cursor:pointer;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transition:all .2s ease;}",
      ".bq3d-chip:hover{border-color:rgba(246,226,214,.5);background:rgba(36,24,42,.82);}",
      ".bq3d-chip.is-active{background:linear-gradient(135deg,rgba(242,213,186,.94),rgba(240,174,196,.9));border-color:rgba(255,248,242,.78);color:#1f1119;font-weight:600;}",
      ".bq3d-swatch{width:10px;height:10px;border-radius:50%;border:1px solid rgba(255,255,255,.55);}",

      ".bq3d-scene-trigger{position:fixed;left:50%;bottom:calc(130px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:915;appearance:none;display:none;align-items:center;gap:8px;padding:10px 20px;border-radius:999px;border:1px solid rgba(246,226,214,.46);background:rgba(22,13,30,.82);color:#fdf4eb;font-family:'Hind Siliguri',sans-serif;font-size:.82rem;font-weight:500;white-space:nowrap;cursor:pointer;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 12px 28px rgba(4,2,10,.46);transition:transform .2s,border-color .2s;}",
      ".bq3d-scene-trigger.is-visible{display:inline-flex;}",
      ".bq3d-scene-trigger:hover{transform:translateX(-50%) translateY(-1px);border-color:rgba(250,226,204,.82);}",
      "@media (max-width:480px){.bq3d-title{font-size:1.1rem;}.bq3d-chip{padding:5px 11px;font-size:.72rem;}.bq3d-scene-trigger{bottom:calc(124px + env(safe-area-inset-bottom,0px));padding:8px 16px;font-size:.76rem;max-width:calc(100vw - 32px);}}",
      "@media (max-height:540px){.bq3d-scene-trigger{bottom:calc(108px + env(safe-area-inset-bottom,0px));padding:7px 14px;font-size:.74rem;}}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function stopIsolationBubble(e) {
    if (e && typeof e.stopPropagation === "function") e.stopPropagation();
  }

  function isolate(el) {
    ["touchstart", "touchmove", "touchend", "pointerdown", "pointermove", "pointerup"].forEach(function (ev) {
      addTrackedListener(moduleListeners, el, ev, stopIsolationBubble, { passive: true }, false);
    });
  }

  function setCardVisible(visible) {
    showCard = !!visible;
    if (cardEl) cardEl.classList.toggle("is-visible", showCard);
    if (cardBtnEl) cardBtnEl.classList.toggle("is-active", showCard);
  }

  /* ------------------------------------------------------------------------
     Build Modal DOM & Triggers
     ------------------------------------------------------------------------ */
  function buildDOM() {
    if (modalEl) return;

    modalEl = document.createElement("div");
    modalEl.className = "bq3d-modal";
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.innerHTML =
      '<div class="bq3d-topbar">' +
      '  <div class="bq3d-title-wrap">' +
      '    <h3 class="bq3d-title">A Bouquet Made for You</h3>' +
      '    <p class="bq3d-sub"></p>' +
      '  </div>' +
      '  <button type="button" class="bq3d-close">✕ Close</button>' +
      '</div>' +
      '<div class="bq3d-stage">' +
      '  <div class="bq3d-hint">ঘোরাতে টানো · Drag to Spin · Zoom</div>' +
      '  <div class="bq3d-card">' +
      '    <button type="button" class="bq3d-card-close" aria-label="Close card">×</button>' +
      '    <p class="bq3d-card-tag">For Fatema</p>' +
      '    <p class="bq3d-card-msg">Every bloom inside this wrap was kept softly just for you.</p>' +
      '    <p class="bq3d-card-bn">এই বাগানের প্রতিটি ফুল, নরম আলো আর শান্ত মুহূর্ত শুধু তোমার জন্য সাজিয়ে রাখা।</p>' +
      '    <p class="bq3d-card-stats"></p>' +
      '  </div>' +
      '</div>' +
      '<div class="bq3d-controls">' +
      '  <div class="bq3d-row bq3d-wraps"></div>' +
      '  <div class="bq3d-row">' +
      '    <button type="button" class="bq3d-chip is-active" data-bq-spin>↻ Auto-Spin</button>' +
      '    <button type="button" class="bq3d-chip" data-bq-card>💌 Card</button>' +
      '    <button type="button" class="bq3d-chip" data-bq-save>↓ Save PNG</button>' +
      '  </div>' +
      '</div>';

    stageEl = modalEl.querySelector(".bq3d-stage");
    titleSubEl = modalEl.querySelector(".bq3d-sub");
    cardEl = modalEl.querySelector(".bq3d-card");
    cardStatsEl = modalEl.querySelector(".bq3d-card-stats");
    cardTagEl = modalEl.querySelector(".bq3d-card-tag");
    autoBtnEl = modalEl.querySelector("[data-bq-spin]");
    cardBtnEl = modalEl.querySelector("[data-bq-card]");

    var wrapsRow = modalEl.querySelector(".bq3d-wraps");
    Object.keys(WRAP_THEMES).forEach(function (k) {
      var theme = WRAP_THEMES[k];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bq3d-chip" + (k === wrapKey ? " is-active" : "");
      btn.dataset.wrap = k;
      btn.innerHTML =
        '<span class="bq3d-swatch" style="background:' + hexCss(theme.outer) + '"></span>' +
        '<span>' + theme.label + '</span>';
      addTrackedListener(moduleListeners, btn, "click", function () { setWrap(k); }, false, false);
      wrapsRow.appendChild(btn);
      wrapButtons.push(btn);
    });

    addTrackedListener(moduleListeners, modalEl.querySelector(".bq3d-close"), "click", close, false, false);
    addTrackedListener(moduleListeners, modalEl.querySelector(".bq3d-card-close"), "click", function (e) {
      e.stopPropagation();
      setCardVisible(false);
    }, false, false);
    addTrackedListener(moduleListeners, autoBtnEl, "click", function () {
      autoSpin = !autoSpin;
      autoBtnEl.classList.toggle("is-active", autoSpin);
    }, false, false);
    addTrackedListener(moduleListeners, cardBtnEl, "click", function () {
      setCardVisible(!showCard);
    }, false, false);
    addTrackedListener(moduleListeners, modalEl.querySelector("[data-bq-save]"), "click", saveSnapshot, false, false);

    isolate(modalEl);
    document.body.appendChild(modalEl);

    // Floating trigger for Scene 03 (does not touch Scene 03 internals)
    scene3TriggerEl = document.createElement("button");
    scene3TriggerEl.type = "button";
    scene3TriggerEl.className = "bq3d-scene-trigger";
    scene3TriggerEl.innerHTML = "<span>💐</span><span>3D তোড়া ঘুরিয়ে দেখো</span>";
    isolate(scene3TriggerEl);
    addTrackedListener(moduleListeners, scene3TriggerEl, "click", function (e) {
      e.stopPropagation();
      open();
    }, false, false);
    document.body.appendChild(scene3TriggerEl);

    addTrackedListener(moduleListeners, window, "keydown", onWindowKeydown, true, true);
    addTrackedListener(moduleListeners, window, "resize", handleResize, { passive: true }, false);
  }

  function onWindowKeydown(e) {
    if (moduleDisposed || !isOpen) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      if (showCard) {
        setCardVisible(false);
      } else {
        close();
      }
    }
  }

  function hexCss(num) {
    return "#" + ("000000" + num.toString(16)).slice(-6);
  }

  /* ------------------------------------------------------------------------
     Procedural 3D Flower Species Builders (Shared Geometry & Material Cache)
     ------------------------------------------------------------------------ */
  function makeCurvedPetalGeo(width, length, cupX, curlZ) {
    var sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(width * 0.9, length * 0.25, width * 0.85, length * 0.85, 0, length);
    sh.bezierCurveTo(-width * 0.85, length * 0.85, -width * 0.9, length * 0.25, 0, 0);
    var geo = new THREE.ShapeGeometry(sh, 7);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var yn = y / Math.max(0.01, length);
      var z = -(x * x) * (cupX || 4.0) + Math.pow(yn, 2.2) * (curlZ || 0.04);
      pos.setZ(i, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createAssetCache(geoTracker, matTracker) {
    var isolated = (typeof geoTracker !== "function" && typeof matTracker !== "function");
    var localGeos = isolated ? [] : null;
    var localMats = isolated ? [] : null;
    var gTrack = typeof geoTracker === "function"
      ? geoTracker
      : function (geo) { return trackResource(localGeos, geo); };
    var mTrack = typeof matTracker === "function"
      ? matTracker
      : function (mat) { return trackResource(localMats, mat); };

    var cache = {
      geos: {
        roseInner: gTrack(makeCurvedPetalGeo(0.075, 0.14, 14, -0.02)),
        roseOuter: gTrack(makeCurvedPetalGeo(0.115, 0.19, 10, 0.035)),
        roseCore: gTrack(new THREE.SphereGeometry(0.045, 8, 8)),
        tulip: gTrack(makeCurvedPetalGeo(0.095, 0.24, 13, -0.05)),
        sunCenter: gTrack(new THREE.CylinderGeometry(0.125, 0.11, 0.045, 16)),
        sunPetal: gTrack(makeCurvedPetalGeo(0.045, 0.19, 3.0, 0.025)),
        lilyPetal: gTrack(makeCurvedPetalGeo(0.082, 0.27, 6.5, 0.085)),
        lilyFilament: gTrack(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 4)),
        lavenderBud: gTrack(new THREE.SphereGeometry(0.034, 6, 5)),
        daisyCore: gTrack(new THREE.SphereGeometry(0.068, 10, 8)),
        daisyPetal: gTrack(makeCurvedPetalGeo(0.038, 0.15, 2.5, 0.018)),
        marigoldPuff: gTrack(new THREE.DodecahedronGeometry(0.058, 0))
      },
      mats: {
        sunCenter: mTrack(new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.9 })),
        stamen: mTrack(new THREE.MeshStandardMaterial({ color: 0xf4c254, roughness: 0.4 })),
        daisyCore: mTrack(new THREE.MeshStandardMaterial({ color: 0xf2b92a, roughness: 0.65 }))
      },
      petalsByColor: {},
      _trackGeo: gTrack,
      _trackMat: mTrack,
      _localGeos: localGeos,
      _localMats: localMats,
      _disposed: false,
      dispose: function () {
        if (cache._disposed) return;
        cache._disposed = true;
        var seen = [];
        if (cache._localGeos) {
          for (var gi = 0; gi < cache._localGeos.length; gi++) {
            disposeUnique(cache._localGeos[gi], seen);
          }
          cache._localGeos.length = 0;
        }
        if (cache._localMats) {
          for (var mi = 0; mi < cache._localMats.length; mi++) {
            disposeUnique(cache._localMats[mi], seen);
          }
          cache._localMats.length = 0;
        }
        cache.geos = {};
        cache.mats = {};
        cache.petalsByColor = {};
      }
    };
    return cache;
  }

  function createFlowerAssetCache() {
    return createAssetCache(null, null);
  }

  function disposeFlowerAssetCache(cache) {
    if (cache && typeof cache.dispose === "function") {
      cache.dispose();
    }
  }

  function getPetalMaterial(cache, colorHex) {
    var normColor = parseColorHex(colorHex, 0xf6b0c8);
    if (!cache.petalsByColor[normColor]) {
      var mTrack = typeof cache._trackMat === "function" ? cache._trackMat : trackMat;
      cache.petalsByColor[normColor] = mTrack(new THREE.MeshStandardMaterial({
        color: normColor,
        roughness: 0.44,
        metalness: 0.02,
        emissive: normColor,
        emissiveIntensity: 0.16,
        side: THREE.DoubleSide
      }));
    }
    return cache.petalsByColor[normColor];
  }

  function buildFlowerHead(species, colorHex, cache) {
    var normSpecies = normalizeSpecies(species);
    var normColor = parseColorHex(colorHex, 0xf6b0c8);
    var ownCache = null;
    var activeCache = cache;
    if (!activeCache || activeCache._disposed || !activeCache.geos || !activeCache.geos.roseInner) {
      ownCache = createFlowerAssetCache();
      activeCache = ownCache;
    }

    var head = new THREE.Group();
    head.userData.species = normSpecies;
    head.userData.color = normColor;
    if (ownCache) head.userData._bouquetAssetCache = ownCache;

    var petalMat = getPetalMaterial(activeCache, normColor);
    var g = activeCache.geos;

    if (normSpecies === "rose") {
      for (var i = 0; i < 5; i++) {
        var a1 = (i / 5) * Math.PI * 2;
        var m1 = new THREE.Mesh(g.roseInner, petalMat);
        m1.rotation.set(-0.35, a1, 0, "YXZ");
        head.add(m1);
      }
      for (var j = 0; j < 7; j++) {
        var a2 = (j / 7) * Math.PI * 2 + 0.3;
        var m2 = new THREE.Mesh(g.roseOuter, petalMat);
        m2.rotation.set(-0.78, a2, 0, "YXZ");
        m2.position.y = -0.015;
        head.add(m2);
      }
      var core = new THREE.Mesh(g.roseCore, petalMat);
      core.position.y = 0.05;
      head.add(core);
    } else if (normSpecies === "tulip") {
      for (var t = 0; t < 6; t++) {
        var ta = (t / 6) * Math.PI * 2;
        var tm = new THREE.Mesh(g.tulip, petalMat);
        tm.position.set(Math.sin(ta) * 0.025, 0, Math.cos(ta) * 0.025);
        tm.rotation.set(-0.28 + (t % 2) * 0.08, ta, 0, "YXZ");
        head.add(tm);
      }
    } else if (normSpecies === "sunflower") {
      head.add(new THREE.Mesh(g.sunCenter, activeCache.mats.sunCenter));
      for (var sf = 0; sf < 16; sf++) {
        var sa = (sf / 16) * Math.PI * 2;
        var sm = new THREE.Mesh(g.sunPetal, petalMat);
        sm.position.set(Math.sin(sa) * 0.095, 0.005, Math.cos(sa) * 0.095);
        sm.rotation.set(Math.PI / 2 - 0.14, sa, 0, "YXZ");
        head.add(sm);
      }
      head.rotation.x = 0.35;
    } else if (normSpecies === "lily") {
      for (var li = 0; li < 6; li++) {
        var la = (li / 6) * Math.PI * 2;
        var lm = new THREE.Mesh(g.lilyPetal, petalMat);
        lm.rotation.set(-0.98 + (li % 2) * 0.12, la, 0, "YXZ");
        head.add(lm);
      }
      for (var st = 0; st < 5; st++) {
        var sta = (st / 5) * Math.PI * 2;
        var fil = new THREE.Mesh(g.lilyFilament, activeCache.mats.stamen);
        fil.position.set(Math.sin(sta) * 0.032, 0.08, Math.cos(sta) * 0.032);
        fil.rotation.set(0.28 * Math.cos(sta), 0, -0.28 * Math.sin(sta));
        head.add(fil);
      }
    } else if (normSpecies === "lavender") {
      for (var lv = 0; lv < 14; lv++) {
        var ly = lv * 0.034;
        var ang = lv * 2.3;
        var bud = new THREE.Mesh(g.lavenderBud, petalMat);
        bud.position.set(Math.cos(ang) * 0.032 * (1 - lv / 22), ly, Math.sin(ang) * 0.032 * (1 - lv / 22));
        bud.scale.set(0.9, 1.35, 0.9);
        head.add(bud);
      }
    } else if (normSpecies === "daisy") {
      var dCore = new THREE.Mesh(g.daisyCore, activeCache.mats.daisyCore);
      dCore.scale.y = 0.55;
      head.add(dCore);
      for (var d = 0; d < 12; d++) {
        var da = (d / 12) * Math.PI * 2;
        var dm = new THREE.Mesh(g.daisyPetal, petalMat);
        dm.position.set(Math.sin(da) * 0.048, 0, Math.cos(da) * 0.048);
        dm.rotation.set(Math.PI / 2 - 0.12, da, 0, "YXZ");
        head.add(dm);
      }
    } else {
      // Marigold ruffled pom-pom
      for (var mg = 0; mg < 11; mg++) {
        var ma = mg * 2.399;
        var rad = mg === 0 ? 0 : 0.072;
        var mm = new THREE.Mesh(g.marigoldPuff, petalMat);
        mm.position.set(Math.cos(ma) * rad, (mg < 4 ? 0.04 : 0.0) + (mg % 2) * 0.018, Math.sin(ma) * rad);
        mm.rotation.set(mg, ma, mg * 0.5);
        head.add(mm);
      }
    }

    return head;
  }

  function applyWrapRuffle(geo, height, slopeHeight) {
    var pos = geo.attributes.position;
    var halfH = height * 0.5;
    for (var i = 0; i < pos.count; i++) {
      var y = pos.getY(i);
      var x = pos.getX(i);
      var z = pos.getZ(i);
      var tTop = clamp((y + halfH) / height, 0, 1);
      var a = Math.atan2(x, z);
      var ruffle = 1.0 + Math.sin(a * 7.0) * 0.075 * tTop + Math.cos(a * 2.0 + 1.0) * 0.04 * tTop;
      pos.setX(i, x * ruffle);
      pos.setZ(i, z * ruffle);
      pos.setY(i, y + Math.cos(a) * -(slopeHeight || 0.14) * tTop);
    }
    geo.computeVertexNormals();
  }

  /* ------------------------------------------------------------------------
     Build Complete Wrapped 3D Bouquet
     ------------------------------------------------------------------------ */
  function buildBouquetScene(prog) {
    var theme = WRAP_THEMES[wrapKey] || WRAP_THEMES.ivory;
    var cache = createAssetCache(trackGeo, trackMat);
    bouquetGroup = new THREE.Group();

    var stemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f5f3c, roughness: 0.78 }));
    var leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x45705a, roughness: 0.72, side: THREE.DoubleSide }));
    var breathMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffaf6, roughness: 0.5, emissive: 0x443b3a, emissiveIntensity: 0.25 }));

    outerWrapMat = trackMat(new THREE.MeshStandardMaterial({
      color: theme.outer, roughness: 0.74, metalness: 0.04, emissive: theme.emissive, emissiveIntensity: 0.25, side: THREE.DoubleSide
    }));
    innerWrapMat = trackMat(new THREE.MeshStandardMaterial({
      color: theme.inner, roughness: 0.85, side: THREE.DoubleSide
    }));
    ribbonMat = trackMat(new THREE.MeshStandardMaterial({
      color: theme.ribbon, roughness: 0.36, metalness: 0.16, emissive: theme.ribbon, emissiveIntensity: 0.14
    }));

    // Outer pleated wrap cone (waist y = -1.245 @ r = 0.22, top rim avg y = +0.605)
    var outerGeo = trackGeo(new THREE.CylinderGeometry(0.92, 0.22, 1.85, 36, 4, true));
    applyWrapRuffle(outerGeo, 1.85, 0.14);
    var outerCone = new THREE.Mesh(outerGeo, outerWrapMat);
    outerCone.position.y = -0.32;
    bouquetGroup.add(outerCone);

    // Matching tissue liner peeking gently (+0.035) above the outer collar all around
    var innerGeo = trackGeo(new THREE.CylinderGeometry(0.84, 0.185, 1.72, 36, 4, true));
    applyWrapRuffle(innerGeo, 1.72, 0.14);
    var innerCone = new THREE.Mesh(innerGeo, innerWrapMat);
    innerCone.position.y = -0.22;
    bouquetGroup.add(innerCone);

    // Lower flared stem skirt handle meeting the ribbon waist cleanly (y = -1.24 to -1.82)
    var handleGeo = trackGeo(new THREE.CylinderGeometry(0.215, 0.34, 0.58, 28, 2, true));
    var hPos = handleGeo.attributes.position;
    for (var hi = 0; hi < hPos.count; hi++) {
      var hy = hPos.getY(hi);
      var hx = hPos.getX(hi);
      var hz = hPos.getZ(hi);
      var tBot = clamp((0.29 - hy) / 0.58, 0, 1);
      var ha = Math.atan2(hx, hz);
      var hRuffle = 1.0 + Math.sin(ha * 7.0) * 0.04 * tBot;
      hPos.setX(hi, hx * hRuffle);
      hPos.setZ(hi, hz * hRuffle);
    }
    handleGeo.computeVertexNormals();
    var handleSkirt = new THREE.Mesh(handleGeo, outerWrapMat);
    handleSkirt.position.y = -1.53;
    bouquetGroup.add(handleSkirt);

    // Stems visible below the flared handle skirt (y = -1.19 to -1.97)
    var sGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 6));
    for (var st = 0; st < 7; st++) {
      var sta = (st / 7) * Math.PI * 2;
      var stem = new THREE.Mesh(sGeo, stemMat);
      stem.position.set(Math.cos(sta) * 0.06, -1.58, Math.sin(sta) * 0.06);
      stem.rotation.set(Math.sin(sta) * 0.14, 0, -Math.cos(sta) * 0.14);
      bouquetGroup.add(stem);
    }

    // Satin ribbon collar + double-loop bow + draped trailing tails seated OUTSIDE waist (y = -1.24)
    var band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.048, 14, 32)), ribbonMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = -1.24;
    bouquetGroup.add(band);

    var bowGrp = new THREE.Group();
    bowGrp.position.set(0, -1.24, 0.28);
    var knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 10, 8)), ribbonMat);
    knot.scale.set(1.15, 0.85, 0.85);
    bowGrp.add(knot);
    var loopGeo = trackGeo(new THREE.TorusGeometry(0.135, 0.036, 10, 20));
    [-1, 1].forEach(function (side) {
      var loop = new THREE.Mesh(loopGeo, ribbonMat);
      loop.scale.set(1.25, 0.72, 0.48);
      loop.position.set(side * 0.165, 0.02, 0.015);
      loop.rotation.z = side * -0.25;
      loop.rotation.y = side * 0.2;
      bowGrp.add(loop);

      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.03, -0.02, 0.02),
        new THREE.Vector3(side * 0.13, -0.24, 0.06),
        new THREE.Vector3(side * 0.22, -0.46, 0.09)
      ]);
      var tail = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 12, 0.026, 6, false)), ribbonMat);
      tail.scale.z = 0.45;
      bowGrp.add(tail);
    });
    bouquetGroup.add(bowGrp);

    // Arrange collected blooms (or sample preview pulled from GardenCatalog)
    var items = prog.flowers.length ? prog.flowers : getSamplePreview();
    var goldenAngle = 2.3999632;
    var leafGeo = trackGeo(new THREE.CircleGeometry(0.13, 10));
    leafGeo.scale(0.65, 1.35, 1);

    items.forEach(function (fl, idx) {
      var n = items.length;
      var frac = n === 1 ? 0 : Math.sqrt((idx + 0.35) / n);
      var theta = idx * goldenAngle;
      var rad = frac * 0.62;
      var fx = Math.cos(theta) * rad;
      var fz = Math.sin(theta) * rad;
      var fy = 0.74 + (1 - frac) * 0.32 + (fl.species === "lavender" ? 0.06 : 0);

      var stemLen = fy + 0.62;
      var fStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.018, stemLen, 5)), stemMat);
      fStem.position.set(fx * 0.55, fy - stemLen * 0.5, fz * 0.55);
      fStem.rotation.set(fz * 0.38, 0, -fx * 0.38);
      bouquetGroup.add(fStem);

      var head = buildFlowerHead(fl.species, fl.color, cache);
      head.position.set(fx, fy, fz);
      head.rotation.x += fz * 0.65;
      head.rotation.z -= fx * 0.65;
      head.rotation.y += theta;
      var sc = n > 14 ? 0.88 : n > 8 ? 0.98 : 1.08;
      head.scale.setScalar(sc);
      bouquetGroup.add(head);
    });

    // Eucalyptus sprigs & delicate baby's breath filler around rim
    var bbGeo = trackGeo(new THREE.SphereGeometry(0.024, 6, 5));
    for (var e = 0; e < 14; e++) {
      var ea = (e / 14) * Math.PI * 2 + 0.15;
      var leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(Math.cos(ea) * 0.68, 0.52 + (e % 3) * 0.08, Math.sin(ea) * 0.68);
      leaf.rotation.set(-0.55, -ea + Math.PI / 2, (e % 2 ? 0.3 : -0.3));
      bouquetGroup.add(leaf);

      var bb = new THREE.Mesh(bbGeo, breathMat);
      bb.position.set(Math.cos(ea + 0.2) * 0.58, 0.72 + (e % 2) * 0.12, Math.sin(ea + 0.2) * 0.58);
      bouquetGroup.add(bb);
    }

    bouquetGroup.position.y = 0.26;
    scene.add(bouquetGroup);

    // Ambient floating champagne dust sparkles
    var spCount = 52;
    var spPos = new Float32Array(spCount * 3);
    for (var sp = 0; sp < spCount; sp++) {
      var spAngle = Math.random() * Math.PI * 2;
      var sr = 1.05 + Math.random() * 1.45;
      spPos[sp * 3] = Math.cos(spAngle) * sr;
      spPos[sp * 3 + 1] = -1.4 + Math.random() * 2.9;
      spPos[sp * 3 + 2] = Math.sin(spAngle) * sr;
    }
    var spGeo = trackGeo(new THREE.BufferGeometry());
    spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
    var spMat = trackMat(new THREE.PointsMaterial({
      color: 0xf6dfc6, size: 0.036, transparent: true, opacity: 0.72
    }));
    sparklePts = new THREE.Points(spGeo, spMat);
    scene.add(sparklePts);
  }

  /* ------------------------------------------------------------------------
     WebGL Lifecycle (Lazy Init on Open · Clean Dispose on Close)
     ------------------------------------------------------------------------ */
  function startViewer() {
    if (moduleDisposed || !stageEl) return false;
    if (renderer || scene || canvasEl || rafId || visibilityListenerBound || stageListeners.length) {
      stopViewer();
    }
    contextLost = false;

    if (!getCatalog() && !warnedMissingCatalog) {
      warnedMissingCatalog = true;
      console.warn("[Bouquet3D] window.GardenCatalog not found — make sure interactions3d.js loads before bouquet3d.js.");
    }

    var prog = readProgress();
    var totalF = prog.totalFlowers || 0;
    var totalN = prog.totalNotes || 0;

    if (titleSubEl) {
      titleSubEl.textContent = prog.count > 0
        ? prog.count + "/" + totalF + "টি ফুল · " + prog.notes + "/" + totalN + "টি চিঠি"
        : "প্রিভিউ তোড়া (বাগান থেকে ফুল তুললে এখানে যোগ হবে)";
    }
    if (cardTagEl) {
      cardTagEl.textContent = (totalF > 0 && prog.count >= totalF)
        ? "Complete · " + prog.count + "/" + totalF + " Blooms"
        : "For Fatema";
    }
    if (cardStatsEl) {
      cardStatsEl.textContent = "ফুল " + prog.count + "/" + totalF +
        " · চিঠি " + prog.notes + "/" + totalN +
        (prog.wishes ? " · ইচ্ছে " + prog.wishes : "");
    }

    setCardVisible(showCard);
    applyWrapThemeBg();

    try {
      canvasEl = document.createElement("canvas");
      stageEl.insertBefore(canvasEl, stageEl.firstChild);

      canvasEl.addEventListener("webglcontextlost", onContextLost, false);
      canvasEl.addEventListener("webglcontextrestored", onContextRestored, false);
      if (!visibilityListenerBound) {
        document.addEventListener("visibilitychange", onVisibilityChange, false);
        visibilityListenerBound = true;
      }

      var w = stageEl.clientWidth || window.innerWidth;
      var h = Math.max(1, stageEl.clientHeight || 420);
      var aspect = w / h;

      var mem = (typeof navigator.deviceMemory === "number" && navigator.deviceMemory > 0) ? navigator.deviceMemory : null;
      var cores = (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency > 0) ? navigator.hardwareConcurrency : null;
      var isLowEndBouquet = (mem !== null && mem <= 2) || (cores !== null && cores <= 2) || (mem !== null && cores !== null && mem <= 3 && cores <= 4);

      renderer = new THREE.WebGLRenderer({
        canvas: canvasEl,
        antialias: !isLowEndBouquet,
        alpha: true,
        powerPreference: "high-performance"
      });
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowEndBouquet ? 1.0 : 1.75));
      renderer.setSize(w, h, false);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(40, aspect, 0.1, 30);

      scene.add(new THREE.HemisphereLight(0xfff1e6, 0x3b2a3e, 0.85));
      var key = new THREE.DirectionalLight(0xfff0dd, 1.25);
      key.position.set(3.2, 4.6, 3.8);
      scene.add(key);
      var rim = new THREE.DirectionalLight(0xf6b6cb, 0.65);
      rim.position.set(-3.4, 2.5, -2.8);
      scene.add(rim);

      buildBouquetScene(prog);
      bindStageInputs();

      var initialDist = aspect < 0.75 ? 5.55 : 4.95;
      orbit.yaw = 0.35;
      orbit.targetYaw = 0.35;
      orbit.pitch = 0.28;
      orbit.targetPitch = 0.28;
      orbit.dist = initialDist;
      orbit.targetDist = initialDist;

      elapsed = 0;
      lastTime = performance.now();
      if (!document.hidden) loop(lastTime);
      return true;
    } catch (err) {
      console.warn("[Bouquet3D] Failed to initialize 3D bouquet viewer:", err);
      stopViewer();
      notify("3D তোড়া চালু করা যায়নি, একটু পরে আবার চেষ্টা করো", 2600);
      return false;
    }
  }

  function onVisibilityChange() {
    if (moduleDisposed || !isOpen) return;
    if (document.hidden) {
      clearStagePointers();
      cancelLoop();
    } else if (renderer && !contextLost) {
      lastTime = performance.now();
      cancelLoop();
      loop(lastTime);
    }
  }

  function onContextLost(e) {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    contextLost = true;
    cancelLoop();
    clearStagePointers();
    notify("3D ভিউ সাময়িকভাবে বন্ধ হয়েছে, একটু অপেক্ষা করো…", 2600);
  }

  function onContextRestored() {
    if (moduleDisposed || !isOpen) return;
    contextLost = false;
    stopViewer();
    if (!startViewer()) {
      isOpen = false;
      if (modalEl) modalEl.classList.remove("is-open");
    }
  }

  function stopViewer() {
    cancelLoop();
    clearStagePointers();
    clearTrackedListeners(stageListeners);

    if (visibilityListenerBound) {
      document.removeEventListener("visibilitychange", onVisibilityChange, false);
      visibilityListenerBound = false;
    }

    if (canvasEl) {
      try { canvasEl.removeEventListener("webglcontextlost", onContextLost, false); } catch (_) {}
      try { canvasEl.removeEventListener("webglcontextrestored", onContextRestored, false); } catch (_) {}
    }

    var seenRes = [];
    for (var gIdx = 0; gIdx < ownedGeos.length; gIdx++) {
      disposeUnique(ownedGeos[gIdx], seenRes);
    }
    ownedGeos.length = 0;

    for (var mIdx = 0; mIdx < ownedMats.length; mIdx++) {
      disposeUnique(ownedMats[mIdx], seenRes);
    }
    ownedMats.length = 0;

    for (var tIdx = 0; tIdx < ownedTextures.length; tIdx++) {
      disposeUnique(ownedTextures[tIdx], seenRes);
    }
    ownedTextures.length = 0;

    if (scene) {
      scene.traverse(function (obj) {
        if (obj.geometry) disposeUnique(obj.geometry, seenRes);
        if (obj.material) {
          var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (var mi = 0; mi < mats.length; mi++) {
            disposeUnique(mats[mi], seenRes);
          }
        }
      });
      while (scene.children.length > 0) {
        scene.remove(scene.children[0]);
      }
    }

    if (renderer) {
      try { renderer.dispose(); } catch (_) {}
      if (!contextLost && typeof renderer.forceContextLoss === "function") {
        try { renderer.forceContextLoss(); } catch (_) {}
      }
    }

    if (canvasEl && canvasEl.parentNode) {
      canvasEl.parentNode.removeChild(canvasEl);
    }
    renderer = scene = camera = bouquetGroup = sparklePts = canvasEl = null;
    outerWrapMat = innerWrapMat = ribbonMat = null;
    elapsed = 0;
    contextLost = false;
  }

  function applyWrapThemeBg() {
    var t = WRAP_THEMES[wrapKey] || WRAP_THEMES.ivory;
    if (modalEl) {
      modalEl.style.background = "radial-gradient(circle at 50% 38%, " + t.bgTop + " 0%, " + t.bgBottom + " 72%)";
    }
    if (outerWrapMat) {
      outerWrapMat.color.setHex(t.outer);
      outerWrapMat.emissive.setHex(t.emissive);
    }
    if (innerWrapMat) innerWrapMat.color.setHex(t.inner);
    if (ribbonMat) {
      ribbonMat.color.setHex(t.ribbon);
      ribbonMat.emissive.setHex(t.ribbon);
    }
  }

  function setWrap(key, opts) {
    if (!WRAP_THEMES[key]) return false;
    var changed = wrapKey !== key;
    wrapKey = key;
    wrapButtons.forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.wrap === key);
    });
    applyWrapThemeBg();
    if (!(opts && opts.silent)) {
      emitBouquetEvent("bouquet3d:wrapchange", {
        key: key,
        theme: cloneWrapTheme(key),
        changed: changed,
        source: (opts && opts.source) ? opts.source : "bouquet3d"
      });
    }
    return true;
  }

  function bindStageInputs() {
    clearTrackedListeners(stageListeners);
    var activeCanvas = canvasEl;
    if (!activeCanvas) return;

    function onPointerDown(e) {
      if (moduleDisposed || !isOpen || canvasEl !== activeCanvas) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      orbit.dragging = true;
      try { activeCanvas.setPointerCapture(e.pointerId); } catch (_) {}
      if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        lastPinch = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    }

    function onPointerMove(e) {
      if (moduleDisposed || !isOpen || canvasEl !== activeCanvas) return;
      if (!pointers.has(e.pointerId)) return;
      var prev = pointers.get(e.pointerId);
      var dx = e.clientX - prev.x;
      var dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        orbit.targetYaw -= dx * 0.0085;
        orbit.targetPitch = clamp(orbit.targetPitch + dy * 0.006, -0.18, 0.92);
      } else if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        var pd = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinch > 0) {
          orbit.targetDist = clamp(orbit.targetDist - (pd - lastPinch) * 0.012, 2.45, 7.2);
        }
        lastPinch = pd;
      }
    }

    function onPointerEnd(e) {
      if (canvasEl !== activeCanvas) return;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) lastPinch = 0;
      if (pointers.size === 0) orbit.dragging = false;
    }

    function onWheel(e) {
      if (moduleDisposed || !isOpen || canvasEl !== activeCanvas) return;
      e.preventDefault();
      orbit.targetDist = clamp(orbit.targetDist + e.deltaY * 0.0032, 2.45, 7.2);
    }

    addTrackedListener(stageListeners, activeCanvas, "pointerdown", onPointerDown, false, false);
    addTrackedListener(stageListeners, activeCanvas, "pointermove", onPointerMove, false, false);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) {
      addTrackedListener(stageListeners, activeCanvas, ev, onPointerEnd, false, false);
    });
    addTrackedListener(stageListeners, activeCanvas, "wheel", onWheel, { passive: false }, false);
  }

  function loop(now) {
    if (moduleDisposed || !isOpen || !renderer || !camera || !scene || contextLost) {
      rafId = 0;
      return;
    }
    if (document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);

    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;
    elapsed += dt;

    if (autoSpin && !orbit.dragging) orbit.targetYaw += dt * 0.42;

    orbit.yaw = lerp(orbit.yaw, orbit.targetYaw, Math.min(1, dt * 8));
    orbit.pitch = lerp(orbit.pitch, orbit.targetPitch, Math.min(1, dt * 8));
    orbit.dist = lerp(orbit.dist, orbit.targetDist, Math.min(1, dt * 8));

    var cx = Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
    var cz = Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
    var cy = Math.sin(orbit.pitch) * orbit.dist + 0.04;
    camera.position.set(cx, cy, cz);
    camera.lookAt(0, -0.06, 0);

    if (bouquetGroup) bouquetGroup.position.y = 0.26 + Math.sin(elapsed * 1.4) * 0.028;
    if (sparklePts) sparklePts.rotation.y = elapsed * 0.08;

    renderer.render(scene, camera);
  }

  function handleResize() {
    if (moduleDisposed || !isOpen || !renderer || !camera || !stageEl) return;
    var w = stageEl.clientWidth || window.innerWidth;
    var h = Math.max(1, stageEl.clientHeight || 420);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function saveSnapshot() {
    if (moduleDisposed || !renderer || !scene || !camera || !canvasEl || contextLost) return;
    var out = null;
    var a = null;
    try {
      renderer.render(scene, camera);

      var w = canvasEl.width;
      var h = canvasEl.height;
      if (!w || !h) return;

      var t = WRAP_THEMES[wrapKey] || WRAP_THEMES.ivory;
      out = document.createElement("canvas");
      out.width = w;
      out.height = h;
      var ctx = out.getContext("2d");
      if (!ctx) {
        notify("ছবি সেভ করা যায়নি, আবার চেষ্টা করো", 2200);
        return;
      }

      var grad = ctx.createRadialGradient(w * 0.5, h * 0.38, 0, w * 0.5, h * 0.38, Math.max(w, h) * 0.72);
      grad.addColorStop(0, t.bgTop);
      grad.addColorStop(1, t.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(canvasEl, 0, 0, w, h);

      var url = out.toDataURL("image/png");
      a = document.createElement("a");
      a.href = url;
      a.download = "garden-bouquet.png";
      document.body.appendChild(a);
      a.click();
      notify("তোড়ার ছবি সেভ হয়েছে 📸", 2000);
    } catch (_) {
      notify("ছবি সেভ করা যায়নি, আবার চেষ্টা করো", 2200);
    } finally {
      if (a && a.parentNode) {
        try { a.parentNode.removeChild(a); } catch (_) {}
      }
      if (out) {
        out.width = 0;
        out.height = 0;
      }
    }
  }

  function open() {
    if (isOpen) return;
    if (!initModule()) return;
    isOpen = true;
    if (modalEl) modalEl.classList.add("is-open");
    if (!startViewer()) {
      isOpen = false;
      if (modalEl) modalEl.classList.remove("is-open");
    }
  }

  function close() {
    isOpen = false;
    if (modalEl) modalEl.classList.remove("is-open");
    stopViewer();
  }

  /* ------------------------------------------------------------------------
     Auto-Connect to interactions3d.js Drawer & Scene 03 (Zero Race Condition)
     ------------------------------------------------------------------------ */
  function cleanupDrawerButton(removeFromDom) {
    if (drawerOpenBtnEl) {
      if (drawerOpenBtnHandler) {
        try { drawerOpenBtnEl.removeEventListener("click", drawerOpenBtnHandler, false); } catch (_) {}
      }
      if (removeFromDom && drawerOpenBtnEl.parentNode) {
        drawerOpenBtnEl.parentNode.removeChild(drawerOpenBtnEl);
      }
    }
    drawerOpenBtnEl = null;
    drawerOpenBtnHandler = null;
  }

  function injectDrawerButton(drawer) {
    if (moduleDisposed || !drawer || !drawer.classList.contains("is-open")) return;
    var actions = drawer.querySelector(".g3d-bq-actions");
    if (!actions) return;
    var existing = actions.querySelector("[data-bq3d-open]");
    if (existing) return;
    if (drawerOpenBtnEl) {
      cleanupDrawerButton(false);
    }
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "g3d-bq-secondary";
    btn.setAttribute("data-bq3d-open", "1");
    btn.textContent = "💐 3D তোড়া দেখো";
    var onBtnClick = function () {
      if (moduleDisposed) return;
      drawer.classList.remove("is-open");
      open();
    };
    btn.addEventListener("click", onBtnClick, false);
    drawerOpenBtnEl = btn;
    drawerOpenBtnHandler = onBtnClick;
    actions.insertBefore(btn, actions.firstChild);
  }

  function ensureDrawerBodyObserver(drawer) {
    if (moduleDisposed || !drawer) return;
    var bodyEl = drawer.querySelector(".g3d-bq-body");
    if (!bodyEl) {
      if (drawerBodyObserver) {
        drawerBodyObserver.disconnect();
        drawerBodyObserver = null;
      }
      observedDrawerBody = null;
      return;
    }
    if (bodyEl === observedDrawerBody && drawerBodyObserver) return;
    if (drawerBodyObserver) drawerBodyObserver.disconnect();
    observedDrawerBody = bodyEl;
    drawerBodyObserver = new MutationObserver(function () {
      if (moduleDisposed) return;
      injectDrawerButton(drawer);
    });
    drawerBodyObserver.observe(bodyEl, { childList: true });
  }

  function tryAttachDrawer() {
    if (moduleDisposed) return false;
    var drawer = document.querySelector(".g3d-bq-drawer");
    if (!drawer) return false;
    if (drawer !== observedDrawerEl || !drawerObserver) {
      if (drawerObserver) {
        drawerObserver.disconnect();
        drawerObserver = null;
      }
      if (drawerBodyObserver) {
        drawerBodyObserver.disconnect();
        drawerBodyObserver = null;
      }
      observedDrawerBody = null;
      observedDrawerEl = drawer;
      drawerObserver = new MutationObserver(function () {
        if (moduleDisposed) return;
        ensureDrawerBodyObserver(drawer);
        injectDrawerButton(drawer);
      });
      drawerObserver.observe(drawer, { attributes: true, attributeFilter: ["class"] });
    }
    ensureDrawerBodyObserver(drawer);
    injectDrawerButton(drawer);
    if (drawerRetryTimer) {
      clearInterval(drawerRetryTimer);
      drawerRetryTimer = 0;
    }
    return true;
  }

  function scheduleDrawerAttach() {
    if (moduleDisposed || tryAttachDrawer() || drawerRetryTimer) return;
    drawerRetryCount = 0;
    drawerRetryTimer = setInterval(function () {
      if (moduleDisposed) {
        clearInterval(drawerRetryTimer);
        drawerRetryTimer = 0;
        return;
      }
      drawerRetryCount += 1;
      if (tryAttachDrawer() || drawerRetryCount >= 40) {
        clearInterval(drawerRetryTimer);
        drawerRetryTimer = 0;
      }
    }, 350);
  }

  function watchScene3() {
    if (moduleDisposed) return;
    var s3 = document.getElementById("scene-3");
    if (!s3 || !scene3TriggerEl) return;
    if (s3 === observedScene3El && scene3Observer) return;
    if (scene3Observer) {
      scene3Observer.disconnect();
      scene3Observer = null;
    }
    observedScene3El = s3;

    function sync() {
      if (moduleDisposed || !scene3TriggerEl) return;
      scene3TriggerEl.classList.toggle("is-visible", s3.classList.contains("is-active"));
    }
    scene3Observer = new MutationObserver(sync);
    scene3Observer.observe(s3, { attributes: true, attributeFilter: ["class"] });
    sync();
  }

  function onGardenReady() {
    if (moduleDisposed) return;
    if (gardenReadyTimer1) {
      clearTimeout(gardenReadyTimer1);
      gardenReadyTimer1 = 0;
    }
    if (gardenReadyTimer2) {
      clearTimeout(gardenReadyTimer2);
      gardenReadyTimer2 = 0;
    }
    gardenReadyTimer1 = setTimeout(function () {
      gardenReadyTimer1 = 0;
      if (moduleDisposed) return;
      scheduleDrawerAttach();
    }, 150);
    gardenReadyTimer2 = setTimeout(function () {
      gardenReadyTimer2 = 0;
      if (moduleDisposed) return;
      tryAttachDrawer();
    }, 600);
  }

  function onSceneTransition() {
    if (moduleDisposed) return;
    if (
      isOpen ||
      rafId ||
      renderer ||
      scene ||
      canvasEl ||
      visibilityListenerBound ||
      stageListeners.length > 0 ||
      (modalEl && modalEl.classList.contains("is-open"))
    ) {
      close();
    }
  }

  function onSceneExit() {
    onSceneTransition();
  }

  function onSceneReplay() {
    onSceneTransition();
  }

  function onPageHide(e) {
    if (e && e.persisted) return;
    dispose();
  }

  function initModule() {
    if (moduleInitialized && !moduleDisposed && modalEl) return true;
    moduleDisposed = false;
    moduleInitialized = true;
    try {
      injectStyles();
      buildDOM();
      scheduleDrawerAttach();
      watchScene3();
      addTrackedListener(moduleListeners, document, "garden3d:ready", onGardenReady, false, false);
      addTrackedListener(moduleListeners, document, "scene:exit", onSceneExit, false, false);
      addTrackedListener(moduleListeners, document, "scene:replay", onSceneReplay, false, false);
      addTrackedListener(moduleListeners, window, "pagehide", onPageHide, false, false);
      return true;
    } catch (err) {
      if (typeof console !== "undefined" && typeof console.warn === "function") {
        console.warn("[Bouquet3D] Failed to initialize module:", err);
      }
      dispose();
      return false;
    }
  }

  function dispose() {
    if (moduleDisposed) return;
    moduleDisposed = true;
    moduleInitialized = false;
    isOpen = false;

    clearDrawerTimers();

    if (drawerObserver) {
      drawerObserver.disconnect();
      drawerObserver = null;
    }
    observedDrawerEl = null;

    if (drawerBodyObserver) {
      drawerBodyObserver.disconnect();
      drawerBodyObserver = null;
    }
    observedDrawerBody = null;

    if (scene3Observer) {
      scene3Observer.disconnect();
      scene3Observer = null;
    }
    observedScene3El = null;

    stopViewer();
    cleanupDrawerButton(true);
    clearTrackedListeners(moduleListeners);

    if (modalEl && modalEl.parentNode) {
      modalEl.parentNode.removeChild(modalEl);
    }
    if (scene3TriggerEl && scene3TriggerEl.parentNode) {
      scene3TriggerEl.parentNode.removeChild(scene3TriggerEl);
    }
    if (styleEl && styleEl.parentNode) {
      styleEl.parentNode.removeChild(styleEl);
    }

    wrapButtons.length = 0;
    styleEl = null;
    modalEl = stageEl = cardEl = cardStatsEl = cardTagEl = titleSubEl = null;
    autoBtnEl = cardBtnEl = scene3TriggerEl = null;
  }

  initModule();

  var bouquetApi = {
    open: open,
    close: close,
    setWrap: setWrap,
    getWrap: getWrap,
    getWrapTheme: getWrapTheme,
    getWrapThemes: getWrapThemes,
    isOpen: function () { return isOpen; },
    createFlowerAssetCache: createFlowerAssetCache,
    buildFlowerHead: buildFlowerHead,
    disposeFlowerAssetCache: disposeFlowerAssetCache,
    makeCurvedPetalGeo: makeCurvedPetalGeo,
    applyWrapRuffle: applyWrapRuffle,
    normalizeSpecies: normalizeSpecies,
    dispose: dispose
  };
  window.Bouquet3D = bouquetApi;
  emitBouquetEvent("bouquet3d:ready", bouquetApi);
})();
/* ==========================================================================
   A GARDEN MADE OF YOU — 3D INTERACTIONS (interactions3d.js) v2.3
   Three.js r128 · Single Source of Truth (window.GardenCatalog)
   21 Collectible Flowers · 8 Bilingual Notes · Wish Pond · Butterfly Scatter
   Gazebo Letter -> Scene 04 · Bouquet Drawer · LocalStorage Sync
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "garden_made_of_you_progress_v1";

  /* ------------------------------------------------------------------------
     21 Collectible Hero Flowers — Single Source of Truth (All 6 Garden Zones)
     ------------------------------------------------------------------------ */
  var FLOWER_ITEMS = [
    // Tulip (4)
    { id: "tulip-1", species: "tulip", label: "Blush Tulip", labelBn: "গোলাপি টিউলিপ", color: 0xf6b0c8, x: -11.2, z: 17.5, h: 0.72 },
    { id: "tulip-2", species: "tulip", label: "Cream Tulip", labelBn: "ক্রিম টিউলিপ", color: 0xfce0d4, x: -14.6, z: 19.2, h: 0.76 },
    { id: "tulip-3", species: "tulip", label: "Lilac Tulip", labelBn: "ল্যাভেন্ডার টিউলিপ", color: 0xdcaee8, x: -18.8, z: 17.8, h: 0.74 },
    { id: "tulip-4", species: "tulip", label: "Rose Tulip", labelBn: "রোজ টিউলিপ", color: 0xf083a8, x: -16.4, z: 22.8, h: 0.78 },

    // Rose (4)
    { id: "rose-1", species: "rose", label: "Velvet Rose", labelBn: "লাল গোলাপ", color: 0xc44b6c, x: 11.2, z: 17.5, h: 0.78 },
    { id: "rose-2", species: "rose", label: "Blush Rose", labelBn: "গোলাপি গোলাপ", color: 0xe88ca2, x: 14.8, z: 19.4, h: 0.74 },
    { id: "rose-3", species: "rose", label: "Ivory Rose", labelBn: "সাদা গোলাপ", color: 0xf8e6dd, x: 19.0, z: 17.8, h: 0.8 },
    { id: "rose-4", species: "rose", label: "Ruby Rose", labelBn: "রুবি গোলাপ", color: 0x9e324f, x: 16.6, z: 22.8, h: 0.76 },

    // Sunflower (3)
    { id: "sun-1", species: "sunflower", label: "Golden Sunflower", labelBn: "সোনালি সূর্যমুখী", color: 0xf2be3e, x: -18.5, z: 4.4, h: 1.38 },
    { id: "sun-2", species: "sunflower", label: "Amber Sunflower", labelBn: "সূর্যমুখী", color: 0xe59d28, x: -24.6, z: 5.2, h: 1.48 },
    { id: "sun-3", species: "sunflower", label: "Honey Sunflower", labelBn: "উজ্জ্বল সূর্যমুখী", color: 0xf8d465, x: -19.2, z: -3.2, h: 1.42 },

    // Lily (3)
    { id: "lily-1", species: "lily", label: "Pearl Lily", labelBn: "সাদা লিলি", color: 0xfff6ee, x: 18.5, z: 4.4, h: 0.92 },
    { id: "lily-2", species: "lily", label: "Blush Lily", labelBn: "গোলাপি লিলি", color: 0xfce0e8, x: 24.6, z: 5.2, h: 0.96 },
    { id: "lily-3", species: "lily", label: "Champagne Lily", labelBn: "লিলি", color: 0xf6e6c8, x: 19.2, z: -3.2, h: 0.9 },

    // Lavender (3)
    { id: "lav-1", species: "lavender", label: "Soft Lavender", labelBn: "ল্যাভেন্ডার", color: 0xa990d6, x: -13.2, z: -16.8, h: 0.78 },
    { id: "lav-2", species: "lavender", label: "Misty Lavender", labelBn: "বেগুনি ল্যাভেন্ডার", color: 0x8d74c4, x: -17.8, z: -19.5, h: 0.82 },
    { id: "lav-3", species: "lavender", label: "Pale Lilac", labelBn: "হালকা ল্যাভেন্ডার", color: 0xc3b0e4, x: -21.4, z: -22.6, h: 0.76 },

    // Daisy & Marigold (4)
    { id: "dm-1", species: "daisy", label: "White Daisy", labelBn: "সাদা ডেইজি", color: 0xfffaf2, x: 13.2, z: -16.8, h: 0.7 },
    { id: "dm-2", species: "marigold", label: "Golden Marigold", labelBn: "সোনালি গাঁদা", color: 0xf4ae32, x: 17.6, z: -19.2, h: 0.76 },
    { id: "dm-3", species: "daisy", label: "Butter Daisy", labelBn: "হলুদ ডেইজি", color: 0xf7cf6e, x: 21.0, z: -22.6, h: 0.72 },
    { id: "dm-4", species: "marigold", label: "Saffron Marigold", labelBn: "গাঁদা ফুল", color: 0xe98224, x: 16.0, z: -22.9, h: 0.78 }
  ];

  // Derived ID lookup map (zero manual duplication)
  var FLOWER_CATALOG = {};
  for (var ci = 0; ci < FLOWER_ITEMS.length; ci++) {
    FLOWER_CATALOG[FLOWER_ITEMS[ci].id] = FLOWER_ITEMS[ci];
  }

  /* ------------------------------------------------------------------------
     8 Hidden Bilingual Romantic Notes (EN + বাংলা)
     ------------------------------------------------------------------------ */
  var NOTE_ITEMS = [
    {
      id: "note-arch",
      title: "At the Archway",
      titleBn: "প্রবেশদ্বারে",
      x: -2.1, z: 30.2,
      en: "Every quiet path inside this garden was placed here so you would never have to hurry past a single soft moment.",
      bn: "এই বাগানের প্রতিটি শান্ত পথ তোমার জন্য তৈরি, যেন কোনো সুন্দর মুহূর্তই তোমার কাছ থেকে তাড়াহুড়োয় হারিয়ে না যায়।"
    },
    {
      id: "note-pond",
      title: "By the Lotus Pond",
      titleBn: "পদ্ম পুকুরের ধারে",
      x: -6.5, z: 9.6,
      en: "Even when everything around feels noisy, sitting beside calm water with you in mind makes the whole evening slow down.",
      bn: "চারপাশটা যতই কোলাহলপূর্ণ হোক, তোমার কথা ভাবতে ভাবতে এই শান্ত জলের পাশে বসলে পুরো সন্ধ্যাটা ধীর হয়ে আসে।"
    },
    {
      id: "note-tulip",
      title: "Beside the Tulips",
      titleBn: "টিউলিপের পাশে",
      x: -15.5, z: 14.6,
      en: "Some smiles arrive gently, without announcing themselves, and somehow turn an ordinary day into something worth keeping.",
      bn: "কিছু হাসি কোনো শব্দ না করেই খুব নরমভাবে আসে, আর সাধারণ একটা দিনকে মনে রাখার মতো করে তোলে।"
    },
    {
      id: "note-rose",
      title: "Along the Roses",
      titleBn: "গোলাপের পথে",
      x: 15.5, z: 14.6,
      en: "Not every feeling needs loud words. Sometimes a quiet rose under soft light says everything honestly enough.",
      bn: "সব অনুভূতির জন্য বড় শব্দের দরকার হয় না। কখনো নরম আলোর নিচে একটা শান্ত গোলাপই সব সত্যি বলে দেয়।"
    },
    {
      id: "note-sunflower",
      title: "Facing the Sun",
      titleBn: "সূর্যমুখীর দেশে",
      x: -15.2, z: 1.0,
      en: "You carry the kind of warmth that makes tired days feel lighter — steady, bright, and genuinely rare.",
      bn: "তোমার মধ্যে এমন এক উষ্ণতা আছে, যা ক্লান্ত দিনগুলোকেও হালকা করে দেয় — স্থির, উজ্জ্বল আর সত্যিই বিরল।"
    },
    {
      id: "note-lily",
      title: "Near the Lilies",
      titleBn: "লিলির ছায়ায়",
      x: 15.2, z: 1.0,
      en: "Grace is never about trying hard to be seen. It is simply the peace people feel whenever you stay true to yourself.",
      bn: "সৌন্দর্য কখনো নিজেকে জোর করে দেখানোর মধ্যে থাকে না; তুমি যেমন, তেমন থাকলেই যে প্রশান্তি ছড়ায় — সেটাই আসল।"
    },
    {
      id: "note-lavender",
      title: "In the Lavender",
      titleBn: "ল্যাভেন্ডারের বনে",
      x: -17.5, z: -13.6,
      en: "If a day ever weighs heavily on you, come back here in your thoughts. Let the breeze and the quiet stay gentle on your heart.",
      bn: "কোনো দিন যদি মন ভারী হয়ে যায়, মনে মনে এই বাগানে ফিরে এসো। বাতাস আর নীরবতাটুকু তোমার মন হালকা করে দেবে।"
    },
    {
      id: "note-gazebo-view",
      title: "Before the Gazebo",
      titleBn: "গ্যাজেবোর আগে",
      x: 6.5, z: -9.6,
      en: "One last letter waits inside the gazebo beneath the warm lights. Walk up the steps whenever you are ready.",
      bn: "উষ্ণ আলোর নিচে গ্যাজেবোর ভেতরে শেষ চিঠিটি অপেক্ষা করছে। মন চাইলে সিঁড়ি বেয়ে উঠে এসো।"
    }
  ];

  var TOTAL_FLOWERS = FLOWER_ITEMS.length;
  var TOTAL_NOTES = NOTE_ITEMS.length;
  var SAMPLE_PREVIEW_IDS = ["rose-1", "tulip-1", "sun-1", "lily-1", "lav-1", "dm-1", "dm-2"];

  // Exposed immediately so bouquet3d.js always reads this single catalog
  window.GardenCatalog = {
    storageKey: STORAGE_KEY,
    flowers: FLOWER_ITEMS,
    flowerCatalog: FLOWER_CATALOG,
    notes: NOTE_ITEMS,
    totalFlowers: TOTAL_FLOWERS,
    totalNotes: TOTAL_NOTES,
    samplePreviewIds: SAMPLE_PREVIEW_IDS,
    getFlower: function (id) {
      if (typeof id !== "string") return null;
      return Object.prototype.hasOwnProperty.call(FLOWER_CATALOG, id) ? FLOWER_CATALOG[id] : null;
    }
  };

  var THREE = window.THREE;
  if (!THREE) return;

  var WISH_LINES = [
    "একটা নীরব ইচ্ছে জলে ভাসিয়ে দিলে ✨ · A quiet wish drifts on the pond",
    "তোমার প্রতিটি সকাল শান্ত ও সুন্দর হোক · May your mornings stay gentle",
    "জলের ঢেউয়ের মতো সব ক্লান্তি ভেসে যাক · Let every worry drift away",
    "এই আলো, এই বাতাস — সবই শুধু তোমার জন্য · Kept softly here for you",
    "ছোট ছোট হাসিতে ভরে থাক প্রতিটি দিন · Soft smiles for every season",
    "ইচ্ছেটা পদ্মের পাতায় নিরাপদে থাক · Held safely beneath the lotus"
  ];

  /* ------------------------------------------------------------------------
     Runtime State
     ------------------------------------------------------------------------ */
  var g3d = null;
  var scene = null;
  var built = false;
  var disposed = false;
  var attached = false;
  var flowerEntries = [];
  var noteEntries = [];
  var flyingPickups = [];
  var pickupAssetCache = null;
  var pickupAssetCacheOwner = null;
  var tmpHandTarget = new THREE.Vector3();
  var PICKUP_HOLD_DELAY_MS = 340;
  var progress = loadProgress();
  var heldFlowerIds = progress.flowers.slice();
  var pickupQueue = [];
  var pickupQueueTimer = 0;
  syncSharedProgress();
  var activeTarget = null; // { type, item, entry, dist }
  var wishIndex = 0;
  var scatterCooldown = 0;
  var hadEnteredGarden = false;
  var finalePending = false;
  var audioCtx = null;
  var ownsAudioCtx = false;
  var activeAudioNodes = [];
  var lastChimeAt = 0;
  var lastChimeType = "";
  var MAX_CHIME_NODES = 12;
  var CHIME_COOLDOWN_MS = 120;
  var CHIME_SAME_TYPE_MS = 200;

  // Lifecycle & resource tracking
  var styleEl = null;
  var moduleListeners = [];
  var drawerActionListeners = [];
  var gardenReadyHandler = null;
  var returnExploreTimer = 0;
  var finaleTimer = 0;
  var attachHeldTimer = 0;
  var ownedGroups = [];
  var ownedGeos = [];
  var ownedMats = [];
  var ownedTextures = [];
  var registeredHandler = null;

  // DOM refs
  var noteModalEl, noteTitleEl, noteTitleBnEl, noteEnEl, noteBnEl, noteCounterEl;
  var bouquetDrawerEl, bouquetBodyEl;
  var returnBtnEl;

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

  function removeTrackedListener(list, target, type, handler) {
    for (var i = list.length - 1; i >= 0; i--) {
      var rec = list[i];
      if (rec && rec.target === target && rec.type === type && rec.handler === handler) {
        try {
          rec.target.removeEventListener(rec.type, rec.handler, rec.capture);
        } catch (_) {}
        list.splice(i, 1);
      }
    }
  }

  function trackResource(list, res) {
    if (res && list.indexOf(res) === -1) list.push(res);
    return res;
  }

  function trackGroup(grp) { return trackResource(ownedGroups, grp); }
  function trackGeo(geo) { return trackResource(ownedGeos, geo); }
  function trackMat(mat) { return trackResource(ownedMats, mat); }
  function trackTex(tex) { return trackResource(ownedTextures, tex); }

  function disposeUnique(res, seen) {
    if (!res || seen.indexOf(res) !== -1) return;
    seen.push(res);
    if (typeof res.dispose === "function") {
      try { res.dispose(); } catch (_) {}
    }
  }

  function clearPickupQueue(resetHeld) {
    if (pickupQueueTimer) { clearTimeout(pickupQueueTimer); pickupQueueTimer = 0; }
    pickupQueue.length = 0;
    if (resetHeld) heldFlowerIds.length = 0;
  }

  function clearAllTimers() {
    if (returnExploreTimer) { clearTimeout(returnExploreTimer); returnExploreTimer = 0; }
    clearPickupQueue(false);
    if (finaleTimer) { clearTimeout(finaleTimer); finaleTimer = 0; }
    if (attachHeldTimer) { clearTimeout(attachHeldTimer); attachHeldTimer = 0; }
  }

  function stopChimeNodes() {
    while (activeAudioNodes.length > 0) {
      var entry = activeAudioNodes.pop();
      if (!entry) continue;
      if (entry.osc) {
        try { entry.osc.onended = null; } catch (_) {}
        try { entry.osc.stop(); } catch (_) {}
        try { entry.osc.disconnect(); } catch (_) {}
      }
      if (entry.gain) {
        try { entry.gain.disconnect(); } catch (_) {}
      }
    }
  }

  function closeAudioContext() {
    stopChimeNodes();
    if (audioCtx) {
      var ctx = audioCtx;
      var shouldClose = ownsAudioCtx;
      audioCtx = null;
      ownsAudioCtx = false;
      if (shouldClose) {
        try {
          if (ctx.state !== "closed" && typeof ctx.close === "function") {
            var cp = ctx.close();
            if (cp && typeof cp.catch === "function") cp.catch(function () {});
          }
        } catch (_) {}
      }
    }
  }

  function onVisibilityChange() {
    if (disposed) return;
    if (document.hidden) {
      stopChimeNodes();
    }
  }

  function getCatalogFlower(id) {
    if (typeof id !== "string") return null;
    if (window.GardenCatalog && typeof window.GardenCatalog.getFlower === "function") {
      return window.GardenCatalog.getFlower(id) || null;
    }
    return Object.prototype.hasOwnProperty.call(FLOWER_CATALOG, id) ? FLOWER_CATALOG[id] : null;
  }

  function cloneFlowerMeta(item) {
    if (!item) return null;
    return {
      id: item.id,
      species: item.species,
      label: item.label,
      labelBn: item.labelBn,
      color: item.color,
      x: item.x,
      z: item.z,
      h: item.h
    };
  }

  function sanitizeFlowerIds(rawFlowers) {
    if (!Array.isArray(rawFlowers)) {
      return { ids: [], changed: rawFlowers !== undefined };
    }
    var clean = [];
    var seen = Object.create(null);
    var changed = false;
    for (var i = 0; i < rawFlowers.length; i++) {
      var raw = rawFlowers[i];
      if (typeof raw !== "string") {
        changed = true;
        continue;
      }
      var trimmed = raw.trim();
      if (!trimmed) {
        changed = true;
        continue;
      }
      var item = getCatalogFlower(trimmed);
      if (!item || typeof item.id !== "string") {
        changed = true;
        continue;
      }
      var canonicalId = item.id;
      if (canonicalId !== raw) {
        changed = true;
      }
      if (seen[canonicalId]) {
        changed = true;
        continue;
      }
      seen[canonicalId] = true;
      clean.push(canonicalId);
    }
    return { ids: clean, changed: changed };
  }

  var VALID_NOTE_IDS = Object.create(null);
  for (var vni = 0; vni < NOTE_ITEMS.length; vni++) {
    if (NOTE_ITEMS[vni] && typeof NOTE_ITEMS[vni].id === "string") {
      VALID_NOTE_IDS[NOTE_ITEMS[vni].id] = NOTE_ITEMS[vni].id;
    }
  }

  function sanitizeNoteIds(rawNotes) {
    if (!Array.isArray(rawNotes)) {
      return { ids: [], changed: rawNotes !== undefined };
    }
    var clean = [];
    var seen = Object.create(null);
    var changed = false;
    for (var i = 0; i < rawNotes.length; i++) {
      var raw = rawNotes[i];
      if (typeof raw !== "string") {
        changed = true;
        continue;
      }
      var trimmed = raw.trim();
      if (!trimmed) {
        changed = true;
        continue;
      }
      var canonicalId = Object.prototype.hasOwnProperty.call(VALID_NOTE_IDS, trimmed)
        ? VALID_NOTE_IDS[trimmed]
        : null;
      if (!canonicalId) {
        changed = true;
        continue;
      }
      if (canonicalId !== raw) {
        changed = true;
      }
      if (seen[canonicalId]) {
        changed = true;
        continue;
      }
      seen[canonicalId] = true;
      clean.push(canonicalId);
    }
    return { ids: clean, changed: changed };
  }

  function sanitizeWishes(rawWishes) {
    if (typeof rawWishes === "number" && isFinite(rawWishes) && rawWishes >= 0) {
      var floored = Math.floor(rawWishes);
      return { value: floored, changed: floored !== rawWishes };
    }
    return { value: 0, changed: rawWishes !== undefined };
  }

  function hasCollectedFlower(id) {
    return typeof id === "string" && progress.flowers.indexOf(id) !== -1;
  }

  function isFlowerQueued(id) {
    if (typeof id !== "string") return false;
    for (var i = 0; i < pickupQueue.length; i++) {
      if (pickupQueue[i] && pickupQueue[i].id === id) return true;
    }
    return false;
  }

  function loadProgress() {
    var empty = { flowers: [], notes: [], wishes: 0 };
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return empty;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return empty;
      }
      var flowerCheck = sanitizeFlowerIds(parsed.flowers);
      var noteCheck = sanitizeNoteIds(parsed.notes);
      var wishCheck = sanitizeWishes(parsed.wishes);
      var cleanProgress = {
        flowers: flowerCheck.ids,
        notes: noteCheck.ids,
        wishes: wishCheck.value
      };
      if (flowerCheck.changed || noteCheck.changed || wishCheck.changed) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanProgress));
        } catch (_) {}
      }
      return cleanProgress;
    } catch (_) {
      return empty;
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (_) {}
    syncSharedProgress();
  }

  function getFlowerMetaList(idList) {
    var list = [];
    var seen = Object.create(null);
    for (var i = 0; i < idList.length; i++) {
      var item = getCatalogFlower(idList[i]);
      if (!item || seen[item.id]) continue;
      seen[item.id] = true;
      list.push(cloneFlowerMeta(item));
    }
    return list;
  }

  function getCollectedFlowers() {
    return getFlowerMetaList(progress.flowers);
  }

  function getHeldFlowers() {
    return getFlowerMetaList(heldFlowerIds);
  }

  function syncHeldFlowers() {
    if (disposed || !window.Character3D || typeof window.Character3D.setHeldFlowers !== "function") {
      return false;
    }
    window.Character3D.setHeldFlowers(getHeldFlowers());
    return true;
  }

  function flushPickupQueue() {
    pickupQueueTimer = 0;
    if (disposed || !pickupQueue.length) return;

    var now = Date.now();
    var added = false;

    // Always consume at least the head item when the timer fires (safe for both real & fake timers)
    var first = pickupQueue.shift();
    if (first && first.id && heldFlowerIds.indexOf(first.id) === -1) {
      heldFlowerIds.push(first.id);
      added = true;
    }

    // Drain any additional queued items whose scheduled time has also arrived
    while (pickupQueue.length && pickupQueue[0].readyAt <= now) {
      var next = pickupQueue.shift();
      if (next && next.id && heldFlowerIds.indexOf(next.id) === -1) {
        heldFlowerIds.push(next.id);
        added = true;
      }
    }

    if (added) {
      syncHeldFlowers();
    }

    if (pickupQueue.length) {
      var nextDelay = Math.max(0, Math.min(PICKUP_HOLD_DELAY_MS, pickupQueue[0].readyAt - Date.now()));
      pickupQueueTimer = setTimeout(flushPickupQueue, nextDelay);
    }
  }

  function flushAllPendingPickups() {
    if (pickupQueueTimer) {
      clearTimeout(pickupQueueTimer);
      pickupQueueTimer = 0;
    }
    if (disposed) return false;
    var hadItems = pickupQueue.length > 0;
    while (pickupQueue.length > 0) {
      var queued = pickupQueue.shift();
      if (queued && typeof queued.id === "string" && queued.id && heldFlowerIds.indexOf(queued.id) === -1) {
        heldFlowerIds.push(queued.id);
      }
    }
    if (hadItems) {
      syncHeldFlowers();
    }
    return hadItems;
  }

  function enqueuePickup(item) {
    if (disposed || !item || typeof item.id !== "string") return;
    if (isFlowerQueued(item.id) || heldFlowerIds.indexOf(item.id) !== -1) return;
    pickupQueue.push({
      id: item.id,
      readyAt: Date.now() + PICKUP_HOLD_DELAY_MS
    });
    if (!pickupQueueTimer) {
      pickupQueueTimer = setTimeout(flushPickupQueue, PICKUP_HOLD_DELAY_MS);
    }
  }

  function syncSharedProgress() {
    var pickedList = getCollectedFlowers();
    window.GardenProgress = {
      flowers: progress.flowers.slice(),
      flowerDetails: pickedList,
      notes: progress.notes.slice(),
      wishes: progress.wishes,
      totalFlowers: TOTAL_FLOWERS,
      totalNotes: TOTAL_NOTES
    };
  }

  function isTouchLike() {
    return window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  }

  function isAnyOverlayOpen() {
    if (noteModalEl && noteModalEl.classList.contains("is-open")) return true;
    if (bouquetDrawerEl && bouquetDrawerEl.classList.contains("is-open")) return true;
    if (window.Bouquet3D && typeof window.Bouquet3D.isOpen === "function" && window.Bouquet3D.isOpen()) return true;
    return false;
  }

  function sampleGroundY(x, z) {
    if (g3d && typeof g3d.getGroundY === "function") {
      var gy = g3d.getGroundY(x, z);
      if (typeof gy === "number" && isFinite(gy)) return gy;
    }
    return 0;
  }

  /* ------------------------------------------------------------------------
     Soft Web Audio Chime (Zero MP3 Downloads, Safe Fallback)
     ------------------------------------------------------------------------ */
  function playChime(type) {
    if (disposed || document.hidden) return;
    try {
      var ae = window.AudioEngine;
      var volScale = 1;
      if (ae) {
        if (typeof ae.isPlaying === "function" && !ae.isPlaying()) return;
        if (typeof ae.isMuted === "function" && ae.isMuted()) return;
        if (typeof ae.getEffectiveVolume === "function") {
          var eff = ae.getEffectiveVolume();
          if (!Number.isFinite(eff) || eff <= 0) return;
          volScale = Math.max(0, Math.min(1, eff));
        }
      }

      var nowMs = (typeof performance !== "undefined" && typeof performance.now === "function")
        ? performance.now()
        : Date.now();
      var chimeKey = type || "pick";
      if (chimeKey !== "finale") {
        if (nowMs - lastChimeAt < CHIME_COOLDOWN_MS) return;
        if (chimeKey === lastChimeType && nowMs - lastChimeAt < CHIME_SAME_TYPE_MS) return;
      }
      lastChimeAt = nowMs;
      lastChimeType = chimeKey;

      var sharedCtx = (ae && typeof ae.getAudioContext === "function") ? ae.getAudioContext() : null;
      var destNode = null;
      var viaMaster = false;
      if (sharedCtx && sharedCtx.state !== "closed") {
        if (ownsAudioCtx && audioCtx && audioCtx !== sharedCtx) {
          closeAudioContext();
        }
        audioCtx = sharedCtx;
        ownsAudioCtx = false;
        var master = (ae && typeof ae.getMasterGain === "function") ? ae.getMasterGain() : null;
        if (master) {
          destNode = master;
          viaMaster = true;
        } else {
          destNode = sharedCtx.destination;
        }
      } else {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx || audioCtx.state === "closed" || !ownsAudioCtx) {
          audioCtx = new AC();
          ownsAudioCtx = true;
        }
        destNode = audioCtx.destination;
      }

      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        var rp = audioCtx.resume();
        if (rp && typeof rp.catch === "function") rp.catch(function () {});
      }

      var now = audioCtx.currentTime;
      var notes = chimeKey === "note" ? [523.25, 659.25, 783.99]
        : chimeKey === "wish" ? [392.0, 523.25, 659.25]
        : chimeKey === "finale" ? [440.0, 554.37, 659.25, 880.0]
        : [587.33, 880.0];
      var peak = viaMaster
        ? (chimeKey === "finale" ? 0.095 : 0.065)
        : Math.max(0.001, (chimeKey === "finale" ? 0.09 : 0.06) * volScale);

      notes.forEach(function (freq, idx) {
        while (activeAudioNodes.length >= MAX_CHIME_NODES) {
          var oldest = activeAudioNodes.shift();
          if (!oldest) continue;
          if (oldest.osc) {
            try { oldest.osc.onended = null; } catch (_) {}
            try { oldest.osc.stop(); } catch (_) {}
            try { oldest.osc.disconnect(); } catch (_) {}
          }
          if (oldest.gain) {
            try { oldest.gain.disconnect(); } catch (_) {}
          }
        }
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        var nodeRec = { osc: osc, gain: gain };
        var t0 = now + idx * 0.085;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.65);
        osc.connect(gain);
        gain.connect(destNode);
        activeAudioNodes.push(nodeRec);
        osc.onended = function () {
          osc.onended = null;
          var pos = activeAudioNodes.indexOf(nodeRec);
          if (pos !== -1) activeAudioNodes.splice(pos, 1);
          try { osc.disconnect(); } catch (_) {}
          try { gain.disconnect(); } catch (_) {}
        };
        osc.start(t0);
        osc.stop(t0 + 0.72);
      });
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Procedural Glow Sprite Texture
     ------------------------------------------------------------------------ */
  function makeHaloTexture(innerColor) {
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext("2d");
    if (!ctx) {
      c.width = 0;
      c.height = 0;
      return null;
    }
    var g = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
    g.addColorStop(0.0, "rgba(255,255,255,0.95)");
    g.addColorStop(0.28, innerColor || "rgba(255,220,196,0.58)");
    g.addColorStop(0.7, "rgba(255,198,176,0.12)");
    g.addColorStop(1.0, "rgba(255,198,176,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  /* ------------------------------------------------------------------------
     Inject Scoped CSS for Note Modal, Bouquet Drawer & Return Pill
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById("g3d-interactions-style")) return;
    var style = document.createElement("style");
    styleEl = style;
    style.id = "g3d-interactions-style";
    style.textContent = [
      ".g3d-note-modal{position:fixed;inset:0;z-index:960;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(11,7,18,.68);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;pointer-events:none;transition:opacity .32s ease;}",
      ".g3d-note-modal.is-open{opacity:1;pointer-events:auto;}",
      ".g3d-nt-card{position:relative;width:min(440px,100%);padding:30px 26px 24px;border-radius:22px;background:linear-gradient(165deg,rgba(46,28,44,.94),rgba(24,16,30,.96));border:1px solid rgba(242,213,186,.32);box-shadow:0 24px 64px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,244,235,.12);color:#fdf4eb;text-align:center;transform:translateY(14px) scale(.97);transition:transform .34s cubic-bezier(.22,1,.36,1);}",
      ".g3d-note-modal.is-open .g3d-nt-card{transform:translateY(0) scale(1);}",
      ".g3d-nt-seal{width:46px;height:46px;margin:-4px auto 14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e47a96,#8d2742 75%);border:2px solid rgba(242,213,186,.5);box-shadow:0 6px 20px rgba(185,55,87,.45);display:flex;align-items:center;justify-content:center;font-size:18px;color:#fdf4eb;}",
      ".g3d-nt-kicker{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#f2d5ba;opacity:.85;margin:0 0 4px;}",
      ".g3d-nt-title{font-family:Georgia,serif;font-size:22px;font-weight:600;margin:0 0 4px;color:#fdf4eb;}",
      ".g3d-nt-title-bn{font-family:'Hind Siliguri',sans-serif;font-size:14px;color:#f2d5ba;margin:0 0 18px;opacity:.92;}",
      ".g3d-nt-divider{width:54px;height:1px;margin:0 auto 16px;background:linear-gradient(90deg,transparent,rgba(242,213,186,.6),transparent);}",
      ".g3d-nt-en{font-family:Georgia,serif;font-size:15.5px;line-height:1.62;color:#fbf1e8;margin:0 0 14px;}",
      ".g3d-nt-bn{font-family:'Hind Siliguri',sans-serif;font-size:14.5px;line-height:1.7;color:#eed7c7;margin:0 0 22px;}",
      ".g3d-nt-close{appearance:none;border:1px solid rgba(242,213,186,.42);background:rgba(242,213,186,.12);color:#fdf4eb;padding:10px 24px;border-radius:999px;font-family:'Hind Siliguri',sans-serif;font-size:13.5px;cursor:pointer;transition:background .2s,transform .2s;}",
      ".g3d-nt-close:hover{background:rgba(242,213,186,.24);transform:translateY(-1px);}",
      ".g3d-nt-foot{margin-top:12px;font-size:11.5px;color:rgba(242,213,186,.65);letter-spacing:.04em;}",

      ".g3d-bq-drawer{position:fixed;inset:0;z-index:955;display:flex;align-items:flex-end;justify-content:center;padding:18px;background:rgba(9,6,15,.56);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);opacity:0;pointer-events:none;transition:opacity .28s ease;}",
      ".g3d-bq-drawer.is-open{opacity:1;pointer-events:auto;}",
      ".g3d-bq-sheet{width:min(480px,100%);max-height:76vh;overflow-y:auto;padding:22px 20px 20px;border-radius:22px;background:linear-gradient(170deg,rgba(36,22,36,.96),rgba(20,14,26,.97));border:1px solid rgba(242,213,186,.28);color:#fdf4eb;box-shadow:0 18px 48px rgba(0,0,0,.55);}",
      ".g3d-bq-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;}",
      ".g3d-bq-head h4{margin:0;font-family:Georgia,serif;font-size:19px;font-weight:600;}",
      ".g3d-bq-x{appearance:none;border:none;background:rgba(255,255,255,.08);color:#fdf4eb;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:16px;}",
      ".g3d-bq-grid{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 18px;}",
      ".g3d-bq-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;font-size:12px;font-family:'Hind Siliguri',sans-serif;background:rgba(255,255,255,.07);border:1px solid rgba(242,213,186,.22);color:#f7ebe0;}",
      ".g3d-bq-dot{width:10px;height:10px;border-radius:50%;box-shadow:0 0 8px rgba(255,255,255,.35);}",
      ".g3d-bq-empty{font-family:'Hind Siliguri',sans-serif;font-size:13.5px;color:rgba(242,213,186,.76);margin:10px 0 18px;}",
      ".g3d-bq-actions{display:flex;gap:10px;flex-wrap:wrap;}",
      ".g3d-bq-primary{flex:1;appearance:none;border:none;padding:11px 18px;border-radius:999px;background:linear-gradient(135deg,#e48ba4,#c96482);color:#fff;font-family:'Hind Siliguri',sans-serif;font-size:13.5px;font-weight:600;cursor:pointer;}",
      ".g3d-bq-secondary{appearance:none;border:1px solid rgba(242,213,186,.32);padding:11px 16px;border-radius:999px;background:transparent;color:#f2d5ba;font-family:'Hind Siliguri',sans-serif;font-size:12.5px;cursor:pointer;}",

      ".g3d-return-pill{position:fixed;left:16px;bottom:18px;z-index:920;display:none;align-items:center;gap:7px;padding:9px 16px;border-radius:999px;border:1px solid rgba(242,213,186,.42);background:rgba(26,18,34,.84);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fdf4eb;font-family:'Hind Siliguri',sans-serif;font-size:13px;cursor:pointer;box-shadow:0 10px 26px rgba(0,0,0,.38);transition:transform .2s,background .2s;}",
      ".g3d-return-pill.is-visible{display:inline-flex;}",
      ".g3d-return-pill:hover{background:rgba(46,30,54,.92);transform:translateY(-1px);}"
    ].join("\n");
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     Build Modals & Return Pill
     ------------------------------------------------------------------------ */
  function stopIsolationBubble(e) {
    if (e && typeof e.stopPropagation === "function") e.stopPropagation();
  }

  function isolate(el) {
    ["touchstart", "touchmove", "touchend", "pointerdown", "pointermove", "pointerup"].forEach(function (ev) {
      addTrackedListener(moduleListeners, el, ev, stopIsolationBubble, { passive: true }, false);
    });
  }

  function onWindowKeydown(e) {
    if (disposed || !e) return;
    if (e.key === "Escape") {
      if (noteModalEl && noteModalEl.classList.contains("is-open")) {
        e.stopPropagation();
        closeNoteModal();
      } else if (bouquetDrawerEl && bouquetDrawerEl.classList.contains("is-open")) {
        e.stopPropagation();
        closeBouquetDrawer();
      }
      return;
    }
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && isAnyOverlayOpen()) {
      if (typeof e.preventDefault === "function") e.preventDefault();
      if (typeof e.stopPropagation === "function") e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
    }
  }

  function isScene2Active() {
    var scene2El = document.getElementById("scene-2");
    if (scene2El && !scene2El.classList.contains("is-active")) {
      return false;
    }
    var sm = window.SceneManager;
    if (sm && typeof sm.getCurrent === "function") {
      return Number(sm.getCurrent()) === 2;
    }
    if (scene2El) {
      return scene2El.classList.contains("is-active");
    }
    return false;
  }

  function buildModals() {
    if (noteModalEl) return;

    // Bilingual Wax-Sealed Note Modal
    noteModalEl = document.createElement("div");
    noteModalEl.className = "g3d-note-modal";
    noteModalEl.setAttribute("role", "dialog");
    noteModalEl.setAttribute("aria-modal", "true");
    noteModalEl.innerHTML =
      '<div class="g3d-nt-card">' +
      '  <div class="g3d-nt-seal">✦</div>' +
      '  <p class="g3d-nt-kicker">Hidden Garden Note</p>' +
      '  <h3 class="g3d-nt-title"></h3>' +
      '  <p class="g3d-nt-title-bn"></p>' +
      '  <div class="g3d-nt-divider"></div>' +
      '  <p class="g3d-nt-en"></p>' +
      '  <p class="g3d-nt-bn"></p>' +
      '  <button type="button" class="g3d-nt-close">রাখলাম · Keep Note</button>' +
      '  <div class="g3d-nt-foot"></div>' +
      '</div>';
    noteTitleEl = noteModalEl.querySelector(".g3d-nt-title");
    noteTitleBnEl = noteModalEl.querySelector(".g3d-nt-title-bn");
    noteEnEl = noteModalEl.querySelector(".g3d-nt-en");
    noteBnEl = noteModalEl.querySelector(".g3d-nt-bn");
    noteCounterEl = noteModalEl.querySelector(".g3d-nt-foot");

    isolate(noteModalEl);
    addTrackedListener(moduleListeners, noteModalEl, "click", function (e) {
      if (disposed || !e) return;
      if (e.target === noteModalEl || (e.target && typeof e.target.closest === "function" && e.target.closest(".g3d-nt-close"))) {
        closeNoteModal();
      }
    }, false, false);
    document.body.appendChild(noteModalEl);

    // Bouquet Quick Drawer
    bouquetDrawerEl = document.createElement("div");
    bouquetDrawerEl.className = "g3d-bq-drawer";
    bouquetDrawerEl.innerHTML =
      '<div class="g3d-bq-sheet">' +
      '  <div class="g3d-bq-head">' +
      '    <h4>Collected Bouquet</h4>' +
      '    <button type="button" class="g3d-bq-x" aria-label="Close">×</button>' +
      '  </div>' +
      '  <div class="g3d-bq-body"></div>' +
      '</div>';
    bouquetBodyEl = bouquetDrawerEl.querySelector(".g3d-bq-body");
    isolate(bouquetDrawerEl);
    addTrackedListener(moduleListeners, bouquetDrawerEl, "click", function (e) {
      if (disposed || !e) return;
      if (e.target === bouquetDrawerEl || (e.target && typeof e.target.closest === "function" && e.target.closest(".g3d-bq-x"))) {
        closeBouquetDrawer();
      }
    }, false, false);
    document.body.appendChild(bouquetDrawerEl);

    // Return to Garden floating button (shown on other scenes after exploring)
    returnBtnEl = document.createElement("button");
    returnBtnEl.type = "button";
    returnBtnEl.className = "g3d-return-pill";
    returnBtnEl.innerHTML = "<span>←</span><span>বাগানে ফিরুন · Return to Garden</span>";
    isolate(returnBtnEl);
    addTrackedListener(moduleListeners, returnBtnEl, "click", function (e) {
      e.stopPropagation();
      if (disposed || !g3d || typeof g3d.goScene !== "function") return;
      if (returnExploreTimer) {
        clearTimeout(returnExploreTimer);
        returnExploreTimer = 0;
      }
      if (g3d.goScene(2) === false) return;
      returnExploreTimer = setTimeout(function () {
        returnExploreTimer = 0;
        if (!disposed && g3d && isScene2Active() && typeof g3d.setExploring === "function") {
          g3d.setExploring(true);
        }
      }, 180);
    }, false, false);
    document.body.appendChild(returnBtnEl);

    // Close modals cleanly on Escape without leaving explore mode
    addTrackedListener(moduleListeners, window, "keydown", onWindowKeydown, true, true);
  }

  function openNoteModal(item) {
    if (disposed || !noteModalEl || !item) return;
    activeTarget = null;
    if (g3d && g3d.setInteractPrompt) g3d.setInteractPrompt({ visible: false });
    noteTitleEl.textContent = item.title;
    noteTitleBnEl.textContent = item.titleBn;
    noteEnEl.textContent = item.en;
    noteBnEl.textContent = item.bn;
    noteCounterEl.textContent = "Notes found: " + progress.notes.length + " / " + TOTAL_NOTES;
    noteModalEl.classList.add("is-open");
  }

  function closeNoteModal() {
    if (noteModalEl) noteModalEl.classList.remove("is-open");
  }

  function hexCss(num) {
    return "#" + ("000000" + num.toString(16)).slice(-6);
  }

  function openBouquetDrawer() {
    if (disposed || !bouquetDrawerEl || !bouquetBodyEl) return;
    activeTarget = null;
    if (g3d && g3d.setInteractPrompt) g3d.setInteractPrompt({ visible: false });
    var html = "";
    html += '<p style="margin:0 0 6px;font-size:13px;color:#f2d5ba;font-family:\'Hind Siliguri\',sans-serif;">' +
            'ফুল সংগ্রহ: <b>' + progress.flowers.length + '/' + TOTAL_FLOWERS + '</b> · ' +
            'চিঠি: <b>' + progress.notes.length + '/' + TOTAL_NOTES + '</b>' +
            (progress.wishes ? ' · ইচ্ছে: <b>' + progress.wishes + '</b>' : '') +
            '</p>';

    if (!progress.flowers.length) {
      html += '<p class="g3d-bq-empty">বাগানের ৬টি ফুলের বাগান থেকে উজ্জ্বল ফুলগুলোর কাছে গিয়ে সংগ্রহ করো — হাতে ছোট্ট তোড়া তৈরি হবে।</p>';
    } else {
      html += '<div class="g3d-bq-grid">';
      progress.flowers.forEach(function (id) {
        var found = getCatalogFlower(id);
        if (!found) return;
        html += '<span class="g3d-bq-pill"><span class="g3d-bq-dot" style="background:' + hexCss(found.color) + '"></span>' + found.labelBn + '</span>';
      });
      html += '</div>';
    }

    html += '<div class="g3d-bq-actions">';
    html += '<button type="button" class="g3d-bq-primary" data-bq-go="3">Full Bouquet দেখো (Scene 03)</button>';
    if (progress.flowers.length || progress.notes.length) {
      html += '<button type="button" class="g3d-bq-secondary" data-bq-reset="1">Reset</button>';
    }
    html += '</div>';

    clearTrackedListeners(drawerActionListeners);
    bouquetBodyEl.innerHTML = html;
    var goBtn = bouquetBodyEl.querySelector("[data-bq-go]");
    if (goBtn) {
      addTrackedListener(drawerActionListeners, goBtn, "click", function () {
        if (disposed) return;
        closeBouquetDrawer();
        if (g3d) g3d.goScene(3);
      }, false, false);
    }
    var rstBtn = bouquetBodyEl.querySelector("[data-bq-reset]");
    if (rstBtn) {
      addTrackedListener(drawerActionListeners, rstBtn, "click", function () {
        if (disposed) return;
        resetProgress();
        openBouquetDrawer();
      }, false, false);
    }
    bouquetDrawerEl.classList.add("is-open");
  }

  function closeBouquetDrawer() {
    if (bouquetDrawerEl) bouquetDrawerEl.classList.remove("is-open");
  }

  function resetProgress() {
    if (disposed) return;
    clearPickupQueue(true);
    disposeFlyingPickups();
    activeTarget = null;
    progress = { flowers: [], notes: [], wishes: 0 };
    wishIndex = 0;
    saveProgress();
    flowerEntries.forEach(function (e) {
      e.collected = false;
      e.group.visible = true;
      e.group.scale.setScalar(1);
    });
    noteEntries.forEach(function (e) {
      e.opened = false;
      e.halo.material.opacity = 0.65;
      e.ring.material.opacity = 0.48;
      e.seal.material.emissiveIntensity = 0.55;
    });
    if (window.Character3D && window.Character3D.setHeldFlowers) {
      window.Character3D.setHeldFlowers([]);
    }
    if (g3d) {
      g3d.setStats({ flowers: 0, totalFlowers: TOTAL_FLOWERS, notes: 0, totalNotes: TOTAL_NOTES });
      g3d.showToast("বাগান আবার নতুন করে সাজানো হলো", 2000);
    }
  }

  /* ------------------------------------------------------------------------
     Build 3D Collectible Flowers & Hidden Note Pedestals
     ------------------------------------------------------------------------ */
  function getBouquetBuilderApi() {
    var api = window.Bouquet3D;
    if (api && typeof api.buildFlowerHead === "function") return api;
    return null;
  }

  function disposePickupAssetCache() {
    if (!pickupAssetCache) {
      pickupAssetCacheOwner = null;
      return;
    }
    var oldCache = pickupAssetCache;
    var oldOwner = pickupAssetCacheOwner;
    pickupAssetCache = null;
    pickupAssetCacheOwner = null;
    if (oldOwner && typeof oldOwner.disposeFlowerAssetCache === "function") {
      try { oldOwner.disposeFlowerAssetCache(oldCache); return; } catch (_) {}
    }
    var bApi = getBouquetBuilderApi();
    if (bApi && typeof bApi.disposeFlowerAssetCache === "function") {
      try { bApi.disposeFlowerAssetCache(oldCache); return; } catch (_) {}
    }
    if (typeof oldCache.dispose === "function") {
      try { oldCache.dispose(); } catch (_) {}
    }
  }

  function ensurePickupAssetCache() {
    var bApi = getBouquetBuilderApi();
    if (!bApi || typeof bApi.createFlowerAssetCache !== "function") return null;
    if (pickupAssetCache && !pickupAssetCache._disposed && pickupAssetCacheOwner === bApi) {
      return pickupAssetCache;
    }
    if (pickupAssetCache && flyingPickups.length > 0) {
      return null; // avoid pulling shared cache out from under active flyers
    }
    disposePickupAssetCache();
    try {
      var created = bApi.createFlowerAssetCache();
      if (created) {
        pickupAssetCache = created;
        pickupAssetCacheOwner = bApi;
        return created;
      }
    } catch (_) {}
    return null;
  }

  function disposeFlyingPickupEntry(fp) {
    if (!fp) return;
    if (scene && fp.mesh) {
      try { scene.remove(fp.mesh); } catch (_) {}
    }
    if (fp.ownCache) {
      var bApi = fp.cacheOwner || getBouquetBuilderApi();
      if (bApi && typeof bApi.disposeFlowerAssetCache === "function") {
        try { bApi.disposeFlowerAssetCache(fp.ownCache); } catch (_) {}
      } else if (typeof fp.ownCache.dispose === "function") {
        try { fp.ownCache.dispose(); } catch (_) {}
      }
      fp.ownCache = null;
      return;
    }
    if (fp.usesSharedCache || fp.sharedClone) {
      return;
    }
    if (fp.geo && typeof fp.geo.dispose === "function") {
      try { fp.geo.dispose(); } catch (_) {}
    } else if (fp.mesh && fp.mesh.geometry && typeof fp.mesh.geometry.dispose === "function") {
      try { fp.mesh.geometry.dispose(); } catch (_) {}
    }
    if (fp.mat && typeof fp.mat.dispose === "function") {
      try { fp.mat.dispose(); } catch (_) {}
    } else if (fp.mesh && fp.mesh.material && typeof fp.mesh.material.dispose === "function") {
      try { fp.mesh.material.dispose(); } catch (_) {}
    }
  }

  function disposeFlyingPickups() {
    while (flyingPickups.length > 0) {
      disposeFlyingPickupEntry(flyingPickups.pop());
    }
  }

  function disposeCollectibles() {
    disposeFlyingPickups();
    disposePickupAssetCache();

    var seenRes = [];
    for (var gi = 0; gi < ownedGroups.length; gi++) {
      var grp = ownedGroups[gi];
      if (!grp) continue;
      if (scene) {
        try { scene.remove(grp); } catch (_) {}
      }
      if (typeof grp.traverse === "function") {
        grp.traverse(function (obj) {
          if (obj.geometry) disposeUnique(obj.geometry, seenRes);
          if (obj.material) {
            var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (var mi = 0; mi < mats.length; mi++) {
              var m = mats[mi];
              if (m && m.map && ownedTextures.indexOf(m.map) !== -1) {
                disposeUnique(m.map, seenRes);
              }
              disposeUnique(m, seenRes);
            }
          }
        });
      }
    }
    ownedGroups.length = 0;

    for (var gIdx = 0; gIdx < ownedGeos.length; gIdx++) {
      disposeUnique(ownedGeos[gIdx], seenRes);
    }
    ownedGeos.length = 0;

    for (var mIdx = 0; mIdx < ownedMats.length; mIdx++) {
      disposeUnique(ownedMats[mIdx], seenRes);
    }
    ownedMats.length = 0;

    for (var tIdx = 0; tIdx < ownedTextures.length; tIdx++) {
      var tex = ownedTextures[tIdx];
      var texImg = tex && tex.image ? tex.image : null;
      disposeUnique(tex, seenRes);
      if (texImg && typeof texImg.width === "number" && typeof texImg.height === "number" && typeof texImg.getContext === "function") {
        try {
          texImg.width = 0;
          texImg.height = 0;
        } catch (_) {}
      }
    }
    ownedTextures.length = 0;

    flowerEntries.length = 0;
    noteEntries.length = 0;
    built = false;
  }

  function buildCollectibles() {
    if (disposed || built || !scene) return;
    built = true;

    try {
      var flowerHaloTex = trackTex(makeHaloTexture("rgba(255,228,198,0.62)"));
      var noteHaloTex = trackTex(makeHaloTexture("rgba(248,186,204,0.68)"));

      var stemGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.032, 1.0, 6));
      stemGeo.translate(0, 0.5, 0);
      var stemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f6840, roughness: 0.72 }));

      var ringGeo = trackGeo(new THREE.RingGeometry(0.32, 0.44, 24));
      ringGeo.rotateX(-Math.PI / 2);

      var sharedHitMat = trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false }));
      var sharedFlowerHitGeo = trackGeo(new THREE.SphereGeometry(0.68, 6, 6));
      var sharedNoteHitGeo = trackGeo(new THREE.SphereGeometry(0.75, 6, 6));

      var headGeos = {
        tulip: trackGeo(new THREE.SphereGeometry(0.18, 9, 8, 0, Math.PI * 2, 0.3, 1.9)),
        rose: trackGeo(new THREE.DodecahedronGeometry(0.2, 1)),
        sunflower: trackGeo(new THREE.CylinderGeometry(0.3, 0.24, 0.1, 12)),
        lily: trackGeo(new THREE.ConeGeometry(0.24, 0.36, 6, 1, true)),
        lavender: trackGeo(new THREE.ConeGeometry(0.11, 0.52, 6)),
        daisy: trackGeo(new THREE.CylinderGeometry(0.2, 0.16, 0.07, 10)),
        marigold: trackGeo(new THREE.DodecahedronGeometry(0.19, 1))
      };
      headGeos.lily.rotateX(Math.PI);
      headGeos.sunflower.rotateX(Math.PI * 0.35);

      var leafGeo = trackGeo(new THREE.SphereGeometry(0.1, 6, 5));
      leafGeo.scale(1.6, 0.3, 0.65);

      // Build hero flowers from FLOWER_ITEMS
      FLOWER_ITEMS.forEach(function (item, idx) {
        var groundY = sampleGroundY(item.x, item.z);
        var grp = trackGroup(new THREE.Group());
        grp.position.set(item.x, groundY, item.z);

        var stem = new THREE.Mesh(stemGeo, stemMat);
        stem.scale.y = item.h;
        grp.add(stem);

        var leafL = new THREE.Mesh(leafGeo, stemMat);
        leafL.position.set(-0.1, item.h * 0.42, 0);
        leafL.rotation.z = 0.55;
        var leafR = new THREE.Mesh(leafGeo, stemMat);
        leafR.position.set(0.1, item.h * 0.36, 0);
        leafR.rotation.z = -0.5;
        grp.add(leafL, leafR);

        var headMat = trackMat(new THREE.MeshStandardMaterial({
          color: item.color,
          roughness: 0.42,
          emissive: item.color,
          emissiveIntensity: 0.34,
          side: THREE.DoubleSide
        }));
        var head = new THREE.Mesh(headGeos[item.species] || headGeos.rose, headMat);
        head.position.y = item.h + (item.species === "lavender" ? 0.16 : 0.06);
        grp.add(head);

        if (item.species === "sunflower" || item.species === "daisy") {
          var coreGeo = trackGeo(new THREE.SphereGeometry(item.species === "sunflower" ? 0.14 : 0.08, 8, 6));
          var coreMat = trackMat(new THREE.MeshStandardMaterial({ color: item.species === "sunflower" ? 0x4b2a14 : 0xf2b728, roughness: 0.7 }));
          var core = new THREE.Mesh(coreGeo, coreMat);
          core.position.set(0, item.h + 0.08, item.species === "sunflower" ? 0.06 : 0.02);
          grp.add(core);
        }

        var haloMat = trackMat(new THREE.SpriteMaterial({
          map: flowerHaloTex || null,
          color: item.color,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }));
        var halo = new THREE.Sprite(haloMat);
        halo.scale.set(1.35, 1.35, 1);
        halo.position.y = item.h + 0.1;
        grp.add(halo);

        var ringMat = trackMat(new THREE.MeshBasicMaterial({
          color: item.color,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide,
          depthWrite: false
        }));
        var ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 0.03;
        grp.add(ring);

        // Invisible generous raycast sphere for effortless mobile tapping
        var hit = new THREE.Mesh(sharedFlowerHitGeo, sharedHitMat);
        hit.position.y = item.h;
        hit.userData = { interactType: "flower", id: item.id };
        grp.add(hit);

        var alreadyCollected = progress.flowers.indexOf(item.id) !== -1;
        grp.visible = !alreadyCollected;

        scene.add(grp);
        flowerEntries.push({
          item: item,
          baseY: groundY,
          group: grp,
          head: head,
          halo: halo,
          ring: ring,
          hit: hit,
          phase: idx * 0.73,
          collected: alreadyCollected
        });
      });

      // Build Hidden Bilingual Note Pedestals from NOTE_ITEMS
      var pedGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.92, 8));
      var pedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6dbd2, roughness: 0.65 }));
      var envGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.28, 0.036));
      var sealGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.044, 12));

      NOTE_ITEMS.forEach(function (item, idx) {
        var groundY = sampleGroundY(item.x, item.z);
        var grp = trackGroup(new THREE.Group());
        grp.position.set(item.x, groundY, item.z);

        var ped = new THREE.Mesh(pedGeo, pedMat);
        ped.position.y = 0.46;
        grp.add(ped);

        var cardGroup = new THREE.Group();
        cardGroup.position.y = 1.24;

        var envMat = trackMat(new THREE.MeshStandardMaterial({
          color: 0xfdf2e6,
          roughness: 0.45,
          emissive: 0x5c362c,
          emissiveIntensity: 0.34
        }));
        var env = new THREE.Mesh(envGeo, envMat);
        var sealMat = trackMat(new THREE.MeshStandardMaterial({
          color: 0xb93757,
          roughness: 0.35,
          emissive: 0x8d1f3a,
          emissiveIntensity: 0.55
        }));
        var seal = new THREE.Mesh(sealGeo, sealMat);
        seal.rotation.x = Math.PI / 2;
        seal.position.z = 0.015;
        cardGroup.add(env, seal);
        grp.add(cardGroup);

        var alreadyOpened = progress.notes.indexOf(item.id) !== -1;

        var haloMat = trackMat(new THREE.SpriteMaterial({
          map: noteHaloTex || null,
          color: 0xf8c8d6,
          transparent: true,
          opacity: alreadyOpened ? 0.25 : 0.68,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }));
        var halo = new THREE.Sprite(haloMat);
        halo.scale.set(1.5, 1.5, 1);
        halo.position.y = 1.24;
        grp.add(halo);

        var ringMat = trackMat(new THREE.MeshBasicMaterial({
          color: 0xf2d5ba,
          transparent: true,
          opacity: alreadyOpened ? 0.16 : 0.5,
          side: THREE.DoubleSide,
          depthWrite: false
        }));
        var ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 0.03;
        grp.add(ring);

        var hit = new THREE.Mesh(sharedNoteHitGeo, sharedHitMat);
        hit.position.y = 1.24;
        hit.userData = { interactType: "note", id: item.id };
        grp.add(hit);

        scene.add(grp);
        noteEntries.push({
          item: item,
          baseY: groundY,
          group: grp,
          cardGroup: cardGroup,
          seal: seal,
          halo: halo,
          ring: ring,
          hit: hit,
          phase: idx * 0.91,
          opened: alreadyOpened
        });
      });

      // Apply saved state to HUD & held mini bouquet
      clearPickupQueue(false);
      heldFlowerIds = progress.flowers.slice();
      syncSharedProgress();
      if (g3d && typeof g3d.setStats === "function") {
        g3d.setStats({
          flowers: progress.flowers.length,
          totalFlowers: TOTAL_FLOWERS,
          notes: progress.notes.length,
          totalNotes: TOTAL_NOTES
        });
      }
      syncHeldFlowers();
    } catch (err) {
      disposeCollectibles();
      throw err;
    }
  }

  /* ------------------------------------------------------------------------
     Interaction Actions
     ------------------------------------------------------------------------ */
  function collectFlower(entry) {
    if (disposed || !g3d || !scene || !entry || !entry.item) return false;
    var catalogItem = getCatalogFlower(entry.item.id);
    if (!catalogItem) return false;
    var flowerId = catalogItem.id;
    if (entry.collected || hasCollectedFlower(flowerId) || isFlowerQueued(flowerId)) {
      entry.collected = true;
      if (entry.group) entry.group.visible = false;
      if (activeTarget && activeTarget.type === "flower" && activeTarget.entry === entry) {
        activeTarget = null;
      }
      return false;
    }
    entry.collected = true;
    if (activeTarget && activeTarget.type === "flower" && activeTarget.entry === entry) {
      activeTarget = null;
    }

    progress.flowers.push(flowerId);
    saveProgress();

    var isAllDone = progress.flowers.length === TOTAL_FLOWERS;
    playChime(isAllDone ? "finale" : "pick");

    if (window.Character3D) {
      window.Character3D.triggerAction(isAllDone ? "joy" : "pick", isAllDone ? 1.15 : 0.9);
    }

    // Spawn species-accurate flying pickup animation targeting character's live animated hand
    var baseY = typeof entry.baseY === "number" ? entry.baseY : sampleGroundY(entry.item.x, entry.item.z);
    var startY = baseY + entry.item.h + 0.1;
    var targetHand = "right";
    if (window.Character3D) {
      if (!isAllDone && typeof window.Character3D.getActivePickHand === "function") {
        targetHand = window.Character3D.getActivePickHand();
      } else if (typeof window.Character3D.getFreeHand === "function") {
        targetHand = window.Character3D.getFreeHand();
      }
    }
    var pickupEntry = null;
    try {
      var bApi = getBouquetBuilderApi();
      var flyMesh = null;
      var usesSharedCache = false;
      var ownCache = null;
      var sharedClone = false;
      var baseScale = 1.05;
      var endScale = 0.36;

      if (bApi) {
        var sharedCache = ensurePickupAssetCache();
        flyMesh = bApi.buildFlowerHead(entry.item.species, entry.item.color, sharedCache);
        if (flyMesh) {
          if (flyMesh.userData && flyMesh.userData._bouquetAssetCache) {
            ownCache = flyMesh.userData._bouquetAssetCache;
            delete flyMesh.userData._bouquetAssetCache;
          } else if (sharedCache) {
            usesSharedCache = true;
          }
        }
      }

      if (!flyMesh && entry.head && typeof entry.head.clone === "function") {
        flyMesh = entry.head.clone(true);
        sharedClone = true;
        baseScale = 0.95;
        endScale = 0.34;
      }

      if (flyMesh) {
        flyMesh.position.set(entry.item.x, startY, entry.item.z);
        flyMesh.scale.setScalar(baseScale);
        scene.add(flyMesh);
        pickupEntry = {
          mesh: flyMesh,
          usesSharedCache: usesSharedCache,
          ownCache: ownCache,
          cacheOwner: bApi,
          sharedClone: sharedClone,
          geo: null,
          mat: null,
          targetHand: targetHand,
          baseScale: baseScale,
          endScale: endScale,
          t: 0,
          dur: 0.56,
          sx: entry.item.x,
          sy: startY,
          sz: entry.item.z
        };
        flyingPickups.push(pickupEntry);
      }
    } catch (_) {
      disposeFlyingPickupEntry(pickupEntry);
    }

    entry.group.visible = false;
    g3d.spawnPetalBurst(entry.item.x, baseY + entry.item.h, entry.item.z, 18);
    g3d.setStats({
      flowers: progress.flowers.length,
      totalFlowers: TOTAL_FLOWERS,
      notes: progress.notes.length,
      totalNotes: TOTAL_NOTES
    });

    enqueuePickup(catalogItem);

    if (isAllDone) {
      g3d.showToast("সব " + TOTAL_FLOWERS + "টি ফুল সংগ্রহ সম্পূর্ণ! ✨ Full Bouquet ready", 3200);
    } else {
      g3d.showToast(entry.item.labelBn + " সংগ্রহ করলে (" + progress.flowers.length + "/" + TOTAL_FLOWERS + ")", 2100);
    }
    return true;
  }

  function readNote(entry) {
    if (disposed || !g3d || !entry) return;
    var firstTime = !entry.opened;
    if (firstTime) {
      entry.opened = true;
      if (progress.notes.indexOf(entry.item.id) === -1) {
        progress.notes.push(entry.item.id);
        saveProgress();
      }
      entry.halo.material.opacity = 0.25;
      entry.ring.material.opacity = 0.16;
      entry.seal.material.emissiveIntensity = 0.15;
      g3d.setStats({
        flowers: progress.flowers.length,
        totalFlowers: TOTAL_FLOWERS,
        notes: progress.notes.length,
        totalNotes: TOTAL_NOTES
      });
    }
    playChime("note");
    if (window.Character3D) window.Character3D.triggerAction("interact", 0.78);
    openNoteModal(entry.item);
  }

  function dropPondWish() {
    if (disposed || !g3d) return;
    var p = g3d.getPlayerState();
    var layout = g3d.getLayout ? g3d.getLayout() : null;
    var pond = (layout && layout.pond) ? layout.pond : { x: 0, z: 0 };
    var dx = p.x - pond.x;
    var dz = p.z - pond.z;
    var dLen = Math.hypot(dx, dz) || 1;
    var wx = pond.x + (dx / dLen) * 7.15;
    var wz = pond.z + (dz / dLen) * 7.15;

    progress.wishes += 1;
    saveProgress();
    playChime("wish");

    if (window.Character3D) window.Character3D.triggerAction("interact", 0.75);
    g3d.spawnWishLantern(wx, wz);
    g3d.spawnRipple(wx, wz, 1.3);
    g3d.showToast(WISH_LINES[wishIndex % WISH_LINES.length], 2900);
    wishIndex++;
  }

  function openGazeboLetter() {
    if (disposed || !g3d || finalePending) return;
    var layout = g3d.getLayout ? g3d.getLayout() : null;
    if (!layout || !layout.gazebo) return;
    finalePending = true;
    playChime("finale");

    var g = layout.gazebo;
    if (window.Character3D) window.Character3D.triggerAction("joy", 1.1);
    g3d.spawnPetalBurst(g.x, g.floorY + 1.5, g.z, 28);
    g3d.showToast("গ্যাজেবোর শেষ চিঠি খোলা হচ্ছে…", 2000);

    if (finaleTimer) {
      clearTimeout(finaleTimer);
      finaleTimer = 0;
    }
    finaleTimer = setTimeout(function () {
      finaleTimer = 0;
      finalePending = false;
      if (disposed || !g3d) return;
      hadEnteredGarden = true;
      g3d.goScene(4);
    }, 780);
  }

  /* ------------------------------------------------------------------------
     Proximity Evaluation & Per-Frame Update
     ------------------------------------------------------------------------ */
  function update(dt, player, elapsed) {
    if (disposed || !built || !player || !g3d) return;

    // Gentle breathing/floating animation on all uncollected items (visible during intro too!)
    for (var i = 0; i < flowerEntries.length; i++) {
      var fe = flowerEntries[i];
      if (fe.collected) continue;
      var s = 1.0 + Math.sin(elapsed * 2.4 + fe.phase) * 0.08;
      fe.halo.scale.set(1.32 * s, 1.32 * s, 1);
      fe.ring.scale.setScalar(0.95 + Math.sin(elapsed * 2.0 + fe.phase) * 0.14);
      fe.head.rotation.y += dt * 0.65;
    }

    for (var j = 0; j < noteEntries.length; j++) {
      var ne = noteEntries[j];
      ne.cardGroup.position.y = 1.24 + Math.sin(elapsed * 1.9 + ne.phase) * 0.065;
      ne.cardGroup.rotation.y = Math.sin(elapsed * 0.72 + ne.phase) * 0.35;
      ne.halo.position.y = ne.cardGroup.position.y;
      if (!ne.opened) {
        var ns = 1.0 + Math.sin(elapsed * 2.8 + ne.phase) * 0.1;
        ne.halo.scale.set(1.48 * ns, 1.48 * ns, 1);
        ne.ring.scale.setScalar(0.94 + Math.sin(elapsed * 2.2 + ne.phase) * 0.12);
      }
    }

    // Update flying species flowers converging toward character's live animated hand
    var charApi = window.Character3D;
    for (var f = flyingPickups.length - 1; f >= 0; f--) {
      var fp = flyingPickups[f];
      fp.t += dt / fp.dur;
      var u = Math.min(1, fp.t);
      var ease = 1 - Math.pow(1 - u, 3);
      var tx = player.x;
      var ty = player.y + 1.15;
      var tz = player.z;
      if (charApi && typeof charApi.getHandWorldPosition === "function") {
        var handPos = charApi.getHandWorldPosition(fp.targetHand || "free", tmpHandTarget);
        if (handPos && isFinite(handPos.x) && isFinite(handPos.y) && isFinite(handPos.z)) {
          tx = handPos.x;
          ty = handPos.y;
          tz = handPos.z;
        }
      }
      fp.mesh.position.x = fp.sx + (tx - fp.sx) * ease;
      fp.mesh.position.z = fp.sz + (tz - fp.sz) * ease;
      fp.mesh.position.y = fp.sy + (ty - fp.sy) * ease + Math.sin(u * Math.PI) * 0.72;
      var scFrom = typeof fp.baseScale === "number" ? fp.baseScale : 1.0;
      var scTo = typeof fp.endScale === "number" ? fp.endScale : 0.36;
      fp.mesh.scale.setScalar(Math.max(0.1, scFrom + (scTo - scFrom) * ease));
      fp.mesh.rotation.y += dt * 4.2;
      fp.mesh.rotation.x = Math.sin(u * Math.PI) * 0.35;
      if (u >= 1) {
        disposeFlyingPickupEntry(fp);
        flyingPickups.splice(f, 1);
      }
    }

    if (!g3d.isExploring()) {
      activeTarget = null;
      return;
    }

    hadEnteredGarden = true;

    // Gentle butterfly scatter as player walks past them
    scatterCooldown = Math.max(0, scatterCooldown - dt);
    if (player.isMoving && scatterCooldown <= 0) {
      var butterflies = g3d.getButterflies();
      for (var b = 0; b < butterflies.length; b++) {
        if (Math.hypot(butterflies[b].x - player.x, butterflies[b].z - player.z) < 2.6) {
          g3d.scatterButterflies(player.x, player.z);
          scatterCooldown = 1.8;
          break;
        }
      }
    }

    // Clear target & hide prompt while any modal, drawer, or 3D bouquet overlay is open
    if (isAnyOverlayOpen()) {
      activeTarget = null;
      g3d.setInteractPrompt({ visible: false });
      return;
    }

    // Find closest contextual interaction
    var best = null;
    var bestDist = 2.75;

    for (var fi = 0; fi < flowerEntries.length; fi++) {
      var fEntry = flowerEntries[fi];
      if (fEntry.collected || hasCollectedFlower(fEntry.item.id)) continue;
      var fd = Math.hypot(fEntry.item.x - player.x, fEntry.item.z - player.z);
      if (fd < bestDist) {
        bestDist = fd;
        best = { type: "flower", entry: fEntry, dist: fd };
      }
    }

    for (var ni = 0; ni < noteEntries.length; ni++) {
      var nEntry = noteEntries[ni];
      var nd = Math.hypot(nEntry.item.x - player.x, nEntry.item.z - player.z);
      if (nd < bestDist) {
        bestDist = nd;
        best = { type: "note", entry: nEntry, dist: nd };
      }
    }

    if (!best) {
      var gz = g3d.getLayout().gazebo;
      var gDist = Math.hypot(gz.x - player.x, gz.z - player.z);
      if (gDist < 3.6) {
        best = { type: "gazebo-letter", dist: gDist };
      } else {
        var pond = g3d.getLayout().pond;
        var pDist = Math.hypot(pond.x - player.x, pond.z - player.z);
        if (pDist >= 9.0 && pDist <= 13.6) {
          best = { type: "wish-pond", dist: pDist };
        }
      }
    }

    activeTarget = best;
    var keyHint = isTouchLike() ? "Tap" : "E";

    if (!best) {
      g3d.setInteractPrompt({ visible: false });
    } else if (best.type === "flower") {
      g3d.setInteractPrompt({
        visible: true,
        icon: "flower",
        label: "Pick " + best.entry.item.labelBn,
        key: keyHint
      });
    } else if (best.type === "note") {
      g3d.setInteractPrompt({
        visible: true,
        icon: "letter",
        variant: "note",
        label: best.entry.opened ? "Re-read Note" : "Read Hidden Note",
        key: keyHint
      });
    } else if (best.type === "gazebo-letter") {
      g3d.setInteractPrompt({
        visible: true,
        icon: "letter",
        variant: "note",
        label: "Open Final Letter",
        key: keyHint
      });
    } else if (best.type === "wish-pond") {
      g3d.setInteractPrompt({
        visible: true,
        icon: "water",
        label: "Drop a Wish",
        key: keyHint
      });
    }
  }

  function onInteract() {
    if (disposed || isAnyOverlayOpen() || !activeTarget) return;
    if (activeTarget.type === "flower") collectFlower(activeTarget.entry);
    else if (activeTarget.type === "note") readNote(activeTarget.entry);
    else if (activeTarget.type === "gazebo-letter") openGazeboLetter();
    else if (activeTarget.type === "wish-pond") dropPondWish();
  }

  function onTapWorld(raycaster) {
    if (disposed || !built || !raycaster || !g3d || isAnyOverlayOpen()) return false;

    // 1. Check flower hit spheres
    var flowerHits = flowerEntries.filter(function (e) { return !e.collected && !hasCollectedFlower(e.item.id); }).map(function (e) { return e.hit; });
    var fh = raycaster.intersectObjects(flowerHits, false);
    if (fh.length) {
      var fid = fh[0].object.userData.id;
      for (var i = 0; i < flowerEntries.length; i++) {
        if (flowerEntries[i].item.id === fid) {
          var p = g3d.getPlayerState();
          if (Math.hypot(flowerEntries[i].item.x - p.x, flowerEntries[i].item.z - p.z) < 9.0) {
            collectFlower(flowerEntries[i]);
          } else {
            g3d.showToast("আরেকটু কাছে গিয়ে ফুলটি তোলো", 1700);
          }
          return true;
        }
      }
    }

    // 2. Check note hit spheres
    var noteHits = noteEntries.map(function (e) { return e.hit; });
    var nh = raycaster.intersectObjects(noteHits, false);
    if (nh.length) {
      var nid = nh[0].object.userData.id;
      for (var j = 0; j < noteEntries.length; j++) {
        if (noteEntries[j].item.id === nid) {
          var p2 = g3d.getPlayerState();
          if (Math.hypot(noteEntries[j].item.x - p2.x, noteEntries[j].item.z - p2.z) < 9.5) {
            readNote(noteEntries[j]);
          } else {
            g3d.showToast("চিঠিটির কাছে গিয়ে খোলো", 1700);
          }
          return true;
        }
      }
    }

    // 3. Check gazebo floating envelope
    var gz = g3d.getLayout().gazebo;
    var envPoint = new THREE.Vector3(gz.x, gz.floorY + 1.48, gz.z);
    if (raycaster.ray.distanceSqToPoint(envPoint) < 0.85 * 0.85) {
      var p3 = g3d.getPlayerState();
      if (Math.hypot(gz.x - p3.x, gz.z - p3.z) < 8.5) {
        openGazeboLetter();
        return true;
      }
    }

    return false;
  }

  function onSceneChange(isGardenActive) {
    if (disposed) return;
    if (!isGardenActive) activeTarget = null;
    if (!returnBtnEl) return;
    if (isGardenActive) {
      returnBtnEl.classList.remove("is-visible");
    } else if (hadEnteredGarden) {
      returnBtnEl.classList.add("is-visible");
    }
  }

  function isScene2ExitEvent(e) {
    var d = e && e.detail ? e.detail : null;
    if (!d) return false;
    var scene2El = document.getElementById("scene-2");
    var isFromScene2 = Number(d.scene) === 2 || Number(d.from) === 2 || (scene2El && d.element === scene2El);
    if (!isFromScene2) return false;
    var hasTarget = d.nextScene !== undefined || d.to !== undefined;
    var toScene = d.nextScene !== undefined ? Number(d.nextScene) : Number(d.to);
    if (hasTarget && toScene === 2 && !d.isReplay) return false;
    return true;
  }

  function cleanupTransientSceneState() {
    closeNoteModal();
    closeBouquetDrawer();
    activeTarget = null;
    if (g3d && typeof g3d.setInteractPrompt === "function") {
      g3d.setInteractPrompt({ visible: false });
    }
    if (finaleTimer) {
      clearTimeout(finaleTimer);
      finaleTimer = 0;
    }
    finalePending = false;
    if (returnExploreTimer) {
      clearTimeout(returnExploreTimer);
      returnExploreTimer = 0;
    }
    disposeFlyingPickups();
    flushAllPendingPickups();
  }

  function onSceneExit(e) {
    if (disposed) return;
    cleanupTransientSceneState();
    if (isScene2ExitEvent(e) && returnBtnEl && hadEnteredGarden) {
      returnBtnEl.classList.add("is-visible");
    }
  }

  function onSceneReplay() {
    if (disposed) return;
    cleanupTransientSceneState();
  }

  /* ------------------------------------------------------------------------
     Attach to Garden3D
     ------------------------------------------------------------------------ */
  function onPageHide(e) {
    if (e && e.persisted) return;
    dispose();
  }

  function detachFromGarden() {
    if (g3d) {
      if (typeof g3d.setOnBouquetClick === "function") {
        try { g3d.setOnBouquetClick(null); } catch (_) {}
      }
      if (typeof g3d.setOnInteractClick === "function") {
        try { g3d.setOnInteractClick(null); } catch (_) {}
      }
      if (registeredHandler && typeof g3d.setInteractionHandler === "function") {
        try { g3d.setInteractionHandler(null); } catch (_) {}
      }
    }
    registeredHandler = null;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    attached = false;
    activeTarget = null;
    finalePending = false;

    clearAllTimers();
    clearPickupQueue(true);
    closeAudioContext();
    clearTrackedListeners(drawerActionListeners);
    clearTrackedListeners(moduleListeners);
    gardenReadyHandler = null;

    detachFromGarden();
    disposeCollectibles();

    if (noteModalEl && noteModalEl.parentNode) {
      try { noteModalEl.parentNode.removeChild(noteModalEl); } catch (_) {}
    }
    if (bouquetDrawerEl && bouquetDrawerEl.parentNode) {
      try { bouquetDrawerEl.parentNode.removeChild(bouquetDrawerEl); } catch (_) {}
    }
    if (returnBtnEl && returnBtnEl.parentNode) {
      try { returnBtnEl.parentNode.removeChild(returnBtnEl); } catch (_) {}
    }
    if (styleEl && styleEl.parentNode) {
      try { styleEl.parentNode.removeChild(styleEl); } catch (_) {}
    }

    styleEl = null;
    noteModalEl = noteTitleEl = noteTitleBnEl = noteEnEl = noteBnEl = noteCounterEl = null;
    bouquetDrawerEl = bouquetBodyEl = null;
    returnBtnEl = null;
    g3d = null;
    scene = null;
  }

  function attach(api) {
    if (disposed || attached || g3d || !api || typeof api.getScene !== "function") return false;
    var targetScene = api.getScene();
    if (!targetScene) return false;
    g3d = api;
    scene = targetScene;

    try {
      injectStyles();
      buildModals();
      buildCollectibles();

      if (typeof api.setOnBouquetClick === "function") {
        api.setOnBouquetClick(openBouquetDrawer);
      }
      if (typeof api.setOnInteractClick === "function") {
        api.setOnInteractClick(onInteract);
      }

      var handler = {
        init: function () {},
        update: update,
        onInteract: onInteract,
        onTapWorld: onTapWorld,
        onSceneChange: onSceneChange
      };
      registeredHandler = handler;
      if (typeof api.setInteractionHandler === "function") {
        api.setInteractionHandler(handler);
      }
      addTrackedListener(moduleListeners, document, "scene:exit", onSceneExit, false, false);
      addTrackedListener(moduleListeners, document, "scene:replay", onSceneReplay, false, false);

      // Ensure Character3D gets held bouquet even if it attached slightly after us
      if (attachHeldTimer) {
        clearTimeout(attachHeldTimer);
        attachHeldTimer = 0;
      }
      attachHeldTimer = setTimeout(function () {
        attachHeldTimer = 0;
        if (!disposed) {
          syncHeldFlowers();
        }
      }, 300);

      attached = true;
      if (gardenReadyHandler) {
        removeTrackedListener(moduleListeners, document, "garden3d:ready", gardenReadyHandler);
        gardenReadyHandler = null;
      }

      window.Interactions3D = {
        getProgress: function () { return window.GardenProgress; },
        openBouquetDrawer: openBouquetDrawer,
        resetProgress: resetProgress,
        openNoteById: function (id) {
          if (disposed) return;
          for (var i = 0; i < noteEntries.length; i++) {
            if (noteEntries[i].item.id === id) { readNote(noteEntries[i]); break; }
          }
        },
        dispose: dispose
      };
      return true;
    } catch (err) {
      if (typeof console !== "undefined" && typeof console.warn === "function") {
        console.warn("[Interactions3D] Failed to initialize:", err);
      }
      dispose();
      return false;
    }
  }

  addTrackedListener(moduleListeners, document, "visibilitychange", onVisibilityChange, false, false);
  addTrackedListener(moduleListeners, window, "pagehide", onPageHide, false, false);

  if (window.Garden3D && window.Garden3D.isReady && window.Garden3D.isReady()) {
    attach(window.Garden3D);
  } else {
    gardenReadyHandler = function (e) {
      if (disposed) return;
      attach((e && e.detail) || window.Garden3D);
    };
    addTrackedListener(moduleListeners, document, "garden3d:ready", gardenReadyHandler, false, false);
  }
})();
/* ==========================================================================
   A GARDEN MADE OF YOU — V2 UPGRADE STEP 1 (v2.js)
   - Sky Mood Switcher: Midnight · Rainy Dusk · Golden Hour
   - Soft Filtered Rain Audio Engine (Web Audio API pink noise)
   - Mini Spinning Vinyl Player synced to song.mp3 (with seek bar)
   - Fairy-Dust Cursor/Touch Trail + Rain Canvas + Golden Bokeh
   - Natural Touch-Swipe Navigation + Chapter Peek Toast
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     EDIT YOUR SONG LABEL & DEFAULT MOOD HERE
     ------------------------------------------------------------------------ */
  const V2_CONFIG = {
    songTitle: "Our Song",
    songArtist: "For Fatema",
    defaultMood: "midnight", // "midnight" | "rain" | "golden"
    rainVolume: 0.2,
    enableTrail: true,
    enableSwipe: true,
    enableToasts: true
  };

  const MOOD_STORAGE_KEY = "garden_v2_mood_v1";
  const MOOD_LABELS = {
    midnight: "Midnight Garden",
    rain: "Rainy Dusk",
    golden: "Golden Hour"
  };

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const OVERLAY_MODAL_SELECTOR = ".bq3d-modal, .g3d-note-modal, .g3d-bq-drawer, .memory-modal";
  const ACTIVE_3D_MODAL_SELECTOR = ".bq3d-modal.is-open, .g3d-note-modal.is-open, .g3d-bq-drawer.is-open";
  const SWIPE_BLOCK_TARGET_SELECTOR =
    "input, textarea, select, button, .v2-player-card, .v2-mood-pill, .memory-modal, #letter-body-scroll, .letter-body-scroll, .volume-popover, .finale-wish-card, .envelope-wrap, #g3d-canvas, .g3d-ui, .g3d-loader, .g3d-note-modal, .g3d-bq-drawer, .g3d-return-pill, .bq3d-modal, .bq3d-stage, .bq3d-scene-trigger";

  function is3DOverlayActive() {
    const s2 = document.getElementById("scene-2");
    if (
      s2 &&
      s2.classList.contains("is-active") &&
      (s2.classList.contains("g3d-active") || s2.classList.contains("g3d-exploring"))
    ) {
      return true;
    }
    if (document.body && document.body.classList.contains("g3d-is-exploring")) {
      return true;
    }
    if (window.Garden3D && typeof window.Garden3D.isExploring === "function" && window.Garden3D.isExploring()) {
      return true;
    }
    if (window.Bouquet3D && typeof window.Bouquet3D.isOpen === "function" && window.Bouquet3D.isOpen()) {
      return true;
    }
    return !!document.querySelector(ACTIVE_3D_MODAL_SELECTOR);
  }

  function isSwipeOverlayBlocked() {
    if (document.hidden || is3DOverlayActive()) return true;
    if (document.body && document.body.classList.contains("v4-modal-open")) return true;
    if (document.querySelector(".memory-modal.is-open, .g3d-loader.is-visible")) return true;
    if (window.GardenApp && typeof window.GardenApp.isTransitioning === "function" && window.GardenApp.isTransitioning()) {
      return true;
    }
    return false;
  }

  function isBlockedSwipeTarget(target) {
    return !!(target && typeof target.closest === "function" && target.closest(SWIPE_BLOCK_TARGET_SELECTOR));
  }

  const overlayListeners = new Set();
  let overlayObserversStarted = false;

  function notifyOverlayListeners() {
    overlayListeners.forEach((fn) => fn());
  }

  function observe3DOverlayState(onChange) {
    if (typeof onChange === "function") overlayListeners.add(onChange);
    if (overlayObserversStarted) return;
    overlayObserversStarted = true;

    const s2 = document.getElementById("scene-2");
    if (s2) {
      const s2Obs = new MutationObserver(notifyOverlayListeners);
      s2Obs.observe(s2, { attributes: true, attributeFilter: ["class"] });
    }
    if (document.body) {
      const bodyClassObs = new MutationObserver(notifyOverlayListeners);
      bodyClassObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }
    const attachModalObs = (el) => {
      if (!el || el.dataset.v2OverlayObserved) return;
      el.dataset.v2OverlayObserved = "1";
      const modalObs = new MutationObserver(notifyOverlayListeners);
      modalObs.observe(el, { attributes: true, attributeFilter: ["class"] });
    };
    document.querySelectorAll(OVERLAY_MODAL_SELECTOR).forEach(attachModalObs);
    const bodyObs = new MutationObserver((mutations) => {
      let found = false;
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          const node = added[j];
          if (!node || node.nodeType !== 1) continue;
          if (node.matches && node.matches(OVERLAY_MODAL_SELECTOR)) {
            attachModalObs(node);
            found = true;
          }
          if (node.querySelectorAll) {
            const nested = node.querySelectorAll(OVERLAY_MODAL_SELECTOR);
            for (let k = 0; k < nested.length; k++) {
              attachModalObs(nested[k]);
              found = true;
            }
          }
        }
      }
      if (found) notifyOverlayListeners();
    });
    bodyObs.observe(document.body, { childList: true });
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let currentMood = V2_CONFIG.defaultMood;
  let toastTimer = null;
  let toastToken = 0;
  let resetSwipeTracking = () => {};

  /* ------------------------------------------------------------------------
     1. CHAPTER PEEK TOAST
     ------------------------------------------------------------------------ */
  let toastEl = null;

  function hideToast() {
    toastToken += 1;
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (toastEl) {
      toastEl.classList.remove("is-visible");
    }
  }

  function showToast(text, options) {
    if (!V2_CONFIG.enableToasts || !toastEl || !text) return;
    const expectedScene = options && options.scene !== undefined && options.scene !== null
      ? String(options.scene)
      : null;
    if (expectedScene) {
      const active = $(".scene.is-active");
      const activeNum = active && active.dataset ? String(active.dataset.scene) : "";
      if (!activeNum || activeNum !== expectedScene) return;
    }
    toastToken += 1;
    const myToken = toastToken;
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastEl.textContent = text;
    toastEl.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      if (myToken !== toastToken) return;
      toastTimer = null;
      if (toastEl) toastEl.classList.remove("is-visible");
    }, 1750);
  }

  /* ------------------------------------------------------------------------
     2. GENTLE RAIN AUDIO ENGINE (Web Audio API — Zero Extra Audio Files)
     ------------------------------------------------------------------------ */
  const RainAudio = (() => {
    const UNLOCK_EVENTS = ["pointerup", "touchend", "click", "keydown"];
    let ctx = null;
    let source = null;
    let highpass = null;
    let lowpass = null;
    let gainNode = null;
    let isMuted = false;
    let isActive = false;
    let disposed = false;
    let initialized = false;
    let unlockBound = false;
    let syncGen = 0;
    let suspendTimer = null;

    function getTargetGain() {
      const ae = window.AudioEngine;
      if (ae) {
        if (typeof ae.isMuted === "function" && ae.isMuted()) return 0;
        if (typeof ae.getEffectiveVolume === "function") {
          const eff = ae.getEffectiveVolume();
          if (!Number.isFinite(eff) || eff <= 0) return 0;
          return Math.min(0.35, V2_CONFIG.rainVolume * (eff / 0.38));
        }
      }
      return V2_CONFIG.rainVolume;
    }

    function clearSuspendTimer() {
      if (suspendTimer !== null) {
        window.clearTimeout(suspendTimer);
        suspendTimer = null;
      }
    }

    function scheduleSuspend() {
      clearSuspendTimer();
      if (!ctx || ctx.state !== "running" || typeof ctx.suspend !== "function") return;
      suspendTimer = window.setTimeout(() => {
        suspendTimer = null;
        if (disposed || !ctx || ctx.state !== "running") return;
        if (!isActive || isMuted || document.hidden || getTargetGain() <= 0) {
          try {
            const sp = ctx.suspend();
            if (sp && typeof sp.catch === "function") sp.catch(() => {});
          } catch (_) {}
        }
      }, 750);
    }

    function onUnlockGesture(e) {
      if (disposed || !isActive || isMuted) {
        unbindUnlock();
        return;
      }
      if (e && e.target && typeof e.target.closest === "function" && e.target.closest("#v2-rain-btn, .v2-mood-btn")) {
        return;
      }
      if (document.hidden) return;
      sync(true);
    }

    function bindUnlock() {
      if (unlockBound || disposed) return;
      unlockBound = true;
      UNLOCK_EVENTS.forEach((ev) => {
        document.addEventListener(ev, onUnlockGesture, true);
      });
    }

    function unbindUnlock() {
      if (!unlockBound) return;
      unlockBound = false;
      UNLOCK_EVENTS.forEach((ev) => {
        document.removeEventListener(ev, onUnlockGesture, true);
      });
    }

    function teardownGraph() {
      if (source) {
        try { source.stop(); } catch (_) {}
        try { source.disconnect(); } catch (_) {}
        source = null;
      }
      if (highpass) {
        try { highpass.disconnect(); } catch (_) {}
        highpass = null;
      }
      if (lowpass) {
        try { lowpass.disconnect(); } catch (_) {}
        lowpass = null;
      }
      if (gainNode) {
        try { gainNode.disconnect(); } catch (_) {}
        gainNode = null;
      }
      if (ctx) {
        const oldCtx = ctx;
        ctx = null;
        try {
          if (oldCtx.state !== "closed" && typeof oldCtx.close === "function") {
            const cp = oldCtx.close();
            if (cp && typeof cp.catch === "function") cp.catch(() => {});
          }
        } catch (_) {}
      }
    }

    function ensureGraph() {
      if (disposed) return false;
      if (ctx && ctx.state === "closed") {
        teardownGraph();
      }
      if (ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        ctx = new AC();

        // 3-second soft pink-noise loop
        const length = ctx.sampleRate * 3;
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
          b6 = white * 0.115926;
        }

        source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        lowpass = ctx.createBiquadFilter();
        lowpass.type = "lowpass";
        lowpass.frequency.value = 1150;
        lowpass.Q.value = 0.55;

        highpass = ctx.createBiquadFilter();
        highpass.type = "highpass";
        highpass.frequency.value = 190;

        gainNode = ctx.createGain();
        gainNode.gain.value = 0;

        source.connect(highpass);
        highpass.connect(lowpass);
        lowpass.connect(gainNode);
        gainNode.connect(ctx.destination);
        source.start();
        return true;
      } catch (_) {
        teardownGraph();
        return false;
      }
    }

    function arm(shouldPlay) {
      if (disposed) return;
      isActive = Boolean(shouldPlay);
      if (isActive && !isMuted && getTargetGain() > 0) {
        if (!ctx || ctx.state !== "running") {
          bindUnlock();
        }
      } else {
        unbindUnlock();
        sync(false);
      }
    }

    async function sync(shouldPlay) {
      if (disposed) return;
      isActive = Boolean(shouldPlay);
      const myGen = ++syncGen;
      const targetGain = getTargetGain();

      if (!isActive || isMuted || document.hidden || targetGain <= 0) {
        if (!isActive || isMuted) {
          unbindUnlock();
        } else if (isActive && !isMuted && targetGain <= 0) {
          unbindUnlock();
        }
        if (ctx && gainNode) {
          gainNode.gain.setTargetAtTime(0, ctx.currentTime, document.hidden ? 0.02 : 0.25);
          if (document.hidden) {
            clearSuspendTimer();
            if (ctx.state === "running" && typeof ctx.suspend === "function") {
              try {
                const sp = ctx.suspend();
                if (sp && typeof sp.catch === "function") sp.catch(() => {});
              } catch (_) {}
            }
          } else {
            scheduleSuspend();
          }
        }
        return;
      }

      clearSuspendTimer();
      if (!ensureGraph()) return;

      if (ctx.state === "suspended") {
        try {
          await ctx.resume();
        } catch (_) {
          if (myGen === syncGen && isActive && !isMuted && !disposed) {
            bindUnlock();
          }
          return;
        }
      }

      // Guard against stale async resume after mood change, mute, or tab hide
      if (myGen !== syncGen || disposed || !isActive || isMuted || document.hidden) {
        if (ctx && gainNode && (!isActive || isMuted || document.hidden)) {
          gainNode.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
          scheduleSuspend();
        }
        return;
      }

      if (ctx.state !== "running") {
        bindUnlock();
        return;
      }

      unbindUnlock();
      const freshTarget = getTargetGain();
      gainNode.gain.setTargetAtTime(freshTarget, ctx.currentTime, 0.55);
      if (freshTarget <= 0) {
        scheduleSuspend();
      }
    }

    function toggleMute() {
      isMuted = !isMuted;
      sync(isActive);
      return isMuted;
    }

    function onVisibilityChange() {
      if (disposed) return;
      if (document.hidden) {
        syncGen += 1;
        clearSuspendTimer();
        if (ctx && gainNode) {
          gainNode.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
          if (ctx.state === "running" && typeof ctx.suspend === "function") {
            try {
              const sp = ctx.suspend();
              if (sp && typeof sp.catch === "function") sp.catch(() => {});
            } catch (_) {}
          }
        }
      } else if (isActive && !isMuted) {
        sync(true);
      }
    }

    function onAudioState() {
      if (disposed || !isActive || isMuted || document.hidden) return;
      const target = getTargetGain();
      if (target <= 0) {
        syncGen += 1;
        if (ctx && gainNode) {
          gainNode.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
          scheduleSuspend();
        }
      } else if (ctx && gainNode && ctx.state === "running") {
        clearSuspendTimer();
        gainNode.gain.setTargetAtTime(target, ctx.currentTime, 0.15);
      } else if (ctx && ctx.state === "suspended") {
        // Resume only if graph was already created (avoid premature pre-gesture creation)
        sync(true);
      } else {
        bindUnlock();
      }
    }

    function onPageHide(e) {
      if (disposed) return;
      if (e && e.persisted) {
        syncGen += 1;
        clearSuspendTimer();
        if (ctx && gainNode) {
          gainNode.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
          if (ctx.state === "running" && typeof ctx.suspend === "function") {
            try {
              const sp = ctx.suspend();
              if (sp && typeof sp.catch === "function") sp.catch(() => {});
            } catch (_) {}
          }
        }
        return;
      }
      disposed = true;
      syncGen += 1;
      clearSuspendTimer();
      unbindUnlock();
      teardownGraph();
    }

    function onPageShow(e) {
      if (e && e.persisted && !disposed && isActive && !isMuted && !document.hidden) {
        sync(true);
      }
    }

    function init() {
      if (initialized || disposed) return;
      initialized = true;
      document.addEventListener("visibilitychange", onVisibilityChange);
      document.addEventListener("garden:audio-state", onAudioState);
      window.addEventListener("pagehide", onPageHide);
      window.addEventListener("pageshow", onPageShow);
    }

    return {
      init,
      arm,
      sync,
      toggleMute,
      isMuted: () => isMuted
    };
  })();

  /* ------------------------------------------------------------------------
     3. FX CANVAS (Fairy-Dust Trail, Rain Streaks & Golden Hour Sun Motes)
     ------------------------------------------------------------------------ */
  const FxCanvas = (() => {
    let canvas = null;
    let ctx = null;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let trail = [];
    let drops = [];
    let ripples = [];
    let sunMotes = [];
    let rainAlpha = 0;
    let goldenAlpha = 0;
    let lastSpawn = 0;
    let rafId = 0;
    let lastTime = 0;

    const TRAIL_PALETTES = {
      midnight: ["#ffd8e7", "#f49abf", "#d9beff", "#fff6ee"],
      rain: ["#d6ecff", "#9fd0f7", "#c9c4ff", "#eef7ff"],
      golden: ["#fff2cc", "#ffd08d", "#f9a79d", "#ffe7be"]
    };

    function resize() {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1 : 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      const dropCount = Math.min(82, Math.max(42, Math.floor(w / 14)));
      drops = Array.from({ length: dropCount }, () => ({
        x: Math.random() * (w + 180) - 90,
        y: Math.random() * h,
        len: 14 + Math.random() * 20,
        speed: 420 + Math.random() * 280,
        alpha: 0.14 + Math.random() * 0.24
      }));

      sunMotes = Array.from({ length: 18 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 4 + Math.random() * 11,
        vy: 6 + Math.random() * 12,
        vx: -4 + Math.random() * 8,
        alpha: 0.06 + Math.random() * 0.11,
        phase: Math.random() * Math.PI * 2
      }));
    }

    function spawnTrail(x, y) {
      if (!V2_CONFIG.enableTrail || prefersReducedMotion || document.hidden || is3DOverlayActive()) return;
      const now = performance.now();
      if (now - lastSpawn < 24) return;
      lastSpawn = now;
      const pal = TRAIL_PALETTES[currentMood] || TRAIL_PALETTES.midnight;
      const count = 1 + (Math.random() < 0.45 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        trail.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 26,
          vy: -12 - Math.random() * 24,
          r: 1.4 + Math.random() * 2.2,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.45,
          star: Math.random() < 0.38,
          color: pal[Math.floor(Math.random() * pal.length)]
        });
      }
      if (trail.length > 90) trail.splice(0, trail.length - 90);
      startLoop();
    }

    function drawSpark(x, y, r, color, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 2.1);
      ctx.lineTo(x + r * 0.55, y - r * 0.55);
      ctx.lineTo(x + r * 2.1, y);
      ctx.lineTo(x + r * 0.55, y + r * 0.55);
      ctx.lineTo(x, y + r * 2.1);
      ctx.lineTo(x - r * 0.55, y + r * 0.55);
      ctx.lineTo(x - r * 2.1, y);
      ctx.lineTo(x - r * 0.55, y - r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function frame(now) {
      if (document.hidden || is3DOverlayActive()) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
      lastTime = now;
      ctx.clearRect(0, 0, w, h);

      const rainTarget = currentMood === "rain" ? 1 : 0;
      const goldTarget = currentMood === "golden" ? 1 : 0;
      rainAlpha += (rainTarget - rainAlpha) * Math.min(1, dt * 2.4);
      goldenAlpha += (goldTarget - goldenAlpha) * Math.min(1, dt * 2.0);
      if (rainTarget === 0 && rainAlpha <= 0.015) {
        rainAlpha = 0;
        ripples.length = 0;
      }
      if (goldTarget === 0 && goldenAlpha <= 0.015) {
        goldenAlpha = 0;
      }

      // Slanted ambient rain + subtle ground ripples
      if (rainAlpha > 0.015) {
        ctx.save();
        ctx.lineCap = "round";
        for (let i = 0; i < drops.length; i++) {
          const d = drops[i];
          d.y += d.speed * dt;
          d.x -= d.speed * 0.16 * dt;
          if (d.y > h - 18) {
            if (Math.random() < 0.25 && ripples.length < 22) {
              ripples.push({ x: d.x, y: h - 10 - Math.random() * 18, r: 2, life: 0 });
            }
            d.y = -20 - Math.random() * 120;
            d.x = Math.random() * (w + 180) - 40;
          }
          ctx.strokeStyle = `rgba(205, 232, 255, ${(d.alpha * rainAlpha).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + d.len * 0.16, d.y - d.len);
          ctx.stroke();
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.life += dt;
          if (rp.life >= 0.55) {
            ripples.splice(i, 1);
            continue;
          }
          const p = rp.life / 0.55;
          ctx.strokeStyle = `rgba(196, 228, 255, ${((1 - p) * 0.26 * rainAlpha).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r + p * 16, (rp.r + p * 16) * 0.28, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Golden Hour drifting sunlit bokeh
      if (goldenAlpha > 0.015) {
        const t = now * 0.001;
        for (let i = 0; i < sunMotes.length; i++) {
          const m = sunMotes[i];
          m.y -= m.vy * dt;
          m.x += (m.vx + Math.sin(t * 0.6 + m.phase) * 5) * dt;
          if (m.y < -30) {
            m.y = h + 30;
            m.x = Math.random() * w;
          }
          if (m.x < -30) m.x = w + 30;
          if (m.x > w + 30) m.x = -30;
          ctx.save();
          ctx.globalAlpha = m.alpha * goldenAlpha;
          ctx.fillStyle = "rgba(255, 220, 160, 0.9)";
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Fairy-dust cursor/touch trail
      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          trail.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 12 * dt;
        const prog = p.life / p.maxLife;
        const alpha = (1 - prog) * 0.86;
        if (p.star) {
          drawSpark(p.x, p.y, p.r * (1 - prog * 0.35), p.color, alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (1 - prog * 0.5), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (!document.hidden && !is3DOverlayActive() && hasActiveEffects()) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        rafId = 0;
      }
    }

    function hasActiveEffects() {
      return (
        currentMood === "rain" ||
        currentMood === "golden" ||
        rainAlpha > 0.015 ||
        goldenAlpha > 0.015 ||
        trail.length > 0 ||
        ripples.length > 0
      );
    }

    function startLoop() {
      if (!canvas || !ctx || prefersReducedMotion || document.hidden || is3DOverlayActive()) return;
      if (!hasActiveEffects() || rafId) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(frame);
    }

    function syncRunState() {
      if (!canvas || !ctx) return;
      const active3D = is3DOverlayActive();
      if (document.hidden || active3D) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (active3D) {
          trail.length = 0;
          ripples.length = 0;
          ctx.clearRect(0, 0, w, h);
          canvas.style.visibility = "hidden";
        }
      } else {
        canvas.style.visibility = "";
        if (hasActiveEffects()) {
          startLoop();
        }
      }
    }

    function init() {
      if (prefersReducedMotion) return;
      canvas = document.createElement("canvas");
      canvas.className = "v2-fx-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      resize();

      window.addEventListener("resize", resize, { passive: true });
      window.addEventListener("pointermove", (e) => spawnTrail(e.clientX, e.clientY), { passive: true });
      document.addEventListener("visibilitychange", syncRunState);
      observe3DOverlayState(syncRunState);

      syncRunState();
    }

    return { init, sync: syncRunState };
  })();

  /* ------------------------------------------------------------------------
     4. MOOD LAYER & SWITCHER UI
     ------------------------------------------------------------------------ */
  function buildMoodUI() {
    const layer = document.createElement("div");
    layer.className = "v2-mood-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = `
      <div class="v2-mood-wash v2-mood-wash--midnight"></div>
      <div class="v2-mood-wash v2-mood-wash--rain"></div>
      <div class="v2-mood-wash v2-mood-wash--golden"></div>
    `;
    document.body.insertBefore(layer, document.body.firstChild);

    const pill = document.createElement("div");
    pill.className = "v2-mood-pill";
    pill.setAttribute("role", "group");
    pill.setAttribute("aria-label", "Sky mood");
    pill.innerHTML = `
      <button type="button" class="v2-mood-btn" data-mood="midnight" title="Midnight" aria-label="Midnight mood" aria-pressed="false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a6.5 6.5 0 1 0 10.5 10.5z"/>
        </svg>
      </button>
      <button type="button" class="v2-mood-btn" data-mood="rain" title="Rainy Dusk" aria-label="Rainy dusk mood" aria-pressed="false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M7 15h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 6.8 6.5 3.5 3.5 0 0 0 7 15z"/>
          <path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>
        </svg>
      </button>
      <button type="button" class="v2-mood-btn" data-mood="golden" title="Golden Hour" aria-label="Golden hour mood" aria-pressed="false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4"/>
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>
        </svg>
      </button>
    `;
    document.body.appendChild(pill);

    pill.addEventListener("pointerdown", (e) => e.stopPropagation());
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      const btn = e.target.closest(".v2-mood-btn");
      if (!btn) return;
      applyMood(btn.dataset.mood, true);
    });
  }

  function applyMood(mood, fromUser) {
    const valid = MOOD_LABELS[mood] ? mood : "midnight";
    currentMood = valid;
    document.body.dataset.v2Mood = valid;

    $$(".v2-mood-btn").forEach((btn) => {
      const active = btn.dataset.mood === valid;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const rainBtn = $("#v2-rain-btn");
    if (rainBtn) rainBtn.hidden = valid !== "rain";
    FxCanvas.sync();

    try {
      window.localStorage.setItem(MOOD_STORAGE_KEY, valid);
    } catch (_) {}

    if (fromUser) {
      RainAudio.sync(valid === "rain");
      showToast(MOOD_LABELS[valid]);
    } else {
      RainAudio.arm(valid === "rain");
    }
  }

  /* ------------------------------------------------------------------------
     5. SPINNING VINYL MINI PLAYER (Synced to v1 AudioEngine & song.mp3)
     ------------------------------------------------------------------------ */
  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "--:--";
    const s = Math.floor(sec);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function buildVinylPlayer() {
    const RING_CIRC = 131.95; // 2 * pi * 21
    const dock = document.createElement("div");
    dock.className = "v2-vinyl-dock";
    dock.id = "v2-vinyl-dock";
    dock.innerHTML = `
      <div class="v2-player-card" id="v2-player-card" role="region" aria-label="Now playing">
        <div class="v2-card-top">
          <div class="v2-card-disc" aria-hidden="true">
            <div class="v2-disc"><span class="v2-disc-label"></span></div>
          </div>
          <div class="v2-card-meta">
            <div class="v2-card-title">${V2_CONFIG.songTitle}</div>
            <div class="v2-card-artist">${V2_CONFIG.songArtist}</div>
          </div>
          <div class="v2-eq" aria-hidden="true"><span></span><span></span><span></span></div>
        </div>
        <div class="v2-seek-wrap" id="v2-seek-wrap" hidden>
          <input type="range" class="v2-seek" id="v2-seek" min="0" max="1000" value="0" aria-label="Seek song" />
          <div class="v2-times">
            <span id="v2-time-cur">0:00</span>
            <span id="v2-time-dur">--:--</span>
          </div>
        </div>
        <div class="v2-card-actions">
          <button type="button" class="v2-play-btn" id="v2-play-btn">Play Song</button>
          <button type="button" class="v2-rain-btn" id="v2-rain-btn" hidden>Rain On</button>
        </div>
      </div>

      <button type="button" class="v2-vinyl-trigger" id="v2-vinyl-trigger" aria-label="Open music player" aria-expanded="false" aria-controls="v2-player-card">
        <svg class="v2-ring-svg" viewBox="0 0 46 46" aria-hidden="true">
          <circle class="v2-ring-track" cx="23" cy="23" r="21"></circle>
          <circle class="v2-ring-fill" id="v2-ring-fill" cx="23" cy="23" r="21"></circle>
        </svg>
        <div class="v2-disc" aria-hidden="true"><span class="v2-disc-label"></span></div>
      </button>
    `;
    document.body.appendChild(dock);

    const trigger = $("#v2-vinyl-trigger", dock);
    const playBtn = $("#v2-play-btn", dock);
    const rainBtn = $("#v2-rain-btn", dock);
    const ringFill = $("#v2-ring-fill", dock);
    const seekWrap = $("#v2-seek-wrap", dock);
    const seekInput = $("#v2-seek", dock);
    const timeCur = $("#v2-time-cur", dock);
    const timeDur = $("#v2-time-dur", dock);

    const audioControl = $("#audio-control");
    const audioToggle = $("#audio-toggle");
    let boundSong = null;
    let songHandlers = null;
    let isSeeking = false;

    function getAuthoritativePlaying() {
      const ae = window.AudioEngine;
      if (ae && typeof ae.isPlaying === "function") return Boolean(ae.isPlaying());
      return Boolean(audioControl && audioControl.classList.contains("is-playing"));
    }

    function isFallbackMode() {
      const ae = window.AudioEngine;
      if (!ae) return false;
      const usingFb = typeof ae.isUsingFallback === "function" && ae.isUsingFallback();
      const failed = typeof ae.isSongFailed === "function" && ae.isSongFailed();
      return Boolean(usingFb || failed);
    }

    function syncRainBtnUI() {
      const muted = RainAudio.isMuted();
      rainBtn.textContent = muted ? "Rain Off" : "Rain On";
      rainBtn.classList.toggle("is-muted", muted);
      rainBtn.setAttribute("aria-pressed", String(!muted));
      rainBtn.setAttribute("aria-label", muted ? "Unmute rain sound" : "Mute rain sound");
    }

    function resetSeekUI() {
      isSeeking = false;
      seekWrap.hidden = true;
      seekInput.value = "0";
      seekInput.style.setProperty("--v2-prog", "0%");
      if (document.activeElement === seekInput) seekInput.blur();
      ringFill.style.strokeDashoffset = String(RING_CIRC);
    }

    function setPlayingUI(playing) {
      const active = Boolean(playing);
      dock.classList.toggle("is-playing", active);
      playBtn.textContent = active ? "Pause" : "Play Song";
      playBtn.setAttribute("aria-pressed", String(active));
      playBtn.setAttribute("aria-label", active ? "Pause song" : "Play song");
      if (isFallbackMode()) {
        resetSeekUI();
      }
    }

    function syncProgress() {
      if (isFallbackMode()) {
        resetSeekUI();
        return;
      }
      const song = window.__gardenSong;
      if (!song || song.error || !Number.isFinite(song.duration) || song.duration <= 0) {
        resetSeekUI();
        return;
      }
      seekWrap.hidden = false;
      const ratio = Math.max(0, Math.min(1, song.currentTime / song.duration));
      if (!isSeeking) {
        seekInput.value = String(Math.round(ratio * 1000));
        seekInput.style.setProperty("--v2-prog", (ratio * 100).toFixed(2) + "%");
      }
      ringFill.style.strokeDashoffset = (RING_CIRC * (1 - ratio)).toFixed(2);
      timeCur.textContent = formatTime(song.currentTime);
      timeDur.textContent = formatTime(song.duration);
    }

    function unbindSong() {
      if (!boundSong || !songHandlers) return;
      isSeeking = false;
      boundSong.removeEventListener("loadedmetadata", songHandlers.loadedmetadata);
      boundSong.removeEventListener("timeupdate", songHandlers.timeupdate);
      boundSong.removeEventListener("play", songHandlers.play);
      boundSong.removeEventListener("pause", songHandlers.pause);
      boundSong.removeEventListener("ended", songHandlers.ended);
      boundSong.removeEventListener("error", songHandlers.error);
      boundSong.removeEventListener("emptied", songHandlers.emptied);
      boundSong = null;
      songHandlers = null;
    }

    function tryBindSong() {
      const song = window.__gardenSong;
      if (!song) return;
      if (boundSong === song) return;
      if (boundSong) unbindSong();
      songHandlers = {
        loadedmetadata: syncProgress,
        timeupdate: syncProgress,
        play: () => {
          setPlayingUI(getAuthoritativePlaying());
          syncProgress();
        },
        pause: () => {
          setPlayingUI(getAuthoritativePlaying());
          syncProgress();
        },
        ended: syncProgress,
        error: () => {
          resetSeekUI();
          setPlayingUI(getAuthoritativePlaying());
          syncProgress();
        },
        emptied: () => {
          resetSeekUI();
          setPlayingUI(getAuthoritativePlaying());
        }
      };
      song.addEventListener("loadedmetadata", songHandlers.loadedmetadata);
      song.addEventListener("timeupdate", songHandlers.timeupdate);
      song.addEventListener("play", songHandlers.play);
      song.addEventListener("pause", songHandlers.pause);
      song.addEventListener("ended", songHandlers.ended);
      song.addEventListener("error", songHandlers.error);
      song.addEventListener("emptied", songHandlers.emptied);
      boundSong = song;
      syncProgress();
    }

    // Sync directly from authoritative AudioEngine state event + MutationObserver fallback
    document.addEventListener("garden:audio-state", () => {
      tryBindSong();
      setPlayingUI(getAuthoritativePlaying());
      syncProgress();
    });

    if (audioControl) {
      setPlayingUI(getAuthoritativePlaying());
      const obs = new MutationObserver(() => {
        setPlayingUI(getAuthoritativePlaying());
        tryBindSong();
      });
      obs.observe(audioControl, { attributes: true, attributeFilter: ["class"] });
    } else {
      setPlayingUI(getAuthoritativePlaying());
    }

    dock.addEventListener("pointerdown", (e) => e.stopPropagation());
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      tryBindSong();
      const open = !dock.classList.contains("is-open");
      dock.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", String(open));
      syncProgress();
    });

    document.addEventListener("click", (e) => {
      if (dock.classList.contains("is-open") && !e.target.closest("#v2-vinyl-dock")) {
        dock.classList.remove("is-open");
        trigger.setAttribute("aria-expanded", "false");
      }
    });

    playBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      tryBindSong();
      if (audioToggle) {
        audioToggle.click();
      } else if (window.AudioEngine && typeof window.AudioEngine.toggle === "function") {
        window.AudioEngine.toggle();
      }
    });

    rainBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      RainAudio.toggleMute();
      syncRainBtnUI();
    });

    function finishSeek() {
      if (!isSeeking) return;
      isSeeking = false;
      syncProgress();
    }

    seekInput.addEventListener("input", () => {
      const song = window.__gardenSong;
      if (isFallbackMode() || !song || song.error || !Number.isFinite(song.duration) || song.duration <= 0) {
        resetSeekUI();
        return;
      }
      isSeeking = true;
      const pct = Number(seekInput.value) / 10;
      seekInput.style.setProperty("--v2-prog", pct.toFixed(2) + "%");
      timeCur.textContent = formatTime((pct / 100) * song.duration);
    });

    seekInput.addEventListener("change", () => {
      const song = window.__gardenSong;
      if (song && Number.isFinite(song.duration) && song.duration > 0) {
        const nextTime = Math.max(0, Math.min(song.duration, (Number(seekInput.value) / 1000) * song.duration));
        try { song.currentTime = nextTime; } catch (_) {}
      }
      isSeeking = false;
      syncProgress();
    });

    seekInput.addEventListener("pointercancel", finishSeek);
    seekInput.addEventListener("blur", finishSeek);

    window.addEventListener("pagehide", (e) => {
      if (!e || !e.persisted) unbindSong();
    });

    tryBindSong();
    syncRainBtnUI();
    rainBtn.hidden = currentMood !== "rain";
  }

  /* ------------------------------------------------------------------------
     6. TOUCH-SWIPE SCENE NAVIGATION
     ------------------------------------------------------------------------ */
  function bindSwipeNavigation() {
    if (!V2_CONFIG.enableSwipe) return;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let tracking = false;

    function resetSwipe() {
      startX = 0;
      startY = 0;
      startTime = 0;
      tracking = false;
    }

    resetSwipeTracking = resetSwipe;

    document.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) {
        resetSwipe();
        return;
      }
      if (isSwipeOverlayBlocked() || isBlockedSwipeTarget(e.target)) {
        resetSwipe();
        return;
      }
      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      startTime = performance.now();
      tracking = true;
    }, { passive: true });

    document.addEventListener("touchend", (e) => {
      if (!tracking || e.changedTouches.length !== 1 || (e.touches && e.touches.length > 0)) {
        resetSwipe();
        return;
      }
      const sX = startX;
      const sY = startY;
      const sT = startTime;
      resetSwipe();

      if (isSwipeOverlayBlocked() || isBlockedSwipeTarget(e.target)) {
        return;
      }
      const dt = performance.now() - sT;
      if (!sT || dt < 0 || dt > 650) return;

      const t = e.changedTouches[0];
      const dx = t.clientX - sX;
      const dy = t.clientY - sY;
      if (Math.abs(dx) < 68 || Math.abs(dy) > Math.abs(dx) * 0.65) return;

      const active = $(".scene.is-active");
      const current = active ? Number(active.dataset.scene) : 1;
      const next = current + (dx < 0 ? 1 : -1);
      if (next >= 1 && next <= 6 && window.GardenApp && typeof window.GardenApp.goToScene === "function") {
        window.GardenApp.goToScene(next);
      }
    }, { passive: true });

    document.addEventListener("touchcancel", resetSwipe, { passive: true });
    window.addEventListener("blur", resetSwipe, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) resetSwipe();
    });
    observe3DOverlayState(() => {
      if (isSwipeOverlayBlocked()) resetSwipe();
    });
  }

  /* ------------------------------------------------------------------------
     7. OBSERVE SCENE CHANGES FOR CHAPTER PEEK TOAST
     ------------------------------------------------------------------------ */
  function watchSceneChanges() {
    const scenes = $$(".scene");
    if (!scenes.length) return;
    let lastActive = String(($(".scene.is-active") || {}).dataset?.scene || "1");
    let suppressReplayToastFor = null;

    function getSceneElByNum(num) {
      return scenes.find((s) => s.dataset && String(s.dataset.scene) === String(num)) || null;
    }

    function showChapterToast(sceneEl, num) {
      const key = String(num);
      if (!sceneEl || !key) return;
      if (suppressReplayToastFor === key) return;
      const act = $(".scene.is-active");
      const actNum = act && act.dataset ? String(act.dataset.scene) : "";
      if (!actNum || actNum !== key) return;
      if (key === lastActive) return;
      lastActive = key;
      const title = sceneEl.dataset.title || "";
      showToast(`${String(key).padStart(2, "0")}${title ? " · " + title : ""}`, { scene: key });
    }

    document.addEventListener("scene:exit", (e) => {
      const detail = (e && e.detail) || {};
      resetSwipeTracking();
      hideToast();
      if (!detail.isReplay) {
        suppressReplayToastFor = null;
      }
    });

    document.addEventListener("scene:replay", (e) => {
      const detail = (e && e.detail) || {};
      const targetNum = detail.to !== undefined && detail.to !== null ? String(detail.to) : "1";
      resetSwipeTracking();
      hideToast();
      suppressReplayToastFor = targetNum;
      const act = $(".scene.is-active");
      if (act && act.dataset && act.dataset.scene) {
        lastActive = String(act.dataset.scene);
      }
    });

    document.addEventListener("scene:enter", (e) => {
      const detail = (e && e.detail) || {};
      const rawNum = detail.scene !== undefined && detail.scene !== null
        ? detail.scene
        : (detail.to !== undefined && detail.to !== null ? detail.to : null);
      const act = $(".scene.is-active");
      const key = rawNum !== null
        ? String(rawNum)
        : (act && act.dataset && act.dataset.scene ? String(act.dataset.scene) : "");
      if (!key) return;
      if (detail.initial) {
        lastActive = key;
        hideToast();
        return;
      }
      if (detail.isReplay) {
        suppressReplayToastFor = key;
        lastActive = key;
        hideToast();
        return;
      }
      if (suppressReplayToastFor && suppressReplayToastFor !== key) {
        suppressReplayToastFor = null;
      }
      const el = (detail.element && detail.element.nodeType === 1) ? detail.element : getSceneElByNum(key);
      showChapterToast(el, key);
    });

    document.addEventListener("scene:transitionend", () => {
      suppressReplayToastFor = null;
    });

    const obs = new MutationObserver(() => {
      const act = $(".scene.is-active");
      if (!act || !act.dataset || !act.dataset.scene) return;
      const num = String(act.dataset.scene);
      if (num !== lastActive) {
        showChapterToast(act, num);
      }
    });

    scenes.forEach((s) => obs.observe(s, { attributes: true, attributeFilter: ["class"] }));
  }

  /* ------------------------------------------------------------------------
     8. BOOT
     ------------------------------------------------------------------------ */
  let v2Booted = false;
  function boot() {
    if (v2Booted) return;
    v2Booted = true;
    RainAudio.init();
    toastEl = document.createElement("div");
    toastEl.className = "v2-toast";
    toastEl.setAttribute("aria-live", "polite");
    document.body.appendChild(toastEl);

    let initialMood = V2_CONFIG.defaultMood;
    try {
      const saved = window.localStorage.getItem(MOOD_STORAGE_KEY);
      if (saved && MOOD_LABELS[saved]) initialMood = saved;
    } catch (_) {}

    buildMoodUI();
    applyMood(initialMood, false);
    buildVinylPlayer();
    FxCanvas.init();
    bindSwipeNavigation();
    watchSceneChanges();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
/* ==========================================================================
   A GARDEN MADE OF YOU — V4 VISUAL UPGRADE (v4.js — Optimized 60fps)
   - Adaptive DPR cap (1.25 mobile / 1.5 desktop)
   - True Auto-Idle Canvas Loop (sleeps at 0% CPU when no active FX)
   - Timer-based ambient edge petals & rare shooting stars
   - Zero forced layout reflows, zero :has() recalculation
   ========================================================================== */

(function () {
  "use strict";

  const TOTAL_SCENES = 6;
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFinePointer =
    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const PALETTES = {
    midnight: {
      petals: ["#ffd8e7", "#f49abf", "#e2bef8", "#ffeef4", "#d2aef7"],
      sparks: ["#fff5ee", "#f49abf", "#d8beff", "#ffe2a8"],
      ripple: "rgba(244, 154, 191, 0.56)",
      star: "#fff4ec"
    },
    rain: {
      petals: ["#d6ecff", "#a9d3f8", "#c8ccff", "#f0f7ff", "#98c4ee"],
      sparks: ["#f2f9ff", "#9fd0f7", "#c4c6ff", "#dff1ff"],
      ripple: "rgba(159, 208, 247, 0.62)",
      star: "#e8f5ff"
    },
    golden: {
      petals: ["#ffe6b8", "#ffd08d", "#f7a29b", "#fff5de", "#f9b998"],
      sparks: ["#fff8e6", "#ffd08d", "#f7a29b", "#ffe9b0"],
      ripple: "rgba(255, 208, 141, 0.6)",
      star: "#fff2cf"
    }
  };

  let currentMood = document.body.dataset.v2Mood || "midnight";
  let currentScene = 1;
  let sweepTimerId = null;
  let last3DActive = false;
  let hideAura = () => {};

  function is3DOverlayActive() {
    const s2 = document.getElementById("scene-2");
    if (s2 && s2.classList.contains("is-active") && s2.classList.contains("g3d-active")) {
      return true;
    }
    return !!document.querySelector(".bq3d-modal.is-open");
  }

  const isLowEndView = () => window.innerWidth <= 640 || !isFinePointer;
  const palette = () => PALETTES[currentMood] || PALETTES.midnight;
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const rand = (min, max) => min + Math.random() * (max - min);

  function getActiveSceneNum() {
    const active = document.querySelector(".scene.is-active");
    if (!active) return 1;
    const n = Number(active.getAttribute("data-scene"));
    return n >= 1 && n <= TOTAL_SCENES ? n : 1;
  }

  function createEl(tag, className, html) {
    const el = document.createElement(tag);
    el.className = className;
    el.setAttribute("aria-hidden", "true");
    if (html) el.innerHTML = html;
    return el;
  }

  let progressFill = null;
  let sweepEl = null;
  let auraEl = null;
  let canvas = null;
  let ctx = null;

  function buildLayers() {
    if (document.querySelector(".v4-progress-rail")) return false;

    const godrays = createEl(
      "div",
      "v4-godrays",
      '<span class="v4-ray v4-ray--1"></span><span class="v4-ray v4-ray--2"></span><span class="v4-ray v4-ray--3"></span>'
    );
    const flare = createEl("div", "v4-lens-flare");
    const grain = createEl("div", "v4-grain");
    sweepEl = createEl("div", "v4-sweep", '<span class="v4-sweep-beam"></span>');

    const rail = createEl("div", "v4-progress-rail", '<div class="v4-progress-fill"></div>');
    progressFill = rail.querySelector(".v4-progress-fill");

    canvas = createEl("canvas", "v4-fx-canvas");
    ctx = canvas.getContext("2d", { alpha: true });

    document.body.appendChild(godrays);
    document.body.appendChild(flare);
    document.body.appendChild(grain);
    document.body.appendChild(canvas);
    document.body.appendChild(sweepEl);
    document.body.appendChild(rail);

    if (isFinePointer && !prefersReducedMotion) {
      auraEl = createEl("div", "v4-aura");
      document.body.appendChild(auraEl);
    }

    return true;
  }

  function initCursorAura() {
    if (!auraEl) return;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.45;
    let curX = targetX;
    let curY = targetY;
    let active = false;
    let rafId = null;

    function tick() {
      curX += (targetX - curX) * 0.12;
      curY += (targetY - curY) * 0.12;
      auraEl.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;

      if (Math.abs(targetX - curX) > 0.5 || Math.abs(targetY - curY) > 0.5) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    hideAura = () => {
      active = false;
      auraEl.classList.remove("is-active");
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        if (is3DOverlayActive()) {
          if (active) hideAura();
          return;
        }
        targetX = e.clientX;
        targetY = e.clientY;
        if (!active) {
          active = true;
          auraEl.classList.add("is-active");
        }
        if (!rafId) rafId = window.requestAnimationFrame(tick);
      },
      { passive: true }
    );

    document.addEventListener("pointerleave", hideAura);
  }

  /* ------------------------------------------------------------------------
     Auto-Idle 60fps Canvas Engine
     ------------------------------------------------------------------------ */
  const FX = (() => {
    let w = 0;
    let h = 0;
    let dpr = 1;
    let rafId = null;
    let lastTs = 0;
    let resizeTimerId = null;
    let edgeTimerId = null;
    let starTimerId = null;

    const ripples = [];
    const sparks = [];
    const petals = [];
    const edgePetals = [];
    const stars = [];

    function resize(force) {
      if (!canvas || !ctx) return;
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      if (!force && nextW === w && nextH === h) return;

      dpr = Math.min(window.devicePixelRatio || 1, isLowEndView() ? 1.25 : 1.5);
      w = nextW;
      h = nextH;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function clearTimers() {
      if (edgeTimerId) {
        window.clearTimeout(edgeTimerId);
        edgeTimerId = null;
      }
      if (starTimerId) {
        window.clearTimeout(starTimerId);
        starTimerId = null;
      }
    }

    function clearCanvasFX() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      ripples.length = 0;
      sparks.length = 0;
      petals.length = 0;
      edgePetals.length = 0;
      stars.length = 0;
      if (ctx) ctx.clearRect(0, 0, w, h);
    }

    function scheduleEdgePetal() {
      if (edgeTimerId || prefersReducedMotion || document.hidden || is3DOverlayActive()) return;
      if (currentScene !== 2 && currentScene !== 3 && currentScene !== 6) return;

      edgeTimerId = window.setTimeout(() => {
        edgeTimerId = null;
        if (!document.hidden && !is3DOverlayActive() && (currentScene === 2 || currentScene === 3 || currentScene === 6)) {
          spawnEdgePetal();
          scheduleEdgePetal();
        }
      }, rand(isLowEndView() ? 2400 : 1700, isLowEndView() ? 4000 : 3000));
    }

    function scheduleShootingStar() {
      if (starTimerId || prefersReducedMotion || document.hidden || is3DOverlayActive()) return;
      if (currentScene === 4 || currentMood === "rain") return;

      starTimerId = window.setTimeout(() => {
        starTimerId = null;
        if (!document.hidden && !is3DOverlayActive() && currentScene !== 4 && currentMood !== "rain") {
          spawnShootingStar();
          scheduleShootingStar();
        }
      }, rand(8000, 14000));
    }

    function syncAmbientTimers() {
      clearTimers();
      if (is3DOverlayActive()) {
        clearCanvasFX();
        if (canvas) canvas.style.visibility = "hidden";
        hideAura();
        return;
      }
      if (canvas) canvas.style.visibility = "";
      scheduleEdgePetal();
      scheduleShootingStar();
    }

    function drawPetal(x, y, rx, ry, rot, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -ry);
      ctx.bezierCurveTo(rx * 1.15, -ry * 0.45, rx, ry * 0.72, 0, ry);
      ctx.bezierCurveTo(-rx, ry * 0.72, -rx * 1.15, -ry * 0.45, 0, -ry);
      ctx.fill();
      ctx.restore();
    }

    function start() {
      if (prefersReducedMotion || !ctx || rafId || document.hidden || is3DOverlayActive()) return;
      lastTs = 0;
      rafId = window.requestAnimationFrame(step);
    }

    function spawnTapBurst(x, y, count, goldBoost) {
      if (prefersReducedMotion || !ctx || is3DOverlayActive()) return;
      const pal = palette();
      const isRain = currentMood === "rain";
      const low = isLowEndView();
      const maxSparks = low ? 44 : 80;

      if (ripples.length < (low ? 7 : 12)) {
        ripples.push({
          x,
          y,
          r: 4,
          maxR: goldBoost ? 74 : isRain ? 56 : 46,
          alpha: 0.74,
          speed: goldBoost ? 118 : 96,
          lw: goldBoost ? 1.7 : 1.25,
          color: goldBoost ? "#ffe2b0" : pal.ripple
        });
        if (!low && (isRain || goldBoost)) {
          ripples.push({
            x,
            y,
            r: 2,
            maxR: goldBoost ? 104 : 80,
            alpha: 0.38,
            speed: goldBoost ? 84 : 68,
            lw: 1,
            color: goldBoost ? "#f9c5d8" : pal.ripple
          });
        }
      }

      const n = Math.min(count, low ? 14 : 22);
      for (let i = 0; i < n && sparks.length < maxSparks; i++) {
        const ang = (Math.PI * 2 * i) / n + rand(-0.26, 0.26);
        const spd = rand(38, goldBoost ? 165 : 108);
        const isPetal = !isRain && i % 3 === 0;
        sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - rand(14, 38),
          life: 0,
          maxLife: rand(0.55, goldBoost ? 1.35 : 0.98),
          size: isPetal ? rand(3.6, 6.2) : rand(1.4, 2.6),
          rot: rand(0, Math.PI * 2),
          vr: rand(-3.2, 3.2),
          isPetal,
          color: goldBoost ? pick(["#fff4d8", "#ffd498", "#f7a8c8"]) : pick(isPetal ? pal.petals : pal.sparks)
        });
      }

      start();
    }

    function spawnSceneSweepBurst() {
      if (prefersReducedMotion || !ctx || is3DOverlayActive()) return;
      const pal = palette();
      const low = isLowEndView();
      const n = low ? 10 : 16;
      const maxSparks = low ? 44 : 80;

      for (let i = 0; i < n && sparks.length < maxSparks; i++) {
        const isPetal = i % 2 === 0;
        sparks.push({
          x: rand(w * 0.16, w * 0.84),
          y: rand(h * 0.56, h * 0.94),
          vx: rand(-24, 24),
          vy: rand(-90, -38),
          life: 0,
          maxLife: rand(1.1, 1.9),
          size: isPetal ? rand(4, 6.6) : rand(1.5, 2.8),
          rot: rand(0, Math.PI * 2),
          vr: rand(-2.2, 2.2),
          isPetal,
          color: pick(isPetal ? pal.petals : pal.sparks)
        });
      }
      start();
    }

    function spawnShowerPetals() {
      if (prefersReducedMotion || !ctx || is3DOverlayActive()) return;
      const pal = palette();
      const low = isLowEndView();
      const total = low ? 34 : Math.min(58, Math.max(40, Math.floor(w / 22)));
      const maxPetals = low ? 68 : 110;

      for (let i = 0; i < total && petals.length < maxPetals; i++) {
        petals.push({
          x: rand(-20, w + 20),
          y: rand(-h * 0.42, -12),
          vx: rand(-26, 32),
          vy: rand(56, 134),
          swayPhase: rand(0, Math.PI * 2),
          swayAmp: rand(14, 40),
          rx: rand(3.5, 6.5),
          ry: rand(6, 10.8),
          rot: rand(0, Math.PI * 2),
          vr: rand(-2.1, 2.1),
          alpha: rand(0.55, 0.92),
          color: pick(pal.petals)
        });
      }
      start();
    }

    function spawnEdgePetal() {
      const cap = isLowEndView() ? 4 : 6;
      if (edgePetals.length >= cap || prefersReducedMotion || is3DOverlayActive()) return;
      if (document.body.classList.contains("v4-modal-open")) return;
      const pal = palette();
      const leftSide = Math.random() < 0.5;
      edgePetals.push({
        x: leftSide ? rand(8, w * 0.16) : rand(w * 0.84, w - 8),
        y: -24,
        vx: leftSide ? rand(6, 18) : rand(-18, -6),
        vy: rand(20, 38),
        swayPhase: rand(0, Math.PI * 2),
        swayAmp: rand(8, 18),
        rx: rand(6, 10),
        ry: rand(10, 16),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.6, 0.6),
        alpha: rand(0.11, 0.22),
        color: pick(pal.petals)
      });
      start();
    }

    function spawnShootingStar() {
      if (stars.length >= (isLowEndView() ? 1 : 2) || prefersReducedMotion || is3DOverlayActive()) return;
      if (currentScene === 4 || currentMood === "rain") return;
      const startX = rand(w * 0.2, w * 0.92);
      const startY = rand(h * 0.04, h * 0.32);
      const speed = rand(360, 520);
      const ang = rand(2.38, 2.66);
      stars.push({
        x: startX,
        y: startY,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        len: rand(72, 124),
        life: 0,
        maxLife: rand(0.58, 0.96),
        color: palette().star
      });
      start();
    }

    function step(ts) {
      if (document.hidden || is3DOverlayActive()) {
        rafId = null;
        return;
      }

      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      ctx.clearRect(0, 0, w, h);

      for (let i = edgePetals.length - 1; i >= 0; i--) {
        const p = edgePetals[i];
        p.swayPhase += dt * 1.1;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const fadeOut = p.y > h - 100 ? Math.max(0, (h - p.y) / 100) : 1;
        drawPetal(p.x, p.y, p.rx, p.ry, p.rot, p.color, p.alpha * fadeOut);
        if (p.y > h + 30) edgePetals.splice(i, 1);
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const t = s.life / s.maxLife;
        const alpha = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 0.75);

        const mag = Math.hypot(s.vx, s.vy) || 1;
        const tx = s.x - (s.vx / mag) * s.len;
        const ty = s.y - (s.vy / mag) * s.len;
        const grad = ctx.createLinearGradient(s.x, s.y, tx, ty);
        grad.addColorStop(0, s.color);
        grad.addColorStop(1, "rgba(255,255,255,0)");

        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (s.life >= s.maxLife || s.x < -150 || s.y > h + 150) {
          stars.splice(i, 1);
        }
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.r += r.speed * dt;
        const frac = r.r / r.maxR;
        ctx.save();
        ctx.globalAlpha = r.alpha * Math.max(0, 1 - frac);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lw;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        if (r.r >= r.maxR) ripples.splice(i, 1);
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        const t = sp.life / sp.maxLife;
        sp.vx *= 0.96;
        sp.vy += (sp.isPetal ? 38 : 18) * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.rot += sp.vr * dt;
        const alpha = Math.max(0, 1 - t * t);

        if (sp.isPetal) {
          drawPetal(sp.x, sp.y, sp.size * 0.62, sp.size, sp.rot, sp.color, alpha * 0.9);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * (1 - t * 0.35), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (sp.life >= sp.maxLife) sparks.splice(i, 1);
      }

      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        p.swayPhase += dt * 2.1;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const fadeOut = p.y > h - 90 ? Math.max(0, (h - p.y) / 90) : 1;
        drawPetal(p.x, p.y, p.rx, p.ry, p.rot, p.color, p.alpha * fadeOut);
        if (p.y > h + 32) petals.splice(i, 1);
      }

      const hasWork =
        ripples.length > 0 ||
        sparks.length > 0 ||
        petals.length > 0 ||
        edgePetals.length > 0 ||
        stars.length > 0;

      if (!hasWork) {
        rafId = null;
        return;
      }

      rafId = window.requestAnimationFrame(step);
    }

    function init() {
      resize(true);
      window.addEventListener(
        "resize",
        () => {
          if (resizeTimerId) window.clearTimeout(resizeTimerId);
          resizeTimerId = window.setTimeout(() => resize(false), 140);
        },
        { passive: true }
      );

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          clearTimers();
          if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
        } else {
          syncAmbientTimers();
          if (
            ripples.length ||
            sparks.length ||
            petals.length ||
            edgePetals.length ||
            stars.length
          ) {
            start();
          }
        }
      });

      syncAmbientTimers();
    }

    return {
      init,
      syncAmbientTimers,
      spawnTapBurst,
      spawnSceneSweepBurst,
      spawnShowerPetals
    };
  })();

  function updateProgress(sceneNum) {
    if (!progressFill) return;
    const pct = (Math.max(1, Math.min(TOTAL_SCENES, sceneNum)) / TOTAL_SCENES) * 100;
    progressFill.style.width = `${pct.toFixed(2)}%`;
  }

  function playSweep() {
    if (!sweepEl || prefersReducedMotion) return;
    if (sweepTimerId) {
      window.clearTimeout(sweepTimerId);
      sweepTimerId = null;
    }
    sweepEl.classList.remove("is-playing");
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (!sweepEl) return;
        sweepEl.classList.add("is-playing");
        sweepTimerId = window.setTimeout(() => {
          if (sweepEl) sweepEl.classList.remove("is-playing");
          sweepTimerId = null;
        }, 920);
      });
    });
  }

  function syncModalState() {
    const open = !!document.querySelector(".memory-modal.is-open");
    document.body.classList.toggle("v4-modal-open", open);
  }

  function initObservers() {
    currentScene = getActiveSceneNum();
    last3DActive = is3DOverlayActive();
    updateProgress(currentScene);

    const sync3DState = () => {
      const next3D = is3DOverlayActive();
      if (next3D === last3DActive) return;
      last3DActive = next3D;
      FX.syncAmbientTimers();
    };

    const scenes = document.querySelectorAll("section.scene[data-scene]");
    if (scenes.length) {
      const sceneObs = new MutationObserver(() => {
        const next = getActiveSceneNum();
        const next3D = is3DOverlayActive();
        if (next === currentScene) {
          if (next3D !== last3DActive) {
            last3DActive = next3D;
            FX.syncAmbientTimers();
          }
          return;
        }
        currentScene = next;
        last3DActive = next3D;
        updateProgress(currentScene);
        syncModalState();
        FX.syncAmbientTimers();
        if (!next3D) {
          playSweep();
          FX.spawnSceneSweepBurst();
        }
      });

      scenes.forEach((s) => {
        sceneObs.observe(s, { attributes: true, attributeFilter: ["class"] });
      });
    }

    const attachModalObs = (el) => {
      if (!el || el.dataset.v4OverlayObserved) return;
      el.dataset.v4OverlayObserved = "1";
      const modalObs = new MutationObserver(sync3DState);
      modalObs.observe(el, { attributes: true, attributeFilter: ["class"] });
    };
    attachModalObs(document.querySelector(".bq3d-modal"));
    const bodyObs = new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          const node = added[j];
          if (node.nodeType === 1 && node.classList && node.classList.contains("bq3d-modal")) {
            attachModalObs(node);
            sync3DState();
          }
        }
      }
    });
    bodyObs.observe(document.body, { childList: true });

    const moodObs = new MutationObserver(() => {
      currentMood = document.body.dataset.v2Mood || "midnight";
      FX.syncAmbientTimers();
    });
    moodObs.observe(document.body, { attributes: true, attributeFilter: ["data-v2-mood"] });
  }

  function initTapHooks() {
    if (!prefersReducedMotion) {
      document.addEventListener(
        "pointerdown",
        (e) => {
          if (is3DOverlayActive()) return;
          const target = e.target;
          if (target && target.closest("input, textarea, select, #g3d-canvas, .g3d-ui, .g3d-note-modal, .g3d-bq-drawer, .bq3d-modal")) return;
          const isWax = target && target.closest("#wax-seal-btn");
          const isHeroBtn = target && target.closest("#btn-enter, .btn-primary, .finale-wish-btn");
          if (isWax) {
            FX.spawnTapBurst(e.clientX, e.clientY, 20, true);
          } else if (isHeroBtn) {
            FX.spawnTapBurst(e.clientX, e.clientY, 12, true);
          } else {
            FX.spawnTapBurst(e.clientX, e.clientY, 5, false);
          }
        },
        { passive: true }
      );
    }

    document.addEventListener(
      "click",
      () => {
        if (currentScene === 5) window.setTimeout(syncModalState, 60);
      },
      { passive: true }
    );

    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" && currentScene === 5) window.setTimeout(syncModalState, 60);
      },
      { passive: true }
    );

    const bloomBtn = document.getElementById("btn-finale-bloom");
    if (bloomBtn) {
      bloomBtn.addEventListener("click", () => FX.spawnShowerPetals(), { passive: true });
    }
  }

  function boot() {
    if (!buildLayers()) return;
    initObservers();
    initCursorAura();
    FX.init();
    initTapHooks();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
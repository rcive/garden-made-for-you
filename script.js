/* ==========================================================================
   A GARDEN MADE OF YOU — COMPLETE SCRIPT (STEPS 1–6 MERGED)
   Recipient: Fatema | Created by: Rifat
   - Step 1: Atmospheric Canvas, Ambient Audio Engine & Scene Manager
   - Step 2: Lush 118-Flower Garden (20 Tulips, 10 Lilies, 20 Roses,
             8 Sunflowers, 6 Lotus, 14 Lavender, 16 Daisies, 14 Cosmos,
             10 Baby's Breath)
   - Step 3: Handled by bouquet3d.js (Three.js 3D Multi-Color Bouquet)
   - Step 4: 3D Envelope, Breaking Wax Seal & Typewriter Love Letter
   - Step 5: Floating Glass Memory Orbs, Constellation Lines & Keepsake Modal
   - Step 6: Grand Finale, Interactive Sky Wish Lanterns, Petal Shower & Replay
   ========================================================================== */

(function () {
  "use strict";

  const CONFIG = {
    recipient: "Fatema",
    sender: "Rifat",
    totalScenes: 6,
    transitionMs: 420,
    defaultVolume: 0.38,
    songSrc: "song.mp3",
    songStartAt: 0, // seconds — e.g. 42 to start right at the chorus
    songLoop: true
  };

  /* --------------------------------------------------------------------------
     EDIT YOUR LETTER HERE (Bangla / Banglish / English)
     -------------------------------------------------------------------------- */
  const LETTER_CONFIG = {
    dateLabel: "Written just for you",
    salutation: `Dear ${CONFIG.recipient},`,
    paragraphs: [
      "I know I can't hand you a real bouquet tonight, so I tried to build a small garden that stays alive whenever you want to look at it.",
      "Every color here — every tulip, rose, and lily — reminds me a little of how softly you make ordinary moments feel lighter.",
      "You have this quiet way of bringing warmth without even trying. Sometimes I pause and realize how lucky I am just to know you, to hear your laugh, and to keep you in my thoughts.",
      "Whenever a day feels heavy or quiet, I hope you remember this little corner of the internet — and remember that someone out here is always rooting for your smile."
    ],
    closing: "Always cheering for you,",
    signature: CONFIG.sender
  };

  /* --------------------------------------------------------------------------
     EDIT YOUR 7 FLOATING MEMORIES HERE (Bangla / Banglish / English)
     -------------------------------------------------------------------------- */
  const MEMORY_ORBS = [
    {
      label: "Your Smile",
      title: "The Way You Smile",
      note: "Even on quiet or tiring days, the thought of your smile makes everything feel lighter — like someone opened a window in a dim room.",
      whisper: "My favorite kind of warmth.",
      accent: "#f49abf",
      glow: "rgba(244, 154, 191, 0.48)",
      spark: "#ffd8e7",
      icon: "blossom",
      freq: 523.25,
      x: 17, y: 36,
      xDt: 11, yDt: 48
    },
    {
      label: "Quiet Peace",
      title: "The Calm You Carry",
      note: "Talking with you never feels rushed or loud. You have this rare, gentle energy that slows the whole world down into something peaceful.",
      whisper: "Soft as a midnight breeze.",
      accent: "#c9a7f5",
      glow: "rgba(201, 167, 245, 0.48)",
      spark: "#e4d2ff",
      icon: "moon",
      freq: 587.33,
      x: 26, y: 72,
      xDt: 28, yDt: 76
    },
    {
      label: "Little Details",
      title: "How You Notice Things",
      note: "You care about the tiny things most people walk past — a favorite flower, a soft color, the tone of someone's voice. That says everything about your heart.",
      whisper: "Rare, thoughtful, and real.",
      accent: "#f8c0b4",
      glow: "rgba(248, 192, 180, 0.46)",
      spark: "#ffe0d6",
      icon: "sparkle",
      freq: 659.25,
      x: 44, y: 14,
      xDt: 33, yDt: 22
    },
    {
      label: "Just You",
      title: `Simply Being ${CONFIG.recipient}`,
      note: "You never have to pretend or try to shine louder. Just being yourself — honest, soft-hearted, and quietly strong — is more than enough.",
      whisper: "The brightest star in this sky.",
      accent: "#ffe0e9",
      glow: "rgba(255, 212, 228, 0.56)",
      spark: "#fff2f6",
      icon: "heart",
      freq: 783.99,
      hero: true,
      x: 50, y: 46,
      xDt: 50, yDt: 49
    },
    {
      label: "Your Laugh",
      title: "Your Favorite Sound",
      note: "There's a lightness in the way you laugh when something genuinely catches you off guard. I'd build a hundred little pages just to hear it once.",
      whisper: "Worth keeping on repeat.",
      accent: "#dfb6ff",
      glow: "rgba(223, 182, 255, 0.48)",
      spark: "#f1e1ff",
      icon: "note",
      freq: 698.46,
      x: 80, y: 20,
      xDt: 68, yDt: 22
    },
    {
      label: "Warmth",
      title: "The Kindness You Leave",
      note: "Long after a conversation ends, the warmth stays. You have a habit of making people feel remembered without even realizing you're doing it.",
      whisper: "Like sunlight after rain.",
      accent: "#ffd59a",
      glow: "rgba(255, 213, 154, 0.44)",
      spark: "#ffebc7",
      icon: "sun",
      freq: 880.0,
      x: 82, y: 56,
      xDt: 89, yDt: 47
    },
    {
      label: "Always",
      title: "What I Hope For You",
      note: "I hope life hands you gentle mornings, answered prayers, endless reasons to smile, and people who treasure every piece of who you are.",
      whisper: "Always cheering for you.",
      accent: "#f7a8ce",
      glow: "rgba(247, 168, 206, 0.48)",
      spark: "#ffe0ef",
      icon: "star",
      freq: 987.77,
      x: 66, y: 82,
      xDt: 71, yDt: 76
    }
  ];

  // Outer hexagonal ring + inner star spokes to center hero orb (index 3)
  const ORB_CONNECTIONS = [
    [0, 2], [2, 4], [4, 5], [5, 6], [6, 1], [1, 0],
    [0, 3], [2, 3], [4, 3], [5, 3], [6, 3], [1, 3]
  ];

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function escapeAttr(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  /* ==========================================================================
     1. ATMOSPHERIC CANVAS (Stars, Dust, Falling Petals & Tap Heart Bursts)
     ========================================================================== */

  const Atmosphere = (() => {
    const canvas = $("#atmosphere-canvas");
    if (!canvas) {
      return { init() {}, burstAt() {} };
    }

    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let petals = [];
    let dust = [];
    let bursts = [];
    let lastTime = 0;
    let rafId = 0;
    let initialized = false;

    function is3DOverlayActive() {
      const s2 = document.getElementById("scene-2");
      if (s2 && s2.classList.contains("is-active") && s2.classList.contains("g3d-active")) {
        return true;
      }
      return !!document.querySelector(".bq3d-modal.is-open");
    }

    const rand = (min, max) => min + Math.random() * (max - min);

    const PETAL_COLORS = [
      "rgba(244, 154, 191, 0.58)",
      "rgba(255, 216, 231, 0.48)",
      "rgba(201, 167, 245, 0.46)",
      "rgba(232, 166, 200, 0.52)"
    ];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1 : 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      const area = width * height;
      const starCount = Math.min(115, Math.max(48, Math.floor(area / 12000)));
      const petalCount = Math.min(20, Math.max(10, Math.floor(width / 82)));
      const dustCount = Math.min(28, Math.max(12, Math.floor(area / 45000)));

      stars = Array.from({ length: starCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(0.55, 1.7),
        baseAlpha: rand(0.2, 0.78),
        twinkleSpeed: rand(0.6, 2.2),
        phase: rand(0, Math.PI * 2),
        sparkle: Math.random() < 0.14,
        tint:
          Math.random() < 0.55
            ? "255, 240, 231"
            : Math.random() < 0.5
            ? "255, 216, 231"
            : "201, 167, 245"
      }));

      petals = Array.from({ length: petalCount }, () => makePetal(true));

      dust = Array.from({ length: dustCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(0.8, 2.2),
        vy: rand(6, 16),
        vx: rand(-5, 5),
        alpha: rand(0.08, 0.28),
        phase: rand(0, Math.PI * 2)
      }));
    }

    function makePetal(randomY) {
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : rand(-50, -12),
        rx: rand(3.5, 6.8),
        ry: rand(6.0, 10.5),
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-0.7, 0.7),
        vy: rand(16, 34),
        vx: rand(-8, 12),
        swayAmp: rand(12, 28),
        swaySpeed: rand(0.5, 1.15),
        phase: rand(0, Math.PI * 2),
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)]
      };
    }

    function drawHeart(x, y, size, alpha, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0.32);
      ctx.bezierCurveTo(-0.5, -0.1, -1.0, -0.55, -0.52, -0.95);
      ctx.bezierCurveTo(-0.2, -1.18, 0, -0.82, 0, -0.68);
      ctx.bezierCurveTo(0, -0.82, 0.2, -1.18, 0.52, -0.95);
      ctx.bezierCurveTo(1.0, -0.55, 0.5, -0.1, 0, 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function burstAt(x, y, color = "#ffd8e7", count = 9) {
      if (prefersReducedMotion) return;
      const palette = [color, "#ffe6f0", "#f49abf", "#e2cbff", "#fff6ee"];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + rand(-0.28, 0.28);
        const speed = rand(36, 96);
        bursts.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - rand(18, 42),
          life: 0,
          maxLife: rand(0.65, 1.2),
          size: i % 3 === 0 ? rand(4.5, 7.5) : rand(1.6, 3.2),
          isHeart: i % 3 === 0,
          color: palette[Math.floor(Math.random() * palette.length)]
        });
      }
      if (bursts.length > 160) {
        bursts.splice(0, bursts.length - 160);
      }
    }

    function render(now) {
      if (!prefersReducedMotion && (document.hidden || is3DOverlayActive())) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
      lastTime = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = 0.6 + 0.4 * Math.sin(t * s.twinkleSpeed + s.phase);
        const alpha = s.baseAlpha * twinkle;
        ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.sparkle && twinkle > 0.72) {
          const arm = s.r * 3.8 * twinkle;
          ctx.strokeStyle = `rgba(${s.tint}, ${(alpha * 0.55).toFixed(3)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(s.x - arm, s.y);
          ctx.lineTo(s.x + arm, s.y);
          ctx.moveTo(s.x, s.y - arm);
          ctx.lineTo(s.x, s.y + arm);
          ctx.stroke();
        }
      }

      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        if (!prefersReducedMotion) {
          d.y -= d.vy * dt;
          d.x += (d.vx + Math.sin(t * 0.7 + d.phase) * 4) * dt;
          if (d.y < -12) {
            d.y = height + 12;
            d.x = Math.random() * width;
          }
          if (d.x < -12) d.x = width + 12;
          if (d.x > width + 12) d.x = -12;
        }
        ctx.fillStyle = `rgba(255, 224, 236, ${d.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        for (let i = 0; i < petals.length; i++) {
          const p = petals[i];
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(t * p.swaySpeed + p.phase) * (p.swayAmp * 0.35)) * dt;
          p.rot += p.rotSpeed * dt;

          if (p.y > height + 30 || p.x < -40 || p.x > width + 40) {
            petals[i] = makePetal(false);
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        b.vy += 42 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 0.98;
        const progress = b.life / b.maxLife;
        const alpha = (1 - progress) * 0.92;

        if (b.isHeart) {
          drawHeart(b.x, b.y, b.size * (0.8 + progress * 0.45), alpha, b.color);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.size * (1 - progress * 0.35), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (!prefersReducedMotion && !document.hidden && !is3DOverlayActive()) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    }

    function syncRunState() {
      if (prefersReducedMotion) return;
      if (document.hidden || is3DOverlayActive()) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        bursts.length = 0;
      } else if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(render);
      }
    }

    function init() {
      if (initialized) return;
      initialized = true;
      resize();
      window.addEventListener("resize", resize, { passive: true });
      if (prefersReducedMotion) {
        render(performance.now());
      } else {
        document.addEventListener("visibilitychange", syncRunState);
        const s2 = document.getElementById("scene-2");
        if (s2) {
          const s2Obs = new MutationObserver(syncRunState);
          s2Obs.observe(s2, { attributes: true, attributeFilter: ["class"] });
        }
        const attachModalObs = (el) => {
          if (!el || el.dataset.atmoOverlayObserved) return;
          el.dataset.atmoOverlayObserved = "1";
          const modalObs = new MutationObserver(syncRunState);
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
                syncRunState();
              }
            }
          }
        });
        bodyObs.observe(document.body, { childList: true });
        syncRunState();
      }

      document.addEventListener("pointerdown", (e) => {
        if (is3DOverlayActive()) return;
        if (
          e.target.closest(
            "button, input, .volume-popover, .tulip-hit-box, .wax-seal-btn, .env-flap, .letter-card, .memory-orb, .memory-modal, .finale-wish-card, .finale-lantern, #b3d-canvas, .b3d-ui, #g3d-canvas, .g3d-ui, .g3d-note-modal, .g3d-bq-drawer, .bq3d-modal"
          )
        ) {
          return;
        }
        burstAt(e.clientX, e.clientY, "#f49abf", 6);
      });
    }

    return { init, burstAt };
  })();

  /* ==========================================================================
     2. AUDIO ENGINE (Primary song.mp3 + Web Audio API Ambient Pad Fallback)
     ========================================================================== */

  const AudioEngine = (() => {
    const controlEl = $("#audio-control");
    const toggleBtn = $("#audio-toggle");
    const stateText = $("#audio-state-text");
    const volToggle = $("#volume-toggle");
    const volPopover = $("#volume-popover");
    const volSlider = $("#volume-slider");
    const volValue = $("#volume-value");
    const volNote = $("#volume-note");

    const MAX_CHIME_VOICES = 8;
    const CHIME_MIN_INTERVAL_MS = 65;
    const CHIME_SAME_FREQ_MS = 110;

    let audioCtx = null;
    let masterGain = null;
    let songEl = null;
    let songHandlers = null;
    let fadeTimer = null;
    let chordTimer = null;
    let chordIndex = 0;
    let isPlaying = false;
    let userWantsPlay = false;
    let pausedByVisibility = false;
    let usingFallback = false;
    let songFailed = false;
    let hasSeeked = false;
    let initialized = false;
    let disposed = false;
    let startInFlight = false;
    let internalSongOp = false;
    let playGen = 0;
    let fadeGen = 0;
    let volume = CONFIG.defaultVolume;
    let isMuted = false;
    let lastNonZeroVolume = CONFIG.defaultVolume > 0 ? CONFIG.defaultVolume : 0.38;
    let activePadNodes = [];
    let activeChimeNodes = [];
    let lastChimeAt = 0;
    let lastChimeFreq = 0;
    let lastChimeFreqAt = 0;

    const CHORDS = [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 220.0, 261.63]
    ];

    function nowMs() {
      return (typeof performance !== "undefined" && typeof performance.now === "function")
        ? performance.now()
        : Date.now();
    }

    function getEffectiveVolume() {
      return (isMuted || volume <= 0) ? 0 : volume;
    }

    function targetGainValue() {
      const eff = getEffectiveVolume();
      return eff <= 0 ? 0 : Math.max(0.0001, eff * 0.65);
    }

    function emitAudioState() {
      try {
        document.dispatchEvent(
          new CustomEvent("garden:audio-state", {
            detail: {
              isPlaying,
              usingFallback,
              songFailed,
              volume,
              effectiveVolume: getEffectiveVolume(),
              isMuted: isMuted || volume <= 0,
              userWantsPlay,
              pausedByVisibility
            }
          })
        );
      } catch (_) {}
    }

    function stopNodeEntry(entry) {
      if (!entry) return;
      if (entry.osc) {
        try { entry.osc.onended = null; } catch (_) {}
        try { entry.osc.stop(); } catch (_) {}
        try { entry.osc.disconnect(); } catch (_) {}
      }
      if (entry.gain) {
        try { entry.gain.disconnect(); } catch (_) {}
      }
      if (entry.filter) {
        try { entry.filter.disconnect(); } catch (_) {}
      }
    }

    function stopPadNodes() {
      while (activePadNodes.length > 0) {
        stopNodeEntry(activePadNodes.pop());
      }
    }

    function stopChimeNodes() {
      while (activeChimeNodes.length > 0) {
        stopNodeEntry(activeChimeNodes.pop());
      }
    }

    function ensureContext() {
      if (disposed) return false;
      if (audioCtx && audioCtx.state === "closed") {
        audioCtx = null;
        masterGain = null;
      }
      if (audioCtx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        audioCtx = new AC();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = targetGainValue();
        masterGain.connect(audioCtx.destination);
        return true;
      } catch (_) {
        audioCtx = null;
        masterGain = null;
        return false;
      }
    }

    function clearFade() {
      fadeGen += 1;
      if (fadeTimer) {
        window.clearInterval(fadeTimer);
        fadeTimer = null;
      }
    }

    function setSongVolumeSafe(val) {
      if (!songEl) return;
      const clamped = Math.max(0, Math.min(1, Number.isFinite(val) ? val : 0));
      try {
        songEl.volume = clamped;
        songEl.muted = clamped <= 0;
      } catch (_) {}
    }

    function pauseSongElementSafe(resetVol) {
      if (!songEl) return;
      internalSongOp = true;
      try {
        if (resetVol) setSongVolumeSafe(0);
        if (!songEl.paused) songEl.pause();
      } catch (_) {}
      internalSongOp = false;
    }

    function fadeSongTo(target, durationMs, onDone) {
      if (!songEl) {
        if (onDone) onDone();
        return;
      }
      clearFade();
      const myFadeGen = fadeGen;
      const myPlayGen = playGen;
      const startVol = Number.isFinite(songEl.volume) ? songEl.volume : 0;
      const clampedTarget = Math.max(0, Math.min(1, Number.isFinite(target) ? target : 0));

      if (clampedTarget > 0) {
        try { songEl.muted = false; } catch (_) {}
      }

      if (!durationMs || durationMs <= 0 || Math.abs(clampedTarget - startVol) < 0.004) {
        setSongVolumeSafe(clampedTarget);
        if (onDone && myFadeGen === fadeGen && myPlayGen === playGen) onDone();
        return;
      }

      const steps = Math.max(1, Math.round(durationMs / 35));
      let step = 0;

      fadeTimer = window.setInterval(() => {
        if (myFadeGen !== fadeGen || myPlayGen !== playGen || !songEl || disposed) {
          if (fadeTimer) {
            window.clearInterval(fadeTimer);
            fadeTimer = null;
          }
          return;
        }
        step += 1;
        const ratio = step / steps;
        const nextVol = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * ratio));
        try {
          songEl.volume = nextVol;
          songEl.muted = nextVol <= 0 && clampedTarget <= 0;
        } catch (_) {}
        if (step >= steps) {
          window.clearInterval(fadeTimer);
          fadeTimer = null;
          setSongVolumeSafe(clampedTarget);
          if (onDone && myFadeGen === fadeGen && myPlayGen === playGen) onDone();
        }
      }, 35);
    }

    function seekIfNeeded() {
      if (hasSeeked || !songEl || !(CONFIG.songStartAt > 0)) return;
      if (!Number.isFinite(songEl.duration) || songEl.duration <= 1) return;
      try {
        songEl.currentTime = Math.min(CONFIG.songStartAt, Math.max(0, songEl.duration - 1));
        hasSeeked = true;
      } catch (_) {}
    }

    function unbindSongHandlers() {
      if (!songEl || !songHandlers) return;
      songEl.removeEventListener("loadedmetadata", songHandlers.loadedmetadata);
      songEl.removeEventListener("error", songHandlers.error);
      songEl.removeEventListener("ended", songHandlers.ended);
      songEl.removeEventListener("pause", songHandlers.pause);
      songEl.removeEventListener("play", songHandlers.play);
      songHandlers = null;
    }

    function initSong() {
      if (!CONFIG.songSrc || songEl || disposed) return;
      songEl = document.createElement("audio");
      window.__gardenSong = songEl;
      songEl.src = CONFIG.songSrc;
      songEl.loop = Boolean(CONFIG.songLoop);
      songEl.preload = "none";
      songEl.playsInline = true;
      songEl.setAttribute("playsinline", "");
      setSongVolumeSafe(0);

      songHandlers = {
        loadedmetadata: () => {
          seekIfNeeded();
        },
        error: () => {
          if (disposed) return;
          songFailed = true;
          startInFlight = false;
          clearFade();
          if (isPlaying && !usingFallback) {
            startSynthFallback();
          } else {
            syncUI();
          }
        },
        ended: () => {
          if (disposed) return;
          if (!CONFIG.songLoop) {
            playGen += 1;
            startInFlight = false;
            clearFade();
            isPlaying = false;
            userWantsPlay = false;
            pausedByVisibility = false;
            syncUI();
          }
        },
        pause: () => {
          if (
            disposed ||
            internalSongOp ||
            usingFallback ||
            startInFlight ||
            !isPlaying ||
            document.hidden ||
            !songEl ||
            songEl.ended ||
            songEl.error
          ) {
            return;
          }
          playGen += 1;
          clearFade();
          isPlaying = false;
          userWantsPlay = false;
          pausedByVisibility = false;
          syncUI();
        },
        play: () => {
          if (
            disposed ||
            internalSongOp ||
            usingFallback ||
            isPlaying ||
            songFailed ||
            document.hidden
          ) {
            return;
          }
          isPlaying = true;
          userWantsPlay = true;
          pausedByVisibility = false;
          const eff = getEffectiveVolume();
          if (songEl && songEl.volume === 0 && eff > 0) {
            setSongVolumeSafe(eff);
          }
          syncUI();
        }
      };

      songEl.addEventListener("loadedmetadata", songHandlers.loadedmetadata);
      songEl.addEventListener("error", songHandlers.error);
      songEl.addEventListener("ended", songHandlers.ended);
      songEl.addEventListener("pause", songHandlers.pause);
      songEl.addEventListener("play", songHandlers.play);
    }

    function playPadChord() {
      if (
        disposed ||
        document.hidden ||
        !audioCtx ||
        audioCtx.state !== "running" ||
        !masterGain ||
        !isPlaying ||
        !usingFallback
      ) {
        return;
      }
      const now = audioCtx.currentTime;
      const notes = CHORDS[chordIndex % CHORDS.length];
      chordIndex += 1;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(860, now);
      filter.Q.value = 0.7;
      filter.connect(masterGain);

      let remaining = notes.length;
      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        const rec = { osc, gain: env, filter };
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((i - 1.5) * 3.5, now);

        const peak = i === 0 ? 0.16 : 0.075;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(peak, now + 1.35 + i * 0.18);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 5.6);

        osc.connect(env);
        env.connect(filter);
        activePadNodes.push(rec);

        osc.onended = () => {
          osc.onended = null;
          const idx = activePadNodes.indexOf(rec);
          if (idx !== -1) activePadNodes.splice(idx, 1);
          try { osc.disconnect(); } catch (_) {}
          try { env.disconnect(); } catch (_) {}
          remaining -= 1;
          if (remaining <= 0) {
            try { filter.disconnect(); } catch (_) {}
          }
        };

        osc.start(now + i * 0.08);
        osc.stop(now + 5.9);
      });
    }

    function startSynthFallback() {
      if (disposed || !isPlaying || document.hidden) return;
      if (usingFallback && chordTimer) return;
      usingFallback = true;
      clearFade();
      pauseSongElementSafe(true);
      if (!ensureContext()) {
        syncUI();
        return;
      }
      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        try {
          const rp = audioCtx.resume();
          if (rp && typeof rp.catch === "function") rp.catch(() => {});
        } catch (_) {}
      }
      masterGain.gain.setTargetAtTime(targetGainValue(), audioCtx.currentTime, 0.35);
      syncUI();
      playPadChord();
      window.clearInterval(chordTimer);
      chordTimer = window.setInterval(playPadChord, 4400);
    }

    function playChime(freq = 659.25) {
      if (
        disposed ||
        document.hidden ||
        !isPlaying ||
        getEffectiveVolume() <= 0 ||
        !audioCtx ||
        audioCtx.state !== "running" ||
        !masterGain
      ) {
        return;
      }
      const safeFreq = Number.isFinite(Number(freq)) && Number(freq) > 0 ? Number(freq) : 659.25;
      const t = nowMs();
      if (t - lastChimeAt < CHIME_MIN_INTERVAL_MS) return;
      if (Math.abs(safeFreq - lastChimeFreq) < 0.5 && t - lastChimeFreqAt < CHIME_SAME_FREQ_MS) {
        return;
      }
      lastChimeAt = t;
      lastChimeFreq = safeFreq;
      lastChimeFreqAt = t;

      while (activeChimeNodes.length >= MAX_CHIME_VOICES) {
        stopNodeEntry(activeChimeNodes.shift());
      }

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      const rec = { osc, gain: env, filter: null };
      osc.type = "sine";
      osc.frequency.setValueAtTime(safeFreq, now);
      const peak = usingFallback ? 0.095 : 0.05;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(peak, now + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      osc.connect(env);
      env.connect(masterGain);
      activeChimeNodes.push(rec);

      osc.onended = () => {
        osc.onended = null;
        const idx = activeChimeNodes.indexOf(rec);
        if (idx !== -1) activeChimeNodes.splice(idx, 1);
        try { osc.disconnect(); } catch (_) {}
        try { env.disconnect(); } catch (_) {}
      };

      osc.start(now);
      osc.stop(now + 1.2);
    }

    function syncUI() {
      const effMuted = isMuted || volume <= 0;
      if (controlEl) {
        controlEl.classList.toggle("is-playing", isPlaying);
        controlEl.classList.toggle("is-muted", effMuted);
      }
      if (toggleBtn) {
        toggleBtn.setAttribute("aria-pressed", String(isPlaying));
        toggleBtn.setAttribute("aria-label", isPlaying ? "Pause song" : "Play song");
      }
      if (stateText) {
        stateText.textContent = isPlaying ? (effMuted ? "Muted" : "ON") : "Sound";
      }
      if (volNote) {
        volNote.textContent = (songFailed || usingFallback) ? "Ambient piano pad" : "Our Song";
      }
      emitAudioState();
    }

    function setVolume(val) {
      const num = Number(val);
      volume = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : CONFIG.defaultVolume;
      if (volume > 0) {
        lastNonZeroVolume = volume;
        isMuted = false;
      } else {
        isMuted = true;
      }
      const pct = Math.round(volume * 100);
      if (volSlider) {
        volSlider.value = String(pct);
        volSlider.style.setProperty("--vol-pct", pct + "%");
      }
      if (volValue) volValue.textContent = pct + "%";
      if (songEl && !usingFallback) {
        if (isPlaying && !startInFlight) {
          clearFade();
          setSongVolumeSafe(volume);
        } else {
          try { songEl.muted = volume <= 0; } catch (_) {}
        }
      }
      if (audioCtx && masterGain && isPlaying) {
        masterGain.gain.setTargetAtTime(targetGainValue(), audioCtx.currentTime, 0.08);
      }
      syncUI();
    }

    function setMuted(nextMuted) {
      const shouldMute = Boolean(nextMuted);
      if (shouldMute) {
        isMuted = true;
        if (songEl && !usingFallback) {
          if (isPlaying && !startInFlight) {
            clearFade();
            setSongVolumeSafe(0);
          } else {
            try { songEl.muted = true; } catch (_) {}
          }
        }
      } else {
        isMuted = false;
        if (volume <= 0) {
          volume = lastNonZeroVolume > 0 ? lastNonZeroVolume : CONFIG.defaultVolume;
          const pct = Math.round(volume * 100);
          if (volSlider) {
            volSlider.value = String(pct);
            volSlider.style.setProperty("--vol-pct", pct + "%");
          }
          if (volValue) volValue.textContent = pct + "%";
        }
        if (songEl && !usingFallback) {
          if (isPlaying && !startInFlight) {
            clearFade();
            setSongVolumeSafe(volume);
          } else {
            try { songEl.muted = false; } catch (_) {}
          }
        }
      }
      if (audioCtx && masterGain && isPlaying) {
        masterGain.gain.setTargetAtTime(targetGainValue(), audioCtx.currentTime, 0.08);
      }
      syncUI();
      return isMuted || volume <= 0;
    }

    function toggleMute() {
      return setMuted(!(isMuted || volume <= 0));
    }

    async function start() {
      if (disposed) return;

      if (isPlaying) {
        if (!document.hidden && ensureContext() && audioCtx.state === "suspended") {
          try {
            const rp = audioCtx.resume();
            if (rp && typeof rp.catch === "function") rp.catch(() => {});
          } catch (_) {}
        }
        if (masterGain && audioCtx) {
          masterGain.gain.setTargetAtTime(targetGainValue(), audioCtx.currentTime, 0.25);
        }
        return;
      }

      const myGen = ++playGen;
      startInFlight = true;
      pausedByVisibility = false;
      userWantsPlay = true;
      isPlaying = true;
      clearFade();
      initSong();
      syncUI();

      // Start Web Audio resume synchronously inside gesture WITHOUT awaiting before songEl.play()
      // so iOS Safari / strict mobile browsers preserve user activation for <audio>.play().
      let resumePromise = null;
      if (ensureContext() && audioCtx.state === "suspended") {
        try {
          resumePromise = audioCtx.resume();
          if (resumePromise && typeof resumePromise.catch === "function") {
            resumePromise.catch(() => {});
          }
        } catch (_) {}
      }
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(targetGainValue(), audioCtx.currentTime, 0.25);
      }

      try {
        if (songEl && !songFailed) {
          usingFallback = false;
          window.clearInterval(chordTimer);
          chordTimer = null;
          stopPadNodes();

          if (songEl.paused) {
            setSongVolumeSafe(0);
            try { songEl.muted = getEffectiveVolume() <= 0; } catch (_) {}
            seekIfNeeded();
          }

          try {
            internalSongOp = true;
            const playPromise = songEl.play();
            internalSongOp = false;
            if (playPromise && typeof playPromise.then === "function") {
              await playPromise;
            }
            if (myGen !== playGen || !isPlaying || disposed || document.hidden) {
              if ((!isPlaying || document.hidden || disposed) && songEl && !songEl.paused) {
                pauseSongElementSafe(true);
              }
              return;
            }
            startInFlight = false;
            fadeSongTo(getEffectiveVolume(), 850);
            syncUI();
            return;
          } catch (err) {
            internalSongOp = false;
            if (myGen !== playGen || !isPlaying || disposed) {
              return;
            }
            if (err && err.name === "NotAllowedError") {
              startInFlight = false;
              isPlaying = false;
              userWantsPlay = false;
              syncUI();
              return;
            }
            if (err && err.name === "AbortError") {
              startInFlight = false;
              if (!usingFallback) {
                isPlaying = false;
                userWantsPlay = false;
                syncUI();
              }
              return;
            }
            songFailed = true;
            syncUI();
          }
        }

        if (resumePromise && audioCtx && audioCtx.state === "suspended") {
          try { await resumePromise; } catch (_) {}
        }
        if (myGen !== playGen || !isPlaying || disposed || document.hidden) {
          return;
        }
        startInFlight = false;
        startSynthFallback();
      } finally {
        if (myGen === playGen) {
          startInFlight = false;
        }
      }
    }

    function pause(opts) {
      const immediate = Boolean(opts && opts.immediate);
      const fromVisibility = Boolean(opts && opts.fromVisibility);
      playGen += 1;
      const myPauseGen = playGen;
      startInFlight = false;
      isPlaying = false;
      if (!fromVisibility) {
        userWantsPlay = false;
        pausedByVisibility = false;
      }
      window.clearInterval(chordTimer);
      chordTimer = null;
      stopPadNodes();
      stopChimeNodes();
      clearFade();
      syncUI();

      if (songEl && !usingFallback) {
        if (immediate) {
          pauseSongElementSafe(true);
        } else {
          fadeSongTo(0, 350, () => {
            if (myPauseGen === playGen && !isPlaying && songEl) {
              pauseSongElementSafe(false);
            }
          });
        }
      } else if (songEl && !songEl.paused) {
        pauseSongElementSafe(true);
      }

      if (audioCtx && masterGain) {
        masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, immediate ? 0.02 : 0.14);
        if (immediate && audioCtx.state === "running" && typeof audioCtx.suspend === "function") {
          try {
            const sp = audioCtx.suspend();
            if (sp && typeof sp.catch === "function") sp.catch(() => {});
          } catch (_) {}
        }
      }
    }

    function toggle() {
      if (isPlaying) pause();
      else start();
    }

    function onVisibilityChange() {
      if (disposed) return;
      if (document.hidden) {
        if (isPlaying) {
          pausedByVisibility = true;
          pause({ immediate: true, fromVisibility: true });
        } else if (audioCtx && audioCtx.state === "running" && typeof audioCtx.suspend === "function") {
          try {
            const sp = audioCtx.suspend();
            if (sp && typeof sp.catch === "function") sp.catch(() => {});
          } catch (_) {}
        }
      } else if (pausedByVisibility && userWantsPlay) {
        pausedByVisibility = false;
        start();
      }
    }

    function onPageHide(e) {
      if (disposed) return;
      if (e && e.persisted) {
        if (isPlaying) {
          pausedByVisibility = true;
          pause({ immediate: true, fromVisibility: true });
        } else {
          clearFade();
          window.clearInterval(chordTimer);
          chordTimer = null;
          stopPadNodes();
          stopChimeNodes();
        }
        return;
      }
      disposed = true;
      playGen += 1;
      startInFlight = false;
      isPlaying = false;
      userWantsPlay = false;
      pausedByVisibility = false;
      clearFade();
      window.clearInterval(chordTimer);
      chordTimer = null;
      stopPadNodes();
      stopChimeNodes();
      pauseSongElementSafe(true);
      unbindSongHandlers();
      if (audioCtx) {
        const ctx = audioCtx;
        audioCtx = null;
        masterGain = null;
        try {
          if (ctx.state !== "closed" && typeof ctx.close === "function") {
            const cp = ctx.close();
            if (cp && typeof cp.catch === "function") cp.catch(() => {});
          }
        } catch (_) {}
      }
    }

    function onPageShow(e) {
      if (e && e.persisted && !disposed && pausedByVisibility && userWantsPlay && !document.hidden) {
        pausedByVisibility = false;
        start();
      }
    }

    function init() {
      if (initialized || disposed) return;
      initialized = true;
      initSong();
      setVolume(CONFIG.defaultVolume);

      if (toggleBtn) {
        toggleBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggle();
        });
      }

      if (volToggle && volPopover) {
        volToggle.addEventListener("click", (e) => {
          e.stopPropagation();
          const expanded = volToggle.getAttribute("aria-expanded") === "true";
          volToggle.setAttribute("aria-expanded", String(!expanded));
          volPopover.hidden = expanded;
        });

        document.addEventListener("click", (e) => {
          if (!volPopover.hidden && !e.target.closest("#audio-control")) {
            volPopover.hidden = true;
            volToggle.setAttribute("aria-expanded", "false");
          }
        });
      }

      if (volSlider) {
        volSlider.addEventListener("input", () => {
          setVolume(Number(volSlider.value) / 100);
        });
      }

      document.addEventListener("visibilitychange", onVisibilityChange);
      window.addEventListener("pagehide", onPageHide);
      window.addEventListener("pageshow", onPageShow);
    }

    return {
      init,
      start,
      pause,
      toggle,
      playChime,
      setVolume,
      getVolume: () => volume,
      getEffectiveVolume,
      setMuted,
      toggleMute,
      isMuted: () => isMuted || volume <= 0,
      isPlaying: () => isPlaying,
      isUsingFallback: () => usingFallback,
      isSongFailed: () => songFailed,
      getAudioContext: () => (audioCtx && audioCtx.state !== "closed" ? audioCtx : null),
      getMasterGain: () => masterGain,
      getSong: () => songEl
    };
  })();

  window.AudioEngine = AudioEngine;

  /* ==========================================================================
     3. SCENE 02 — LUSH RANDOMIZED MIDNIGHT FLOWER GARDEN (118 Blooms!)
        20 Tulips · 10 Lilies · 20 Roses · 8 Sunflowers · 6 Lotus
        14 Lavender · 16 Daisies · 14 Cosmos · 10 Baby's Breath
     ========================================================================== */

  const GardenScene = (() => {
    const stage = $("#garden-stage");
    const backLayer = $("#tulips-back");
    const frontLayer = $("#tulips-front");
    const bladesLayer = $("#garden-blades");
    const firefliesLayer = $("#garden-fireflies");
    const recipientEl = $("#scene-2-recipient");
    const whisperEl = $(".garden-whisper");

    let built = false;
    let sceneActive = false;
    let bloomTimer = null;
    let bloomRafId = 0;
    let parallaxRafId = 0;
    let parallaxTicking = false;
    let parallaxBound = false;
    const nodTimers = new Map();

    const COUNTS = {
      tulips: 20,
      lilies: 10,
      roses: 20,
      sunflowers: 8,
      lotus: 6,
      lavender: 14,
      daisies: 16,
      cosmos: 14,
      babysbreath: 10
    };

    const NOTES = [523.25, 554.37, 587.33, 622.25, 659.25, 698.46, 783.99, 880.0];

    const rand = (min, max) => min + Math.random() * (max - min);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    function shuffle(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function spreadX(count, minX = 1.5, maxX = 98.5) {
      const step = (maxX - minX) / Math.max(1, count);
      const pts = [];
      for (let i = 0; i < count; i++) {
        const base = minX + step * i;
        pts.push(Math.max(0.8, Math.min(99.2, base + rand(step * 0.08, step * 0.92))));
      }
      return shuffle(pts);
    }

    function injectExtraDefs() {
      if (!stage || $("#gf-extra-defs")) return;
      const defsSvg = document.createElement("div");
      defsSvg.innerHTML = `
        <svg id="gf-extra-defs" width="0" height="0" class="svg-defs-hidden" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id="gf-core-gold" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff4c4" stop-opacity="0.95" /><stop offset="52%" stop-color="#f6c15a" stop-opacity="0.4" /><stop offset="100%" stop-color="#f6c15a" stop-opacity="0" /></radialGradient>
            <radialGradient id="gf-core-white" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" /><stop offset="54%" stop-color="#ffe7f1" stop-opacity="0.42" /><stop offset="100%" stop-color="#ffd8e7" stop-opacity="0" /></radialGradient>
            <linearGradient id="g2-peach-front" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#9b3d4a" /><stop offset="40%" stop-color="#e37c7e" /><stop offset="82%" stop-color="#fbc4b0" /><stop offset="100%" stop-color="#fff2eb" /></linearGradient>
            <linearGradient id="g2-peach-side" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#7f2f3c" /><stop offset="50%" stop-color="#cc666a" /><stop offset="100%" stop-color="#f4ae9c" /></linearGradient>
            <linearGradient id="g2-peach-back" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#62222d" /><stop offset="60%" stop-color="#a84c53" /><stop offset="100%" stop-color="#df9384" /></linearGradient>
            <linearGradient id="g2-champagne-front" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#9c6b62" /><stop offset="42%" stop-color="#dfb5a4" /><stop offset="82%" stop-color="#fce8dc" /><stop offset="100%" stop-color="#fffaf5" /></linearGradient>
            <linearGradient id="g2-champagne-side" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#80554f" /><stop offset="52%" stop-color="#cb9d8c" /><stop offset="100%" stop-color="#f3d4c5" /></linearGradient>
            <linearGradient id="g2-champagne-back" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#643f3c" /><stop offset="60%" stop-color="#aa7d70" /><stop offset="100%" stop-color="#deb8a8" /></linearGradient>
            <linearGradient id="gf-rose-crimson-o" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#f47fa8" /><stop offset="100%" stop-color="#861542" /></linearGradient>
            <linearGradient id="gf-rose-crimson-m" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#d84274" /><stop offset="100%" stop-color="#600d2e" /></linearGradient>
            <linearGradient id="gf-rose-crimson-i" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#a8204f" /><stop offset="100%" stop-color="#3f061d" /></linearGradient>
            <linearGradient id="gf-rose-blush-o" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#ffe7f0" /><stop offset="100%" stop-color="#d76d9c" /></linearGradient>
            <linearGradient id="gf-rose-blush-m" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#f9a9cb" /><stop offset="100%" stop-color="#b44276" /></linearGradient>
            <linearGradient id="gf-rose-blush-i" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#e379a7" /><stop offset="100%" stop-color="#862152" /></linearGradient>
            <linearGradient id="gf-rose-cream-o" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#fff8f2" /><stop offset="100%" stop-color="#efc1c6" /></linearGradient>
            <linearGradient id="gf-rose-cream-m" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#ffecf0" /><stop offset="100%" stop-color="#de93a8" /></linearGradient>
            <linearGradient id="gf-rose-cream-i" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#f4b7c9" /><stop offset="100%" stop-color="#b65d7b" /></linearGradient>
            <linearGradient id="gf-rose-mauve-o" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#f0d9fc" /><stop offset="100%" stop-color="#9e5bb4" /></linearGradient>
            <linearGradient id="gf-rose-mauve-m" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#d49be9" /><stop offset="100%" stop-color="#75378c" /></linearGradient>
            <linearGradient id="gf-rose-mauve-i" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#b06dc9" /><stop offset="100%" stop-color="#4e1e62" /></linearGradient>
            <linearGradient id="gf-rose-peach-o" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#fff0e6" /><stop offset="100%" stop-color="#e3887e" /></linearGradient>
            <linearGradient id="gf-rose-peach-m" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#ffc3b0" /><stop offset="100%" stop-color="#c35b59" /></linearGradient>
            <linearGradient id="gf-rose-peach-i" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#ea9083" /><stop offset="100%" stop-color="#8b3438" /></linearGradient>
            <linearGradient id="gf-lily-ivory" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#dbe4c8" /><stop offset="18%" stop-color="#ffd9e6" /><stop offset="56%" stop-color="#fff6f9" /><stop offset="100%" stop-color="#ffffff" /></linearGradient>
            <linearGradient id="gf-lily-pink" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#9e2458" /><stop offset="32%" stop-color="#e36d9f" /><stop offset="76%" stop-color="#fbd2e4" /><stop offset="100%" stop-color="#fff4f9" /></linearGradient>
            <linearGradient id="gf-lily-lav" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#5d388f" /><stop offset="36%" stop-color="#ad83de" /><stop offset="76%" stop-color="#eadbff" /><stop offset="100%" stop-color="#faf5ff" /></linearGradient>
            <linearGradient id="gf-sun-petal-o" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#a85513" /><stop offset="45%" stop-color="#e49b28" /><stop offset="100%" stop-color="#ffd966" /></linearGradient>
            <linearGradient id="gf-sun-petal-i" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#be6617" /><stop offset="50%" stop-color="#f5ba3b" /><stop offset="100%" stop-color="#ffe999" /></linearGradient>
            <radialGradient id="gf-sun-core" cx="42%" cy="38%" r="60%"><stop offset="0%" stop-color="#6e411f" /><stop offset="65%" stop-color="#3c200d" /><stop offset="100%" stop-color="#221106" /></radialGradient>
            <linearGradient id="gf-lotus-pink" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#a83b72" /><stop offset="45%" stop-color="#f2a2c7" /><stop offset="86%" stop-color="#ffe8f1" /><stop offset="100%" stop-color="#fffafd" /></linearGradient>
            <linearGradient id="gf-lotus-white" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#b98ec4" /><stop offset="42%" stop-color="#f5dff5" /><stop offset="85%" stop-color="#fff8fc" /><stop offset="100%" stop-color="#ffffff" /></linearGradient>
            <radialGradient id="gf-lilypad" cx="45%" cy="40%" r="60%"><stop offset="0%" stop-color="#3f8564" /><stop offset="68%" stop-color="#1e4f3a" /><stop offset="100%" stop-color="#0f2c20" /></radialGradient>
            <linearGradient id="gf-lav-bud" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#533387" /><stop offset="55%" stop-color="#9b72d6" /><stop offset="100%" stop-color="#dec7ff" /></linearGradient>
            <linearGradient id="gf-cosmos-pink" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#b22e72" /><stop offset="55%" stop-color="#f484bc" /><stop offset="100%" stop-color="#ffdce9" /></linearGradient>
            <linearGradient id="gf-cosmos-lilac" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#69359e" /><stop offset="55%" stop-color="#c392f2" /><stop offset="100%" stop-color="#f1e1ff" /></linearGradient>
            <linearGradient id="gf-cosmos-coral" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0%" stop-color="#a83d46" /><stop offset="55%" stop-color="#f28c88" /><stop offset="100%" stop-color="#ffe0d6" /></linearGradient>
          </defs>
        </svg>
      `;
      stage.insertBefore(defsSvg.firstElementChild, stage.firstChild);
    }

    function injectPondSheen() {
      if (!stage || $(".garden-pond-sheen", stage)) return;
      const pond = document.createElement("div");
      pond.className = "garden-pond-sheen";
      pond.setAttribute("aria-hidden", "true");
      if (frontLayer) stage.insertBefore(pond, frontLayer);
    }

    function wrapSlot(innerSvg, opts) {
      return `
        <div class="tulip-slot garden-flower-slot gf-depth-${opts.depth} gf-type-${opts.type}"
             data-note="${opts.note}"
             data-spark="${opts.spark}"
             style="--x:${opts.x.toFixed(2)}%; --bottom:${opts.bottom.toFixed(1)}%; --bottom-dt:${opts.bottomDt.toFixed(1)}%; --h:${opts.h.toFixed(1)}dvh; --h-dt:${opts.hDt.toFixed(1)}dvh; --z:${opts.z}; --tilt:${opts.tilt.toFixed(1)}deg; --sway-dur:${opts.swayDur.toFixed(2)}s; --sway-delay:${opts.swayDelay.toFixed(2)}s; --sway-amp:${opts.swayAmp.toFixed(2)}deg; --bloom-delay:${opts.bloomDelay.toFixed(2)}s; --flower-glow:${opts.glow};">
          <div class="tulip-tilt">
            <div class="tulip-sway">
              <div class="tulip-nod">
                ${innerSvg}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function svgTulip(p) {
      const coreId = p.isPurple ? "g2-core-purple" : "g2-core-pink";
      return `
        <svg class="tulip-svg" viewBox="0 0 120 260" aria-hidden="false">
          <path class="t-stem" pathLength="100" d="M60 260 C62 214, 57 166, 60 100" fill="none" stroke="url(#g2-stem-grad)" stroke-width="5.2" stroke-linecap="round" />
          <path class="t-stem-hi" pathLength="100" d="M58.5 256 C60.2 214, 55.6 168, 58.6 102" fill="none" stroke="url(#g2-stem-hi)" stroke-width="1.5" stroke-linecap="round" />
          <path class="t-leaf" d="M59 242 C34 226, 16 190, 22 146 C35 162, 50 186, 59 218 Z" fill="url(#g2-leaf-left)" opacity="0.95" />
          <path class="t-leaf" d="M61 232 C84 214, 102 182, 98 140 C83 158, 70 184, 61 212 Z" fill="url(#g2-leaf-right)" opacity="0.92" />
          <g class="t-head">
            <circle class="t-glow" cx="60" cy="68" r="42" fill="url(#${coreId})" />
            <path d="M60 104 C38 96, 36 52, 60 24 C84 52, 82 96, 60 104 Z" fill="url(#g2-${p.variant}-back)" />
            <path class="t-petal-ol" d="M60 106 C32 102, 18 72, 30 34 C46 42, 57 68, 60 106 Z" fill="url(#g2-${p.variant}-side)" />
            <path class="t-petal-or" d="M60 106 C88 102, 102 72, 90 34 C74 42, 63 68, 60 106 Z" fill="url(#g2-${p.variant}-side)" />
            <path d="M60 107 C38 100, 34 62, 52 29 C56 22, 64 22, 68 29 C86 62, 82 100, 60 107 Z" fill="url(#g2-${p.variant}-front)" />
            <path d="M51 35 C55 27, 65 27, 69 35" fill="none" stroke="rgba(255,248,252,0.52)" stroke-width="1.4" stroke-linecap="round" />
            <path d="M51 104 Q60 112 69 104 Q65 98 60 98 Q55 98 51 104 Z" fill="url(#g2-calyx)" />
          </g>
          <ellipse class="tulip-hit-box" cx="60" cy="68" rx="36" ry="48" role="button" tabindex="0" aria-label="Tap ${p.label} to wake its glow" />
        </svg>
      `;
    }

    function svgRose(p) {
      return `
        <svg class="tulip-svg" viewBox="0 0 120 245" aria-hidden="false">
          <path class="t-stem" pathLength="100" d="M60 245 C58 196, 63 142, 60 88" fill="none" stroke="url(#g2-stem-grad)" stroke-width="4.6" stroke-linecap="round" />
          <path class="t-leaf" d="M59 194 C34 190, 22 170, 26 150 C42 156, 54 170, 59 194 Z" fill="url(#g2-leaf-left)" />
          <path class="t-leaf" d="M61 174 C86 168, 98 148, 94 128 C78 136, 66 150, 61 174 Z" fill="url(#g2-leaf-right)" />
          <path class="t-leaf" d="M59 138 C42 132, 34 118, 38 104 C50 110, 57 122, 59 138 Z" fill="url(#g2-leaf-left)" opacity="0.9" />
          <g class="t-head" transform="translate(60 72)">
            <circle class="t-glow" cx="0" cy="0" r="46" fill="url(#${p.coreId})" />
            <path d="M-12 22 L0 35 L12 22 Z" fill="url(#g2-calyx)" />
            <path d="M-26 14 C-18 28 -10 30 -6 22 Z" fill="#21513b" />
            <path d="M26 14 C18 28 10 30 6 22 Z" fill="#21513b" />
            <path d="M0 -34 C-22 -38 -38 -18 -29 4 C-20 18 0 12 0 12 C0 12 20 18 29 4 C38 -18 22 -38 0 -34 Z" fill="url(#gf-rose-${p.variant}-o)" />
            <path d="M-32 -8 C-38 14 -24 32 -4 30 C10 28 14 10 14 10 C14 10 -6 -6 -32 -8 Z" fill="url(#gf-rose-${p.variant}-o)" />
            <path d="M32 -8 C38 14 24 32 4 30 C-10 28 -14 10 -14 10 C-14 10 6 -6 32 -8 Z" fill="url(#gf-rose-${p.variant}-o)" />
            <path d="M-20 18 C-8 36 12 38 22 20 C26 8 12 -2 0 -2 C-12 -2 -26 6 -20 18 Z" fill="url(#gf-rose-${p.variant}-m)" />
            <path d="M0 -24 C-16 -26 -24 -10 -16 4 C-8 16 8 16 16 4 C24 -10 16 -26 0 -24 Z" fill="url(#gf-rose-${p.variant}-m)" />
            <path d="M-16 -2 C-18 14 -4 20 9 16 C18 12 18 -2 6 -10 C-2 -14 -14 -10 -16 -2 Z" fill="url(#gf-rose-${p.variant}-i)" />
            <path d="M-7 -6 C-11 2 -6 11 2 10 C11 9 13 -1 6 -7 C1 -12 -5 -10 -7 -6 Z" fill="${p.core}" />
            <path d="M-4 -2 C-6 2 -2 6 2 5 C6 4 6 -1 2 -4" fill="none" stroke="rgba(255,248,252,0.58)" stroke-width="1.3" stroke-linecap="round" />
            <path d="M-15 -14 C-6 -22 8 -22 15 -13" fill="none" stroke="rgba(255,246,248,0.4)" stroke-width="1.2" stroke-linecap="round" />
          </g>
          <ellipse class="tulip-hit-box" cx="60" cy="72" rx="38" ry="38" role="button" tabindex="0" aria-label="Tap ${p.label} to wake its glow" />
        </svg>
      `;
    }

    function svgLily(p) {
      return `
        <svg class="tulip-svg" viewBox="0 0 140 260" aria-hidden="false">
          <path class="t-stem" pathLength="100" d="M70 260 C68 206, 73 152, 70 86" fill="none" stroke="url(#g2-stem-grad)" stroke-width="4.4" stroke-linecap="round" />
          <path class="t-leaf" d="M69 216 C38 200, 18 176, 12 152 C34 158, 54 176, 69 202 Z" fill="url(#g2-leaf-left)" />
          <path class="t-leaf" d="M71 196 C102 180, 122 156, 128 132 C106 138, 86 156, 71 182 Z" fill="url(#g2-leaf-right)" />
          <path class="t-leaf" d="M69 162 C44 148, 28 130, 24 114 C44 120, 58 134, 69 152 Z" fill="url(#g2-leaf-left)" opacity="0.88" />
          <g class="t-head" transform="translate(70 72)">
            <circle class="t-glow" cx="0" cy="0" r="52" fill="url(#${p.coreId})" />
            <path d="M0 0 C-14 -18 -20 -44 0 -58 C20 -44 14 -18 0 0 Z" transform="rotate(60)" fill="url(#gf-lily-${p.variant})" opacity="0.92" />
            <path d="M0 0 C-14 -18 -20 -44 0 -58 C20 -44 14 -18 0 0 Z" transform="rotate(180)" fill="url(#gf-lily-${p.variant})" opacity="0.9" />
            <path d="M0 0 C-14 -18 -20 -44 0 -58 C20 -44 14 -18 0 0 Z" transform="rotate(300)" fill="url(#gf-lily-${p.variant})" opacity="0.92" />
            <path d="M0 0 C-16 -18 -18 -46 0 -62 C18 -46 16 -18 0 0 Z" transform="rotate(0)" fill="url(#gf-lily-${p.variant})" />
            <path d="M0 0 C-16 -18 -18 -46 0 -62 C18 -46 16 -18 0 0 Z" transform="rotate(120)" fill="url(#gf-lily-${p.variant})" />
            <path d="M0 0 C-16 -18 -18 -46 0 -62 C18 -46 16 -18 0 0 Z" transform="rotate(240)" fill="url(#gf-lily-${p.variant})" />
            <path d="M0 0 L0 -46 M0 0 L38 22 M0 0 L-38 22" stroke="${p.vein}" stroke-width="1.3" stroke-linecap="round" opacity="0.45" />
            <circle cx="-5" cy="-12" r="1.4" fill="${p.spot}" opacity="0.7" />
            <circle cx="6" cy="-14" r="1.3" fill="${p.spot}" opacity="0.65" />
            <circle cx="11" cy="5" r="1.4" fill="${p.spot}" opacity="0.7" />
            <circle cx="-12" cy="7" r="1.3" fill="${p.spot}" opacity="0.65" />
            <circle cx="2" cy="14" r="1.2" fill="${p.spot}" opacity="0.6" />
            <path d="M0 0 Q-6 -14 -12 -22 M0 0 Q6 -16 14 -20 M0 0 Q-14 -4 -22 -2 M0 0 Q14 -2 20 8 M0 0 Q-4 14 -8 24" fill="none" stroke="rgba(255,248,240,0.88)" stroke-width="1.3" stroke-linecap="round" />
            <ellipse cx="-12" cy="-22" rx="3.4" ry="1.8" transform="rotate(-35 -12 -22)" fill="#e89a38" />
            <ellipse cx="14" cy="-20" rx="3.4" ry="1.8" transform="rotate(35 14 -20)" fill="#e89a38" />
            <ellipse cx="-22" cy="-2" rx="3.2" ry="1.7" transform="rotate(15 -22 -2)" fill="#e89a38" />
            <ellipse cx="20" cy="8" rx="3.2" ry="1.7" transform="rotate(-25 20 8)" fill="#e89a38" />
            <ellipse cx="-8" cy="24" rx="3.2" ry="1.7" transform="rotate(60 -8 24)" fill="#e89a38" />
            <circle cx="0" cy="0" r="4.2" fill="#e8f3c6" />
          </g>
          <ellipse class="tulip-hit-box" cx="70" cy="72" rx="50" ry="50" role="button" tabindex="0" aria-label="Tap ${p.label} to wake its glow" />
        </svg>
      `;
    }

    function svgSunflower(p) {
      let backPetals = "";
      let frontPetals = "";
      for (let i = 0; i < 16; i++) {
        backPetals += `<path d="M0 -18 C-7 -30 -8 -48 0 -56 C8 -48 7 -30 0 -18 Z" transform="rotate(${i * 22.5})" fill="url(#gf-sun-petal-o)" />`;
      }
      for (let i = 0; i < 12; i++) {
        frontPetals += `<path d="M0 -16 C-6 -28 -6 -44 0 -50 C6 -44 6 -28 0 -16 Z" transform="rotate(${i * 30 + 11})" fill="url(#gf-sun-petal-i)" />`;
      }
      return `
        <svg class="tulip-svg" viewBox="0 0 140 290" aria-hidden="false">
          <path class="t-stem" pathLength="100" d="M70 290 C67 224, 73 158, 70 86" fill="none" stroke="url(#g2-stem-grad)" stroke-width="6.4" stroke-linecap="round" />
          <path class="t-leaf" d="M68 230 C34 226, 16 196, 22 172 C46 178, 60 198, 68 230 Z" fill="url(#g2-leaf-left)" />
          <path class="t-leaf" d="M72 198 C106 194, 124 166, 118 142 C94 148, 80 168, 72 198 Z" fill="url(#g2-leaf-right)" />
          <g class="t-head" transform="translate(70 74)">
            <circle class="t-glow" cx="0" cy="0" r="56" fill="url(#gf-core-gold)" />
            ${backPetals}
            ${frontPetals}
            <circle cx="0" cy="0" r="22" fill="url(#gf-sun-core)" />
            <circle cx="0" cy="0" r="18" fill="none" stroke="rgba(218,158,64,0.38)" stroke-width="2" stroke-dasharray="2.5 3.5" />
            <circle cx="0" cy="0" r="11" fill="none" stroke="rgba(168,108,38,0.45)" stroke-width="1.8" stroke-dasharray="2 3" />
            <circle cx="-4" cy="-5" r="2.2" fill="rgba(255,212,120,0.22)" />
          </g>
          <ellipse class="tulip-hit-box" cx="70" cy="74" rx="52" ry="52" role="button" tabindex="0" aria-label="Tap ${p.label} to wake its glow" />
        </svg>
      `;
    }

    function svgLotus(p) {
      return `
        <svg class="tulip-svg" viewBox="0 0 150 110" aria-hidden="false">
          <ellipse cx="75" cy="84" rx="68" ry="16" fill="none" stroke="rgba(255,220,238,0.26)" stroke-width="1.2" />
          <ellipse cx="75" cy="84" rx="56" ry="13" fill="url(#gf-lilypad)" />
          <path d="M75 84 L126 78 L112 91 Z" fill="#0d221c" opacity="0.72" />
          <g class="t-head" transform="translate(75 68)">
            <circle class="t-glow" cx="0" cy="-12" r="46" fill="url(#${p.coreId})" />
            <path d="M0 10 C-26 10 -46 -6 -40 -26 C-20 -18 -6 -4 0 10 Z" fill="url(#gf-lotus-${p.variant})" opacity="0.9" />
            <path d="M0 10 C26 10 46 -6 40 -26 C20 -18 6 -4 0 10 Z" fill="url(#gf-lotus-${p.variant})" opacity="0.9" />
            <path d="M0 8 C-20 -2 -26 -28 0 -46 C26 -28 20 -2 0 8 Z" fill="url(#gf-lotus-${p.variant})" opacity="0.94" />
            <path d="M0 12 C-22 8 -34 -12 -24 -34 C-10 -22 -2 -6 0 12 Z" fill="url(#gf-lotus-${p.variant})" />
            <path d="M0 12 C22 8 34 -12 24 -34 C10 -22 2 -6 0 12 Z" fill="url(#gf-lotus-${p.variant})" />
            <path d="M0 14 C-16 6 -16 -18 0 -36 C16 -18 16 6 0 14 Z" fill="url(#gf-lotus-${p.variant})" />
            <ellipse cx="0" cy="-4" rx="9" ry="4" fill="#f7c86b" opacity="0.9" />
            <circle cx="0" cy="-5" r="2.2" fill="#fff6cf" />
          </g>
          <ellipse class="tulip-hit-box" cx="75" cy="58" rx="50" ry="38" role="button" tabindex="0" aria-label="Tap ${p.label} to wake its glow" />
        </svg>
      `;
    }

    function svgLavender(p) {
      let florets = "";
      for (let i = 0; i < 8; i++) {
        const y = 96 - i * 9.5;
        const w = 10 - i * 0.65;
        const h = 5.4 - i * 0.22;
        florets += `
          <ellipse cx="${(35 - w * 0.65).toFixed(1)}" cy="${y.toFixed(1)}" rx="${(w * 0.68).toFixed(1)}" ry="${h.toFixed(1)}" transform="rotate(-28 ${(35 - w * 0.65).toFixed(1)} ${y.toFixed(1)})" fill="url(#gf-lav-bud)" />
          <ellipse cx="${(35 + w * 0.65).toFixed(1)}" cy="${(y - 2).toFixed(1)}" rx="${(w * 0.68).toFixed(1)}" ry="${h.toFixed(1)}" transform="rotate(28 ${(35 + w * 0.65).toFixed(1)} ${(y - 2).toFixed(1)})" fill="url(#gf-lav-bud)" />
        `;
      }
      return `
        <svg class="tulip-svg" viewBox="0 0 70 250" aria-hidden="false">
          <path class="t-stem" pathLength="100" d="M35 250 C34 190, 36 120, 35 28" fill="none" stroke="url(#g2-stem-grad)" stroke-width="3.2" stroke-linecap="round" />
          <path class="t-leaf" d="M34 218 C22 198, 16 174, 18 152 C26 168, 32 188, 34 218 Z" fill="#4f7e6c" opacity="0.88" />
          <path class="t-leaf" d="M36 208 C48 188, 54 166, 52 146 C44 162, 38 182, 36 208 Z" fill="#3f6b5a" opacity="0.88" />
          <g class="t-head">
            <circle class="t-glow" cx="35" cy="58" r="28" fill="url(#g2-core-purple)" />
            ${florets}
            <ellipse cx="35" cy="18" rx="4.2" ry="7.2" fill="#e5d1ff" />
          </g>
          <ellipse class="tulip-hit-box" cx="35" cy="60" rx="22" ry="48" role="button" tabindex="0" aria-label="Tap ${p.label} to wake its glow" />
        </svg>
      `;
    }

    function svgDaisy(p) {
      let petals = "";
      for (let i = 0; i < 12; i++) {
        petals += `<ellipse cx="0" cy="-22" rx="4.8" ry="13.5" transform="rotate(${i * 30})" fill="${p.petal}" />`;
      }
      return `
        <svg class="tulip-svg" viewBox="0 0 100 220" aria-hidden="false">
          <path class="t-stem" pathLength="100" d="M50 220 C49 170, 52 124, 50 74" fill="none" stroke="url(#g2-stem-grad)" stroke-width="3.6" stroke-linecap="round" />
          <path class="t-leaf" d="M49 178 C32 172, 24 158, 28 144 C38 150, 46 162, 49 178 Z" fill="url(#g2-leaf-left)" />
          <path class="t-leaf" d="M51 164 C68 158, 76 144, 72 130 C62 136, 54 148, 51 164 Z" fill="url(#g2-leaf-right)" />
          <g class="t-head" transform="translate(50 64)">
            <circle class="t-glow" cx="0" cy="0" r="36" fill="url(#gf-core-white)" />
            ${petals}
            <circle cx="0" cy="0" r="10.5" fill="#f3be49" />
            <circle cx="-2.5" cy="-2.5" r="5" fill="#ffe48c" opacity="0.58" />
          </g>
          <ellipse class="tulip-hit-box" cx="50" cy="64" rx="34" ry="34" role="button" tabindex="0" aria-label="Tap ${p.label} to wake its glow" />
        </svg>
      `;
    }

    function svgCosmos(p) {
      let petals = "";
      for (let i = 0; i < 8; i++) {
        petals += `<path d="M0 -8 C-11 -22 -14 -38 -4 -41 L0 -37 L4 -41 C14 -38 11 -22 0 -8 Z" transform="rotate(${i * 45})" fill="url(#gf-cosmos-${p.variant})" />`;
      }
      return `
        <svg class="tulip-svg" viewBox="0 0 110 235" aria-hidden="false">
          <path class="t-stem" pathLength="100" d="M55 235 C52 178, 59 124, 55 72" fill="none" stroke="url(#g2-stem-grad)" stroke-width="3.2" stroke-linecap="round" />
          <path class="t-leaf" d="M54 176 L34 156 M54 176 L30 168 M56 160 L78 140 M56 160 L82 154" stroke="#3c7a5c" stroke-width="2" stroke-linecap="round" />
          <g class="t-head" transform="translate(55 68)">
            <circle class="t-glow" cx="0" cy="0" r="42" fill="url(#${p.coreId})" />
            ${petals}
            <circle cx="0" cy="0" r="8.2" fill="#e8aa32" />
            <circle cx="-2" cy="-2" r="3.4" fill="#ffe794" opacity="0.7" />
          </g>
          <ellipse class="tulip-hit-box" cx="55" cy="68" rx="38" ry="38" role="button" tabindex="0" aria-label="Tap ${p.label} to wake its glow" />
        </svg>
      `;
    }

    function svgBabysBreath(p) {
      const dots = [
        [60, 48, 4.6], [42, 60, 3.8], [78, 56, 4.1], [28, 78, 3.3],
        [92, 74, 3.5], [52, 74, 3.2], [70, 72, 3.4], [48, 36, 3.6],
        [74, 34, 3.7], [36, 44, 2.9], [86, 42, 3.0], [60, 26, 3.8],
        [44, 92, 2.9], [78, 92, 3.1]
      ];
      return `
        <svg class="tulip-svg" viewBox="0 0 120 205" aria-hidden="false">
          <path class="t-stem" pathLength="100" d="M60 205 C59 162, 61 118, 60 50" fill="none" stroke="rgba(96,148,122,0.82)" stroke-width="2.4" stroke-linecap="round" />
          <g class="t-head">
            <path d="M60 122 L28 78 M60 116 L92 74 M60 98 L42 60 M60 96 L78 56 M60 72 L48 36 M60 70 L74 34 M42 60 L36 44 M78 56 L86 42 M60 50 L60 26" fill="none" stroke="rgba(126,174,148,0.72)" stroke-width="1.4" stroke-linecap="round" />
            <circle class="t-glow" cx="60" cy="60" r="38" fill="url(#gf-core-white)" />
            ${dots
              .map(
                ([cx, cy, r]) =>
                  `<circle cx="${cx}" cy="${cy}" r="${r + 2.8}" fill="rgba(255,244,249,0.2)" />
                   <circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff8fc" />`
              )
              .join("")}
          </g>
          <ellipse class="tulip-hit-box" cx="60" cy="60" rx="38" ry="38" role="button" tabindex="0" aria-label="Tap ${p.label} to wake its glow" />
        </svg>
      `;
    }

    function createGardenItems() {
      const items = [];

      const tulipPalettes = [
        { variant: "blush", label: "Blush tulip", spark: "#ffd8e7", glow: "rgba(255, 200, 222, 0.92)", isPurple: false },
        { variant: "rose", label: "Rose tulip", spark: "#f49abf", glow: "rgba(244, 154, 191, 0.9)", isPurple: false },
        { variant: "lavender", label: "Lavender tulip", spark: "#cfb0f6", glow: "rgba(201, 167, 245, 0.88)", isPurple: true },
        { variant: "plum", label: "Plum tulip", spark: "#d39be6", glow: "rgba(211, 155, 230, 0.88)", isPurple: true },
        { variant: "berry", label: "Berry tulip", spark: "#ec8ab5", glow: "rgba(236, 138, 181, 0.9)", isPurple: false },
        { variant: "orchid", label: "Orchid tulip", spark: "#d8a8f4", glow: "rgba(216, 168, 244, 0.88)", isPurple: true },
        { variant: "pearl", label: "Pearl tulip", spark: "#fbc4d8", glow: "rgba(251, 196, 216, 0.9)", isPurple: false },
        { variant: "peach", label: "Peach tulip", spark: "#fbc4b0", glow: "rgba(251, 196, 176, 0.9)", isPurple: false },
        { variant: "champagne", label: "Champagne tulip", spark: "#fce8dc", glow: "rgba(252, 232, 220, 0.9)", isPurple: false }
      ];

      const rosePalettes = [
        { variant: "crimson", core: "#340417", label: "Crimson rose", spark: "#f47fa8", glow: "rgba(244, 127, 168, 0.92)", coreId: "g2-core-pink" },
        { variant: "blush", core: "#781b48", label: "Blush pink rose", spark: "#f9a9cb", glow: "rgba(249, 169, 203, 0.92)", coreId: "g2-core-pink" },
        { variant: "cream", core: "#ad4b6d", label: "Cream blush rose", spark: "#fff0f4", glow: "rgba(255, 228, 238, 0.92)", coreId: "gf-core-white" },
        { variant: "mauve", core: "#431756", label: "Lavender rose", spark: "#d49be9", glow: "rgba(212, 155, 233, 0.9)", coreId: "g2-core-purple" },
        { variant: "peach", core: "#7e2b2f", label: "Peach rose", spark: "#ffc3b0", glow: "rgba(255, 195, 176, 0.9)", coreId: "gf-core-gold" }
      ];

      const lilyPalettes = [
        { variant: "ivory", vein: "#d49ab6", spot: "#b85080", label: "White lily", spark: "#fff4f9", glow: "rgba(255, 240, 248, 0.95)", coreId: "gf-core-white" },
        { variant: "pink", vein: "#b02660", spot: "#7e123e", label: "Pink stargazer lily", spark: "#fbd2e4", glow: "rgba(248, 172, 208, 0.94)", coreId: "g2-core-pink" },
        { variant: "lav", vein: "#683c9c", spot: "#4d2878", label: "Lavender lily", spark: "#eadbff", glow: "rgba(216, 186, 255, 0.94)", coreId: "g2-core-purple" }
      ];

      const cosmosPalettes = [
        { variant: "pink", label: "Pink cosmos", spark: "#f484bc", glow: "rgba(244, 132, 188, 0.9)", coreId: "g2-core-pink" },
        { variant: "lilac", label: "Lilac cosmos", spark: "#c392f2", glow: "rgba(195, 146, 242, 0.9)", coreId: "g2-core-purple" },
        { variant: "coral", label: "Coral cosmos", spark: "#f28c88", glow: "rgba(242, 140, 136, 0.9)", coreId: "gf-core-gold" }
      ];

      function assignDepth(layerRoll, type) {
        if (type === "lotus") {
          return { bucket: "front", depth: "lotus", bottom: rand(1.0, 5.2), bottomDt: rand(1.4, 5.8), h: rand(9.5, 12.8), hDt: rand(11, 14.5), z: Math.round(rand(52, 60)) };
        }
        if (layerRoll === 0) {
          return { bucket: "back", depth: "back", bottom: rand(13.5, 19.5), bottomDt: rand(14.5, 20.5), h: rand(15, 22), hDt: rand(19, 27), z: Math.round(rand(1, 14)) };
        }
        if (layerRoll === 1) {
          return { bucket: "back", depth: "mid", bottom: rand(8.0, 14.0), bottomDt: rand(9.0, 15.0), h: rand(19, 27), hDt: rand(24, 33), z: Math.round(rand(15, 32)) };
        }
        return { bucket: "front", depth: "front", bottom: rand(1.0, 9.0), bottomDt: rand(2.0, 10.0), h: rand(21, 30), hDt: rand(26, 36), z: Math.round(rand(33, 50)) };
      }

      spreadX(COUNTS.tulips).forEach((x, i) => {
        const pal = tulipPalettes[i % tulipPalettes.length];
        const d = assignDepth(i % 3, "tulip");
        items.push({
          bucket: d.bucket,
          html: wrapSlot(svgTulip(pal), { ...d, type: "tulip", x, tilt: rand(-14, 14), swayDur: rand(4.8, 7.2), swayDelay: -rand(0, 6), swayAmp: rand(1.6, 3.0), bloomDelay: rand(0.08, 1.55), glow: pal.glow, spark: pal.spark, note: pick(NOTES) })
        });
      });

      spreadX(COUNTS.lilies, 3, 97).forEach((x, i) => {
        const pal = lilyPalettes[i % lilyPalettes.length];
        const d = assignDepth(i % 2 === 0 ? 1 : 2, "lily");
        d.h += 2.5;
        d.hDt += 3.2;
        items.push({
          bucket: d.bucket,
          html: wrapSlot(svgLily(pal), { ...d, type: "lily", x, tilt: rand(-11, 11), swayDur: rand(5.2, 7.4), swayDelay: -rand(0, 6), swayAmp: rand(1.5, 2.7), bloomDelay: rand(0.15, 1.65), glow: pal.glow, spark: pal.spark, note: pick(NOTES) })
        });
      });

      spreadX(COUNTS.roses).forEach((x, i) => {
        const pal = rosePalettes[i % rosePalettes.length];
        const d = assignDepth(i % 3, "rose");
        items.push({
          bucket: d.bucket,
          html: wrapSlot(svgRose(pal), { ...d, type: "rose", x, tilt: rand(-13, 13), swayDur: rand(4.9, 7.0), swayDelay: -rand(0, 6), swayAmp: rand(1.5, 2.8), bloomDelay: rand(0.12, 1.7), glow: pal.glow, spark: pal.spark, note: pick(NOTES) })
        });
      });

      spreadX(COUNTS.sunflowers, 4, 96).forEach((x, i) => {
        const d = assignDepth(i % 2 === 0 ? 0 : 1, "sunflower");
        d.h += 4.5;
        d.hDt += 5.5;
        items.push({
          bucket: d.bucket,
          html: wrapSlot(svgSunflower({ label: "Sunflower" }), { ...d, type: "sunflower", x, tilt: rand(-9, 9), swayDur: rand(5.8, 7.8), swayDelay: -rand(0, 6), swayAmp: rand(1.2, 2.3), bloomDelay: rand(0.2, 1.45), glow: "rgba(255, 214, 102, 0.9)", spark: "#ffd966", note: pick(NOTES) })
        });
      });

      spreadX(COUNTS.lotus, 6, 94).forEach((x, i) => {
        const variant = i % 2 === 0 ? "pink" : "white";
        const d = assignDepth(2, "lotus");
        items.push({
          bucket: "front",
          html: wrapSlot(svgLotus({ variant, label: variant === "pink" ? "Pink lotus" : "White lotus", coreId: variant === "pink" ? "g2-core-pink" : "gf-core-white" }), {
            ...d, type: "lotus", x, tilt: rand(-3, 3), swayDur: rand(6.2, 8.6), swayDelay: -rand(0, 6), swayAmp: rand(0.7, 1.4), bloomDelay: rand(0.35, 1.65),
            glow: variant === "pink" ? "rgba(255, 186, 218, 0.92)" : "rgba(255, 240, 250, 0.92)",
            spark: variant === "pink" ? "#ffd8e7" : "#f5dff5", note: pick(NOTES)
          })
        });
      });

      spreadX(COUNTS.lavender).forEach((x, i) => {
        const d = assignDepth(i % 2 === 0 ? 0 : 1, "lavender");
        d.h += 2.5;
        d.hDt += 3.0;
        items.push({
          bucket: d.bucket,
          html: wrapSlot(svgLavender({ label: "Lavender" }), { ...d, type: "lavender", x, tilt: rand(-15, 15), swayDur: rand(4.4, 6.4), swayDelay: -rand(0, 6), swayAmp: rand(2.0, 3.6), bloomDelay: rand(0.1, 1.5), glow: "rgba(201, 167, 245, 0.88)", spark: "#dec7ff", note: pick(NOTES) })
        });
      });

      spreadX(COUNTS.daisies).forEach((x, i) => {
        const petal = i % 3 === 0 ? "#fff2f6" : "#fffdf8";
        const d = assignDepth(i % 3 === 0 ? 1 : 2, "daisy");
        d.h -= 2.5;
        d.hDt -= 3.0;
        items.push({
          bucket: d.bucket,
          html: wrapSlot(svgDaisy({ petal, label: "Daisy" }), { ...d, type: "daisy", x, tilt: rand(-14, 14), swayDur: rand(4.5, 6.6), swayDelay: -rand(0, 6), swayAmp: rand(1.8, 3.2), bloomDelay: rand(0.18, 1.75), glow: "rgba(255, 244, 214, 0.9)", spark: "#fff4d6", note: pick(NOTES) })
        });
      });

      spreadX(COUNTS.cosmos).forEach((x, i) => {
        const pal = cosmosPalettes[i % cosmosPalettes.length];
        const d = assignDepth(i % 3, "cosmos");
        items.push({
          bucket: d.bucket,
          html: wrapSlot(svgCosmos(pal), { ...d, type: "cosmos", x, tilt: rand(-15, 15), swayDur: rand(4.6, 6.8), swayDelay: -rand(0, 6), swayAmp: rand(1.9, 3.4), bloomDelay: rand(0.14, 1.75), glow: pal.glow, spark: pal.spark, note: pick(NOTES) })
        });
      });

      spreadX(COUNTS.babysbreath, 3, 97).forEach((x, i) => {
        const d = assignDepth(i % 2 === 0 ? 0 : 1, "babysbreath");
        d.h -= 1.5;
        d.hDt -= 2.0;
        items.push({
          bucket: d.bucket,
          html: wrapSlot(svgBabysBreath({ label: "Baby's breath" }), { ...d, type: "babysbreath", x, tilt: rand(-10, 10), swayDur: rand(5.2, 7.2), swayDelay: -rand(0, 6), swayAmp: rand(1.4, 2.5), bloomDelay: rand(0.22, 1.8), glow: "rgba(255, 246, 250, 0.92)", spark: "#fff8fc", note: pick(NOTES) })
        });
      });

      return shuffle(items);
    }

    function buildGrass() {
      if (!bladesLayer) return;
      const makeBlades = (count, minH, maxH, colors) => {
        let paths = "";
        for (let i = 0; i < count; i++) {
          const x = (i / (count - 1)) * 1220 - 10;
          const h = minH + Math.random() * (maxH - minH);
          const lean = (Math.random() - 0.5) * 34;
          const w = 6 + Math.random() * 8;
          const color = colors[i % colors.length];
          paths += `<path d="M${(x - w).toFixed(1)} 164 Q${(x + lean * 0.45).toFixed(1)} ${(164 - h * 0.6).toFixed(1)} ${(x + lean).toFixed(1)} ${(164 - h).toFixed(1)} Q${(x + lean * 0.55 + w * 0.4).toFixed(1)} ${(164 - h * 0.55).toFixed(1)} ${(x + w).toFixed(1)} 164 Z" fill="${color}" />`;
        }
        return paths;
      };
      const groupA = makeBlades(54, 42, 118, ["#0d261d", "#14382b", "#102d22"]);
      const groupB = makeBlades(42, 26, 86, ["#164232", "#1e513e", "#0c221a"]);
      bladesLayer.innerHTML = `<svg class="blades-svg" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true"><g class="blade-group blade-group--a">${groupA}</g><g class="blade-group blade-group--b">${groupB}</g></svg>`;
    }

    function buildFireflies() {
      if (!firefliesLayer) return;
      const colors = ["rgba(255, 224, 158, 0.92)", "rgba(255, 212, 232, 0.88)", "rgba(216, 186, 255, 0.85)"];
      let html = "";
      for (let i = 0; i < 28; i++) {
        const fx = (4 + Math.random() * 92).toFixed(1) + "%";
        const fy = (36 + Math.random() * 54).toFixed(1) + "%";
        const fs = (2.8 + Math.random() * 3.4).toFixed(1) + "px";
        const fc = colors[i % colors.length];
        const fdur = (6.5 + Math.random() * 5.5).toFixed(1) + "s";
        const fpulse = (2.6 + Math.random() * 2.4).toFixed(1) + "s";
        const fdelay = (-Math.random() * 6).toFixed(1) + "s";
        const fdx = ((Math.random() - 0.5) * 34).toFixed(0) + "px";
        const fdy = (12 + Math.random() * 26).toFixed(0) + "px";
        html += `<span class="firefly" style="--fx:${fx};--fy:${fy};--fs:${fs};--fc:${fc};--fdur:${fdur};--fpulse:${fpulse};--fdelay:${fdelay};--fdx:${fdx};--fdy:${fdy};"></span>`;
      }
      firefliesLayer.innerHTML = html;
    }

    function populateGarden() {
      const items = createGardenItems();
      if (backLayer) backLayer.innerHTML = items.filter((i) => i.bucket === "back").map((i) => i.html).join("");
      if (frontLayer) frontLayer.innerHTML = items.filter((i) => i.bucket === "front").map((i) => i.html).join("");
    }

    function wakeFlower(slot, evt) {
      if (!slot) return;
      slot.classList.add("is-glowing");
      slot.classList.remove("is-nodding");
      void slot.offsetWidth;
      slot.classList.add("is-nodding");

      const rect = slot.getBoundingClientRect();
      const cx = evt && typeof evt.clientX === "number" && evt.clientX > 0 ? evt.clientX : rect.left + rect.width * 0.5;
      const cy = evt && typeof evt.clientY === "number" && evt.clientY > 0 ? evt.clientY : rect.top + rect.height * 0.28;
      Atmosphere.burstAt(cx, cy, slot.dataset.spark || "#ffd8e7", 11);
      AudioEngine.playChime(Number(slot.dataset.note) || 659.25);

      if (nodTimers.has(slot)) {
        window.clearTimeout(nodTimers.get(slot));
        nodTimers.delete(slot);
      }
      window.clearTimeout(slot._nodTimer);
      const timerId = window.setTimeout(() => {
        nodTimers.delete(slot);
        slot._nodTimer = null;
        slot.classList.remove("is-nodding");
      }, 950);
      slot._nodTimer = timerId;
      nodTimers.set(slot, timerId);
    }

    function clearNodTimers() {
      nodTimers.forEach((timerId, slot) => {
        window.clearTimeout(timerId);
        if (slot) {
          slot._nodTimer = null;
          slot.classList.remove("is-nodding");
        }
      });
      nodTimers.clear();
    }

    function clearTimers() {
      if (bloomRafId) {
        window.cancelAnimationFrame(bloomRafId);
        bloomRafId = 0;
      }
      if (bloomTimer !== null) {
        window.clearTimeout(bloomTimer);
        bloomTimer = null;
      }
      if (parallaxRafId) {
        window.cancelAnimationFrame(parallaxRafId);
        parallaxRafId = 0;
      }
      parallaxTicking = false;
      clearNodTimers();
    }

    function bindParallax() {
      if (parallaxBound || !stage || prefersReducedMotion) return;
      parallaxBound = true;
      const layers = $$("[data-parallax]", stage);
      let tx = 0, ty = 0, cx = 0, cy = 0;
      function apply() {
        parallaxRafId = 0;
        const scene2 = $("#scene-2");
        if (!sceneActive || !scene2 || !scene2.classList.contains("is-active") || scene2.classList.contains("g3d-active")) {
          parallaxTicking = false;
          return;
        }
        cx += (tx - cx) * 0.08;
        cy += (ty - cy) * 0.08;
        layers.forEach((el) => {
          const depth = Number(el.dataset.parallax) || 0;
          el.style.transform = `translate3d(${(cx * depth).toFixed(2)}px, ${(cy * depth * 0.45).toFixed(2)}px, 0)`;
        });
        if (Math.abs(tx - cx) > 0.08 || Math.abs(ty - cy) > 0.08) {
          parallaxRafId = window.requestAnimationFrame(apply);
        } else {
          parallaxTicking = false;
        }
      }
      window.addEventListener("pointermove", (e) => {
        const scene2 = $("#scene-2");
        if (!sceneActive || !scene2 || !scene2.classList.contains("is-active") || scene2.classList.contains("g3d-active")) return;
        tx = (e.clientX / window.innerWidth - 0.5) * -20;
        ty = (e.clientY / window.innerHeight - 0.5) * -12;
        if (!parallaxTicking) {
          parallaxTicking = true;
          parallaxRafId = window.requestAnimationFrame(apply);
        }
      }, { passive: true });
    }

    function build() {
      if (built || !stage) return;
      built = true;
      if (whisperEl) whisperEl.textContent = "Tap any flower to wake its glow";
      injectExtraDefs();
      injectPondSheen();
      populateGarden();
      buildGrass();
      buildFireflies();

      stage.addEventListener("click", (e) => {
        const hit = e.target.closest(".tulip-hit-box");
        if (!hit) return;
        e.stopPropagation();
        wakeFlower(hit.closest(".tulip-slot"), e);
      });

      stage.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const hit = e.target.closest(".tulip-hit-box");
        if (!hit) return;
        e.preventDefault();
        wakeFlower(hit.closest(".tulip-slot"), null);
      });

      bindParallax();
    }

    function enter() {
      build();
      sceneActive = true;
      if (!stage) return;
      if (bloomRafId) {
        window.cancelAnimationFrame(bloomRafId);
        bloomRafId = 0;
      }
      if (bloomTimer !== null) {
        window.clearTimeout(bloomTimer);
        bloomTimer = null;
      }
      stage.classList.remove("is-blooming");
      bloomRafId = window.requestAnimationFrame(() => {
        bloomRafId = 0;
        if (!sceneActive) return;
        bloomTimer = window.setTimeout(() => {
          bloomTimer = null;
          if (!sceneActive) return;
          stage.classList.add("is-blooming");
        }, 60);
      });
    }

    function leave() {
      sceneActive = false;
      clearTimers();
    }

    function reset() {
      sceneActive = false;
      clearTimers();
      if (!stage) return;
      stage.classList.remove("is-blooming");
      populateGarden();
    }

    return { build, enter, leave, reset };
  })();

  /* ==========================================================================
     4. SCENE 03 — OLD SVG BOUQUET REMOVED (Handled by bouquet3d.js)
     ========================================================================== */

  const BouquetScene = { build() {}, enter() {}, leave() {}, reset() {} };

  /* ==========================================================================
     5. SCENE 04 — 3D ENVELOPE, BREAKING WAX SEAL & TYPEWRITER LOVE LETTER
     ========================================================================== */

  const LetterScene = (() => {
    const sceneEl = $("#scene-4");
    const motesLayer = $("#envelope-motes");
    const showcase = $("#letter-showcase");
    const envelopeWrap = $("#envelope-wrap");
    const envelope3d = $("#envelope-3d");
    const flapEl = $("#env-flap");
    const sealBtn = $("#wax-seal-btn");
    const peekToEl = $("#env-peek-to");
    const letterCard = $("#letter-card");
    const dateEl = $("#letter-date");
    const salutationEl = $("#letter-salutation");
    const bodyEl = $("#letter-body");
    const scrollEl = $("#letter-body-scroll");
    const signoffEl = $("#letter-signoff");
    const closingEl = $("#letter-closing");
    const signatureEl = $("#letter-signature");
    const skipBtn = $("#btn-skip-typing");
    const foldBtn = $("#btn-fold-letter");
    const whisperEl = $("#letter-whisper");

    let built = false;
    let sceneActive = false;
    let isOpened = false;
    let isTyping = false;
    let isFinished = false;
    let isFolding = false;
    let tiltBound = false;
    let timers = [];
    let typeTimer = null;
    let pIndex = 0;
    let cIndex = 0;
    let cursorEl = null;
    let currentTextNode = null;

    function clearAllTimers() {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
      window.clearTimeout(typeTimer);
      typeTimer = null;
    }

    function schedule(fn, delay) {
      const id = window.setTimeout(() => {
        const idx = timers.indexOf(id);
        if (idx !== -1) timers.splice(idx, 1);
        fn();
      }, delay);
      timers.push(id);
      return id;
    }

    function setWhisper(text) {
      if (whisperEl) whisperEl.textContent = text;
    }

    function buildMotes() {
      if (!motesLayer) return;
      const colors = [
        "rgba(242, 200, 178, 0.85)",
        "rgba(255, 224, 236, 0.78)",
        "rgba(230, 184, 162, 0.76)"
      ];
      let html = "";
      for (let i = 0; i < 16; i++) {
        const emx = (8 + Math.random() * 84).toFixed(1) + "%";
        const emy = (22 + Math.random() * 68).toFixed(1) + "%";
        const ems = (2.4 + Math.random() * 3.0).toFixed(1) + "px";
        const emc = colors[i % colors.length];
        const emdur = (6.8 + Math.random() * 5.2).toFixed(1) + "s";
        const emdelay = (-Math.random() * 6).toFixed(1) + "s";
        const mdx = ((Math.random() - 0.5) * 28).toFixed(0) + "px";
        html += `<span class="env-mote" style="--emx:${emx};--emy:${emy};--ems:${ems};--emc:${emc};--emdur:${emdur};--emdelay:${emdelay};--mdx:${mdx};"></span>`;
      }
      motesLayer.innerHTML = html;
    }

    function bindTilt() {
      if (tiltBound || !envelope3d || prefersReducedMotion) return;
      tiltBound = true;
      window.addEventListener(
        "pointermove",
        (e) => {
          if (!sceneActive || !sceneEl || !sceneEl.classList.contains("is-active") || isOpened) return;
          const rx = 4 + ((e.clientY / window.innerHeight - 0.5) * -10);
          const ry = (e.clientX / window.innerWidth - 0.5) * 14;
          envelope3d.style.setProperty("--env-rx", rx.toFixed(2) + "deg");
          envelope3d.style.setProperty("--env-ry", ry.toFixed(2) + "deg");
        },
        { passive: true }
      );
    }

    function removeCursor() {
      if (cursorEl && cursorEl.parentNode) cursorEl.parentNode.removeChild(cursorEl);
    }

    function revealCompleteLetter() {
      window.clearTimeout(typeTimer);
      typeTimer = null;
      isTyping = false;
      isFinished = true;
      removeCursor();

      if (bodyEl) {
        bodyEl.innerHTML = "";
        LETTER_CONFIG.paragraphs.forEach((txt) => {
          const p = document.createElement("p");
          p.className = "letter-para";
          p.textContent = txt;
          bodyEl.appendChild(p);
        });
      }
      if (signoffEl) signoffEl.classList.add("is-visible");
      if (skipBtn) skipBtn.hidden = true;
      setWhisper("Every word here is true");
    }

    function startTypewriter() {
      if (!bodyEl) return;
      if (prefersReducedMotion) {
        revealCompleteLetter();
        return;
      }

      clearAllTimers();
      bodyEl.innerHTML = "";
      if (signoffEl) signoffEl.classList.remove("is-visible");
      if (skipBtn) skipBtn.hidden = false;
      if (scrollEl) scrollEl.scrollTop = 0;

      pIndex = 0;
      cIndex = 0;
      isTyping = true;
      isFinished = false;

      cursorEl = document.createElement("span");
      cursorEl.className = "letter-cursor";
      cursorEl.setAttribute("aria-hidden", "true");

      const appendNext = () => {
        if (!isTyping) return;
        const paras = LETTER_CONFIG.paragraphs;
        if (pIndex >= paras.length) {
          isTyping = false;
          isFinished = true;
          removeCursor();
          if (skipBtn) skipBtn.hidden = true;
          if (signoffEl) signoffEl.classList.add("is-visible");
          AudioEngine.playChime(783.99);
          setWhisper("Every word here is true");
          if (scrollEl) scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: "smooth" });
          return;
        }

        const text = paras[pIndex];
        if (cIndex === 0) {
          const p = document.createElement("p");
          p.className = "letter-para";
          currentTextNode = document.createTextNode("");
          p.appendChild(currentTextNode);
          p.appendChild(cursorEl);
          bodyEl.appendChild(p);
        }

        const ch = text[cIndex];
        currentTextNode.data += ch;
        cIndex += 1;

        if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 6) {
          scrollEl.scrollTop = scrollEl.scrollHeight;
        }

        let delay = 28;
        if (ch === "." || ch === "!" || ch === "?") delay = 210;
        else if (ch === "," || ch === "—" || ch === ";") delay = 120;
        else if (ch === " ") delay = 22;
        else delay = 22 + Math.random() * 16;

        if (cIndex >= text.length) {
          pIndex += 1;
          cIndex = 0;
          AudioEngine.playChime(587.33 + pIndex * 32);
          typeTimer = window.setTimeout(appendNext, 340);
        } else {
          typeTimer = window.setTimeout(appendNext, delay);
        }
      };

      setWhisper("Take your time reading");
      typeTimer = window.setTimeout(appendNext, 260);
    }

    function openEnvelope(evt) {
      if (isOpened || !envelopeWrap || !sealBtn) return;
      isFolding = false;
      isOpened = true;
      clearAllTimers();

      if (envelope3d) {
        envelope3d.style.setProperty("--env-rx", "0deg");
        envelope3d.style.setProperty("--env-ry", "0deg");
      }

      const rect = sealBtn.getBoundingClientRect();
      const cx = evt && typeof evt.clientX === "number" && evt.clientX > 0 ? evt.clientX : rect.left + rect.width * 0.5;
      const cy = evt && typeof evt.clientY === "number" && evt.clientY > 0 ? evt.clientY : rect.top + rect.height * 0.5;

      sealBtn.classList.add("is-breaking");
      Atmosphere.burstAt(cx, cy, "#f2c6b3", 18);
      AudioEngine.playChime(523.25);
      schedule(() => AudioEngine.playChime(659.25), 160);
      schedule(() => AudioEngine.playChime(783.99), 340);
      setWhisper("Unfolding your letter...");

      if (prefersReducedMotion) {
        envelopeWrap.classList.add("is-open");
        if (showcase) showcase.classList.add("is-reading");
        if (sceneEl) sceneEl.classList.add("is-reading");
        if (letterCard) letterCard.setAttribute("aria-hidden", "false");
        revealCompleteLetter();
        return;
      }

      schedule(() => {
        envelopeWrap.classList.add("is-open");
      }, 220);

      schedule(() => {
        if (!sceneActive) return;
        if (showcase) showcase.classList.add("is-reading");
        if (sceneEl) sceneEl.classList.add("is-reading");
        if (letterCard) letterCard.setAttribute("aria-hidden", "false");
        startTypewriter();
      }, 1220);
    }

    function foldBack() {
      clearAllTimers();
      isOpened = false;
      isTyping = false;
      isFinished = false;
      isFolding = true;
      removeCursor();

      if (showcase) showcase.classList.remove("is-reading");
      if (sceneEl) sceneEl.classList.remove("is-reading");
      if (letterCard) letterCard.setAttribute("aria-hidden", "true");
      if (signoffEl) signoffEl.classList.remove("is-visible");
      if (skipBtn) skipBtn.hidden = true;
      if (bodyEl) bodyEl.innerHTML = "";

      schedule(() => {
        isFolding = false;
        if (envelopeWrap) envelopeWrap.classList.remove("is-open");
        if (sealBtn) sealBtn.classList.remove("is-breaking");
        setWhisper("Tap the wax seal to break it open");
      }, 320);
    }

    function build() {
      if (built || !sceneEl) return;
      built = true;

      if (peekToEl) peekToEl.textContent = `For ${CONFIG.recipient}`;
      if (dateEl) dateEl.textContent = LETTER_CONFIG.dateLabel;
      if (salutationEl) salutationEl.textContent = LETTER_CONFIG.salutation;
      if (closingEl) closingEl.textContent = LETTER_CONFIG.closing;
      if (signatureEl) signatureEl.textContent = LETTER_CONFIG.signature;
      if (skipBtn) skipBtn.hidden = true;

      buildMotes();
      bindTilt();

      if (sealBtn) {
        sealBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          openEnvelope(e);
        });
      }

      if (flapEl) {
        flapEl.addEventListener("click", (e) => {
          if (!isOpened) {
            e.stopPropagation();
            openEnvelope(e);
          }
        });
      }

      if (skipBtn) {
        skipBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          revealCompleteLetter();
        });
      }

      if (foldBtn) {
        foldBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          foldBack();
        });
      }
    }

    function enter() {
      build();
      sceneActive = true;
      if (isOpened && !isFinished && !isTyping) {
        if (envelopeWrap) envelopeWrap.classList.add("is-open");
        if (showcase) showcase.classList.add("is-reading");
        if (sceneEl) sceneEl.classList.add("is-reading");
        if (letterCard) letterCard.setAttribute("aria-hidden", "false");
        revealCompleteLetter();
      }
    }

    function leave(ctx) {
      sceneActive = false;
      clearAllTimers();
      if (ctx && ctx.isReplay) return;
      if (isTyping) {
        revealCompleteLetter();
      } else if (isOpened && !isFinished) {
        // Left mid-unfold before the letter card opened: revert cleanly to sealed state
        // so returning offers a fresh tap and avoids triggering off-scene card observers.
        isOpened = false;
        isFolding = false;
        removeCursor();
        if (showcase) showcase.classList.remove("is-reading");
        if (sceneEl) sceneEl.classList.remove("is-reading");
        if (letterCard) letterCard.setAttribute("aria-hidden", "true");
        if (envelopeWrap) envelopeWrap.classList.remove("is-open");
        if (sealBtn) sealBtn.classList.remove("is-breaking");
        setWhisper("Tap the wax seal to break it open");
      } else if (isFolding) {
        isFolding = false;
        if (envelopeWrap) envelopeWrap.classList.remove("is-open");
        if (sealBtn) sealBtn.classList.remove("is-breaking");
        setWhisper("Tap the wax seal to break it open");
      }
    }

    function reset() {
      sceneActive = false;
      clearAllTimers();
      isOpened = false;
      isTyping = false;
      isFinished = false;
      isFolding = false;
      removeCursor();
      if (showcase) showcase.classList.remove("is-reading");
      if (sceneEl) sceneEl.classList.remove("is-reading");
      if (letterCard) letterCard.setAttribute("aria-hidden", "true");
      if (envelopeWrap) envelopeWrap.classList.remove("is-open");
      if (sealBtn) sealBtn.classList.remove("is-breaking");
      if (signoffEl) signoffEl.classList.remove("is-visible");
      if (skipBtn) skipBtn.hidden = true;
      if (bodyEl) bodyEl.innerHTML = "";
      setWhisper("Tap the wax seal to break it open");
    }

    return { build, enter, leave, reset };
  })();

  /* ==========================================================================
     6. SCENE 05 — FLOATING GLASS MEMORY ORBS & CONSTELLATION
     ========================================================================== */

  const MemoryOrbsScene = (() => {
    const sceneEl = $("#scene-5");
    const motesLayer = $("#orbs-motes");
    const fieldEl = $("#orbs-field");
    const svgEl = $("#orbs-constellation");
    const orbsLayer = $("#orbs-layer");
    const counterEl = $("#orbs-counter");
    const counterText = $("#orbs-counter-text");
    const whisperEl = $("#orbs-whisper");

    const desktopMQ = window.matchMedia("(min-width: 640px)");

    let built = false;
    let sceneActive = false;
    let isDesktop = desktopMQ.matches;
    let activeIdx = -1;
    let modalOpen = false;
    let celebrated = false;
    let revealTimer = null;
    let revealRafId = 0;
    let swapTimer = null;
    let celebrationTimers = [];
    let lastTriggerEl = null;
    const visited = new Set();

    let modalEl = null;
    let cardEl = null;
    let contentEl = null;
    let indexEl = null;
    let badgeEl = null;
    let titleEl = null;
    let noteEl = null;
    let modalWhisperEl = null;
    let dotsEl = null;

    const ICONS = {
      blossom: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.6" fill="currentColor" opacity="0.85"/><path d="M12 3.5c2 0 3 2.5 1.5 5 2.5-1.5 5-.5 5 1.5s-2.5 3-5 1.5c1.5 2.5.5 5-1.5 5s-3-2.5-1.5-5c-2.5 1.5-5 .5-5-1.5s2.5-3 5-1.5C9 6 10 3.5 12 3.5z" fill="currentColor" opacity="0.28"/></svg>`,
      moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a6.5 6.5 0 1 0 10.5 10.5z" fill="currentColor" opacity="0.3"/><path d="M16 4l.6 1.6L18.2 6l-1.6.6L16 8.2l-.6-1.6L13.8 6l1.6-.6z" fill="currentColor"/></svg>`,
      sparkle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 2.5l2 6.8 6.8 2.2-6.8 2-2 7-2-7-6.8-2 6.8-2.2z" fill="currentColor" opacity="0.34"/></svg>`,
      heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 20c-.3 0-.6-.1-.9-.3C6.8 16.2 3.8 13.4 3.8 9.6 3.8 7 5.8 5 8.4 5c1.5 0 2.8.7 3.6 1.9C12.8 5.7 14.1 5 15.6 5c2.6 0 4.6 2 4.6 4.6 0 3.8-3 6.6-7.3 10.1-.3.2-.6.3-.9.3z" fill="currentColor" opacity="0.38"/></svg>`,
      note: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17V6l9-2v11"/><circle cx="7.5" cy="17.5" r="2.5" fill="currentColor" opacity="0.35"/><circle cx="16.5" cy="15.5" r="2.5" fill="currentColor" opacity="0.35"/></svg>`,
      sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="currentColor" opacity="0.35"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></svg>`,
      star: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z" fill="currentColor" opacity="0.32"/></svg>`
    };

    function scheduleCelebration(fn, delay) {
      const id = window.setTimeout(() => {
        const idx = celebrationTimers.indexOf(id);
        if (idx !== -1) celebrationTimers.splice(idx, 1);
        fn();
      }, delay);
      celebrationTimers.push(id);
      return id;
    }

    function clearSceneTimers() {
      if (revealRafId) {
        window.cancelAnimationFrame(revealRafId);
        revealRafId = 0;
      }
      if (revealTimer !== null) {
        window.clearTimeout(revealTimer);
        revealTimer = null;
      }
      if (swapTimer !== null) {
        window.clearTimeout(swapTimer);
        swapTimer = null;
      }
      if (contentEl) contentEl.classList.remove("is-swapping");
      celebrationTimers.forEach((id) => window.clearTimeout(id));
      celebrationTimers = [];
    }

    function getCoords(mem) {
      return isDesktop ? { x: mem.xDt, y: mem.yDt } : { x: mem.x, y: mem.y };
    }

    function buildMotes() {
      if (!motesLayer) return;
      const colors = [
        "rgba(255, 224, 236, 0.85)",
        "rgba(201, 167, 245, 0.82)",
        "rgba(255, 226, 184, 0.78)"
      ];
      let html = "";
      for (let i = 0; i < 20; i++) {
        const omx = (6 + Math.random() * 88).toFixed(1) + "%";
        const omy = (12 + Math.random() * 76).toFixed(1) + "%";
        const oms = (2.2 + Math.random() * 3.0).toFixed(1) + "px";
        const omc = colors[i % colors.length];
        const omdur = (6.4 + Math.random() * 5.2).toFixed(1) + "s";
        const omdelay = (-Math.random() * 6).toFixed(1) + "s";
        const mdx = ((Math.random() - 0.5) * 30).toFixed(0) + "px";
        html += `<span class="orb-mote" style="--omx:${omx};--omy:${omy};--oms:${oms};--omc:${omc};--omdur:${omdur};--omdelay:${omdelay};--mdx:${mdx};"></span>`;
      }
      motesLayer.innerHTML = html;
    }

    function renderConstellation() {
      if (!svgEl) return;
      const lines = ORB_CONNECTIONS.map(([a, b]) => {
        const p1 = getCoords(MEMORY_ORBS[a]);
        const p2 = getCoords(MEMORY_ORBS[b]);
        const isLit = visited.has(a) || visited.has(b);
        return `<line class="const-line${isLit ? " is-lit" : ""}" data-pair="${a}-${b}" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" />`;
      }).join("");
      svgEl.innerHTML = lines;
    }

    function renderOrbs() {
      if (!orbsLayer) return;
      orbsLayer.innerHTML = MEMORY_ORBS.map((mem, idx) => {
        const pos = getCoords(mem);
        const dur = (5.2 + (idx % 3) * 0.9).toFixed(1) + "s";
        const phase = (-idx * 0.85).toFixed(2) + "s";
        const delay = (0.08 + idx * 0.08).toFixed(2) + "s";
        const heroCls = mem.hero ? " memory-orb-slot--hero" : "";
        const visCls = visited.has(idx) ? " is-visited" : "";
        return `
          <div class="memory-orb-slot${heroCls}"
               data-orb-slot="${idx}"
               style="--ox:${pos.x}%; --oy:${pos.y}%; --orb-dur:${dur}; --orb-phase:${phase}; --orb-delay:${delay}; --orb-accent:${mem.accent}; --orb-glow:${mem.glow};">
            <div class="memory-orb-float">
              <button type="button" class="memory-orb${visCls}" data-orb-index="${idx}" aria-label="Open memory ${idx + 1}: ${mem.title}">
                <span class="orb-glyph" aria-hidden="true">${ICONS[mem.icon] || ICONS.sparkle}</span>
                <span class="orb-seen-spark" aria-hidden="true"></span>
              </button>
              <span class="orb-pill-label">${mem.label}</span>
            </div>
          </div>
        `;
      }).join("");
    }

    function syncPositions() {
      isDesktop = desktopMQ.matches;
      $$("[data-orb-slot]", orbsLayer || document).forEach((slot) => {
        const idx = Number(slot.dataset.orbSlot);
        const pos = getCoords(MEMORY_ORBS[idx]);
        slot.style.setProperty("--ox", pos.x + "%");
        slot.style.setProperty("--oy", pos.y + "%");
      });
      renderConstellation();
    }

    function updateCounterAndLines() {
      const count = visited.size;
      const total = MEMORY_ORBS.length;
      if (counterText) {
        counterText.textContent = count >= total ? `All ${total} memories glowing` : `${count} of ${total} revealed`;
      }
      if (counterEl) {
        counterEl.classList.toggle("is-complete", count >= total);
      }
      if (whisperEl) {
        whisperEl.textContent = count >= total
          ? "Every star in this sky remembers you"
          : "Tap any glowing orb to open it";
      }

      $$("[data-orb-index]", orbsLayer || document).forEach((btn) => {
        btn.classList.toggle("is-visited", visited.has(Number(btn.dataset.orbIndex)));
      });

      $$(".const-line", svgEl || document).forEach((line) => {
        const [a, b] = line.dataset.pair.split("-").map(Number);
        line.classList.toggle("is-lit", visited.has(a) || visited.has(b));
      });

      if (dotsEl) {
        $$(".orb-modal-dot", dotsEl).forEach((dot, i) => {
          dot.classList.toggle("is-seen", visited.has(i));
          dot.classList.toggle("is-current", i === activeIdx);
        });
      }

      if (count >= total && !celebrated && !celebrationTimers.length) {
        scheduleCelebration(() => {
          if (!sceneActive) return;
          celebrated = true;
          AudioEngine.playChime(523.25);
          scheduleCelebration(() => {
            if (sceneActive) AudioEngine.playChime(659.25);
          }, 140);
          scheduleCelebration(() => {
            if (sceneActive) AudioEngine.playChime(783.99);
          }, 280);
          Atmosphere.burstAt(window.innerWidth * 0.25, window.innerHeight * 0.35, "#ffd8e7", 14);
          Atmosphere.burstAt(window.innerWidth * 0.75, window.innerHeight * 0.35, "#d8baff", 14);
        }, 280);
      }
    }

    function ensureModal() {
      if (modalEl) return;
      modalEl = document.createElement("div");
      modalEl.className = "memory-modal";
      modalEl.id = "memory-modal";
      modalEl.setAttribute("role", "dialog");
      modalEl.setAttribute("aria-modal", "true");
      modalEl.setAttribute("aria-hidden", "true");
      modalEl.setAttribute("aria-labelledby", "orb-modal-title");

      const dotsHtml = MEMORY_ORBS.map((_, i) => `<span class="orb-modal-dot" data-dot="${i}"></span>`).join("");

      modalEl.innerHTML = `
        <div class="orb-modal-card" id="orb-modal-card">
          <div class="orb-modal-top">
            <span class="orb-modal-index" id="orb-modal-index">Memory 01 of 07</span>
            <button type="button" class="orb-close-btn" id="orb-close-btn" aria-label="Close memory">
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
          <div class="orb-modal-content" id="orb-modal-content">
            <div class="orb-modal-badge" id="orb-modal-badge" aria-hidden="true"></div>
            <h3 class="orb-modal-title" id="orb-modal-title"></h3>
            <p class="orb-modal-note" id="orb-modal-note"></p>
            <p class="orb-modal-whisper" id="orb-modal-whisper"></p>
          </div>
          <div class="orb-modal-footer">
            <button type="button" class="orb-nav-btn" id="orb-prev-btn" aria-label="Previous memory">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>Prev</span>
            </button>
            <div class="orb-modal-dots" id="orb-modal-dots">${dotsHtml}</div>
            <button type="button" class="orb-nav-btn" id="orb-next-btn" aria-label="Next memory">
              <span>Next</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(modalEl);

      cardEl = $("#orb-modal-card", modalEl);
      contentEl = $("#orb-modal-content", modalEl);
      indexEl = $("#orb-modal-index", modalEl);
      badgeEl = $("#orb-modal-badge", modalEl);
      titleEl = $("#orb-modal-title", modalEl);
      noteEl = $("#orb-modal-note", modalEl);
      modalWhisperEl = $("#orb-modal-whisper", modalEl);
      dotsEl = $("#orb-modal-dots", modalEl);

      modalEl.addEventListener("click", (e) => {
        if (e.target === modalEl) closeModal();
      });

      $("#orb-close-btn", modalEl).addEventListener("click", closeModal);
      $("#orb-prev-btn", modalEl).addEventListener("click", () => stepModal(-1));
      $("#orb-next-btn", modalEl).addEventListener("click", () => stepModal(1));
    }

    function applyModalData(idx) {
      const mem = MEMORY_ORBS[idx];
      if (!mem || !cardEl) return;
      cardEl.style.setProperty("--modal-accent", mem.accent);
      cardEl.style.setProperty("--modal-glow", mem.glow);
      if (indexEl) indexEl.textContent = `Memory ${String(idx + 1).padStart(2, "0")} of ${String(MEMORY_ORBS.length).padStart(2, "0")}`;
      if (badgeEl) badgeEl.innerHTML = ICONS[mem.icon] || ICONS.sparkle;
      if (titleEl) titleEl.textContent = mem.title;
      if (noteEl) noteEl.textContent = mem.note;
      if (modalWhisperEl) modalWhisperEl.textContent = mem.whisper;
    }

    function openMemory(idx, evt, triggerEl) {
      ensureModal();
      const total = MEMORY_ORBS.length;
      const target = ((idx % total) + total) % total;
      const mem = MEMORY_ORBS[target];
      activeIdx = target;
      if (triggerEl) lastTriggerEl = triggerEl;

      visited.add(target);
      applyModalData(target);
      updateCounterAndLines();

      if (evt && typeof evt.clientX === "number" && evt.clientX > 0) {
        Atmosphere.burstAt(evt.clientX, evt.clientY, mem.spark, 14);
      } else if (triggerEl) {
        const rect = triggerEl.getBoundingClientRect();
        Atmosphere.burstAt(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, mem.spark, 14);
      }
      AudioEngine.playChime(mem.freq);

      modalOpen = true;
      modalEl.classList.add("is-open");
      modalEl.setAttribute("aria-hidden", "false");
    }

    function stepModal(dir) {
      if (!modalOpen) return;
      const total = MEMORY_ORBS.length;
      const next = (activeIdx + dir + total) % total;
      activeIdx = next;
      visited.add(next);
      AudioEngine.playChime(MEMORY_ORBS[next].freq);

      if (swapTimer !== null) {
        window.clearTimeout(swapTimer);
        swapTimer = null;
      }
      if (contentEl) contentEl.classList.add("is-swapping");
      swapTimer = window.setTimeout(() => {
        swapTimer = null;
        if (!modalOpen) {
          if (contentEl) contentEl.classList.remove("is-swapping");
          return;
        }
        applyModalData(next);
        updateCounterAndLines();
        if (contentEl) contentEl.classList.remove("is-swapping");
      }, 170);
    }

    function closeModal() {
      if (swapTimer !== null) {
        window.clearTimeout(swapTimer);
        swapTimer = null;
      }
      if (contentEl) contentEl.classList.remove("is-swapping");
      if (!modalEl || !modalOpen) return;
      modalOpen = false;
      modalEl.classList.remove("is-open");
      modalEl.setAttribute("aria-hidden", "true");
      if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
        lastTriggerEl.focus({ preventScroll: true });
      }
    }

    function build() {
      if (built || !sceneEl) return;
      built = true;

      buildMotes();
      renderConstellation();
      renderOrbs();
      ensureModal();

      if (orbsLayer) {
        orbsLayer.addEventListener("click", (e) => {
          const btn = e.target.closest(".memory-orb");
          if (!btn) return;
          e.stopPropagation();
          openMemory(Number(btn.dataset.orbIndex), e, btn);
        });
      }

      if (typeof desktopMQ.addEventListener === "function") {
        desktopMQ.addEventListener("change", syncPositions);
      } else if (typeof desktopMQ.addListener === "function") {
        desktopMQ.addListener(syncPositions);
      }
    }

    function enter() {
      build();
      sceneActive = true;
      syncPositions();
      if (!fieldEl) return;
      if (revealRafId) {
        window.cancelAnimationFrame(revealRafId);
        revealRafId = 0;
      }
      if (revealTimer !== null) {
        window.clearTimeout(revealTimer);
        revealTimer = null;
      }
      fieldEl.classList.remove("is-revealed");
      revealRafId = window.requestAnimationFrame(() => {
        revealRafId = 0;
        if (!sceneActive) return;
        revealTimer = window.setTimeout(() => {
          revealTimer = null;
          if (!sceneActive) return;
          fieldEl.classList.add("is-revealed");
        }, 60);
      });
    }

    function leave() {
      sceneActive = false;
      clearSceneTimers();
      closeModal();
    }

    function reset() {
      sceneActive = false;
      clearSceneTimers();
      closeModal();
      visited.clear();
      celebrated = false;
      activeIdx = -1;
      updateCounterAndLines();
      if (fieldEl) fieldEl.classList.remove("is-revealed");
    }

    return {
      build,
      enter,
      leave,
      reset,
      isModalOpen: () => modalOpen,
      handleKey: (key) => {
        if (!sceneActive || !modalOpen) return false;
        if (key === "Escape") { closeModal(); return true; }
        if (key === "ArrowRight") { stepModal(1); return true; }
        if (key === "ArrowLeft") { stepModal(-1); return true; }
        return false;
      }
    };
  })();

  /* ==========================================================================
     7. SCENE 06 — GRAND FINALE, INTERACTIVE SKY WISH LANTERNS & PETAL SHOWER
     ========================================================================== */

  const FinaleScene = (() => {
    const sceneEl = $("#scene-6");
    const shootingLayer = $("#finale-shooting-stars");
    const embersLayer = $("#finale-embers");
    const lanternsLayer = $("#finale-lanterns");
    const crestEl = $("#finale-crest");
    const senderEl = $("#finale-sender");
    const formEl = $("#finale-wish-form");
    const inputEl = $("#finale-wish-input");
    const statusEl = $("#finale-wish-status");
    const bloomBtn = $("#btn-finale-bloom");

    const WISH_STORAGE_KEY = "garden_made_of_you_wishes_v1";
    const MAX_SAVED_WISHES = 5;

    let built = false;
    let sceneActive = false;
    let hasCelebrated = false;
    let savedWishes = [];
    let timers = [];

    function schedule(fn, delay) {
      const id = window.setTimeout(() => {
        const idx = timers.indexOf(id);
        if (idx !== -1) timers.splice(idx, 1);
        fn();
      }, delay);
      timers.push(id);
      return id;
    }

    function clearTimers() {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
      if (crestEl) crestEl.classList.remove("is-pulsing");
    }

    function loadWishes() {
      try {
        const raw = window.localStorage.getItem(WISH_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) {
          savedWishes = parsed
            .filter((item) => typeof item === "string" && item.trim().length > 0)
            .slice(-MAX_SAVED_WISHES);
        }
      } catch (_) {
        savedWishes = [];
      }
    }

    function saveWish(text) {
      savedWishes.push(text);
      if (savedWishes.length > MAX_SAVED_WISHES) {
        savedWishes = savedWishes.slice(-MAX_SAVED_WISHES);
      }
      try {
        window.localStorage.setItem(WISH_STORAGE_KEY, JSON.stringify(savedWishes));
      } catch (_) {}
    }

    function setStatus(msg) {
      if (statusEl) statusEl.textContent = msg;
    }

    function updateStatusFromCount(justSent) {
      const count = savedWishes.length;
      if (justSent) {
        setStatus(
          count === 1
            ? "Your wish is floating in the sky"
            : `Released · ${count} wishes glowing above`
        );
        return;
      }
      if (count > 0) {
        setStatus(
          count === 1
            ? "1 saved wish floating above"
            : `${count} saved wishes floating above`
        );
      } else {
        setStatus("ইচ্ছা গুলা এইখানে লিখে আকাশে উড়াতে পারবে।");
      }
    }

    function buildShootingStars() {
      if (!shootingLayer) return;
      const configs = [
        { sx: "8%", sy: "14%", sdur: "9.5s", sdelay: "-1.2s" },
        { sx: "58%", sy: "10%", sdur: "12s", sdelay: "-5.4s" },
        { sx: "32%", sy: "24%", sdur: "14s", sdelay: "-9.1s" }
      ];
      shootingLayer.innerHTML = configs
        .map(
          (c) =>
            `<span class="finale-shoot" style="--sx:${c.sx};--sy:${c.sy};--sdur:${c.sdur};--sdelay:${c.sdelay};"></span>`
        )
        .join("");
    }

    function buildEmbers() {
      if (!embersLayer) return;
      const colors = [
        "rgba(255, 224, 174, 0.9)",
        "rgba(255, 212, 232, 0.85)",
        "rgba(216, 190, 255, 0.82)"
      ];
      let html = "";
      for (let i = 0; i < 22; i++) {
        const fx = (4 + Math.random() * 92).toFixed(1) + "%";
        const fs = (2.2 + Math.random() * 3.0).toFixed(1) + "px";
        const fc = colors[i % colors.length];
        const fdur = (8.5 + Math.random() * 7.5).toFixed(1) + "s";
        const fdelay = (-Math.random() * 14).toFixed(1) + "s";
        const fdx = ((Math.random() - 0.5) * 44).toFixed(0) + "px";
        html += `<span class="finale-ember" style="--fx:${fx};--fs:${fs};--fc:${fc};--fdur:${fdur};--fdelay:${fdelay};--fdx:${fdx};"></span>`;
      }
      embersLayer.innerHTML = html;
    }

    function createLanternEl(text, index, isFresh) {
      const el = document.createElement("div");
      el.className = "finale-lantern" + (isFresh ? " is-fresh" : "");

      const lane = isFresh
        ? (22 + Math.random() * 56)
        : (10 + ((index * 19 + Math.random() * 10) % 80));
      const scale = isFresh ? 1.06 : 0.78 + (index % 3) * 0.1;
      const dur = isFresh ? (13 + Math.random() * 3) : (14.5 + Math.random() * 5.5);
      const delay = isFresh ? 0 : -(index * 3.2 + Math.random() * 2);
      const drift = (Math.random() - 0.5) * 48;

      el.style.setProperty("--lx", lane.toFixed(1) + "%");
      el.style.setProperty("--lscale", scale.toFixed(2));
      el.style.setProperty("--ldur", dur.toFixed(1) + "s");
      el.style.setProperty("--ldelay", delay.toFixed(1) + "s");
      el.style.setProperty("--ldx", drift.toFixed(0) + "px");
      el.style.setProperty("--lop", isFresh ? "0.96" : "0.78");

      const shade = document.createElement("span");
      shade.className = "lantern-shade";
      el.appendChild(shade);

      if (text) {
        const tag = document.createElement("span");
        tag.className = "lantern-tag";
        tag.textContent = text;
        el.appendChild(tag);
      }

      return el;
    }

    function renderSavedLanterns() {
      if (!lanternsLayer) return;
      lanternsLayer.innerHTML = "";
      savedWishes.forEach((wish, idx) => {
        lanternsLayer.appendChild(createLanternEl(wish, idx, false));
      });
    }

    function pulseCrest() {
      if (!crestEl) return;
      crestEl.classList.remove("is-pulsing");
      void crestEl.offsetWidth;
      crestEl.classList.add("is-pulsing");
      schedule(() => crestEl.classList.remove("is-pulsing"), 720);
    }

    function playCelebrationShower() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const points = [
        [w * 0.5, h * 0.34, "#ffe2c4", 16, 523.25],
        [w * 0.22, h * 0.42, "#ffd8e7", 14, 659.25],
        [w * 0.78, h * 0.42, "#d8beff", 14, 783.99],
        [w * 0.34, h * 0.24, "#f49abf", 12, 880.0],
        [w * 0.66, h * 0.24, "#fff2e6", 12, 1046.5]
      ];
      pulseCrest();
      points.forEach(([x, y, color, count, freq], i) => {
        schedule(() => {
          Atmosphere.burstAt(x, y, color, count);
          AudioEngine.playChime(freq);
        }, i * 165);
      });
    }

    function releaseWish(rawText, evt) {
      const clean = String(rawText || "").trim().slice(0, 120);
      if (!clean) {
        setStatus("Write a word or two first");
        if (inputEl) inputEl.focus();
        return;
      }

      saveWish(clean);

      if (lanternsLayer) {
        const lantern = createLanternEl(clean, savedWishes.length - 1, true);
        lanternsLayer.appendChild(lantern);
        while (lanternsLayer.children.length > MAX_SAVED_WISHES) {
          lanternsLayer.removeChild(lanternsLayer.firstChild);
        }
      }

      if (evt && typeof evt.clientX === "number" && evt.clientX > 0) {
        Atmosphere.burstAt(evt.clientX, evt.clientY, "#ffe0bc", 15);
      } else {
        Atmosphere.burstAt(window.innerWidth * 0.5, window.innerHeight * 0.58, "#ffe0bc", 15);
      }

      pulseCrest();
      AudioEngine.playChime(587.33);
      schedule(() => AudioEngine.playChime(783.99), 140);
      schedule(() => AudioEngine.playChime(987.77), 290);

      if (inputEl) inputEl.value = "";
      updateStatusFromCount(true);
    }

    function build() {
      if (built || !sceneEl) return;
      built = true;

      if (senderEl) senderEl.textContent = CONFIG.sender;

      loadWishes();
      buildShootingStars();
      buildEmbers();
      renderSavedLanterns();
      updateStatusFromCount(false);

      if (formEl) {
        formEl.addEventListener("submit", (e) => {
          e.preventDefault();
          e.stopPropagation();
          releaseWish(inputEl ? inputEl.value : "", null);
        });
      }

      sceneEl.addEventListener("click", (e) => {
        const chip = e.target.closest(".finale-chip");
        if (chip) {
          e.stopPropagation();
          releaseWish(chip.dataset.wish, e);
        }
      });

      if (bloomBtn) {
        bloomBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          playCelebrationShower();
        });
      }
    }

    function enter() {
      build();
      sceneActive = true;
      if (!hasCelebrated) {
        schedule(() => {
          if (!sceneActive || !sceneEl || !sceneEl.classList.contains("is-active")) return;
          hasCelebrated = true;
          Atmosphere.burstAt(window.innerWidth * 0.5, window.innerHeight * 0.24, "#ffe2cc", 14);
          AudioEngine.playChime(523.25);
          schedule(() => {
            if (sceneActive) AudioEngine.playChime(659.25);
          }, 160);
          schedule(() => {
            if (sceneActive) AudioEngine.playChime(783.99);
          }, 340);
        }, 480);
      }
    }

    function leave() {
      sceneActive = false;
      clearTimers();
    }

    function reset() {
      sceneActive = false;
      clearTimers();
      hasCelebrated = false;
      renderSavedLanterns();
      updateStatusFromCount(false);
    }

    return { build, enter, leave, reset };
  })();

  /* ==========================================================================
     8. SCENE NAVIGATION MANAGER (Scenes 01–06)
     ========================================================================== */

  const IntroScene = { build() {}, enter() {}, leave() {}, reset() {} };

  const SceneManager = (() => {
    const scenes = $$(".scene");
    const dots = $$(".progress-dot");
    const chapterNum = $("#chapter-num");
    const chapterLabel = $("#chapter-label");
    const veil = $("#transition-veil");

    const sceneControllers = {
      1: IntroScene,
      2: GardenScene,
      3: BouquetScene,
      4: LetterScene,
      5: MemoryOrbsScene,
      6: FinaleScene
    };
    const externalHooks = new Map();
    const changeListeners = new Set();

    let initialized = false;
    let current = 1;
    let isTransitioning = false;
    let transitionTimer = null;
    let transitionToken = 0;

    function parseSceneNum(num) {
      if (num === null || num === undefined || typeof num === "boolean") return NaN;
      if (typeof num === "string") {
        const trimmed = num.trim();
        if (!trimmed) return NaN;
        const parsed = Number(trimmed);
        return Number.isInteger(parsed) ? parsed : NaN;
      }
      return Number.isInteger(num) ? num : NaN;
    }

    function getSceneElement(num) {
      const targetNum = parseSceneNum(num);
      if (!Number.isInteger(targetNum)) return null;
      return scenes.find((s) => Number(s.dataset.scene) === targetNum) || null;
    }

    function syncBodyState() {
      if (!document.body) return;
      document.body.dataset.activeScene = String(current);
      document.body.dataset.sceneTransitioning = isTransitioning ? "true" : "false";
    }

    function emitEvent(name, detail) {
      try {
        document.dispatchEvent(new CustomEvent(name, { detail }));
      } catch (_) {}
    }

    function notifyListeners(detail) {
      Array.from(changeListeners).forEach((fn) => {
        try {
          fn(detail);
        } catch (err) {
          if (window.console && typeof window.console.warn === "function") {
            window.console.warn("[SceneManager] Listener error:", err);
          }
        }
      });
    }

    function invokeController(sceneNum, phase, ctx) {
      const ctrl = sceneControllers[sceneNum];
      if (ctrl && typeof ctrl[phase] === "function") {
        try {
          ctrl[phase](ctx);
        } catch (err) {
          if (window.console && typeof window.console.warn === "function") {
            window.console.warn("[SceneManager] Scene " + sceneNum + " " + phase + " error:", err);
          }
        }
      }
      const hooks = externalHooks.get(sceneNum);
      if (hooks && hooks.size) {
        Array.from(hooks).forEach((hook) => {
          const fn = phase === "leave" ? (hook.leave || hook.exit) : hook[phase];
          if (typeof fn === "function") {
            try {
              fn(ctx);
            } catch (err) {
              if (window.console && typeof window.console.warn === "function") {
                window.console.warn("[SceneManager] External hook error (" + sceneNum + ":" + phase + "):", err);
              }
            }
          }
        });
      }
    }

    function clearTransitionTimer() {
      if (transitionTimer !== null) {
        window.clearTimeout(transitionTimer);
        transitionTimer = null;
      }
    }

    function normalizeSceneClasses(activeNum, leavingEl) {
      scenes.forEach((el) => {
        const elNum = Number(el.dataset.scene);
        if (elNum === activeNum) {
          el.classList.remove("is-leaving");
          el.classList.add("is-active");
          el.setAttribute("aria-hidden", "false");
        } else if (leavingEl && el === leavingEl) {
          el.classList.remove("is-active");
          el.classList.add("is-leaving");
          el.setAttribute("aria-hidden", "true");
        } else {
          el.classList.remove("is-active");
          el.classList.remove("is-leaving");
          el.setAttribute("aria-hidden", "true");
        }
      });
    }

    function finishTransition(myToken, meta) {
      if (myToken !== transitionToken) return;
      transitionTimer = null;
      scenes.forEach((s) => s.classList.remove("is-leaving"));
      if (veil) veil.classList.remove("is-flashing");
      isTransitioning = false;
      syncBodyState();
      emitEvent("scene:transitionend", meta);
    }

    function updateHUD(num) {
      const target = getSceneElement(num);
      if (chapterNum) chapterNum.textContent = String(num).padStart(2, "0");
      if (chapterLabel && target) chapterLabel.textContent = target.dataset.title || "";

      dots.forEach((dot) => {
        const isAct = Number(dot.dataset.goScene) === num;
        dot.classList.toggle("is-active", isAct);
        if (isAct) dot.setAttribute("aria-current", "step");
        else dot.removeAttribute("aria-current");
      });
    }

    function goToScene(num, options) {
      const opts = options && typeof options === "object" ? options : {};
      const force = Boolean(opts.force);
      const isReplay = Boolean(opts.isReplay);
      const skipExit = Boolean(opts.skipExit);

      const targetNum = parseSceneNum(num);
      if (
        !Number.isInteger(targetNum) ||
        targetNum < 1 ||
        targetNum > CONFIG.totalScenes
      ) {
        return false;
      }
      if (!force && (isTransitioning || targetNum === current)) {
        return false;
      }

      const nextEl = getSceneElement(targetNum);
      if (!nextEl) return false;

      const prevNum = current;
      const prevEl = getSceneElement(prevNum);
      const isSameScene = prevNum === targetNum;

      clearTransitionTimer();
      transitionToken += 1;
      const myToken = transitionToken;
      isTransitioning = true;

      const transitionMs = prefersReducedMotion ? 100 : CONFIG.transitionMs;
      const meta = {
        from: prevNum,
        to: targetNum,
        scene: targetNum,
        prevScene: prevNum,
        prevElement: prevEl,
        element: nextEl,
        isReplay,
        transitioning: true
      };

      try {
        if (veil && !prefersReducedMotion) veil.classList.add("is-flashing");
        normalizeSceneClasses(targetNum, isSameScene ? null : prevEl);
        current = targetNum;
        syncBodyState();
        updateHUD(targetNum);

        if (!isSameScene || isReplay) {
          if (!skipExit) {
            invokeController(prevNum, "leave", meta);
          }
          emitEvent("scene:exit", {
            from: prevNum,
            to: targetNum,
            scene: prevNum,
            nextScene: targetNum,
            element: prevEl,
            isReplay
          });
        }

        invokeController(targetNum, "enter", meta);
        emitEvent("scene:enter", {
          from: prevNum,
          to: targetNum,
          scene: targetNum,
          prevScene: prevNum,
          element: nextEl,
          isReplay
        });
        emitEvent("scene:change", meta);
        notifyListeners(meta);
      } finally {
        transitionTimer = window.setTimeout(() => {
          finishTransition(myToken, {
            from: prevNum,
            to: targetNum,
            scene: targetNum,
            prevScene: prevNum,
            prevElement: prevEl,
            element: nextEl,
            isReplay,
            transitioning: false
          });
        }, transitionMs);
      }

      return true;
    }

    function next() {
      return goToScene(current + 1);
    }

    function prev() {
      return goToScene(current - 1);
    }

    function replay() {
      const prevNum = current;
      clearTransitionTimer();
      transitionToken += 1;
      isTransitioning = false;
      syncBodyState();

      const replayCtx = {
        from: prevNum,
        to: 1,
        scene: 1,
        prevScene: prevNum,
        isReplay: true
      };

      invokeController(prevNum, "leave", replayCtx);
      for (let i = 1; i <= CONFIG.totalScenes; i++) {
        invokeController(i, "reset", replayCtx);
      }
      emitEvent("scene:replay", { from: prevNum, to: 1 });
      return goToScene(1, { force: true, isReplay: true, skipExit: true });
    }

    function onChange(fn) {
      if (typeof fn !== "function") return () => {};
      changeListeners.add(fn);
      return () => changeListeners.delete(fn);
    }

    function offChange(fn) {
      if (typeof fn !== "function") return;
      changeListeners.delete(fn);
    }

    function registerLifecycle(sceneNum, hooks) {
      const num = parseSceneNum(sceneNum);
      if (!Number.isInteger(num) || num < 1 || num > CONFIG.totalScenes || !hooks || typeof hooks !== "object") {
        return () => {};
      }
      if (!externalHooks.has(num)) externalHooks.set(num, new Set());
      const bucket = externalHooks.get(num);
      bucket.add(hooks);
      return () => bucket.delete(hooks);
    }

    function init() {
      if (initialized) return;
      initialized = true;

      const recEl = $("#recipient-name");
      const sigEl = $("#sender-signature");
      if (recEl) recEl.textContent = CONFIG.recipient;
      if (sigEl) sigEl.textContent = `by ${CONFIG.sender}`;

      for (let i = 1; i <= CONFIG.totalScenes; i++) {
        invokeController(i, "build");
      }

      const initialActiveEl = scenes.find((s) => s.classList.contains("is-active"));
      const initialNum = initialActiveEl ? parseSceneNum(initialActiveEl.dataset.scene) : 1;
      current = Number.isInteger(initialNum) && initialNum >= 1 && initialNum <= CONFIG.totalScenes ? initialNum : 1;
      normalizeSceneClasses(current, null);
      syncBodyState();

      const btnEnter = $("#btn-enter");
      if (btnEnter) {
        btnEnter.addEventListener("click", (e) => {
          const rect = btnEnter.getBoundingClientRect();
          Atmosphere.burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, "#ffd8e7", 14);
          if (!AudioEngine.isPlaying()) AudioEngine.start();
          goToScene(2);
          e.stopPropagation();
        });
      }

      document.addEventListener("click", (e) => {
        const goBtn = e.target.closest("[data-go-scene]");
        if (goBtn) {
          goToScene(goBtn.dataset.goScene);
          return;
        }
        const replayBtn = e.target.closest('[data-action="replay"]');
        if (replayBtn) {
          replay();
        }
      });

      window.addEventListener("keydown", (e) => {
        if (e.target && e.target.matches && e.target.matches("input, textarea, select")) return;
        if (MemoryOrbsScene.handleKey(e.key)) return;
        if (e.key === "ArrowRight") next();
        if (e.key === "ArrowLeft") prev();
      });

      updateHUD(current);
      const initEl = getSceneElement(current);
      const initMeta = {
        from: null,
        to: current,
        scene: current,
        prevScene: null,
        prevElement: null,
        element: initEl,
        isReplay: false,
        initial: true,
        transitioning: false
      };
      invokeController(current, "enter", initMeta);
      emitEvent("scene:enter", initMeta);
    }

    return {
      init,
      goToScene,
      goTo: goToScene,
      go: goToScene,
      setScene: goToScene,
      next,
      prev,
      replay,
      getCurrent: () => current,
      getCurrentScene: () => current,
      getTotalScenes: () => CONFIG.totalScenes,
      isTransitioning: () => isTransitioning,
      getSceneElement,
      onChange,
      offChange,
      registerLifecycle
    };
  })();

  window.SceneManager = SceneManager;

  /* ==========================================================================
     9. BOOT
     ========================================================================== */

  let booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    Atmosphere.init();
    AudioEngine.init();
    SceneManager.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  window.GardenApp = {
    goToScene: SceneManager.goToScene,
    replay: SceneManager.replay,
    getCurrent: SceneManager.getCurrent,
    isTransitioning: SceneManager.isTransitioning
  };
})();
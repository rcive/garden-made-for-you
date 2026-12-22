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

  function is3DOverlayActive() {
    const s2 = document.getElementById("scene-2");
    if (s2 && s2.classList.contains("is-active") && s2.classList.contains("g3d-active")) {
      return true;
    }
    return !!document.querySelector(".bq3d-modal.is-open");
  }

  function observe3DOverlayState(onChange) {
    const s2 = document.getElementById("scene-2");
    if (s2) {
      const s2Obs = new MutationObserver(onChange);
      s2Obs.observe(s2, { attributes: true, attributeFilter: ["class"] });
    }
    const attachModalObs = (el) => {
      if (!el || el.dataset.v2OverlayObserved) return;
      el.dataset.v2OverlayObserved = "1";
      const modalObs = new MutationObserver(onChange);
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
            onChange();
          }
        }
      }
    });
    bodyObs.observe(document.body, { childList: true });
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let currentMood = V2_CONFIG.defaultMood;
  let toastTimer = null;

  /* ------------------------------------------------------------------------
     1. CHAPTER PEEK TOAST
     ------------------------------------------------------------------------ */
  let toastEl = null;

  function showToast(text) {
    if (!V2_CONFIG.enableToasts || !toastEl || !text) return;
    toastEl.textContent = text;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 1750);
  }

  /* ------------------------------------------------------------------------
     2. GENTLE RAIN AUDIO ENGINE (Web Audio API — Zero Extra Audio Files)
     ------------------------------------------------------------------------ */
  const RainAudio = (() => {
    let ctx = null;
    let gainNode = null;
    let isMuted = false;
    let isActive = false;

    function ensureGraph() {
      if (ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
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
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 1150;
      lowpass.Q.value = 0.5;

      const highpass = ctx.createBiquadFilter();
      highpass.type = "highpass";
      highpass.frequency.value = 190;

      gainNode = ctx.createGain();
      gainNode.gain.value = 0.0001;

      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start();
      return true;
    }

    async function sync(shouldPlay) {
      isActive = Boolean(shouldPlay);
      if (!isActive || isMuted) {
        if (ctx && gainNode) {
          gainNode.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
        }
        return;
      }
      if (!ensureGraph()) return;
      if (ctx.state === "suspended") {
        try {
          await ctx.resume();
        } catch (_) {
          return;
        }
      }
      gainNode.gain.setTargetAtTime(V2_CONFIG.rainVolume, ctx.currentTime, 0.55);
    }

    function toggleMute() {
      isMuted = !isMuted;
      sync(isActive);
      return isMuted;
    }

    return {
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
      dpr = Math.min(window.devicePixelRatio || 1, 2);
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

      if (!document.hidden && !is3DOverlayActive()) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        rafId = 0;
      }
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
        if (!rafId) {
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(frame);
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

    return { init };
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

    try {
      window.localStorage.setItem(MOOD_STORAGE_KEY, valid);
    } catch (_) {}

    if (fromUser) {
      RainAudio.sync(valid === "rain");
      showToast(MOOD_LABELS[valid]);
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
    let songBound = false;
    let isSeeking = false;

    function setPlayingUI(playing) {
      dock.classList.toggle("is-playing", playing);
      playBtn.textContent = playing ? "Pause" : "Play Song";
    }

    function syncProgress() {
      const song = window.__gardenSong;
      if (!song || !Number.isFinite(song.duration) || song.duration <= 0) {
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

    function tryBindSong() {
      if (songBound || !window.__gardenSong) return;
      songBound = true;
      const song = window.__gardenSong;
      song.addEventListener("loadedmetadata", syncProgress);
      song.addEventListener("timeupdate", syncProgress);
      song.addEventListener("play", () => setPlayingUI(true));
      song.addEventListener("pause", () => setPlayingUI(false));
      song.addEventListener("ended", syncProgress);
      syncProgress();
    }

    // Mirror v1's existing Sound button state reliably
    if (audioControl) {
      setPlayingUI(audioControl.classList.contains("is-playing"));
      const obs = new MutationObserver(() => {
        setPlayingUI(audioControl.classList.contains("is-playing"));
        tryBindSong();
      });
      obs.observe(audioControl, { attributes: true, attributeFilter: ["class"] });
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
      if (audioToggle) audioToggle.click();
    });

    rainBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const muted = RainAudio.toggleMute();
      rainBtn.textContent = muted ? "Rain Off" : "Rain On";
      rainBtn.classList.toggle("is-muted", muted);
    });

    seekInput.addEventListener("input", () => {
      isSeeking = true;
      const pct = Number(seekInput.value) / 10;
      seekInput.style.setProperty("--v2-prog", pct.toFixed(2) + "%");
      const song = window.__gardenSong;
      if (song && Number.isFinite(song.duration)) {
        timeCur.textContent = formatTime((pct / 100) * song.duration);
      }
    });

    seekInput.addEventListener("change", () => {
      const song = window.__gardenSong;
      if (song && Number.isFinite(song.duration) && song.duration > 0) {
        song.currentTime = (Number(seekInput.value) / 1000) * song.duration;
      }
      isSeeking = false;
      syncProgress();
    });

    // If user clicks anywhere on first tap in Rain mood, wake rain audio gracefully
    document.addEventListener("pointerdown", () => {
      tryBindSong();
      if (currentMood === "rain") RainAudio.sync(true);
    }, { once: true });

    tryBindSong();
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

    document.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) {
        tracking = false;
        return;
      }
      if (
        e.target.closest(
          "input, textarea, select, button, .v2-player-card, .v2-mood-pill, .memory-modal, #letter-body-scroll, .letter-body-scroll, .volume-popover, .finale-wish-card, .envelope-wrap"
        ) ||
        $(".memory-modal.is-open")
      ) {
        tracking = false;
        return;
      }
      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      startTime = performance.now();
      tracking = true;
    }, { passive: true });

    document.addEventListener("touchend", (e) => {
      if (!tracking || e.changedTouches.length !== 1) return;
      tracking = false;
      const dt = performance.now() - startTime;
      if (dt > 650) return;

      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) < 68 || Math.abs(dy) > Math.abs(dx) * 0.65) return;

      const active = $(".scene.is-active");
      const current = active ? Number(active.dataset.scene) : 1;
      const next = current + (dx < 0 ? 1 : -1);
      if (next >= 1 && next <= 6 && window.GardenApp && typeof window.GardenApp.goToScene === "function") {
        window.GardenApp.goToScene(next);
      }
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     7. OBSERVE SCENE CHANGES FOR CHAPTER PEEK TOAST
     ------------------------------------------------------------------------ */
  function watchSceneChanges() {
    const scenes = $$(".scene");
    if (!scenes.length) return;
    let lastActive = ($(".scene.is-active") || {}).dataset?.scene || "1";

    const obs = new MutationObserver(() => {
      const act = $(".scene.is-active");
      if (!act) return;
      const num = act.dataset.scene;
      if (num && num !== lastActive) {
        lastActive = num;
        const title = act.dataset.title || "";
        showToast(`${String(num).padStart(2, "0")}${title ? " · " + title : ""}`);
      }
    });

    scenes.forEach((s) => obs.observe(s, { attributes: true, attributeFilter: ["class"] }));
  }

  /* ------------------------------------------------------------------------
     8. BOOT
     ------------------------------------------------------------------------ */
  function boot() {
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
/* ==========================================================================
   A GARDEN MADE OF YOU — STEP 1 UPGRADE PACK (v3.js) — FINAL (GitHub Pages)
   - EN | বাংলা Letter Toggle with crisp Noto Serif Bengali typography
   - Two-Way Wish Delivery (GitHub Pages Share/Copy + Netlify Forms fallback)
   - Synced Lyrics Bar tied to window.__gardenSong (with Shift+L logger)
   - Safe DOM lookup inside init() + Scene lifecycle & replay cleanup
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     EDIT YOUR ENGLISH & BANGLA LETTER HERE
     ------------------------------------------------------------------------ */
  const LETTER_EN = {
    dateLabel: "Written just for you",
    salutation: "Dear Fatema,",
    paragraphs: [
      "I know I can't hand you a real bouquet tonight, so I tried to build a small garden that stays alive whenever you want to look at it.",
      "Every color here — every tulip, rose, and lily — is meant to remind you of me.",
      "Talking to you gives me a kind of peace that's hard to describe. Maybe having you in my life is my greatest blessing. After everything we've been through, the fact that you still love me the way you always have means more to me than I can put into words.",
      "Whenever a day feels heavy or quiet, I hope you remember this little corner of the internet — and remember that somewhere, there's someone who is always thinking of you with all their heart."
    ],
    closing: "Always cheering for you,",
    signature: "Rifat",
    whisperClosed: "Tap the wax seal to break it open",
    whisperTyping: "Take your time reading",
    whisperDone: "Every word here is true"
  };

  const LETTER_BN = {
    dateLabel: "শুধু তোমার জন্য লেখা",
    salutation: "প্রিয় ফাতেমা,",
    paragraphs: [
      "আজ রাতে হয়তো তোমার হাতে সত্যিকারের একগুচ্ছ ফুল তুলে দিতে পারছি না, তাই এমন একটা ছোট্ট বাগান বানানোর চেষ্টা করলাম—যখন ইচ্ছে করবে, যেন এখানে এসে একটু দেখে নিতে পারো।",
      "এখানকার প্রতিটি রঙ—প্রতিটি টিউলিপ, গোলাপ আর লিলি—তোমাকে আমার কথা মনে করিয়ে দিবে।",
      "তোমার সাথে কথা বলে আমি আলাদা একটা শান্তি পাই। হয়তো তোমাকে পাওয়াটা আমার জন্য সৌভাগ্যের নাহলে এতোকিছুর পরেও এখনো তুই আমাকে আগের মতোই ভালোবাসো।",
      "কোনো দিন যদি খুব ক্লান্ত বা চুপচাপ মনে হয়, তবে এই ছোট্ট জায়গাটার কথা মনে রেখো—আর মনে রেখো, কোথাও কেউ একজন সবসময় মন থেকে তোমার কথা ভাবতেছে।"
    ],
    closing: "সবসময় তোমার অপেক্ষায়,",
    signature: "রিফাত",
    whisperClosed: "খুলতে মোমের সিলে ট্যাপ করো",
    whisperTyping: "ধীরে ধীরে সময় নিয়ে পড়ো",
    whisperDone: "এখানকার প্রতিটি কথাই সত্যি"
  };

  /* ------------------------------------------------------------------------
     SYNCED LYRICS — Add your song.mp3 lines & timestamps (in seconds)
     Tip: Play song.mp3 on the website and press Shift + L at each line
     (or run __markLyric() in browser Console) to copy exact timestamps!
     Example:
     { time: 12.5, text: "First English or Banglish line", bn: "প্রথম বাংলা লাইন" },
     ------------------------------------------------------------------------ */
  const LYRICS = [
    // Paste your song.mp3 lyric lines here
  ];

  const V3_CONFIG = {
    netlifyFormName: "garden-wishes",
    defaultLang: "en", // "en" | "bn"
    recipientName: "Fatema",
    senderName: "Rifat",
    shareTitle: "A wish from the garden"
  };

  const LANG_KEY = "garden_v3_lang_v1";
  const LYRIC_PREF_KEY = "garden_v3_lyrics_on_v1";
  const WISH_STORAGE_KEY = "garden_made_of_you_wishes_v1";

  const reducedMotionQuery =
    window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const isReducedMotion = () => Boolean(reducedMotionQuery && reducedMotionQuery.matches);

  const $ = (sel, root = document) => root.querySelector(sel);

  function getEventSceneNum(detail, key) {
    if (!detail || typeof detail !== "object") return NaN;
    const raw =
      detail[key] !== undefined && detail[key] !== null
        ? detail[key]
        : key === "scene"
        ? detail.to
        : undefined;
    const num = Number(raw);
    return Number.isFinite(num) ? num : NaN;
  }

  let currentLang = V3_CONFIG.defaultLang;
  try {
    const savedLang = window.localStorage.getItem(LANG_KEY);
    if (savedLang === "en" || savedLang === "bn") currentLang = savedLang;
  } catch (_) {}

  function splitGraphemes(str) {
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      return Array.from(
        new Intl.Segmenter("bn", { granularity: "grapheme" }).segment(str),
        (s) => s.segment
      );
    }
    return Array.from(str);
  }

  /* ========================================================================
     1. SCENE 04 — EN | বাংলা LETTER TOGGLE
     ======================================================================== */
  const LetterLang = (() => {
    let card = null;
    let dateEl = null;
    let salutationEl = null;
    let bodyEl = null;
    let scrollEl = null;
    let signoffEl = null;
    let closingEl = null;
    let signatureEl = null;
    let skipBtn = null;
    let whisperEl = null;

    let toggleWrap = null;
    let bnTypeTimer = null;
    let isBnTyping = false;
    let internalSkip = false;
    let pIdx = 0;
    let cIdx = 0;
    let paraGraphemes = [];
    let bnCursor = null;
    let bnTextNode = null;
    let wasOpen = false;
    let langFadeTimer = null;
    let expectedWhisperKey = "whisperClosed";
    let settingWhisper = false;
    let cardObs = null;
    let whisperObs = null;
    let sceneEventsBound = false;

    function getPack(lang) {
      return lang === "bn" ? LETTER_BN : LETTER_EN;
    }

    function isLetterOpen() {
      if (!card) return false;
      const aria = card.getAttribute("aria-hidden");
      if (aria === "false") return true;
      if (aria === "true") return false;
      return card.classList.contains("is-open") || card.classList.contains("is-visible");
    }

    function clearLangFade() {
      const hadTimer = langFadeTimer !== null;
      if (langFadeTimer !== null) {
        window.clearTimeout(langFadeTimer);
        langFadeTimer = null;
      }
      if (card) card.classList.remove("v3-lang-fading");
      return hadTimer;
    }

    function stopBnTyping() {
      if (bnTypeTimer !== null) {
        window.clearTimeout(bnTypeTimer);
        bnTypeTimer = null;
      }
      isBnTyping = false;
      pIdx = 0;
      cIdx = 0;
      paraGraphemes = [];
      bnTextNode = null;
      if (bnCursor && bnCursor.parentNode) {
        bnCursor.parentNode.removeChild(bnCursor);
      }
      bnCursor = null;
    }

    function cancelV1Typewriter() {
      if (!skipBtn) return;
      internalSkip = true;
      try {
        skipBtn.click();
      } finally {
        internalSkip = false;
      }
    }

    function setWhisper(key) {
      expectedWhisperKey = key;
      if (!whisperEl) return;
      const pack = getPack(currentLang);
      settingWhisper = true;
      try {
        whisperEl.textContent = pack[key] || "";
        whisperEl.classList.toggle("v3-whisper-bn", currentLang === "bn");
      } finally {
        settingWhisper = false;
      }
    }

    function syncToggleButtons() {
      if (!toggleWrap) return;
      toggleWrap.querySelectorAll(".v3-lang-btn").forEach((btn) => {
        const active = btn.dataset.lang === currentLang;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    function applyMeta(lang) {
      const pack = getPack(lang);
      if (card) card.classList.toggle("v3-is-bn", lang === "bn");
      if (dateEl) dateEl.textContent = pack.dateLabel;
      if (salutationEl) salutationEl.textContent = pack.salutation;
      if (closingEl) closingEl.textContent = pack.closing;
      if (signatureEl) signatureEl.textContent = pack.signature;
      syncToggleButtons();
    }

    function renderInstant(lang) {
      stopBnTyping();
      const pack = getPack(lang);
      applyMeta(lang);
      if (bodyEl) {
        bodyEl.innerHTML = "";
        pack.paragraphs.forEach((txt) => {
          const p = document.createElement("p");
          p.className = "letter-para";
          p.textContent = txt;
          bodyEl.appendChild(p);
        });
      }
      if (signoffEl) signoffEl.classList.add("is-visible");
      if (skipBtn) skipBtn.hidden = true;
      setWhisper("whisperDone");
    }

    function startBnTypewriter() {
      clearLangFade();
      stopBnTyping();
      if (bodyEl) bodyEl.style.display = "none";
      try {
        cancelV1Typewriter();
        stopBnTyping();
        if (bodyEl) bodyEl.innerHTML = "";
      } finally {
        if (bodyEl) bodyEl.style.display = "";
      }
      applyMeta("bn");

      if (isReducedMotion() || !bodyEl) {
        renderInstant("bn");
        return;
      }

      bodyEl.innerHTML = "";
      if (signoffEl) signoffEl.classList.remove("is-visible");
      if (skipBtn) skipBtn.hidden = false;
      if (scrollEl) scrollEl.scrollTop = 0;

      pIdx = 0;
      cIdx = 0;
      paraGraphemes = [];
      isBnTyping = true;
      bnCursor = document.createElement("span");
      bnCursor.className = "letter-cursor";
      bnCursor.setAttribute("aria-hidden", "true");

      setWhisper("whisperTyping");

      const step = () => {
        if (!isBnTyping || currentLang !== "bn" || !isLetterOpen()) {
          stopBnTyping();
          return;
        }
        const paras = LETTER_BN.paragraphs;
        if (pIdx >= paras.length) {
          stopBnTyping();
          if (skipBtn) skipBtn.hidden = true;
          if (signoffEl) signoffEl.classList.add("is-visible");
          setWhisper("whisperDone");
          if (scrollEl) {
            if (typeof scrollEl.scrollTo === "function") {
              scrollEl.scrollTo({
                top: scrollEl.scrollHeight,
                behavior: isReducedMotion() ? "auto" : "smooth"
              });
            } else {
              scrollEl.scrollTop = scrollEl.scrollHeight;
            }
          }
          return;
        }

        if (cIdx === 0) {
          paraGraphemes = splitGraphemes(paras[pIdx]);
          const p = document.createElement("p");
          p.className = "letter-para";
          bnTextNode = document.createTextNode("");
          p.appendChild(bnTextNode);
          p.appendChild(bnCursor);
          bodyEl.appendChild(p);
        }

        const ch = paraGraphemes[cIdx] || "";
        if (bnTextNode) bnTextNode.data += ch;
        cIdx += 1;

        if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 6) {
          scrollEl.scrollTop = scrollEl.scrollHeight;
        }

        let delay = 28;
        if (ch === "।" || ch === "!" || ch === "?") delay = 220;
        else if (ch === "," || ch === "—") delay = 130;
        else if (ch === " ") delay = 18;

        if (cIdx >= paraGraphemes.length) {
          pIdx += 1;
          cIdx = 0;
          bnTypeTimer = window.setTimeout(step, 300);
        } else {
          bnTypeTimer = window.setTimeout(step, delay);
        }
      };

      bnTypeTimer = window.setTimeout(step, 180);
    }

    function switchLanguage(nextLang) {
      if (nextLang !== "en" && nextLang !== "bn") return;
      if (nextLang === currentLang) return;
      currentLang = nextLang;
      try {
        window.localStorage.setItem(LANG_KEY, currentLang);
      } catch (_) {}

      syncToggleButtons();
      LyricsBar.refresh();

      clearLangFade();
      stopBnTyping();

      if (!isLetterOpen()) {
        applyMeta(currentLang);
        setWhisper("whisperClosed");
        return;
      }

      cancelV1Typewriter();
      if (card && !isReducedMotion()) {
        card.classList.add("v3-lang-fading");
        langFadeTimer = window.setTimeout(() => {
          langFadeTimer = null;
          card.classList.remove("v3-lang-fading");
          if (isLetterOpen()) {
            renderInstant(currentLang);
          } else {
            applyMeta(currentLang);
            setWhisper("whisperClosed");
          }
        }, 165);
      } else {
        renderInstant(currentLang);
      }
    }

    function onSceneExit(e) {
      const detail = (e && e.detail) || {};
      const leavingScene = getEventSceneNum(detail, "scene");
      const fromScene = getEventSceneNum(detail, "from");
      if (leavingScene !== 4 && fromScene !== 4 && !detail.isReplay) return;

      const hadFade = clearLangFade();
      if (detail.isReplay) {
        stopBnTyping();
        wasOpen = isLetterOpen();
        applyMeta(currentLang);
        if (!wasOpen) setWhisper("whisperClosed");
        return;
      }

      if (isBnTyping) {
        renderInstant("bn");
        wasOpen = isLetterOpen();
        return;
      }

      if (!isLetterOpen()) {
        stopBnTyping();
        wasOpen = false;
        applyMeta(currentLang);
        setWhisper("whisperClosed");
        return;
      }

      if (hadFade) {
        renderInstant(currentLang);
        wasOpen = isLetterOpen();
      }
    }

    function onSceneReplay() {
      clearLangFade();
      stopBnTyping();
      wasOpen = isLetterOpen();
      applyMeta(currentLang);
      if (!wasOpen) setWhisper("whisperClosed");
    }

    function onSceneEnter(e) {
      const detail = (e && e.detail) || {};
      const targetScene = getEventSceneNum(detail, "scene");
      if (targetScene !== 4) return;

      clearLangFade();
      wasOpen = isLetterOpen();
      applyMeta(currentLang);
      if (!wasOpen) {
        stopBnTyping();
        setWhisper("whisperClosed");
      }
    }

    function init() {
      card = $("#letter-card");
      if (!card || card.querySelector(".v3-lang-bar")) return;

      dateEl = $("#letter-date");
      salutationEl = $("#letter-salutation");
      bodyEl = $("#letter-body");
      scrollEl = $("#letter-body-scroll");
      signoffEl = $("#letter-signoff");
      closingEl = $("#letter-closing");
      signatureEl = $("#letter-signature");
      skipBtn = $("#btn-skip-typing");
      whisperEl = $("#letter-whisper");

      toggleWrap = document.createElement("div");
      toggleWrap.className = "v3-lang-bar";
      toggleWrap.innerHTML = `
        <div class="v3-lang-toggle" role="group" aria-label="Letter language">
          <button type="button" class="v3-lang-btn" data-lang="en" aria-pressed="true">EN</button>
          <button type="button" class="v3-lang-btn" data-lang="bn" aria-pressed="false">বাংলা</button>
        </div>
      `;
      card.insertBefore(toggleWrap, card.firstChild);

      toggleWrap.addEventListener("pointerdown", (e) => e.stopPropagation());
      toggleWrap.addEventListener("click", (e) => {
        e.stopPropagation();
        const btn = e.target.closest(".v3-lang-btn");
        if (btn) switchLanguage(btn.dataset.lang);
      });

      if (skipBtn) {
        skipBtn.addEventListener(
          "click",
          (e) => {
            if (!internalSkip && isBnTyping) {
              e.stopImmediatePropagation();
              renderInstant("bn");
            }
          },
          true
        );
      }

      wasOpen = isLetterOpen();
      if (cardObs) cardObs.disconnect();
      cardObs = new MutationObserver(() => {
        const isOpen = isLetterOpen();
        if (isOpen === wasOpen) return;
        wasOpen = isOpen;

        if (isOpen) {
          if (currentLang === "bn") {
            startBnTypewriter();
          } else {
            clearLangFade();
            applyMeta("en");
            if (whisperEl) whisperEl.classList.remove("v3-whisper-bn");
          }
        } else {
          clearLangFade();
          stopBnTyping();
          applyMeta(currentLang);
          setWhisper("whisperClosed");
        }
      });
      cardObs.observe(card, { attributes: true, attributeFilter: ["aria-hidden", "class"] });

      if (whisperEl) {
        const enWhispers = new Set([
          LETTER_EN.whisperClosed,
          LETTER_EN.whisperTyping,
          LETTER_EN.whisperDone
        ]);
        if (whisperObs) whisperObs.disconnect();
        whisperObs = new MutationObserver(() => {
          if (settingWhisper || currentLang !== "bn") return;
          const currentText = (whisperEl.textContent || "").trim();
          if (enWhispers.has(currentText)) {
            const key =
              currentText === LETTER_EN.whisperTyping
                ? "whisperTyping"
                : currentText === LETTER_EN.whisperDone
                ? "whisperDone"
                : currentText === LETTER_EN.whisperClosed
                ? "whisperClosed"
                : expectedWhisperKey || "whisperClosed";
            setWhisper(key);
          }
        });
        whisperObs.observe(whisperEl, { childList: true, characterData: true, subtree: true });
      }

      if (!sceneEventsBound) {
        sceneEventsBound = true;
        document.addEventListener("scene:exit", onSceneExit);
        document.addEventListener("scene:enter", onSceneEnter);
        document.addEventListener("scene:replay", onSceneReplay);
      }

      if (wasOpen) {
        renderInstant(currentLang);
      } else {
        applyMeta(currentLang);
        setWhisper("whisperClosed");
      }
    }

    return { init };
  })();

  /* ========================================================================
     2. SCENE 06 — TWO-WAY WISH DELIVERY (GITHUB PAGES SHARE/COPY + NETLIFY)
     ======================================================================== */
  const WishDelivery = (() => {
    let sceneEl = null;
    let wishCard = null;
    let formEl = null;
    let inputEl = null;

    let metaRow = null;
    let shareBtn = null;
    let copyBtn = null;
    let noteEl = null;
    let lastWish = "";
    let lastSentText = "";
    let lastSentAt = 0;
    let copyResetTimer = null;
    let deliverySeq = 0;
    let sceneEventsBound = false;

    function clearCopyResetTimer() {
      if (copyResetTimer !== null) {
        window.clearTimeout(copyResetTimer);
        copyResetTimer = null;
      }
    }

    function resetCopyBtn() {
      clearCopyResetTimer();
      if (!copyBtn) return;
      copyBtn.classList.remove("is-done");
      const label = copyBtn.querySelector("span");
      if (label) label.textContent = "Copy";
    }

    function loadLastSavedWish() {
      lastWish = "";
      try {
        const raw = window.localStorage.getItem(WISH_STORAGE_KEY);
        const list = raw ? JSON.parse(raw) : [];
        if (Array.isArray(list) && list.length > 0) {
          for (let i = list.length - 1; i >= 0; i--) {
            const item = String(list[i] || "").trim();
            if (item) {
              lastWish = item;
              break;
            }
          }
        }
      } catch (_) {}
    }

    function setDeliveryNote(msg) {
      if (noteEl) noteEl.textContent = msg;
    }

    function revealMetaRow(noteMsg) {
      if (!metaRow || !lastWish) return;
      metaRow.hidden = false;
      if (noteMsg) setDeliveryNote(noteMsg);
    }

    function isStaticNoFormHost() {
      return (
        window.location.protocol === "file:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname.endsWith(".github.io")
      );
    }

    async function postToNetlify(wishText, seq) {
      if (isStaticNoFormHost()) {
        if (seq !== deliverySeq) return;
        revealMetaRow(`Saved in your sky — tap Send to ${V3_CONFIG.senderName} or Copy below`);
        return;
      }

      const payload = new URLSearchParams({
        "form-name": V3_CONFIG.netlifyFormName,
        "bot-field": "",
        wish: wishText,
        mood: document.body.dataset.v2Mood || "midnight",
        sent_at: new Date().toISOString()
      });

      try {
        const res = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: payload.toString()
        });
        if (seq !== deliverySeq) return;
        if (res.ok) {
          revealMetaRow(`Delivered quietly to ${V3_CONFIG.senderName}'s inbox`);
        } else {
          revealMetaRow(`Saved in your sky — tap below to send to ${V3_CONFIG.senderName}`);
        }
      } catch (_) {
        if (seq !== deliverySeq) return;
        revealMetaRow(`Saved in your sky — tap below to send to ${V3_CONFIG.senderName}`);
      }
    }

    function handleWishSent(rawText) {
      const clean = String(rawText || "").trim().slice(0, 120);
      if (!clean) return;
      const now = Date.now();
      if (clean === lastSentText && now - lastSentAt < 400) return;
      lastSentText = clean;
      lastSentAt = now;
      lastWish = clean;
      deliverySeq += 1;
      const mySeq = deliverySeq;
      revealMetaRow(
        isStaticNoFormHost()
          ? `Saved in your sky — tap Send to ${V3_CONFIG.senderName} or Copy below`
          : "Sending wish quietly..."
      );
      postToNetlify(clean, mySeq);
    }

    function fallbackCopy(text) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = Boolean(document.execCommand("copy"));
      } catch (_) {
        ok = false;
      } finally {
        document.body.removeChild(ta);
      }
      return ok;
    }

    async function copyWish() {
      if (!lastWish || !copyBtn) return;
      const text = `"${lastWish}" — sent from A Garden Made of You`;
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        } else {
          copied = fallbackCopy(text);
        }
      } catch (_) {
        copied = fallbackCopy(text);
      }
      if (!copyBtn) return;
      const label = copyBtn.querySelector("span");
      if (copied) {
        copyBtn.classList.add("is-done");
        if (label) label.textContent = "Copied";
      } else {
        copyBtn.classList.remove("is-done");
        if (label) label.textContent = "Copy failed";
      }
      clearCopyResetTimer();
      copyResetTimer = window.setTimeout(() => {
        copyResetTimer = null;
        resetCopyBtn();
      }, 1700);
    }

    async function shareWish() {
      if (!lastWish) return;
      const text = `"${lastWish}" — sent from A Garden Made of You`;
      if (navigator.share) {
        try {
          await navigator.share({
            title: V3_CONFIG.shareTitle,
            text
          });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      copyWish();
    }

    function onSceneExit(e) {
      const detail = (e && e.detail) || {};
      const leavingScene = getEventSceneNum(detail, "scene");
      const fromScene = getEventSceneNum(detail, "from");
      if (leavingScene === 6 || fromScene === 6 || detail.isReplay) {
        resetCopyBtn();
      }
    }

    function onSceneReplay() {
      deliverySeq += 1;
      lastSentText = "";
      lastSentAt = 0;
      resetCopyBtn();
      loadLastSavedWish();
      if (metaRow) {
        metaRow.hidden = !lastWish;
        if (lastWish) {
          setDeliveryNote(`Ready to send your latest wish to ${V3_CONFIG.senderName}`);
        } else {
          setDeliveryNote("");
        }
      }
    }

    function init() {
      sceneEl = $("#scene-6");
      wishCard = $(".finale-wish-card");
      formEl = $("#finale-wish-form");
      inputEl = $("#finale-wish-input");

      if (!wishCard || !sceneEl || wishCard.querySelector(".v3-wish-meta")) return;
      loadLastSavedWish();

      metaRow = document.createElement("div");
      metaRow.className = "v3-wish-meta";
      metaRow.hidden = !lastWish;
      metaRow.innerHTML = `
        <button type="button" class="v3-wish-action-btn is-primary" id="v3-share-wish">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>
          </svg>
          <span>Send to ${V3_CONFIG.senderName}</span>
        </button>
        <button type="button" class="v3-wish-action-btn" id="v3-copy-wish">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
          <span>Copy</span>
        </button>
        <div class="v3-delivery-note" id="v3-delivery-note" aria-live="polite"></div>
      `;
      wishCard.appendChild(metaRow);

      shareBtn = $("#v3-share-wish", metaRow);
      copyBtn = $("#v3-copy-wish", metaRow);
      noteEl = $("#v3-delivery-note", metaRow);

      metaRow.addEventListener("pointerdown", (e) => e.stopPropagation());
      if (shareBtn) {
        shareBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          shareWish();
        });
      }
      if (copyBtn) {
        copyBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          copyWish();
        });
      }

      if (lastWish) {
        setDeliveryNote(`Ready to send your latest wish to ${V3_CONFIG.senderName}`);
      }

      if (formEl) {
        formEl.addEventListener(
          "submit",
          () => {
            if (inputEl) handleWishSent(inputEl.value);
          },
          true
        );
      }

      sceneEl.addEventListener(
        "click",
        (e) => {
          const chip = e.target.closest(".finale-chip");
          if (chip && chip.dataset.wish) {
            handleWishSent(chip.dataset.wish);
          }
        },
        true
      );

      if (!sceneEventsBound) {
        sceneEventsBound = true;
        document.addEventListener("scene:exit", onSceneExit);
        document.addEventListener("scene:replay", onSceneReplay);
      }
    }

    return { init };
  })();

  /* ========================================================================
     3. SYNCED LYRICS BAR (Linked to song.mp3 via window.__gardenSong)
     ======================================================================== */
  const LyricsBar = (() => {
    const sorted = LYRICS.slice().sort((a, b) => Number(a.time) - Number(b.time));
    let barEl = null;
    let textEl = null;
    let ccBtn = null;
    let boundSong = null;
    let songHandlers = null;
    let lastIdx = -1;
    let swapGen = 0;
    let swapTimer = null;
    let pollTimer = null;
    let keydownBound = false;
    let eventsBound = false;
    let enabled = true;
    const markedLog = [];

    try {
      const saved = window.localStorage.getItem(LYRIC_PREF_KEY);
      if (saved === "0") enabled = false;
    } catch (_) {}

    function isSongActivelyPlaying(song) {
      if (document.hidden || !song || song.paused || song.ended || song.error) return false;
      const ae = window.AudioEngine;
      if (ae) {
        if (typeof ae.isPlaying === "function" && !ae.isPlaying()) return false;
        if (typeof ae.isUsingFallback === "function" && ae.isUsingFallback()) return false;
        if (typeof ae.isSongFailed === "function" && ae.isSongFailed()) return false;
      }
      return true;
    }

    function clearSwapTimer() {
      swapGen += 1;
      if (swapTimer !== null) {
        window.clearTimeout(swapTimer);
        swapTimer = null;
      }
    }

    function clearPollTimer() {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    }

    function hideBar() {
      clearSwapTimer();
      lastIdx = -1;
      if (barEl) {
        barEl.classList.remove("is-swapping");
        barEl.classList.remove("is-visible");
      }
    }

    function findActiveIndex(sec) {
      if (!sorted.length || !Number.isFinite(sec)) return -1;
      for (let i = sorted.length - 1; i >= 0; i--) {
        const entry = sorted[i];
        if (sec >= entry.time) {
          const next = sorted[i + 1];
          if (next) return i;
          return sec < entry.time + 8.5 ? i : -1;
        }
      }
      return -1;
    }

    function setLine(idx) {
      clearSwapTimer();
      if (!barEl || !textEl) return;
      const songNow = window.__gardenSong;
      if (idx < 0 || !enabled || !isSongActivelyPlaying(songNow)) {
        hideBar();
        return;
      }

      const entry = sorted[idx];
      const expectedLang = currentLang;
      const useBn = expectedLang === "bn" && Boolean(entry.bn);
      const line = useBn ? entry.bn : entry.text;
      if (!line) {
        hideBar();
        return;
      }

      const applyText = () => {
        if (!barEl || !textEl) return;
        barEl.classList.toggle("v3-is-bn", useBn);
        textEl.textContent = line;
        barEl.classList.remove("is-swapping");
        barEl.classList.add("is-visible");
      };

      if (barEl.classList.contains("is-visible") && lastIdx !== idx && !isReducedMotion()) {
        const mySwapGen = swapGen;
        barEl.classList.add("is-swapping");
        swapTimer = window.setTimeout(() => {
          swapTimer = null;
          const song = window.__gardenSong;
          if (
            mySwapGen !== swapGen ||
            !enabled ||
            expectedLang !== currentLang ||
            !isSongActivelyPlaying(song) ||
            findActiveIndex(song.currentTime || 0) !== idx
          ) {
            hideBar();
            return;
          }
          applyText();
        }, 200);
      } else {
        applyText();
      }
      lastIdx = idx;
    }

    function update() {
      const song = window.__gardenSong;
      if (!sorted.length || !enabled || !isSongActivelyPlaying(song)) {
        hideBar();
        return;
      }
      const idx = findActiveIndex(song.currentTime || 0);
      if (idx !== lastIdx || (idx >= 0 && barEl && !barEl.classList.contains("is-visible"))) {
        setLine(idx);
      }
    }

    function refresh() {
      if (!sorted.length) return;
      tryBindSong();
      lastIdx = -2;
      update();
    }

    function injectVinylToggle() {
      const actions = $(".v2-card-actions");
      if (!actions || !sorted.length || ccBtn) return;
      ccBtn = document.createElement("button");
      ccBtn.type = "button";
      ccBtn.className = "v3-cc-btn" + (enabled ? "" : " is-off");
      ccBtn.textContent = enabled ? "Lyrics On" : "Lyrics Off";
      ccBtn.setAttribute("aria-pressed", String(enabled));
      actions.appendChild(ccBtn);

      ccBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        enabled = !enabled;
        try {
          window.localStorage.setItem(LYRIC_PREF_KEY, enabled ? "1" : "0");
        } catch (_) {}
        ccBtn.textContent = enabled ? "Lyrics On" : "Lyrics Off";
        ccBtn.classList.toggle("is-off", !enabled);
        ccBtn.setAttribute("aria-pressed", String(enabled));
        refresh();
      });
    }

    function unbindSong() {
      if (!boundSong || !songHandlers) return;
      boundSong.removeEventListener("timeupdate", songHandlers.timeupdate);
      boundSong.removeEventListener("seeked", songHandlers.seeked);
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
      if (!song) return false;
      if (boundSong === song) return true;
      if (boundSong) unbindSong();

      songHandlers = {
        timeupdate: update,
        seeked: refresh,
        play: refresh,
        pause: hideBar,
        ended: hideBar,
        error: hideBar,
        emptied: hideBar
      };

      song.addEventListener("timeupdate", songHandlers.timeupdate);
      song.addEventListener("seeked", songHandlers.seeked);
      song.addEventListener("play", songHandlers.play);
      song.addEventListener("pause", songHandlers.pause);
      song.addEventListener("ended", songHandlers.ended);
      song.addEventListener("error", songHandlers.error);
      song.addEventListener("emptied", songHandlers.emptied);
      boundSong = song;
      update();
      return true;
    }

    function startPollingIfNeeded() {
      const songReady = tryBindSong();
      if (!songReady || !ccBtn) {
        clearPollTimer();
        let pollTries = 0;
        const MAX_POLL_TRIES = 60;
        pollTimer = window.setInterval(() => {
          pollTries += 1;
          injectVinylToggle();
          const boundNow = tryBindSong();
          if ((boundNow && ccBtn) || pollTries >= MAX_POLL_TRIES) {
            clearPollTimer();
          }
        }, 700);
      }
    }

    function markTimestamp() {
      const song = window.__gardenSong;
      if (!song || !Number.isFinite(song.currentTime)) {
        console.info("Play song.mp3 first, then press Shift+L to mark each line.");
        return;
      }
      const sec = Number(song.currentTime.toFixed(1));
      const snippet = `{ time: ${sec}, text: "", bn: "" },`;
      markedLog.push(snippet);
      console.log(snippet);
      return markedLog.join("\n");
    }

    function init() {
      window.__markLyric = markTimestamp;
      if (!keydownBound) {
        keydownBound = true;
        window.addEventListener("keydown", (e) => {
          const target = e.target;
          if (
            target &&
            (target.isContentEditable ||
              (typeof target.matches === "function" &&
                target.matches("input, textarea, select, [contenteditable]")))
          ) {
            return;
          }
          if (e.shiftKey && (e.key === "L" || e.key === "l")) {
            markTimestamp();
          }
        });
      }

      if (!sorted.length) return;

      if (!barEl) {
        barEl = document.createElement("div");
        barEl.className = "v3-lyrics";
        barEl.setAttribute("aria-live", "off");
        textEl = document.createElement("span");
        textEl.className = "v3-lyrics-text";
        barEl.appendChild(textEl);
        document.body.appendChild(barEl);
      }

      if (!eventsBound) {
        eventsBound = true;
        document.addEventListener("visibilitychange", () => {
          if (document.hidden) {
            hideBar();
          } else {
            refresh();
          }
        });
        document.addEventListener("garden:audio-state", (e) => {
          const detail = (e && e.detail) || {};
          tryBindSong();
          if (!detail.isPlaying || detail.usingFallback || detail.songFailed) {
            hideBar();
          } else {
            refresh();
          }
        });
        document.addEventListener("scene:replay", () => {
          hideBar();
          refresh();
        });
        document.addEventListener("scene:enter", () => {
          refresh();
        });
        window.addEventListener("pagehide", (e) => {
          clearPollTimer();
          hideBar();
          if (!e || !e.persisted) {
            unbindSong();
          }
        });
        window.addEventListener("pageshow", (e) => {
          if (e && e.persisted) {
            refresh();
            startPollingIfNeeded();
          }
        });
      }

      injectVinylToggle();
      startPollingIfNeeded();
    }

    return { init, refresh };
  })();

  /* ========================================================================
     4. BOOT
     ======================================================================== */
  function boot() {
    LetterLang.init();
    WishDelivery.init();
    LyricsBar.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

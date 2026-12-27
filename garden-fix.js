/* ==========================================================================
   A GARDEN MADE OF YOU — 2D SVG FALLBACK HELPER (garden-fix.js) v2
   Patches 2D SVG sizing, dvh->vh fallback, and bloom stall safety only when
   the Three.js WebGL 3D garden is NOT active.
   ========================================================================== */
(function () {
  "use strict";

  function is3DActive(scene2, stage) {
    if (scene2 && scene2.classList.contains("g3d-active")) return true;
    if (stage && stage.classList.contains("g3d-ready")) return true;
    return false;
  }

  function patchSvgDimensions(scene2, stage) {
    if (is3DActive(scene2, stage)) return;

    const needsVhFallback = !window.CSS || !CSS.supports("height", "1dvh");
    const svgs = document.querySelectorAll(".tulip-svg:not([data-gf-sized])");

    svgs.forEach((svg) => {
      const vb = svg.getAttribute("viewBox");
      if (vb && (!svg.getAttribute("width") || !svg.getAttribute("height"))) {
        const parts = vb.trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          svg.setAttribute("width", String(parts[2]));
          svg.setAttribute("height", String(parts[3]));
        }
      }
      svg.setAttribute("data-gf-sized", "1");
    });

    if (needsVhFallback) {
      document.querySelectorAll(".tulip-slot:not([data-gf-vh])").forEach((slot) => {
        const st = slot.getAttribute("style");
        if (st && st.indexOf("dvh") !== -1) {
          slot.setAttribute("style", st.replace(/dvh/g, "vh"));
        }
        slot.setAttribute("data-gf-vh", "1");
      });
    }
  }

  function watchGarden() {
    const scene2 = document.getElementById("scene-2");
    if (!scene2) return;

    const stage = document.getElementById("garden-stage");
    const back = document.getElementById("tulips-back");
    const front = document.getElementById("tulips-front");
    const mountTargets = [back, front].filter(Boolean);

    let scheduled = false;
    const schedulePatch = () => {
      if (scheduled || is3DActive(scene2, stage)) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        patchSvgDimensions(scene2, stage);
      });
    };

    if (mountTargets.length) {
      const domObs = new MutationObserver(schedulePatch);
      mountTargets.forEach((el) => domObs.observe(el, { childList: true }));
    }

    let fallbackTimer = 0;
    // classList.add/remove fires the MutationObserver below even when nothing
    // changes, so only touch the class if its state really has to change.
    // Without this check the observer re-triggers itself and freezes the page.
    const setForceVisible = (on) => {
      if (scene2.classList.contains("gf-force-visible") !== on) {
        scene2.classList.toggle("gf-force-visible", on);
      }
    };
    const syncSceneState = () => {
      clearTimeout(fallbackTimer);
      if (is3DActive(scene2, stage)) {
        setForceVisible(false);
        return;
      }

      schedulePatch();
      if (scene2.classList.contains("is-active")) {
        fallbackTimer = setTimeout(() => {
          if (!is3DActive(scene2, stage)) {
            setForceVisible(true);
          }
        }, 1200);
      } else {
        setForceVisible(false);
      }
    };

    const sceneObs = new MutationObserver(syncSceneState);
    sceneObs.observe(scene2, { attributes: true, attributeFilter: ["class"] });
    if (stage) {
      const stageObs = new MutationObserver(syncSceneState);
      stageObs.observe(stage, { attributes: true, attributeFilter: ["class"] });
    }
    syncSceneState();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", watchGarden);
  } else {
    watchGarden();
  }
})();

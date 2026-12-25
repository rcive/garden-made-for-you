/* ==========================================================================
   A GARDEN MADE OF YOU — 3D CHARACTER SYSTEM (character3d.js) v4
   Phase 4 — Batch 4A: Character & Bouquet3D Integration Layer
   Three.js r128 · GLB Ready (Uncompressed PBR) · Original PBR Texture Safety
   Bouquet3D Reusable Flower Heads · Synchronized Wrap Themes · Smooth Pop-In
   Hand Attachment (Procedural Wrist + GLB Right-Hand Bone / Fallback Anchor)
   Sculpted Realistic Face & Eyes · Admire & Present Actions · State Machine
   Dual-Foot Contact Shadows · Mood Lighting Harmony · Zero Per-Frame Allocations
   Full Phase 3 & Phase 4 Batch 1–3 API Backward Compatibility
   ========================================================================== */
(function () {
  "use strict";

  var THREE = window.THREE;
  if (!THREE) return;

  var CHAR_VERSION = "4.0-batch4B2";

  var DEFAULT_CONFIG = {
    targetHeight: 1.68,
    blink: true,
    rimLight: true,
    footRoll: true,
    hairPhysics: true,
    skirtWave: true,
    speedMatchClips: true,
    idleGestures: true,
    smoothTransitions: true,
    expressionDynamics: true
  };

  function getConfig() {
    var userCfg = window.GARDEN_CHARACTER_CONFIG || {};
    return {
      targetHeight: (typeof userCfg.targetHeight === "number" && isFinite(userCfg.targetHeight) && userCfg.targetHeight > 0.4 && userCfg.targetHeight < 3.5)
        ? userCfg.targetHeight
        : DEFAULT_CONFIG.targetHeight,
      blink: userCfg.blink !== false,
      rimLight: userCfg.rimLight !== false,
      footRoll: userCfg.footRoll !== false,
      hairPhysics: userCfg.hairPhysics !== false,
      skirtWave: userCfg.skirtWave !== false,
      speedMatchClips: userCfg.speedMatchClips !== false,
      idleGestures: userCfg.idleGestures !== false,
      smoothTransitions: userCfg.smoothTransitions !== false,
      expressionDynamics: userCfg.expressionDynamics !== false
    };
  }

  /* ------------------------------------------------------------------------
     Dress Palettes (Procedural) & Garden Mood Integration Config
     Color values harmonized directly with garden3d.js MOODS
     ------------------------------------------------------------------------ */
  var DRESS_PALETTES = {
    white: {
      fabric: 0xfbf5ee,
      lining: 0xf6e6ec,
      trim: 0xfdf8f3,
      lace: 0xfdf6ef,
      sash: 0xe39cb4,
      shoe: 0xf4e4da,
      sole: 0x3b2c2a,
      emissive: 0x352830,
      pearl: 0xfff5f3,
      gold: 0xdcb98a,
      blossom: 0xf0a6be,
      blossomInner: 0xfbe0e9
    },
    pink: {
      fabric: 0xf2b9cb,
      lining: 0xfce7ef,
      trim: 0xfbe4ec,
      lace: 0xfff2f6,
      sash: 0xecd2c4,
      shoe: 0xe9bccb,
      sole: 0x3b252c,
      emissive: 0x3b202d,
      pearl: 0xfff8f4,
      gold: 0xe2c08e,
      blossom: 0xfff2f4,
      blossomInner: 0xf9dce5
    }
  };

  var SKIN_HEX = 0xfffaf6; // near-white multiplier so painted headSkinMap renders true natural tone
  var BODY_SKIN_HEX = 0xfff7f0;
  var LIP_HEX = 0xc96b78;
  var HAIR_HEX = 0x1a131a;
  var HAIR_SHEEN_HEX = 0x362634;
  var EYE_DARK_HEX = 0x160f11;

  // Mood lighting profiles matched to garden3d.js MOODS (midnight / rain / golden)
  var MOOD_PROFILES = {
    midnight: {
      dressEm: 0.28,
      skinEm: 0.13,
      hairEm: 0.16,
      lipEm: 0.14,
      eyeEm: 0.22,
      dressEmColor: 0x3a2e46,
      skinEmColor: 0x3c2224,
      hairEmColor: 0x2f294a,
      fillColor: 0xffe0d6,
      fillInt: 0.42,
      rimColor: 0xc2d2ff,
      rimInt: 0.62,
      glbFillInt: 0.96,
      glbRimInt: 0.58,
      glbRimColor: 0xc9d6ff,
      glbLift: 0.16,
      hairRough: 0.36,
      fabricRough: 0.56,
      skinRough: 0.58,
      shineOpacity: 0.90,
      windAmp: 0.85,
      shadowAlpha: 0.72
    },
    rain: {
      dressEm: 0.21,
      skinEm: 0.10,
      hairEm: 0.14,
      lipEm: 0.11,
      eyeEm: 0.18,
      dressEmColor: 0x2b3648,
      skinEmColor: 0x2c2026,
      hairEmColor: 0x243144,
      fillColor: 0xdce6f4,
      fillInt: 0.28,
      rimColor: 0xbdd2ec,
      rimInt: 0.48,
      glbFillInt: 0.72,
      glbRimInt: 0.42,
      glbRimColor: 0xb9cce8,
      glbLift: 0.11,
      hairRough: 0.28, // mist-kissed sheen
      fabricRough: 0.48,
      skinRough: 0.48,
      shineOpacity: 0.86,
      windAmp: 1.60,
      shadowAlpha: 0.56
    },
    golden: {
      dressEm: 0.10,
      skinEm: 0.05,
      hairEm: 0.08,
      lipEm: 0.08,
      eyeEm: 0.14,
      dressEmColor: 0x50362a,
      skinEmColor: 0x42241a,
      hairEmColor: 0x483024,
      fillColor: 0xffdcbc,
      fillInt: 0.22,
      rimColor: 0xffcf8f,
      rimInt: 0.52,
      glbFillInt: 0.36,
      glbRimInt: 0.16,
      glbRimColor: 0xffdfb8,
      glbLift: 0.05,
      hairRough: 0.34,
      fabricRough: 0.54,
      skinRough: 0.56,
      shineOpacity: 0.98,
      windAmp: 0.70,
      shadowAlpha: 0.84
    }
  };

  /* ------------------------------------------------------------------------
     Runtime State
     ------------------------------------------------------------------------ */
  var g3d = null;
  var root = null;
  var rigGroup = null;
  var shadowMesh = null;
  var shadowMat = null;
  var footShadows = []; // [{ mesh, mat, ankleObj, worldX, worldY, worldZ }]
  var glbFillLight = null;
  var glbRimLight = null;
  var mode = "procedural"; // "procedural" | "glb"
  var dressMode = "white";
  var visible = true;
  var attached = false;

  // Procedural rig refs
  var parts = {};
  var skirtGeo = null;
  var skirtBasePos = null;
  var skirtDropArr = null;
  var skirtDrop2Arr = null;
  var skirtAngArr = null;
  var skirtSinAngArr = null;
  var skirtCosAngArr = null;
  var skirtVertCount = 0;
  var skirtNormalFrame = 0;

  var laceGeo = null;
  var laceBasePos = null;
  var laceDrop2Arr = null;
  var laceAngArr = null;
  var laceVertCount = 0;

  var MAX_HELD_FLOWERS = 7;
  var FALLBACK_WRAP_THEMES = {
    ivory:  { key: "ivory",  label: "Ivory",  outer: 0xf3e8dc, inner: 0xfffaf4, ribbon: 0xc97b92, emissive: 0x261d18 },
    blush:  { key: "blush",  label: "Blush",  outer: 0xeec4d1, inner: 0xfdf1f5, ribbon: 0xf0d6bc, emissive: 0x2e1a22 },
    velvet: { key: "velvet", label: "Velvet", outer: 0x482b4d, inner: 0xf4e8df, ribbon: 0xebd0a8, emissive: 0x241329 }
  };
  var VALID_SPECIES = ["rose", "tulip", "sunflower", "lily", "lavender", "daisy", "marigold"];

  var heldBouquetGroup = null;
  var heldFlowers = [];        // Backward-compatible snapshot (hex numbers when legacy input was passed)
  var heldFlowerItems = [];    // Canonical [{ id, species, color }] preserving metadata
  var heldInputMode = "legacy"; // "legacy" | "structured"
  var heldSignature = "";
  var heldBouquetBuilt = false;
  var heldBouquetUsesApi = false;
  var heldBouquetPendingClear = false;
  var heldBouquetAttachMode = "detached"; // "detached" | "procedural-wrist" | "glb-bone" | "glb-fallback"
  var heldBouquetSide = "right"; // "right" | "left"
  var heldBouquetHandNode = null;
  var glbRightHandNode = null;
  var glbLeftHandNode = null;
  var heldBouquetScaleComp = 1.0;
  var heldBouquetScaleCur = 0.0;
  var heldBouquetScaleTarget = 0.0;
  var heldBouquetScaleVel = 0.0;
  var heldBouquetPosCur = new THREE.Vector3(0.004, -0.044, 0.036);
  var heldBouquetRotCur = new THREE.Euler(0.58, 0.0, 0.16, "XYZ");
  var heldOuterWrapMat = null;
  var heldInnerWrapMat = null;
  var heldRibbonMat = null;
  var activeWrapKey = "ivory";
  var heldWrapBlendActive = false;
  var heldWrapCur = {
    outer: new THREE.Color(0xf3e8dc),
    inner: new THREE.Color(0xfffaf4),
    ribbon: new THREE.Color(0xc97b92),
    emissive: new THREE.Color(0x261d18)
  };
  var heldWrapTarget = {
    outer: new THREE.Color(0xf3e8dc),
    inner: new THREE.Color(0xfffaf4),
    ribbon: new THREE.Color(0xc97b92),
    emissive: new THREE.Color(0x261d18)
  };
  var bouquetAssetCache = null;
  var bouquetAssetCacheOwner = null;
  var bouquetListenersBound = false;
  var dressMats = [];
  var liningMats = [];
  var trimMats = [];
  var laceMats = [];
  var sashMats = [];
  var shoeMats = [];
  var soleMats = [];
  var pearlMats = [];
  var goldMats = [];
  var blossomMats = [];
  var blossomInnerMats = [];

  var headSkinMat = null;
  var bodySkinMat = null;
  var hairMat = null;
  var hairTipMat = null;
  var lipMat = null;
  var irisMat = null;
  var shineMat = null;
  var lashMat = null;

  // Procedural textures registry (disposed cleanly in dispose())
  var procTextures = [];

  // Shared held bouquet geometry cache
  var heldPetalGeo = null;
  var heldLeafGeo = null;
  var heldStemGeo = null;

  // GLB loader refs
  var glbWrap = null;
  var glbRoot = null;
  var glbMaterials = []; // [{ mat, origEmissiveHex, origEmissiveIntensity, isSkinOrBody }]
  var mixer = null;
  var mixerFinishedHandler = null;
  var actions = {};
  var actionMeta = {}; // { [name]: { duration } }
  var activeActionName = "";
  var activeActionIsOneShot = false;
  var glbLoadSeq = 0;
  var glbYawCur = 0;
  var glbPosYCur = 0;
  var glbRotXCur = 0;
  var glbRotZCur = 0;
  var glbScaleYCur = 1;
  var glbSpinOffset = 0;

  // Smooth mood state (zero per-frame allocations)
  var lastSyncedMood = "";
  var lastSyncedMode = "";
  var curMood = {
    dressEm: 0.28,
    skinEm: 0.13,
    hairEm: 0.16,
    lipEm: 0.14,
    eyeEm: 0.22,
    fillInt: 0.42,
    rimInt: 0.62,
    hairRough: 0.36,
    fabricRough: 0.56,
    skinRough: 0.58,
    shineOpacity: 0.90,
    windAmp: 0.85,
    shadowAlpha: 0.72,
    dressEmColor: new THREE.Color(0x3a2e46),
    skinEmColor: new THREE.Color(0x3c2224),
    hairEmColor: new THREE.Color(0x2f294a),
    fillColor: new THREE.Color(0xffe0d6),
    rimColor: new THREE.Color(0xc2d2ff)
  };
  var tmpColor = new THREE.Color();
  var tmpVecA = new THREE.Vector3();
  var tmpVecB = new THREE.Vector3();
  var tmpLocal = new THREE.Vector3();

  // Animation, behavior & transition state (zero per-frame allocations)
  var IDLE_VARIANTS = ["lookAround", "softSigh", "skirtSmooth", "hairSwayCheck", "bouquetAdmire"];
  var anim = {
    cycle: 0,
    breath: 0,
    breathSub: 0,
    weightPhase: 0,
    prevX: 0,
    prevZ: 0,
    prevWindTime: -1,
    estWindRate: 0.85,
    hasPrevPos: false,
    prevYaw: 0,
    turnVel: 0,
    turnDir: 0,
    moveBlend: 0,
    runBlend: 0,
    stopSettle: 0,
    stopMomentum: 0,
    prevSpeed: 0,
    // Locomotion & behavior state machine
    state: "idle",
    prevState: "idle",
    stateTime: 0,
    idleElapsed: 0,
    isTransitioning: false,
    transitionTimer: 0,
    transitionDur: 0.28,
    stopHoldTimer: 0,
    // Subtle idle gesture scheduler
    idleVariant: "calm",
    lastIdleVariant: "",
    idleVarTimer: 3.4,
    idleVarElapsed: 0,
    idleVarDur: 3.2,
    idleVarWeight: 0,
    idleVarDir: 1,
    // One-shot expressive action lifecycle
    actionName: "",
    pickHand: "right",
    actionTimer: 0,
    actionDur: 0.85,
    actionPhase: 0,
    actionStrength: 0,
    actionBlendOutSent: false,
    spinOffset: 0,
    // Smoothed locomotion & body dynamics
    smoothSpeed: 0,
    leanZ: 0,
    leanX: 0,
    headLagYaw: 0,
    // Spring-damped secondary physics state (hair, skirt, bow)
    hairLagX: 0,
    hairLagVelX: 0,
    hairLagZ: 0,
    hairLagVelZ: 0,
    skirtLagZ: 0,
    skirtLagVelZ: 0,
    skirtFlareCur: 1.0,
    skirtFlareVel: 0,
    bowLagX: 0,
    bowLagVelX: 0,
    // Blink, gaze & micro-expression state
    blinkTimer: 2.6,
    blinkProg: -1,
    blinkDouble: false,
    prevTurnSign: 0,
    gazeX: 0,
    gazeY: 0,
    gazeTimer: 1.9,
    gazeTargetX: 0,
    gazeTargetY: 0,
    exprSmile: 0.12,
    exprFocus: 0,
    exprCurious: 0,
    exprRest: 0,
    emotion: "serene",
    lastMoodKey: "midnight"
  };

  // Damped procedural pose register (prevents snapping across any state switch)
  var pose = {
    initialized: false,
    hipsY: 0.89,
    hipsX: 0,
    hipsRotY: 0,
    hipsRotZ: 0,
    torsoRotX: 0,
    torsoRotY: 0,
    torsoRotZ: 0,
    torsoPosY: 0.08,
    lHipX: 0,
    rHipX: 0,
    lHipZ: 0,
    rHipZ: 0,
    lKneeX: 0,
    rKneeX: 0,
    lAnkleX: 0,
    rAnkleX: 0,
    lArmX: 0,
    rArmX: 0,
    lArmZ: 0.07,
    rArmZ: -0.07,
    lElbowX: -0.18,
    rElbowX: -0.18,
    lWristX: 0,
    rWristX: 0,
    lWristZ: 0,
    rWristZ: 0,
    headRotX: -0.03,
    headRotY: 0,
    headRotZ: 0
  };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function damp(cur, target, lambda, dt) {
    return lerp(cur, target, 1 - Math.exp(-lambda * dt));
  }
  function dampAngle(cur, target, lambda, dt) {
    return cur + wrapAngle(target - cur) * (1 - Math.exp(-lambda * dt));
  }
  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }
  function easeInOutQuint(t) {
    var x = clamp(t, 0, 1);
    return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
  }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function lerpAngle(a, b, t) {
    return a + wrapAngle(b - a) * t;
  }
  // Critically-damped scalar spring step (zero allocations, dt-safe)
  function dampAngle(cur, target, lambda, dt) {
    var delta = wrapAngle(target - cur);
    return cur + delta * (1 - Math.exp(-lambda * dt));
  }

  function stepSpring(cur, vel, target, stiffness, damping, dt) {
    var disp = cur - target;
    var acc = -stiffness * disp - damping * vel;
    var nVel = vel + acc * dt;
    var nCur = cur + nVel * dt;
    // Stability guard on extreme spikes
    if (!isFinite(nCur) || !isFinite(nVel)) { stepSpring._vel = 0; return target; }
    stepSpring._vel = nVel;
    return nCur;
  }
  stepSpring._vel = 0;

  // Tailored expressive one-shot envelope (entry, hold, soft recovery)
  function evalActionEnvelope(p, actionKey) {
    var x = clamp(p, 0, 1);
    if (actionKey === "pick") {
      // Gentle bend down, brief tender pluck pause, smooth unhurried rise
      if (x < 0.30) return smoothstep(0, 0.30, x);
      if (x < 0.56) return 1.0;
      return 1.0 - smoothstep(0.56, 1.0, x);
    }
    if (actionKey === "interact") {
      // Warm quick invite gesture, poised hold, relaxed fade back
      if (x < 0.24) return smoothstep(0, 0.24, x);
      if (x < 0.54) return 1.0;
      return 1.0 - smoothstep(0.54, 1.0, x);
    }
    if (actionKey === "joy") {
      // Light lift into twirl, buoyant arc, gentle decelerated landing
      if (x < 0.22) return smoothstep(0, 0.22, x);
      if (x < 0.68) return 1.0;
      return 1.0 - smoothstep(0.68, 1.0, x);
    }
    if (actionKey === "admire") {
      // Unhurried raise to gaze at the bouquet, serene tender hold, soft lower
      if (x < 0.24) return smoothstep(0, 0.24, x);
      if (x < 0.72) return 1.0;
      return 1.0 - smoothstep(0.72, 1.0, x);
    }
    if (actionKey === "present") {
      // Gracious forward offer, poised warm hold, gentle recovery to carry pose
      if (x < 0.22) return smoothstep(0, 0.22, x);
      if (x < 0.74) return 1.0;
      return 1.0 - smoothstep(0.74, 1.0, x);
    }
    return Math.sin(x * Math.PI);
  }

  function resetAnimState() {
    anim.cycle = 0;
    anim.breath = 0;
    anim.breathSub = 0;
    anim.weightPhase = 0;
    anim.turnVel = 0;
    anim.turnDir = 0;
    anim.moveBlend = 0;
    anim.runBlend = 0;
    anim.stopSettle = 0;
    anim.stopMomentum = 0;
    anim.prevSpeed = 0;
    anim.state = "idle";
    anim.prevState = "idle";
    anim.stateTime = 0;
    anim.idleElapsed = 0;
    anim.isTransitioning = false;
    anim.transitionTimer = 0;
    anim.transitionDur = 0.28;
    anim.stopHoldTimer = 0;
    anim.idleVariant = "calm";
    anim.lastIdleVariant = "";
    anim.idleVarTimer = 3.2;
    anim.idleVarElapsed = 0;
    anim.idleVarDur = 3.2;
    anim.idleVarWeight = 0;
    anim.idleVarDir = 1;
    anim.actionName = "";
    anim.pickHand = "right";
    anim.actionTimer = 0;
    anim.actionDur = 0.85;
    anim.actionPhase = 0;
    anim.actionStrength = 0;
    anim.actionBlendOutSent = false;
    anim.spinOffset = 0;
    anim.smoothSpeed = 0;
    anim.leanZ = 0;
    anim.leanX = 0;
    anim.headLagYaw = 0;
    anim.hairLagX = 0;
    anim.hairLagVelX = 0;
    anim.hairLagZ = 0;
    anim.hairLagVelZ = 0;
    anim.skirtLagZ = 0;
    anim.skirtLagVelZ = 0;
    anim.skirtFlareCur = 1.0;
    anim.skirtFlareVel = 0;
    anim.bowLagX = 0;
    anim.bowLagVelX = 0;
    anim.blinkTimer = 2.6;
    anim.blinkProg = -1;
    anim.blinkDouble = false;
    anim.prevTurnSign = 0;
    anim.gazeX = 0;
    anim.gazeY = 0;
    anim.gazeTimer = 1.9;
    anim.gazeTargetX = 0;
    anim.gazeTargetY = 0;
    anim.exprSmile = 0.12;
    anim.exprFocus = 0;
    anim.exprCurious = 0;
    anim.exprRest = 0;
    anim.emotion = "serene";
    glbYawCur = 0;
    glbPosYCur = 0;
    glbRotXCur = 0;
    glbRotZCur = 0;
    glbScaleYCur = 1;
    glbSpinOffset = 0;
    pose.initialized = false;
  }
  function emitEvent(name, detail) {
    try {
      document.dispatchEvent(new CustomEvent(name, { detail: detail }));
    } catch (e) {
      // Ignore CustomEvent failure on restricted environments
    }
  }
  function registerTex(tex) {
    procTextures.push(tex);
    return tex;
  }

  /* ------------------------------------------------------------------------
     Lightweight Geometry Utilities (r128 Safe, Zero External Addons)
     ------------------------------------------------------------------------ */
  function mergeGeos(list) {
    var valid = [];
    var totalVerts = 0;
    var totalIndices = 0;
    var i, g, p, n, u, idx;
    for (i = 0; i < list.length; i++) {
      g = list[i];
      if (!g || !g.attributes || !g.attributes.position) continue;
      if (!g.attributes.normal) g.computeVertexNormals();
      valid.push(g);
      totalVerts += g.attributes.position.count;
      totalIndices += g.index ? g.index.count : g.attributes.position.count;
    }
    var positions = new Float32Array(totalVerts * 3);
    var normals = new Float32Array(totalVerts * 3);
    var uvs = new Float32Array(totalVerts * 2);
    var indices = (totalVerts > 65535) ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

    var vOff = 0;
    var iOff = 0;
    for (i = 0; i < valid.length; i++) {
      g = valid[i];
      p = g.attributes.position;
      n = g.attributes.normal;
      u = g.attributes.uv;
      positions.set(p.array, vOff * 3);
      normals.set(n.array, vOff * 3);
      if (u) {
        uvs.set(u.array, vOff * 2);
      }
      if (g.index) {
        idx = g.index.array;
        for (var j = 0; j < idx.length; j++) {
          indices[iOff + j] = idx[j] + vOff;
        }
        iOff += idx.length;
      } else {
        for (var k = 0; k < p.count; k++) {
          indices[iOff + k] = k + vOff;
        }
        iOff += p.count;
      }
      vOff += p.count;
      g.dispose();
    }

    var merged = new THREE.BufferGeometry();
    merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    merged.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    merged.setIndex(new THREE.BufferAttribute(indices, 1));
    return merged;
  }

  function applyTransform(geo, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    var m = new THREE.Matrix4();
    var q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, "XYZ"));
    m.compose(
      new THREE.Vector3(tx || 0, ty || 0, tz || 0),
      q,
      new THREE.Vector3(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz)
    );
    geo.applyMatrix4(m);
    return geo;
  }

  // Sweeps a gently arched lens/ribbon along a 3D CatmullRom path for silky hair locks & ribbons
  function buildCurvedLockGeo(points, widthFn, thickFn, segsAlong, segsAcross) {
    var vecs = [];
    for (var pi = 0; pi < points.length; pi++) {
      vecs.push(new THREE.Vector3(points[pi][0], points[pi][1], points[pi][2]));
    }
    var curve = new THREE.CatmullRomCurve3(vecs);
    var rows = segsAlong + 1;
    var cols = segsAcross + 1;
    var pos = new Float32Array(rows * cols * 3);
    var uvs = new Float32Array(rows * cols * 2);
    var indices = [];

    var p = new THREE.Vector3();
    var tan = new THREE.Vector3();
    var side = new THREE.Vector3();
    var nrm = new THREE.Vector3();
    var ref = new THREE.Vector3();

    var prevSide = null;
    for (var r = 0; r < rows; r++) {
      var t = r / segsAlong;
      curve.getPointAt(t, p);
      curve.getTangentAt(t, tan).normalize();

      // Choose stable outward normal reference away from center axis (head center)
      ref.set(p.x, p.y * 0.25, p.z);
      if (ref.lengthSq() < 0.0004) ref.set(0, 0, -1);
      ref.normalize();

      side.crossVectors(tan, ref);
      if (side.lengthSq() < 0.0001) {
        side.set(1, 0, 0);
      } else {
        side.normalize();
      }
      if (prevSide && side.dot(prevSide) < 0) side.negate();
      if (!prevSide) prevSide = new THREE.Vector3();
      prevSide.copy(side);

      // Outward normal facing away from scalp
      nrm.crossVectors(side, tan).normalize();
      if (nrm.dot(ref) < 0) nrm.negate();

      var w = widthFn(t);
      var th = thickFn(t);

      for (var c = 0; c < cols; c++) {
        var u = c / segsAcross;
        var s = u * 2.0 - 1.0; // -1..+1
        var arch = (1.0 - s * s) * th;
        var vi = r * cols + c;
        pos[vi * 3] = p.x + side.x * s * w + nrm.x * arch;
        pos[vi * 3 + 1] = p.y + side.y * s * w + nrm.y * arch;
        pos[vi * 3 + 2] = p.z + side.z * s * w + nrm.z * arch;
        uvs[vi * 2] = u;
        uvs[vi * 2 + 1] = 1.0 - t;
      }
    }

    for (r = 0; r < segsAlong; r++) {
      for (c = 0; c < segsAcross; c++) {
        var i0 = r * cols + c;
        var i1 = (r + 1) * cols + c;
        var i2 = r * cols + c + 1;
        var i3 = (r + 1) * cols + c + 1;
        indices.push(i0, i1, i2, i2, i1, i3);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* ------------------------------------------------------------------------
     Procedural PBR Canvas Textures (Skin, Iris, Hair, Silk Jacquard, Lace)
     ------------------------------------------------------------------------ */
  function makeShadowTexture(softness) {
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    if (softness === "foot") {
      g.addColorStop(0.0, "rgba(8, 5, 12, 0.72)");
      g.addColorStop(0.45, "rgba(8, 5, 12, 0.34)");
      g.addColorStop(0.82, "rgba(8, 5, 12, 0.08)");
      g.addColorStop(1.0, "rgba(8, 5, 12, 0.0)");
    } else {
      g.addColorStop(0.0, "rgba(6, 4, 12, 0.56)");
      g.addColorStop(0.38, "rgba(6, 4, 12, 0.28)");
      g.addColorStop(0.75, "rgba(6, 4, 12, 0.07)");
      g.addColorStop(1.0, "rgba(6, 4, 12, 0.0)");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return registerTex(new THREE.CanvasTexture(c));
  }

  // Head skin map aligned 1:1 to sculpted head UV:
  // u = 0.5 + theta / (2*pi) (0.5 = front nose +Z)
  // v = 1.0 - phi / pi (canvas y = (phi / pi) * H)
  function makeHeadSkinTextures() {
    var W = 512, H = 512;
    var c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    var ctx = c.getContext("2d");

    // Rich warm South-Asian ivory-peach base (multiplied slightly by headSkinMat.color)
    ctx.fillStyle = "#f2cdb5";
    ctx.fillRect(0, 0, W, H);

    // Subtle vertical tonal warmth (warmer mid-face, soft neutral forehead, deeper under jaw/nape)
    var vGrad = ctx.createLinearGradient(0, 0, 0, H);
    vGrad.addColorStop(0.0, "rgba(182, 130, 108, 0.16)");
    vGrad.addColorStop(0.28, "rgba(255, 232, 212, 0.12)");
    vGrad.addColorStop(0.50, "rgba(232, 160, 148, 0.06)");
    vGrad.addColorStop(0.72, "rgba(198, 136, 118, 0.10)");
    vGrad.addColorStop(0.84, "rgba(142, 92, 82, 0.24)");
    vGrad.addColorStop(1.0, "rgba(128, 84, 76, 0.30)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, W, H);

    function px(theta) { return (0.5 + theta / (Math.PI * 2)) * W; }
    function py(phi) { return (phi / Math.PI) * H; }
    function softSpot(theta, phi, rx, ry, innerCol, outerCol) {
      var x = px(theta), y = py(phi);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.0, ry / Math.max(1, rx));
      var g = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
      g.addColorStop(0.0, innerCol);
      g.addColorStop(1.0, outerCol || "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Center forehead subtle luminance
    softSpot(0.0, 1.15, 42, 26, "rgba(255, 240, 224, 0.28)", "rgba(255, 240, 224, 0)");

    // Subtle temple & side-jaw contour shading
    [-1, 1].forEach(function (s) {
      softSpot(s * 0.96, 1.38, 36, 48, "rgba(165, 112, 96, 0.16)", "rgba(165, 112, 96, 0)");
      softSpot(s * 0.88, 2.08, 40, 34, "rgba(155, 100, 88, 0.18)", "rgba(155, 100, 88, 0)");

      // Organic rosy-peach cheekbone blush (no harsh decal circle!)
      softSpot(s * 0.56, 1.66, 36, 20, "rgba(226, 128, 134, 0.34)", "rgba(226, 128, 134, 0)");
      softSpot(s * 0.44, 1.62, 22, 12, "rgba(255, 238, 226, 0.20)", "rgba(255, 238, 226, 0)");

      // Gentle eye socket warmth & soft dusty-rose upper eyeshadow
      softSpot(s * 0.37, 1.48, 22, 15, "rgba(162, 104, 104, 0.26)", "rgba(162, 104, 104, 0)");
      softSpot(s * 0.38, 1.44, 18, 8, "rgba(130, 82, 86, 0.22)", "rgba(130, 82, 86, 0)");
      // Subtle warm crease line above eyelid
      ctx.strokeStyle = "rgba(116, 68, 66, 0.28)";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(px(s * 0.23), py(1.43));
      ctx.quadraticCurveTo(px(s * 0.37), py(1.375), px(s * 0.51), py(1.425));
      ctx.stroke();

      // Delicate lower-lash soft rim shadow
      ctx.strokeStyle = "rgba(128, 82, 82, 0.22)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px(s * 0.24), py(1.535));
      ctx.quadraticCurveTo(px(s * 0.37), py(1.56), px(s * 0.50), py(1.528));
      ctx.stroke();

      // Soft inner tear-duct glow
      softSpot(s * 0.22, 1.50, 7, 5, "rgba(218, 134, 132, 0.30)", "rgba(218, 134, 132, 0)");

      // Delicate soft brow feather shadow beneath 3D brow
      softSpot(s * 0.37, 1.30, 22, 6, "rgba(56, 36, 32, 0.22)", "rgba(56, 36, 32, 0)");

      // Nostril side crease shadow
      softSpot(s * 0.145, 1.71, 8, 5, "rgba(138, 86, 76, 0.28)", "rgba(138, 86, 76, 0)");
    });

    // Nose bridge highlight & subtle tip blush + under-tip occlusion
    softSpot(0.0, 1.54, 7, 26, "rgba(255, 244, 232, 0.30)", "rgba(255, 244, 232, 0)");
    softSpot(0.0, 1.67, 12, 8, "rgba(232, 148, 142, 0.22)", "rgba(232, 148, 142, 0)");
    softSpot(0.0, 1.735, 14, 5, "rgba(128, 76, 70, 0.32)", "rgba(128, 76, 70, 0)");

    // Subtle philtrum valley highlight/shade & soft mouth corner depth
    softSpot(0.0, 1.80, 6, 8, "rgba(155, 102, 94, 0.16)", "rgba(155, 102, 94, 0)");
    softSpot(0.0, 1.875, 28, 14, "rgba(196, 102, 114, 0.32)", "rgba(196, 102, 114, 0)");
    // Soft chin under-lip shadow & chin highlight
    softSpot(0.0, 1.97, 18, 6, "rgba(146, 92, 84, 0.24)", "rgba(146, 92, 84, 0)");
    softSpot(0.0, 2.04, 15, 9, "rgba(255, 236, 222, 0.22)", "rgba(255, 236, 222, 0)");

    // Painted subtle feathered hairline shadow along top crown & back nape
    var hGrad = ctx.createLinearGradient(0, 0, 0, H * 0.34);
    hGrad.addColorStop(0.0, "rgba(24, 17, 22, 0.92)");
    hGrad.addColorStop(0.55, "rgba(26, 18, 24, 0.65)");
    hGrad.addColorStop(0.82, "rgba(44, 30, 32, 0.18)");
    hGrad.addColorStop(1.0, "rgba(44, 30, 32, 0.0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, W, H * 0.34);

    // Subtle hair scalp shading behind ears & back of head
    softSpot(-Math.PI, 1.45, 115, 140, "rgba(24, 16, 22, 0.85)", "rgba(24, 16, 22, 0)");
    softSpot(Math.PI, 1.45, 115, 140, "rgba(24, 16, 22, 0.85)", "rgba(24, 16, 22, 0)");

    // Soft feathered forehead baby-hair wisps at top edge of face
    ctx.strokeStyle = "rgba(32, 22, 26, 0.25)";
    ctx.lineWidth = 1.5;
    for (var wi = -12; wi <= 12; wi++) {
      var wt = wi * 0.05;
      ctx.beginPath();
      ctx.moveTo(px(wt), py(0.92));
      ctx.quadraticCurveTo(px(wt * 1.05), py(1.02), px(wt * 1.12), py(1.09 + Math.abs(wi) * 0.008));
      ctx.stroke();
    }

    var colorTex = new THREE.CanvasTexture(c);
    colorTex.encoding = THREE.sRGBEncoding;
    colorTex.anisotropy = 4;

    // Matching roughness map: slightly dewier nose/cheekbones/forehead, softer matte elsewhere
    var rc = document.createElement("canvas");
    rc.width = 256;
    rc.height = 256;
    var rctx = rc.getContext("2d");
    rctx.fillStyle = "rgb(172, 172, 172)"; // ~0.67 roughness base
    rctx.fillRect(0, 0, 256, 256);
    function rSpot(theta, phi, rx, ry, val) {
      var x = (0.5 + theta / (Math.PI * 2)) * 256;
      var y = (phi / Math.PI) * 256;
      rctx.save();
      rctx.translate(x, y);
      rctx.scale(1.0, ry / Math.max(1, rx));
      var rg = rctx.createRadialGradient(0, 0, 1, 0, 0, rx);
      rg.addColorStop(0.0, "rgba(" + val + "," + val + "," + val + ",0.72)");
      rg.addColorStop(1.0, "rgba(172,172,172,0)");
      rctx.fillStyle = rg;
      rctx.beginPath();
      rctx.arc(0, 0, rx, 0, Math.PI * 2);
      rctx.fill();
      rctx.restore();
    }
    rSpot(0.0, 1.18, 22, 14, 118); // forehead sheen
    rSpot(0.0, 1.60, 8, 18, 108);  // nose bridge glow
    rSpot(0.0, 1.68, 9, 7, 104);   // nose tip glow
    rSpot(-0.48, 1.60, 18, 10, 118); // cheekbones glow
    rSpot(0.48, 1.60, 18, 10, 118);
    rSpot(0.0, 1.88, 14, 8, 105);  // lip zone

    var roughTex = new THREE.CanvasTexture(rc);
    return {
      map: registerTex(colorTex),
      roughnessMap: registerTex(roughTex)
    };
  }

  // Body skin subtle warmth texture (collarbone/arms/legs)
  function makeBodySkinTexture() {
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext("2d");
    var g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0.0, "#f5d6c2");
    g.addColorStop(0.45, "#f0cab0");
    g.addColorStop(0.85, "#e8bda4");
    g.addColorStop(1.0, "#e2b29a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return registerTex(tex);
  }

  // Detailed expressive eye texture (sclera + upper lid AO + dark limbal ring + hazel-espresso iris crypts + pupil)
  function makeEyeTexture() {
    var S = 256;
    var c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    var ctx = c.getContext("2d");
    var cx = S * 0.5, cy = S * 0.5;

    // Soft warm off-white sclera (never stark radioactive white!)
    var sg = ctx.createRadialGradient(cx, cy, S * 0.14, cx, cy, S * 0.52);
    sg.addColorStop(0.0, "#f8f2ef");
    sg.addColorStop(0.75, "#ede1de");
    sg.addColorStop(1.0, "#d4bab8");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, S, S);

    // Subtle upper eyelid cast shadow across top of eye
    var lidSh = ctx.createLinearGradient(0, 0, 0, S * 0.48);
    lidSh.addColorStop(0.0, "rgba(74, 48, 52, 0.42)");
    lidSh.addColorStop(0.65, "rgba(74, 48, 52, 0.14)");
    lidSh.addColorStop(1.0, "rgba(74, 48, 52, 0.0)");
    ctx.fillStyle = lidSh;
    ctx.fillRect(0, 0, S, S * 0.48);

    // Iris radius scaled so UV circle maps crisply to almond eye front
    var irR = S * 0.245;
    var ig = ctx.createRadialGradient(cx, cy, irR * 0.15, cx, cy, irR);
    ig.addColorStop(0.0, "#120906");
    ig.addColorStop(0.32, "#24140d");
    ig.addColorStop(0.55, "#593420"); // warm amber-espresso glow
    ig.addColorStop(0.80, "#382016");
    ig.addColorStop(0.93, "#1a0f0b");
    ig.addColorStop(1.0, "#0c0605"); // crisp dark limbal ring
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(cx, cy, irR, 0, Math.PI * 2);
    ctx.fill();

    // Radial iris crypt fibers for realistic life up close
    for (var fi = 0; fi < 48; fi++) {
      var a = (fi / 48) * Math.PI * 2;
      var len = irR * (0.58 + (fi % 3) * 0.11);
      ctx.strokeStyle = fi % 2 === 0 ? "rgba(156, 98, 62, 0.28)" : "rgba(24, 12, 8, 0.35)";
      ctx.lineWidth = fi % 3 === 0 ? 1.8 : 1.0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * irR * 0.32, cy + Math.sin(a) * irR * 0.32);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }

    // Warm lower iris crescent bounce (adds luminous soul in dark scenes)
    var bounce = ctx.createRadialGradient(cx, cy + irR * 0.42, 2, cx, cy + irR * 0.42, irR * 0.62);
    bounce.addColorStop(0.0, "rgba(176, 114, 72, 0.46)");
    bounce.addColorStop(1.0, "rgba(176, 114, 72, 0.0)");
    ctx.fillStyle = bounce;
    ctx.beginPath();
    ctx.arc(cx, cy, irR * 0.92, 0, Math.PI * 2);
    ctx.fill();

    // Crisp pupil
    ctx.fillStyle = "#080506";
    ctx.beginPath();
    ctx.arc(cx, cy, irR * 0.40, 0, Math.PI * 2);
    ctx.fill();

    // Tiny soft inner specular accent baked behind 3D catchlight
    ctx.fillStyle = "rgba(255, 248, 244, 0.85)";
    ctx.beginPath();
    ctx.arc(cx + irR * 0.28, cy - irR * 0.26, irR * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 245, 240, 0.55)";
    ctx.beginPath();
    ctx.arc(cx - irR * 0.25, cy + irR * 0.26, irR * 0.07, 0, Math.PI * 2);
    ctx.fill();

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return registerTex(tex);
  }

  // Silky dark espresso hair strands + anisotropic sheen band + bump map
  function makeHairTextures() {
    var W = 256, H = 256;
    var c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    var ctx = c.getContext("2d");

    var b = document.createElement("canvas");
    b.width = W;
    b.height = H;
    var bctx = b.getContext("2d");

    // Deep glossy espresso-raven base (never flat pure black void)
    ctx.fillStyle = "#191217";
    ctx.fillRect(0, 0, W, H);
    bctx.fillStyle = "#777777";
    bctx.fillRect(0, 0, W, H);

    // Anisotropic soft chestnut-violet sheen band near upper-mid length
    var hg = ctx.createLinearGradient(0, 0, 0, H);
    hg.addColorStop(0.0, "#120c11");
    hg.addColorStop(0.22, "#352630");
    hg.addColorStop(0.32, "#46323c");
    hg.addColorStop(0.45, "#21171e");
    hg.addColorStop(0.70, "#2f222c");
    hg.addColorStop(1.0, "#150e13");
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, W, H);

    // Fine flowing longitudinal hair strands
    for (var i = 0; i < 220; i++) {
      var x = (i / 220) * W;
      var sway = Math.sin(i * 0.7) * 3.0;
      var bright = (i % 7 === 0) ? 0.28 : (i % 3 === 0 ? 0.14 : 0.08);
      ctx.strokeStyle = i % 5 === 0
        ? "rgba(116, 86, 98, " + bright + ")"
        : "rgba(10, 7, 10, 0.36)";
      ctx.lineWidth = (i % 7 === 0) ? 1.8 : 1.0;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + sway, H * 0.33, x - sway, H * 0.66, x + sway * 0.5, H);
      ctx.stroke();

      var bv = (i % 5 === 0) ? 195 : (i % 2 === 0 ? 150 : 95);
      bctx.strokeStyle = "rgb(" + bv + "," + bv + "," + bv + ")";
      bctx.lineWidth = 1.2;
      bctx.beginPath();
      bctx.moveTo(x, 0);
      bctx.bezierCurveTo(x + sway, H * 0.33, x - sway, H * 0.66, x + sway * 0.5, H);
      bctx.stroke();
    }

    var map = new THREE.CanvasTexture(c);
    map.encoding = THREE.sRGBEncoding;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.anisotropy = 4;

    var bumpMap = new THREE.CanvasTexture(b);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.ClampToEdgeWrapping;

    return { map: registerTex(map), bumpMap: registerTex(bumpMap) };
  }

  // Neutral-white luxury silk-jacquard dress texture with tonal floral damask + eyelet lace hem border
  // Tinted seamlessly by dressMat.color so white & pink dress modes both look couture!
  function makeDressFabricTextures() {
    var W = 512, H = 512;
    var c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    var ctx = c.getContext("2d");

    var b = document.createElement("canvas");
    b.width = W;
    b.height = H;
    var bctx = b.getContext("2d");

    ctx.fillStyle = "#f9f6f3";
    ctx.fillRect(0, 0, W, H);
    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, W, H);

    // Fine silk vertical pleat micro-shading (aligns with Lathe UVs around circumference)
    for (var x = 0; x < W; x += 2) {
      var pleatV = Math.sin((x / W) * Math.PI * 24) * 0.5 + 0.5;
      ctx.fillStyle = "rgba(180, 168, 174, " + ((1 - pleatV) * 0.08).toFixed(3) + ")";
      ctx.fillRect(x, 0, 2, H);
      var bv = Math.round(115 + pleatV * 35);
      bctx.fillStyle = "rgb(" + bv + "," + bv + "," + bv + ")";
      bctx.fillRect(x, 0, 2, H);
    }

    // Subtle horizontal silk sheen weave
    for (var y = 0; y < H; y += 4) {
      ctx.fillStyle = (y % 8 === 0) ? "rgba(255,255,255,0.16)" : "rgba(195,185,188,0.06)";
      ctx.fillRect(0, y, W, 2);
    }

    // Delicate romantic floral jacquard vine embroidery along lower half
    ctx.strokeStyle = "rgba(215, 200, 206, 0.36)";
    bctx.strokeStyle = "#b8b8b8";
    for (var fi = 0; fi < 10; fi++) {
      var fx = (fi + 0.5) * (W / 10);
      var fy = H * 0.72 + Math.sin(fi * 1.4) * 26;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(fx - 20, fy + 26);
      ctx.quadraticCurveTo(fx, fy, fx + 20, fy - 20);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
      for (var p = 0; p < 5; p++) {
        var pa = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(pa) * 7, fy + Math.sin(pa) * 7, 5, 3, pa, 0, Math.PI * 2);
        ctx.fill();
        bctx.fillStyle = "#c8c8c8";
        bctx.beginPath();
        bctx.ellipse(fx + Math.cos(pa) * 7, fy + Math.sin(pa) * 7, 5, 3, pa, 0, Math.PI * 2);
        bctx.fill();
      }
    }

    // Elegant embroidered border band & scalloped eyelet lace motif near hem (bottom canvas edge -> v=0)
    var hemY = H * 0.87;
    ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
    ctx.fillRect(0, hemY - 6, W, 6);
    ctx.fillStyle = "rgba(205, 192, 198, 0.35)";
    ctx.fillRect(0, hemY, W, 2);

    for (var sc = 0; sc < 20; sc++) {
      var sx = (sc + 0.5) * (W / 20);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(sx, H * 0.94, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(196, 182, 188, 0.35)";
      ctx.beginPath();
      ctx.arc(sx, H * 0.94, 4.5, 0, Math.PI * 2);
      ctx.fill();
      bctx.strokeStyle = "#e0e0e0";
      bctx.lineWidth = 2.5;
      bctx.beginPath();
      bctx.arc(sx, H * 0.94, 11, 0, Math.PI * 2);
      bctx.stroke();
    }

    // Gentle vertical hem-to-waist ambient shading (deeper soft shadows near waist gathers)
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.0, "rgba(170, 152, 162, 0.14)");
    g.addColorStop(0.28, "rgba(255, 255, 255, 0.04)");
    g.addColorStop(0.82, "rgba(255, 255, 255, 0.08)");
    g.addColorStop(1.0, "rgba(182, 168, 174, 0.16)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var map = new THREE.CanvasTexture(c);
    map.encoding = THREE.sRGBEncoding;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.anisotropy = 4;

    var bumpMap = new THREE.CanvasTexture(b);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.ClampToEdgeWrapping;

    return { map: registerTex(map), bumpMap: registerTex(bumpMap) };
  }

  // Sheer scalloped eyelet lace texture with crisp alphaTest cutout for overskirt & sleeve ruffles
  function makeLaceOverlayTextures() {
    var W = 512, H = 256;
    var c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    var ctx = c.getContext("2d");

    ctx.clearRect(0, 0, W, H);
    // Soft semi-opaque organza body fading into ornate scalloped border
    var bodyGrad = ctx.createLinearGradient(0, 0, 0, H);
    bodyGrad.addColorStop(0.0, "rgba(255, 252, 250, 0.88)");
    bodyGrad.addColorStop(0.55, "rgba(255, 252, 250, 0.72)");
    bodyGrad.addColorStop(0.76, "rgba(255, 252, 250, 0.85)");
    bodyGrad.addColorStop(0.80, "rgba(255, 252, 250, 0.0)");
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(0, 0, W, H * 0.80);

    // Subtle delicate dotted Swiss tulle dots across body
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    for (var dy = 24; dy < H * 0.72; dy += 28) {
      var off = ((dy / 28) % 2) * 16;
      for (var dx = off; dx < W; dx += 32) {
        ctx.beginPath();
        ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Scalloped bottom lace border with eyelet cutouts
    var count = 16;
    var step = W / count;
    for (var i = 0; i < count; i++) {
      var sx = (i + 0.5) * step;
      ctx.fillStyle = "rgba(255, 254, 252, 0.98)";
      ctx.beginPath();
      ctx.arc(sx, H * 0.79, step * 0.51, 0, Math.PI, false);
      ctx.fill();

      // Eyelet hole punched cleanly out
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(sx, H * 0.82, step * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx - step * 0.24, H * 0.76, step * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + step * 0.24, H * 0.76, step * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    }

    var map = new THREE.CanvasTexture(c);
    map.encoding = THREE.sRGBEncoding;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.anisotropy = 4;
    return registerTex(map);
  }

  /* ------------------------------------------------------------------------
     Sculpted Realistic Female Head & Feature Coordinate Evaluator
     Guarantees millimeter alignment of eyes, lids, brows, lashes, ears & lips
     ------------------------------------------------------------------------ */
  function evalHeadPoint(theta, phi, out) {
    // Wrap theta into [-pi, pi], front face = 0 (+Z)
    while (theta > Math.PI) theta -= Math.PI * 2;
    while (theta < -Math.PI) theta += Math.PI * 2;

    var sinP = Math.sin(phi);
    var cosP = Math.cos(phi);
    var sinT = Math.sin(theta);
    var cosT = Math.cos(theta);
    var absT = Math.abs(theta);

    // Base realistic adult female cranium (height ~0.220m, width ~0.168m, depth ~0.194m)
    var rx = 0.088;
    var ry = 0.112;
    var rz = 0.098;

    // Subtle parietal fullness (upper back cranium) vs slightly narrower face
    var frontFactor = clamp(cosT, -1, 1);
    var isFront = smoothstep(-0.25, 0.45, frontFactor);
    var isBack = smoothstep(0.1, -0.5, frontFactor);
    var lower = smoothstep(1.38, 2.75, phi);

    // Heart-oval jaw taper: wider at cheekbones, gracefully tapering into delicate chin
    var jawTaper = 1.0 - lower * 0.26 * (0.55 + 0.45 * isFront);
    // Subtle cheek narrowing below zygomatic bone
    var cheekHollow = Math.exp(-Math.pow((phi - 1.92) / 0.26, 2)) * Math.exp(-Math.pow((absT - 0.80) / 0.30, 2));
    rx *= (jawTaper - cheekHollow * 0.065);

    // Slightly elongated graceful back cranium
    rz *= (1.0 + isBack * 0.08 * smoothstep(2.4, 0.8, phi));

    // Gentle chin downward elongation
    var chinMask = Math.exp(-Math.pow((phi - 2.38) / 0.32, 2)) * Math.exp(-Math.pow(absT / 0.46, 2));
    var chinForward = Math.exp(-Math.pow((phi - 2.28) / 0.24, 2)) * Math.exp(-Math.pow(absT / 0.34, 2));

    var x = rx * sinP * sinT;
    var y = ry * cosP - chinMask * 0.008;
    var z = rz * sinP * cosT;

    // Subtle flatter forehead slope (avoid bulging baby dome)
    var foreheadFlat = Math.exp(-Math.pow((phi - 1.12) / 0.28, 2)) * Math.exp(-Math.pow(absT / 0.56, 2));
    z -= foreheadFlat * 0.0055;

    // Slight temple narrowing above brow outer corners
    var temple = Math.exp(-Math.pow((phi - 1.24) / 0.22, 2)) * Math.exp(-Math.pow((absT - 0.72) / 0.26, 2));
    x *= (1.0 - temple * 0.065);

    // Soft brow bone arch
    var brow = Math.exp(-Math.pow((phi - 1.32) / 0.09, 2)) * Math.exp(-Math.pow((absT - 0.34) / 0.28, 2));
    z += brow * 0.0055;

    // Gentle recessed orbital eye sockets so eyes nest naturally inside skull without hiding
    var eyeSock = Math.exp(-Math.pow((phi - 1.49) / 0.145, 2)) * Math.exp(-Math.pow((absT - 0.365) / 0.185, 2));
    z -= eyeSock * 0.0072;

    // Graceful sculpted cheekbones (front 3/4 view appeal!)
    var cheekBone = Math.exp(-Math.pow((phi - 1.68) / 0.17, 2)) * Math.exp(-Math.pow((absT - 0.56) / 0.24, 2));
    z += cheekBone * 0.0080;
    x += (theta >= 0 ? 1 : -1) * cheekBone * 0.0045;

    // Sculpted straight-delicate female nose seamlessly rising from bridge (~1.8cm realistic projection)
    var noseBridge = Math.exp(-Math.pow((phi - 1.56) / 0.15, 2)) * Math.exp(-Math.pow(absT / 0.085, 2));
    var noseSlope = smoothstep(1.38, 1.68, phi) * smoothstep(1.79, 1.67, phi);
    var noseTip = Math.exp(-Math.pow((phi - 1.675) / 0.072, 2)) * Math.exp(-Math.pow(absT / 0.088, 2));
    var ala = Math.exp(-Math.pow((phi - 1.705) / 0.055, 2)) * Math.exp(-Math.pow((absT - 0.112) / 0.052, 2));
    z += noseBridge * 0.0052 + noseSlope * Math.exp(-Math.pow(absT / 0.082, 2)) * 0.0072 + noseTip * 0.0074 + ala * 0.0042;
    y -= noseTip * 0.0020;

    // Subtle philtrum dip & sculpted lips volume
    var philtrum = Math.exp(-Math.pow((phi - 1.785) / 0.042, 2)) * Math.exp(-Math.pow(absT / 0.048, 2));
    z -= philtrum * 0.0022;

    var mouthSpan = Math.exp(-Math.pow(absT / 0.225, 2));
    var upperLip = Math.exp(-Math.pow((phi - 1.855) / 0.040, 2)) * mouthSpan;
    var cupidDip = 1.0 - 0.22 * Math.exp(-Math.pow(absT / 0.032, 2));
    var lowerLip = Math.exp(-Math.pow((phi - 1.922) / 0.046, 2)) * Math.exp(-Math.pow(absT / 0.195, 2));
    var mouthLine = Math.exp(-Math.pow((phi - 1.888) / 0.018, 2)) * mouthSpan;
    var lipFold = Math.exp(-Math.pow((phi - 2.00) / 0.055, 2)) * Math.exp(-Math.pow(absT / 0.24, 2));

    z += upperLip * 0.0068 * cupidDip + lowerLip * 0.0074 - mouthLine * 0.0036 - lipFold * 0.0042;
    // Chin forward gentle balance (critical for appealing side profile!)
    z += chinForward * 0.011;

    // Tuck base smoothly into slender neck join under jaw
    if (phi > 2.18) {
      var neckT = smoothstep(2.18, Math.PI, phi);
      z = lerp(z, -0.008, neckT * 0.62);
      x *= lerp(1.0, 0.42, neckT);
    }

    out.set(x, y, z);
    return out;
  }

  function buildSculptedHeadGeo() {
    var segsPhi = 28;
    var segsTheta = 40;
    var rows = segsPhi + 1;
    var cols = segsTheta + 1;
    var pos = new Float32Array(rows * cols * 3);
    var uvs = new Float32Array(rows * cols * 2);
    var indices = [];
    var tmp = new THREE.Vector3();

    for (var r = 0; r < rows; r++) {
      var vFrac = r / segsPhi;
      var phi = Math.max(0.004, Math.min(Math.PI - 0.004, vFrac * Math.PI));
      for (var c = 0; c < cols; c++) {
        var uFrac = c / segsTheta;
        var theta = -Math.PI + uFrac * Math.PI * 2.0;
        evalHeadPoint(theta, phi, tmp);
        var vi = r * cols + c;
        pos[vi * 3] = tmp.x;
        pos[vi * 3 + 1] = tmp.y;
        pos[vi * 3 + 2] = tmp.z;
        uvs[vi * 2] = uFrac;
        uvs[vi * 2 + 1] = 1.0 - vFrac;
      }
    }

    // Outward winding: (i0, i1, i2), (i2, i1, i3)
    for (r = 0; r < segsPhi; r++) {
      for (c = 0; c < segsTheta; c++) {
        var i0 = r * cols + c;
        var i1 = (r + 1) * cols + c;
        var i2 = r * cols + c + 1;
        var i3 = (r + 1) * cols + c + 1;
        indices.push(i0, i1, i2, i2, i1, i3);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* ------------------------------------------------------------------------
     Build Sculpted Upper Bodice (Continuous Waist -> Ribcage -> Bust -> Collar)
     ------------------------------------------------------------------------ */
  function buildBodiceGeo() {
    var rings = 16;
    var segs = 28;
    var rows = rings + 1;
    var cols = segs + 1;
    var pos = new Float32Array(rows * cols * 3);
    var uvs = new Float32Array(rows * cols * 2);
    var indices = [];

    for (var r = 0; r < rows; r++) {
      var v = r / rings; // 0 = waist bottom (y=0.00), 1 = top shoulder collar (y=0.338)
      var y = lerp(-0.005, 0.340, v);

      // Base lateral width & front-back depth silhouette
      var rx = lerp(0.114, 0.146, smoothstep(0.0, 0.72, v)) * (1.0 - smoothstep(0.84, 1.0, v) * 0.24);
      var rz = lerp(0.088, 0.106, smoothstep(0.0, 0.65, v)) * (1.0 - smoothstep(0.80, 1.0, v) * 0.24);
      var zOff = lerp(0.0, 0.006, v);

      // Natural adult feminine bust shaping (modest, tasteful, fully clothed)
      var bustProfile = Math.exp(-Math.pow((v - 0.62) / 0.22, 2));
      var shoulderBack = Math.exp(-Math.pow((v - 0.78) / 0.18, 2));

      for (var c = 0; c < cols; c++) {
        var u = c / segs;
        var ang = u * Math.PI * 2.0;
        var sinA = Math.sin(ang);
        var cosA = Math.cos(ang); // +1 = front (+Z)

        var frontMask = smoothstep(-0.1, 0.85, cosA);
        var backMask = smoothstep(0.1, -0.85, cosA);

        var lobe = 1.0 - 0.18 * Math.exp(-Math.pow(sinA / 0.30, 2)); // soft center sternum valley
        var bx = rx * sinA;
        var bz = rz * cosA + zOff;

        bz += bustProfile * frontMask * lobe * 0.042;
        bz -= shoulderBack * backMask * 0.012;
        // Subtle gentle lower-back inward curve (elegant posture!)
        bz += Math.exp(-Math.pow((v - 0.16) / 0.18, 2)) * backMask * 0.014;

        var vi = r * cols + c;
        pos[vi * 3] = bx;
        pos[vi * 3 + 1] = y;
        pos[vi * 3 + 2] = bz;
        uvs[vi * 2] = u;
        uvs[vi * 2 + 1] = v;
      }
    }

    for (r = 0; r < rings; r++) {
      for (c = 0; c < segs; c++) {
        var i0 = r * cols + c;
        var i1 = (r + 1) * cols + c;
        var i2 = r * cols + c + 1;
        var i3 = (r + 1) * cols + c + 1;
        indices.push(i0, i2, i1, i2, i3, i1);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* ------------------------------------------------------------------------
     Build Sculpted Hand (Curved Palm + 4 Gently Fanned Tapered Fingers)
     Merged into 1 draw call per hand!
     ------------------------------------------------------------------------ */
  function buildHandGeo(side) {
    var list = [];
    // Soft tapered palm
    var palm = new THREE.SphereGeometry(0.025, 10, 8);
    applyTransform(palm, 0, -0.026, 0.004, 0.05, 0, 0, 0.86, 1.32, 0.42);
    list.push(palm);

    // 4 tapered slender fingers curving gently inward
    var fingerSpecs = [
      { x: -0.015 * side, len: 0.048, r: 0.0056, curl: 0.24, splay: 0.11 }, // index
      { x: -0.005 * side, len: 0.053, r: 0.0056, curl: 0.28, splay: 0.02 }, // middle
      { x:  0.005 * side, len: 0.049, r: 0.0053, curl: 0.34, splay: -0.05 }, // ring
      { x:  0.014 * side, len: 0.039, r: 0.0046, curl: 0.42, splay: -0.13 }  // pinky
    ];
    for (var fi = 0; fi < fingerSpecs.length; fi++) {
      var sp = fingerSpecs[fi];
      var f1 = new THREE.CylinderGeometry(sp.r, sp.r * 0.80, sp.len * 0.56, 6);
      applyTransform(
        f1,
        sp.x, -0.056 - sp.len * 0.20, 0.008,
        sp.curl, 0, sp.splay * side,
        1, 1, 0.86
      );
      list.push(f1);

      var f2 = new THREE.CylinderGeometry(sp.r * 0.78, sp.r * 0.52, sp.len * 0.46, 6);
      applyTransform(
        f2,
        sp.x + sp.splay * side * 0.004,
        -0.056 - sp.len * 0.62,
        0.011 + sp.curl * 0.022,
        sp.curl + 0.35, 0, sp.splay * side * 0.5,
        1, 1, 0.86
      );
      list.push(f2);
    }

    // Opposable soft thumb
    var th1 = new THREE.CylinderGeometry(0.0068, 0.0054, 0.034, 6);
    applyTransform(th1, -side * 0.021, -0.032, 0.013, 0.38, 0, side * 0.52, 1, 1, 0.88);
    list.push(th1);

    var th2 = new THREE.SphereGeometry(0.0054, 6, 5);
    applyTransform(th2, -side * 0.028, -0.048, 0.022, 0, 0, 0, 0.9, 1.35, 0.9);
    list.push(th2);

    return mergeGeos(list);
  }

  /* ------------------------------------------------------------------------
     Build Sculpted Almond Ballet-Heel Garden Shoe (Ground-Flush at y = -0.072)
     ------------------------------------------------------------------------ */
  function buildShoeParts(shoeMat, soleMat, sashMat, pearlMat) {
    var shoeGroup = new THREE.Group();

    // Sculpted upper vamp + sleek heel cup (bottom rests at y = -0.068 local to ankle y = 0.072)
    var upper = new THREE.Mesh(new THREE.SphereGeometry(0.040, 14, 10), shoeMat);
    upper.scale.set(0.92, 0.58, 1.98);
    upper.position.set(0, -0.049, 0.050);
    upper.castShadow = true;
    shoeGroup.add(upper);

    var heelCup = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.032, 0.046, 12, 1, false, Math.PI * 0.48, Math.PI * 1.04), shoeMat);
    heelCup.position.set(0, -0.038, 0.002);
    shoeGroup.add(heelCup);

    // Thin graceful forefoot sole flush at y = -0.072 (world 0.000!)
    var soleFore = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.008, 12), soleMat);
    soleFore.scale.set(0.92, 1.0, 1.85);
    soleFore.position.set(0, -0.068, 0.062);
    shoeGroup.add(soleFore);

    // Refined low block heel (~2.6cm) flush at y = -0.072
    var heel = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.017, 0.026, 10), soleMat);
    heel.position.set(0, -0.059, -0.012);
    shoeGroup.add(heel);

    // Delicate satin ankle strap + toe pearl clasp
    var strap = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0055, 6, 16), sashMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, -0.008, 0.004);
    shoeGroup.add(strap);

    var clasp = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 7, 6), pearlMat);
    clasp.position.set(0, -0.028, 0.104);
    shoeGroup.add(clasp);

    return shoeGroup;
  }

  /* ------------------------------------------------------------------------
     Build Multi-Layered Gardenia/Rose Blossom Hair Clip (Merged by Material)
     ------------------------------------------------------------------------ */
  function buildBlossomPin(blossomMat, innerMat, pearlMat, goldMat) {
    var pin = new THREE.Group();
    var outerPetals = [];
    var innerPetals = [];

    for (var i = 0; i < 6; i++) {
      var a = (i / 6) * Math.PI * 2;
      var pOut = new THREE.SphereGeometry(0.0135, 8, 6);
      applyTransform(
        pOut,
        Math.cos(a) * 0.017, Math.sin(a) * 0.017, 0.002,
        Math.sin(a) * -0.25, Math.cos(a) * 0.25, a,
        1.15, 0.78, 0.36
      );
      outerPetals.push(pOut);
    }
    for (var j = 0; j < 5; j++) {
      var a2 = (j / 5) * Math.PI * 2 + 0.35;
      var pIn = new THREE.SphereGeometry(0.0095, 7, 5);
      applyTransform(
        pIn,
        Math.cos(a2) * 0.009, Math.sin(a2) * 0.009, 0.007,
        Math.sin(a2) * -0.45, Math.cos(a2) * 0.45, a2,
        1.08, 0.72, 0.36
      );
      innerPetals.push(pIn);
    }

    pin.add(new THREE.Mesh(mergeGeos(outerPetals), blossomMat));
    pin.add(new THREE.Mesh(mergeGeos(innerPetals), innerMat));

    var core = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 8, 6), pearlMat);
    core.position.z = 0.011;
    pin.add(core);

    // Subtle dark velvet leaves tucked beneath blossom
    var leafMat = new THREE.MeshStandardMaterial({ color: 0x2f5a3e, roughness: 0.60, metalness: 0.0 });
    var lGeos = [];
    for (var li = 0; li < 2; li++) {
      var la = li === 0 ? -0.65 : 2.35;
      var lf = new THREE.SphereGeometry(0.012, 6, 5);
      applyTransform(lf, Math.cos(la) * 0.024, Math.sin(la) * 0.024, -0.004, 0, 0, la, 1.55, 0.62, 0.24);
      lGeos.push(lf);
    }
    pin.add(new THREE.Mesh(mergeGeos(lGeos), leafMat));

    // Tiny golden hairpin accent prong
    var prong = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0010, 0.048, 5), goldMat);
    prong.rotation.z = 0.9;
    prong.position.set(-0.016, 0.010, -0.005);
    pin.add(prong);

    return pin;
  }

  /* ------------------------------------------------------------------------
     Build Complete Refined Procedural Female Character (Height ~1.68m)
     ------------------------------------------------------------------------ */
  function buildProceduralRig() {
    rigGroup = new THREE.Group();
    rigGroup.name = "procedural-fatema";
    var pal = DRESS_PALETTES[dressMode];

    dressMats = [];
    liningMats = [];
    trimMats = [];
    laceMats = [];
    sashMats = [];
    shoeMats = [];
    soleMats = [];
    pearlMats = [];
    goldMats = [];
    blossomMats = [];
    blossomInnerMats = [];

    // Generate shared procedural PBR textures once
    var headSkinTex = makeHeadSkinTextures();
    var bodySkinMap = makeBodySkinTexture();
    var eyeMap = makeEyeTexture();
    var hairTex = makeHairTextures();
    var fabricTex = makeDressFabricTextures();
    var laceAlphaMap = makeLaceOverlayTextures();

    headSkinMat = new THREE.MeshStandardMaterial({
      color: SKIN_HEX,
      map: headSkinTex.map,
      roughnessMap: headSkinTex.roughnessMap,
      roughness: 0.96, // multiplied by roughnessMap (~0.45..0.67)
      metalness: 0.0,
      emissive: 0x3c2224,
      emissiveIntensity: 0.13
    });
    bodySkinMat = new THREE.MeshStandardMaterial({
      color: BODY_SKIN_HEX,
      map: bodySkinMap,
      roughness: 0.58,
      metalness: 0.0,
      emissive: 0x3c2224,
      emissiveIntensity: 0.13
    });
    hairMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: hairTex.map,
      bumpMap: hairTex.bumpMap,
      bumpScale: 0.0035,
      roughness: 0.36,
      metalness: 0.16,
      emissive: HAIR_SHEEN_HEX,
      emissiveIntensity: 0.16,
      side: THREE.DoubleSide
    });
    hairTipMat = new THREE.MeshStandardMaterial({
      color: 0xf4e8ec,
      map: hairTex.map,
      bumpMap: hairTex.bumpMap,
      bumpScale: 0.0028,
      roughness: 0.42,
      metalness: 0.12,
      emissive: HAIR_SHEEN_HEX,
      emissiveIntensity: 0.14,
      side: THREE.DoubleSide
    });
    lashMat = new THREE.MeshStandardMaterial({
      color: 0x160f12,
      roughness: 0.45,
      metalness: 0.05,
      side: THREE.DoubleSide
    });

    var dressMat = new THREE.MeshStandardMaterial({
      color: pal.fabric,
      map: fabricTex.map,
      bumpMap: fabricTex.bumpMap,
      bumpScale: 0.0032,
      roughness: 0.56,
      metalness: 0.04,
      emissive: pal.emissive,
      emissiveIntensity: 0.28,
      side: THREE.DoubleSide
    });
    var liningMat = new THREE.MeshStandardMaterial({
      color: pal.lining,
      roughness: 0.68,
      metalness: 0.02,
      emissive: pal.emissive,
      emissiveIntensity: 0.18,
      side: THREE.DoubleSide
    });
    var trimMat = new THREE.MeshStandardMaterial({
      color: pal.trim,
      map: fabricTex.map,
      roughness: 0.46,
      metalness: 0.05,
      emissive: pal.emissive,
      emissiveIntensity: 0.24,
      side: THREE.DoubleSide
    });
    var laceMat = new THREE.MeshStandardMaterial({
      color: pal.lace,
      map: laceAlphaMap,
      alphaTest: 0.36,
      transparent: true,
      opacity: 0.92,
      roughness: 0.50,
      metalness: 0.02,
      emissive: pal.emissive,
      emissiveIntensity: 0.24,
      side: THREE.DoubleSide
    });
    var sashMat = new THREE.MeshStandardMaterial({
      color: pal.sash,
      roughness: 0.32,
      metalness: 0.12,
      emissive: pal.sash,
      emissiveIntensity: 0.10,
      side: THREE.DoubleSide
    });
    var shoeMat = new THREE.MeshStandardMaterial({
      color: pal.shoe,
      roughness: 0.34,
      metalness: 0.08
    });
    var soleMat = new THREE.MeshStandardMaterial({
      color: pal.sole,
      roughness: 0.68,
      metalness: 0.04
    });
    var pearlMat = new THREE.MeshStandardMaterial({
      color: pal.pearl,
      roughness: 0.16,
      metalness: 0.22,
      emissive: 0x5c3c48,
      emissiveIntensity: 0.24
    });
    var goldMat = new THREE.MeshStandardMaterial({
      color: pal.gold,
      roughness: 0.26,
      metalness: 0.82
    });
    var blossomMat = new THREE.MeshStandardMaterial({
      color: pal.blossom,
      roughness: 0.44,
      metalness: 0.02,
      emissive: pal.blossom,
      emissiveIntensity: 0.14,
      side: THREE.DoubleSide
    });
    var blossomInnerMat = new THREE.MeshStandardMaterial({
      color: pal.blossomInner,
      roughness: 0.40,
      metalness: 0.02,
      emissive: pal.blossomInner,
      emissiveIntensity: 0.12,
      side: THREE.DoubleSide
    });

    dressMats.push(dressMat);
    liningMats.push(liningMat);
    trimMats.push(trimMat);
    laceMats.push(laceMat);
    sashMats.push(sashMat);
    shoeMats.push(shoeMat);
    soleMats.push(soleMat);
    pearlMats.push(pearlMat);
    goldMats.push(goldMat);
    blossomMats.push(blossomMat);
    blossomInnerMats.push(blossomInnerMat);

    // ---- Hips & Refined Legs (ground-flush ankles at y = 0.072 -> shoes flush at y = 0.000) ----
    var hips = new THREE.Group();
    hips.position.set(0, 0.89, 0);
    rigGroup.add(hips);
    parts.hips = hips;

    function buildLeg(side) {
      var hipPivot = new THREE.Group();
      hipPivot.position.set(side * 0.088, 0.0, 0);

      // Sculpted thigh lathe profile (smooth muscle taper)
      var thighPts = [
        new THREE.Vector2(0.068, 0.02),
        new THREE.Vector2(0.069, -0.06),
        new THREE.Vector2(0.065, -0.17),
        new THREE.Vector2(0.056, -0.29),
        new THREE.Vector2(0.048, -0.39),
        new THREE.Vector2(0.046, -0.415)
      ];
      var thigh = new THREE.Mesh(new THREE.LatheGeometry(thighPts, 14), bodySkinMat);
      thigh.castShadow = true;
      hipPivot.add(thigh);

      var kneePivot = new THREE.Group();
      kneePivot.position.set(0, -0.410, 0);

      // Soft sculpted knee cap
      var knee = new THREE.Mesh(new THREE.SphereGeometry(0.047, 10, 8), bodySkinMat);
      knee.scale.set(0.95, 1.04, 0.96);
      kneePivot.add(knee);

      // Sculpted calf profile (natural upper-calf fullness -> delicate Achilles ankle)
      var calfPts = [
        new THREE.Vector2(0.045, 0.005),
        new THREE.Vector2(0.047, -0.06),
        new THREE.Vector2(0.050, -0.14),
        new THREE.Vector2(0.043, -0.24),
        new THREE.Vector2(0.034, -0.34),
        new THREE.Vector2(0.030, -0.408)
      ];
      var calf = new THREE.Mesh(new THREE.LatheGeometry(calfPts, 14), bodySkinMat);
      calf.castShadow = true;
      kneePivot.add(calf);

      // Ankle pivot at y = 0.072m above ground
      var anklePivot = new THREE.Group();
      anklePivot.position.set(0, -0.408, 0);
      var ankleJoint = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 8), bodySkinMat);
      anklePivot.add(ankleJoint);

      var shoeGroup = buildShoeParts(shoeMat, soleMat, sashMat, pearlMat);
      anklePivot.add(shoeGroup);

      kneePivot.add(anklePivot);
      hipPivot.add(kneePivot);
      hips.add(hipPivot);
      return { hip: hipPivot, knee: kneePivot, ankle: anklePivot };
    }
    parts.leftLeg = buildLeg(-1);
    parts.rightLeg = buildLeg(1);

    // ---- Torso & Couture Gown ----
    var torso = new THREE.Group();
    torso.position.set(0, 0.08, 0);
    hips.add(torso);
    parts.torso = torso;

    // 1. Deformable outer pleated silk-jacquard skirt (44 radial x 12 height rings)
    var skirtRadial = 44;
    var skirtRings = 12;
    var skRows = skirtRings + 1;
    var skCols = skirtRadial + 1;
    var skPos = new Float32Array(skRows * skCols * 3);
    var skUv = new Float32Array(skRows * skCols * 2);
    var skIdx = [];

    skirtVertCount = skRows * skCols;
    skirtDropArr = new Float32Array(skirtVertCount);
    skirtDrop2Arr = new Float32Array(skirtVertCount);
    skirtAngArr = new Float32Array(skirtVertCount);
    skirtSinAngArr = new Float32Array(skirtVertCount);
    skirtCosAngArr = new Float32Array(skirtVertCount);

    for (var sr = 0; sr < skRows; sr++) {
      var drop = sr / skirtRings; // 0 = waist, 1 = hem
      var y = lerp(0.025, -0.812, drop); // world 0.995 -> 0.158m (shows pearl heels gracefully!)
      // Romantic bell-A-line drape profile
      var baseR = 0.118 + 0.340 * Math.pow(drop, 0.78) + 0.115 * drop * drop;
      for (var sc = 0; sc < skCols; sc++) {
        var u = sc / skirtRadial;
        var ang = u * Math.PI * 2.0;
        var sinA = Math.sin(ang);
        var cosA = Math.cos(ang);

        // Multi-harmonic soft organic pleats emerging naturally from waist gathers
        var pleatAmt = Math.pow(drop, 1.25);
        var pleat = 1.0
          + Math.sin(ang * 7.0) * 0.052 * pleatAmt
          + Math.sin(ang * 13.0 + 0.8) * 0.026 * pleatAmt
          + Math.cos(ang * 5.0 - 0.5) * 0.022 * drop;

        var vi = sr * skCols + sc;
        skPos[vi * 3] = baseR * sinA * pleat * 1.04;
        skPos[vi * 3 + 1] = y;
        skPos[vi * 3 + 2] = baseR * cosA * pleat * 0.94;
        skUv[vi * 2] = u;
        skUv[vi * 2 + 1] = 1.0 - drop;

        skirtDropArr[vi] = drop;
        skirtDrop2Arr[vi] = drop * drop;
        skirtAngArr[vi] = ang;
        skirtSinAngArr[vi] = sinA;
        skirtCosAngArr[vi] = cosA;
      }
    }
    for (sr = 0; sr < skirtRings; sr++) {
      for (sc = 0; sc < skirtRadial; sc++) {
        var a0 = sr * skCols + sc;
        var a1 = (sr + 1) * skCols + sc;
        var a2 = sr * skCols + sc + 1;
        var a3 = (sr + 1) * skCols + sc + 1;
        skIdx.push(a0, a1, a2, a2, a1, a3);
      }
    }
    skirtGeo = new THREE.BufferGeometry();
    skirtGeo.setAttribute("position", new THREE.BufferAttribute(skPos, 3));
    skirtGeo.setAttribute("uv", new THREE.BufferAttribute(skUv, 2));
    skirtGeo.setIndex(skIdx);
    skirtGeo.computeVertexNormals();
    skirtBasePos = new Float32Array(skPos.length);
    skirtBasePos.set(skPos);

    var skirtMesh = new THREE.Mesh(skirtGeo, dressMat);
    skirtMesh.position.y = 0.004;
    skirtMesh.castShadow = true;
    skirtMesh.receiveShadow = true;
    torso.add(skirtMesh);
    parts.skirt = skirtMesh;

    // 2. Sheer scalloped eyelet lace overskirt tier (deformable lightweight mesh!)
    var lRadial = 32;
    var lRings = 5;
    var lrRows = lRings + 1;
    var lrCols = lRadial + 1;
    var lPos = new Float32Array(lrRows * lrCols * 3);
    var lUv = new Float32Array(lrRows * lrCols * 2);
    var lIdx = [];
    laceVertCount = lrRows * lrCols;
    laceDrop2Arr = new Float32Array(laceVertCount);
    laceAngArr = new Float32Array(laceVertCount);

    for (var lr = 0; lr < lrRows; lr++) {
      var ld = lr / lRings;
      var lyBase = lerp(0.024, -0.340, ld);
      var lrR = 0.125 + 0.195 * Math.pow(ld, 0.85) + 0.036 * ld * ld;
      for (var lc = 0; lc < lrCols; lc++) {
        var lu = lc / lRadial;
        var la = lu * Math.PI * 2.0;
        var lAsym = 1.0 + Math.cos(la) * -0.14 * ld; // graceful slight high-low sweep!
        var lPleat = 1.0 + Math.sin(la * 8.0) * 0.044 * ld;
        var lvi = lr * lrCols + lc;
        lPos[lvi * 3] = lrR * Math.sin(la) * lPleat * 1.06;
        lPos[lvi * 3 + 1] = lyBase * lAsym;
        lPos[lvi * 3 + 2] = lrR * Math.cos(la) * lPleat * 0.96;
        lUv[lvi * 2] = lu * 1.0;
        lUv[lvi * 2 + 1] = 1.0 - ld;
        laceDrop2Arr[lvi] = ld * ld;
        laceAngArr[lvi] = la;
      }
    }
    for (lr = 0; lr < lRings; lr++) {
      for (lc = 0; lc < lRadial; lc++) {
        var b0 = lr * lrCols + lc;
        var b1 = (lr + 1) * lrCols + lc;
        var b2 = lr * lrCols + lc + 1;
        var b3 = (lr + 1) * lrCols + lc + 1;
        lIdx.push(b0, b1, b2, b2, b1, b3);
      }
    }
    laceGeo = new THREE.BufferGeometry();
    laceGeo.setAttribute("position", new THREE.BufferAttribute(lPos, 3));
    laceGeo.setAttribute("uv", new THREE.BufferAttribute(lUv, 2));
    laceGeo.setIndex(lIdx);
    laceGeo.computeVertexNormals();
    laceBasePos = new Float32Array(lPos.length);
    laceBasePos.set(lPos);

    var laceOverskirt = new THREE.Mesh(laceGeo, laceMat);
    laceOverskirt.position.y = 0.006;
    torso.add(laceOverskirt);
    parts.laceOverskirt = laceOverskirt;

    // 3. Soft inner silk petticoat lining for depth when orbiting low
    var petticoat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.435, 0.72, 24, 1, true),
      liningMat
    );
    petticoat.position.y = -0.36;
    petticoat.scale.set(0.98, 1.0, 0.88);
    torso.add(petticoat);
    parts.petticoat = petticoat;

    // 4. Sculpted fitted couture bodice (single continuous smooth geometry)
    var bodice = new THREE.Mesh(buildBodiceGeo(), dressMat);
    bodice.castShadow = true;
    bodice.receiveShadow = true;
    torso.add(bodice);

    // Subtle delicate scalloped neckline lace collar trim + modest upper yoke skin blend
    var neckTrim = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.0085, 8, 28), trimMat);
    neckTrim.rotation.x = Math.PI / 2 - 0.14;
    neckTrim.position.set(0, 0.285, 0.012);
    neckTrim.scale.set(1.16, 0.88, 1.0);
    torso.add(neckTrim);

    // Delicate row of tiny pearl buttons down back bodice (merged 1 draw call!)
    var btnList = [];
    for (var bi = 0; bi < 6; bi++) {
      var bt = new THREE.SphereGeometry(0.0058, 6, 5);
      applyTransform(bt, 0, 0.07 + bi * 0.036, -0.098 - (bi > 2 ? 0.006 : 0), 0, 0, 0, 1, 1, 0.85);
      btnList.push(bt);
    }
    torso.add(new THREE.Mesh(mergeGeos(btnList), pearlMat));

    // 5. Fitted contoured satin waist sash + front blossom rosette + curved draping back bow tails
    var sashBand = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.019, 10, 32), sashMat);
    sashBand.rotation.x = Math.PI / 2;
    sashBand.position.y = 0.025;
    sashBand.scale.set(1.06, 0.82, 1.0);
    torso.add(sashBand);

    var frontRosette = new THREE.Group();
    frontRosette.position.set(0.048, 0.025, 0.104);
    frontRosette.rotation.set(0.06, 0.36, 0);
    var rosGeos = [];
    for (var ri = 0; ri < 5; ri++) {
      var ra = (ri / 5) * Math.PI * 2;
      var rp = new THREE.SphereGeometry(0.013, 7, 6);
      applyTransform(rp, Math.cos(ra) * 0.012, Math.sin(ra) * 0.012, 0, 0, 0, ra, 1.05, 0.82, 0.45);
      rosGeos.push(rp);
    }
    frontRosette.add(new THREE.Mesh(mergeGeos(rosGeos), sashMat));
    frontRosette.add(new THREE.Mesh(new THREE.SphereGeometry(0.0082, 8, 6), pearlMat));
    torso.add(frontRosette);

    var bowGroup = new THREE.Group();
    bowGroup.position.set(0, 0.020, -0.104);
    var bowGeos = [];
    var bL = new THREE.SphereGeometry(0.040, 10, 7);
    applyTransform(bL, -0.042, 0.012, -0.008, 0.10, 0.25, 0.24, 1.32, 0.62, 0.40);
    var bR = new THREE.SphereGeometry(0.040, 10, 7);
    applyTransform(bR, 0.042, 0.012, -0.008, 0.10, -0.25, -0.24, 1.32, 0.62, 0.40);
    var bK = new THREE.SphereGeometry(0.017, 8, 6);
    applyTransform(bK, 0, 0.010, -0.014, 0, 0, 0, 1, 0.85, 0.8);
    // Graceful curved draping ribbon tails (NO BoxGeometry planks!)
    var tailL = buildCurvedLockGeo(
      [[-0.014, 0.0, -0.010], [-0.032, -0.085, -0.034], [-0.048, -0.185, -0.056], [-0.058, -0.275, -0.072]],
      function (t) { return lerp(0.014, 0.022, t); },
      function () { return 0.003; },
      8, 4
    );
    var tailR = buildCurvedLockGeo(
      [[0.014, 0.0, -0.010], [0.032, -0.085, -0.034], [0.048, -0.185, -0.056], [0.058, -0.275, -0.072]],
      function (t) { return lerp(0.014, 0.022, t); },
      function () { return 0.003; },
      8, 4
    );
    bowGeos.push(bL, bR, bK, tailL, tailR);
    var bowMesh = new THREE.Mesh(mergeGeos(bowGeos), sashMat);
    bowMesh.castShadow = true;
    bowGroup.add(bowMesh);
    torso.add(bowGroup);
    parts.backBow = bowGroup;

    // 6. Sculpted neck, soft trapezius shoulder transition & delicate collarbone chain + pearl drop
    var neckPts = [
      new THREE.Vector2(0.098, 0.0),   // smoothly blends into upper torso / clavicle
      new THREE.Vector2(0.068, 0.022),
      new THREE.Vector2(0.048, 0.052),
      new THREE.Vector2(0.042, 0.090),
      new THREE.Vector2(0.043, 0.132)
    ];
    var neck = new THREE.Mesh(new THREE.LatheGeometry(neckPts, 18), bodySkinMat);
    neck.position.set(0, 0.312, 0.002);
    neck.scale.set(1.16, 1.0, 0.88);
    torso.add(neck);

    var collarSkin = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 10), bodySkinMat);
    collarSkin.scale.set(1.18, 0.44, 0.78);
    collarSkin.position.set(0, 0.308, 0.008);
    torso.add(collarSkin);

    // Subtle delicate rose-gold necklace chain & pearl teardrop pendant
    var chain = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0018, 6, 24, Math.PI * 1.15), goldMat);
    chain.rotation.set(Math.PI / 2 - 0.36, 0, Math.PI * -0.075);
    chain.position.set(0, 0.330, 0.016);
    torso.add(chain);

    var pendant = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 8, 6), pearlMat);
    pendant.scale.set(0.88, 1.25, 0.88);
    pendant.position.set(0, 0.304, 0.088);
    torso.add(pendant);

    // ---- Graceful Sculpted Arms, Organza Flutter Sleeves & Articulated Hands ----
    function buildArm(side) {
      var shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(side * 0.156, 0.304, -0.002);

      // Soft organza puff cap sleeve + scalloped lace ruffle cuff
      var puffPts = [
        new THREE.Vector2(0.040, 0.056),
        new THREE.Vector2(0.064, 0.032),
        new THREE.Vector2(0.068, -0.010),
        new THREE.Vector2(0.052, -0.060),
        new THREE.Vector2(0.042, -0.086)
      ];
      var puff = new THREE.Mesh(new THREE.LatheGeometry(puffPts, 16), trimMat);
      puff.position.set(side * 0.014, -0.010, 0);
      puff.castShadow = true;
      shoulderPivot.add(puff);

      var sleeveLace = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.054, 0.034, 16, 1, true), laceMat);
      sleeveLace.position.set(side * 0.014, -0.104, 0);
      shoulderPivot.add(sleeveLace);

      // Sculpted upper arm lathe (natural slight curve & muscle taper)
      var uaPts = [
        new THREE.Vector2(0.038, 0.0),
        new THREE.Vector2(0.037, -0.08),
        new THREE.Vector2(0.033, -0.18),
        new THREE.Vector2(0.028, -0.258)
      ];
      var upperArm = new THREE.Mesh(new THREE.LatheGeometry(uaPts, 12), bodySkinMat);
      upperArm.position.set(side * 0.016, -0.012, 0);
      upperArm.castShadow = true;
      shoulderPivot.add(upperArm);

      var elbowPivot = new THREE.Group();
      elbowPivot.position.set(side * 0.016, -0.268, 0);
      var elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 9, 8), bodySkinMat);
      elbowPivot.add(elbowJoint);

      // Sculpted forearm lathe
      var faPts = [
        new THREE.Vector2(0.028, 0.0),
        new THREE.Vector2(0.029, -0.06),
        new THREE.Vector2(0.025, -0.15),
        new THREE.Vector2(0.019, -0.238)
      ];
      var forearm = new THREE.Mesh(new THREE.LatheGeometry(faPts, 12), bodySkinMat);
      forearm.castShadow = true;
      elbowPivot.add(forearm);

      var wristPivot = new THREE.Group();
      wristPivot.position.set(0, -0.238, 0.004);
      var wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 7), bodySkinMat);
      wristPivot.add(wristJoint);

      // Graceful pearl bracelet on left wrist for asymmetric elegance
      if (side === -1) {
        var bracelet = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0032, 6, 14), pearlMat);
        bracelet.rotation.x = Math.PI / 2;
        bracelet.position.set(0, 0.012, 0);
        wristPivot.add(bracelet);
      }

      // Merged hand + 4 fanned fingers + thumb (1 draw call!)
      var handMesh = new THREE.Mesh(buildHandGeo(side), bodySkinMat);
      wristPivot.add(handMesh);

      elbowPivot.add(wristPivot);
      shoulderPivot.add(elbowPivot);
      torso.add(shoulderPivot);
      return { shoulder: shoulderPivot, elbow: elbowPivot, wrist: wristPivot, hand: handMesh };
    }
    parts.leftArm = buildArm(-1);
    parts.rightArm = buildArm(1);

    heldBouquetGroup = new THREE.Group();
    heldBouquetGroup.name = "fatema-held-bouquet";
    heldBouquetGroup.position.set(0.004, -0.044, 0.036);
    heldBouquetGroup.rotation.set(0.58, 0.0, 0.16);
    heldBouquetGroup.scale.setScalar(0.001);
    heldBouquetGroup.visible = false;
    parts.rightArm.wrist.add(heldBouquetGroup);
    heldBouquetAttachMode = "procedural-wrist";
    heldBouquetHandNode = parts.rightArm.wrist;
    heldBouquetScaleComp = 1.0;

    // ---- Sculpted Realistic Head & Expressive Face ----
    var headGroup = new THREE.Group();
    headGroup.position.set(0, 0.542, 0.008);
    headGroup.scale.setScalar(1.035);
    torso.add(headGroup);
    parts.head = headGroup;

    var headMesh = new THREE.Mesh(buildSculptedHeadGeo(), headSkinMat);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    // Sculpted subtle ears & pearl drop earrings aligned via evalHeadPoint
    var tmpP = new THREE.Vector3();
    [-1, 1].forEach(function (side) {
      evalHeadPoint(side * 1.48, 1.62, tmpP);
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 7), bodySkinMat);
      ear.scale.set(0.36, 1.15, 0.72);
      ear.position.set(tmpP.x + side * 0.004, tmpP.y, tmpP.z - 0.006);
      ear.rotation.set(0.08, side * -0.18, side * -0.12);
      headGroup.add(ear);

      // Tiny gold stud + swinging pearl teardrop earring
      var stud = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 6, 5), goldMat);
      stud.position.set(tmpP.x + side * 0.009, tmpP.y - 0.018, tmpP.z - 0.004);
      headGroup.add(stud);

      var dropP = new THREE.Mesh(new THREE.SphereGeometry(0.0056, 7, 6), pearlMat);
      dropP.scale.set(0.86, 1.28, 0.86);
      dropP.position.set(tmpP.x + side * 0.010, tmpP.y - 0.028, tmpP.z - 0.004);
      headGroup.add(dropP);
    });

    // Expressive realistic almond eyes seated inside sculpted orbital hollows
    irisMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: eyeMap,
      roughness: 0.14,
      metalness: 0.08,
      emissive: 0x2e1e18,
      emissiveIntensity: 0.22
    });
    shineMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    });
    lipMat = new THREE.MeshStandardMaterial({
      color: LIP_HEX,
      roughness: 0.34,
      metalness: 0.05,
      emissive: 0x521d26,
      emissiveIntensity: 0.14
    });

    parts.eyePivots = [];
    parts.eyelids = [];
    parts.brows = [];

    [-1, 1].forEach(function (side) {
      evalHeadPoint(side * 0.365, 1.495, tmpP);
      var eyeRoot = new THREE.Group();
      eyeRoot.position.set(tmpP.x, tmpP.y, tmpP.z + 0.0026);
      // Orient eye gracefully to contour of cheek/orbital curve
      eyeRoot.rotation.set(0.0, side * 0.17, side * 0.06);

      // Almond-framed eye sphere with planar frontal UV projection (zero equirectangular distortion!)
      var eyeGeo = new THREE.SphereGeometry(0.0146, 16, 12);
      eyeGeo.scale(1.06, 0.72, 0.42);
      var ePos = eyeGeo.attributes.position;
      var eUv = eyeGeo.attributes.uv;
      for (var ei = 0; ei < ePos.count; ei++) {
        var ex = ePos.getX(ei);
        var ey = ePos.getY(ei);
        eUv.setXY(ei, clamp(0.5 + ex / (0.0146 * 2.12), 0, 1), clamp(0.5 + ey / (0.0146 * 1.65), 0, 1));
      }
      eUv.needsUpdate = true;

      var gazeGroup = new THREE.Group();
      var eyeBall = new THREE.Mesh(eyeGeo, irisMat);
      gazeGroup.add(eyeBall);

      // Subtle glossy cornea catchlights (track slightly with gaze)
      var c1 = new THREE.Mesh(new THREE.SphereGeometry(0.0021, 6, 5), shineMat);
      c1.position.set(0.0026, 0.0022, 0.0068);
      gazeGroup.add(c1);

      var c2 = new THREE.Mesh(new THREE.SphereGeometry(0.0011, 5, 4), shineMat);
      c2.position.set(-0.0020, -0.0016, 0.0067);
      gazeGroup.add(c2);

      eyeRoot.add(gazeGroup);
      parts.eyePivots.push(gazeGroup);

      // Static subtle upper almond lash rim & feminine outer wing hugging upper eye edge
      var upperLash = buildCurvedLockGeo(
        [
          [-0.0144 * side, -0.0010, 0.0046],
          [-0.0065 * side, 0.0074, 0.0068],
          [0.0045 * side, 0.0080, 0.0066],
          [0.0142 * side, 0.0034, 0.0036],
          [0.0185 * side, 0.0054, 0.0018]
        ],
        function (t) { return lerp(0.0009, 0.0020, Math.sin(t * Math.PI)); },
        function () { return 0.0011; },
        8, 3
      );
      eyeRoot.add(new THREE.Mesh(upperLash, lashMat));

      // Ultra-subtle lower lash shadow line grounding lower eye contour
      var lowerLash = buildCurvedLockGeo(
        [
          [-0.0125 * side, -0.0030, 0.0042],
          [0.0, -0.0082, 0.0056],
          [0.0132 * side, -0.0024, 0.0034]
        ],
        function (t) { return 0.0007 * Math.sin(t * Math.PI); },
        function () { return 0.0006; },
        6, 2
      );
      eyeRoot.add(new THREE.Mesh(lowerLash, lashMat));

      // Smooth skin-matched upper blinking eyelid dome (open exposes bright iris, shut covers full eye!)
      var lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.0, 0.0004);
      var lidGeo = new THREE.SphereGeometry(0.0156, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.50);
      lidGeo.scale(1.12, 0.80, 0.48);
      lidPivot.add(new THREE.Mesh(lidGeo, bodySkinMat));
      lidPivot.rotation.x = -0.78; // wide luminous relaxed open eye
      eyeRoot.add(lidPivot);
      parts.eyelids.push(lidPivot);

      headGroup.add(eyeRoot);

      // Graceful tapered arched 3D eyebrow conforming to brow bone (NO BoxGeometry!)
      var bP0 = new THREE.Vector3(), bP1 = new THREE.Vector3(), bP2 = new THREE.Vector3();
      evalHeadPoint(side * 0.21, 1.325, bP0);
      evalHeadPoint(side * 0.40, 1.275, bP1);
      evalHeadPoint(side * 0.57, 1.318, bP2);
      var browGeo = buildCurvedLockGeo(
        [
          [bP0.x, bP0.y, bP0.z + 0.0025],
          [bP1.x, bP1.y, bP1.z + 0.0028],
          [bP2.x, bP2.y, bP2.z + 0.0022]
        ],
        function (t) { return lerp(0.0030, 0.0009, t); },
        function () { return 0.0015; },
        6, 3
      );
      var browMesh = new THREE.Mesh(browGeo, lashMat);
      headGroup.add(browMesh);
      parts.brows.push({ mesh: browMesh, baseY: 0, side: side });
    });

    // Sculpted layered rose lips (upper cupid's bow + fuller soft lower lip, subtle serene smile!)
    var lipUpperPts = [];
    var lipLowerPts = [];
    [-0.20, -0.11, -0.035, 0.0, 0.035, 0.11, 0.20].forEach(function (tAng) {
      var upPhi = 1.855 + (tAng === 0 ? 0.012 : (Math.abs(tAng) > 0.16 ? 0.020 : 0.0));
      var lp = new THREE.Vector3();
      evalHeadPoint(tAng, upPhi, lp);
      lipUpperPts.push([lp.x, lp.y, lp.z + 0.0020]);
    });
    [-0.19, -0.10, 0.0, 0.10, 0.19].forEach(function (tAng) {
      var loPhi = 1.912 - (Math.abs(tAng) > 0.15 ? 0.030 : 0.0);
      var lp = new THREE.Vector3();
      evalHeadPoint(tAng, loPhi, lp);
      lipLowerPts.push([lp.x, lp.y, lp.z + 0.0022]);
    });
    var upperLipGeo = buildCurvedLockGeo(
      lipUpperPts,
      function (t) { return 0.0046 * Math.sin(t * Math.PI); },
      function (t) { return 0.0026 * Math.sin(t * Math.PI); },
      10, 4
    );
    var lowerLipGeo = buildCurvedLockGeo(
      lipLowerPts,
      function (t) { return 0.0058 * Math.sin(t * Math.PI); },
      function (t) { return 0.0034 * Math.sin(t * Math.PI); },
      10, 4
    );
    var lipMesh = new THREE.Mesh(mergeGeos([upperLipGeo, lowerLipGeo]), lipMat);
    headGroup.add(lipMesh);
    parts.lips = lipMesh;

    // Subtle dark parting line accent inside mouth center for serene natural expression
    var mlPts = [];
    [-0.18, -0.09, 0.0, 0.09, 0.18].forEach(function (tAng) {
      var mp = new THREE.Vector3();
      evalHeadPoint(tAng, 1.886 - Math.abs(tAng) * 0.04, mp);
      mlPts.push([mp.x, mp.y, mp.z + 0.0026]);
    });
    var mouthLineGeo = buildCurvedLockGeo(
      mlPts,
      function (t) { return 0.0011 * Math.sin(t * Math.PI); },
      function () { return 0.0006; },
      6, 2
    );
    var mLineMat = new THREE.MeshBasicMaterial({ color: 0x5c242b, transparent: true, opacity: 0.58 });
    var mLine = new THREE.Mesh(mouthLineGeo, mLineMat);
    headGroup.add(mLine);

    // ---- Layered Flowing Romantic Hair (Zero Gaps, Soft Side Part, Wind Cascade!) ----
    // 1. Conforming scalp cap (tightly matches cranium silhouette!)
    var scalpGeo = new THREE.SphereGeometry(0.104, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.60);
    var scalpMesh = new THREE.Mesh(scalpGeo, hairMat);
    scalpMesh.scale.set(0.95, 1.15, 1.04);
    scalpMesh.position.set(0, 0.012, -0.012);
    scalpMesh.castShadow = true;
    headGroup.add(scalpMesh);

    // 2. Soft voluminous side-parted crown & swept curtain bangs (merged 1 draw call!)
    var crownLocks = [
      // Left voluminous crown sweep
      buildCurvedLockGeo(
        [[-0.012, 0.118, 0.025], [-0.056, 0.104, 0.068], [-0.088, 0.052, 0.066], [-0.094, -0.018, 0.048]],
        function (t) { return lerp(0.038, 0.016, t); },
        function (t) { return lerp(0.016, 0.008, t); },
        8, 5
      ),
      // Right sweeping curtain bang (gracefully clears right ear to show blossom pin!)
      buildCurvedLockGeo(
        [[0.010, 0.118, 0.028], [0.058, 0.104, 0.070], [0.094, 0.056, 0.052], [0.102, 0.008, 0.014]],
        function (t) { return lerp(0.042, 0.015, t); },
        function (t) { return lerp(0.016, 0.008, t); },
        8, 5
      ),
      // Soft temple fill left & right (closes gap between bangs and rear cascade!)
      buildCurvedLockGeo(
        [[-0.066, 0.088, 0.020], [-0.096, 0.036, 0.008], [-0.098, -0.042, -0.008], [-0.092, -0.115, -0.024]],
        function (t) { return lerp(0.036, 0.020, t); },
        function () { return 0.012; },
        7, 4
      ),
      buildCurvedLockGeo(
        [[0.066, 0.088, 0.016], [0.094, 0.038, -0.006], [0.098, -0.040, -0.024], [0.096, -0.118, -0.036]],
        function (t) { return lerp(0.036, 0.020, t); },
        function () { return 0.012; },
        7, 4
      ),
      // Soft wispy forehead fringe accent left & right
      buildCurvedLockGeo(
        [[-0.016, 0.110, 0.058], [-0.042, 0.086, 0.084], [-0.064, 0.046, 0.086]],
        function (t) { return lerp(0.020, 0.006, t); },
        function () { return 0.006; },
        6, 3
      ),
      buildCurvedLockGeo(
        [[0.006, 0.112, 0.058], [0.036, 0.088, 0.084], [0.058, 0.052, 0.086]],
        function (t) { return lerp(0.018, 0.005, t); },
        function () { return 0.006; },
        6, 3
      )
    ];
    var crownMesh = new THREE.Mesh(mergeGeos(crownLocks), hairMat);
    crownMesh.castShadow = true;
    headGroup.add(crownMesh);

    // 3. Signature Multi-Layered Garden Blossom Hair Clip (above right ear!)
    var hairPin = buildBlossomPin(blossomMat, blossomInnerMat, pearlMat, goldMat);
    hairPin.position.set(0.088, 0.034, 0.028);
    hairPin.rotation.set(0.12, 1.18, -0.18);
    headGroup.add(hairPin);

    // 4. Animated Flowing Front Face-Framing Tendrils (2 per side, merged per pivot!)
    parts.tendrils = [];
    [-1, 1].forEach(function (side) {
      var tendrilPivot = new THREE.Group();
      tendrilPivot.position.set(side * 0.088, 0.045, 0.036);
      var tdGeos = [
        buildCurvedLockGeo(
          [
            [0, 0, 0],
            [side * 0.014, -0.095, 0.016],
            [side * 0.026, -0.205, 0.026],
            [side * 0.018, -0.305, 0.018]
          ],
          function (t) { return lerp(0.016, 0.0035, t); },
          function (t) { return lerp(0.007, 0.0025, t); },
          8, 4
        ),
        buildCurvedLockGeo(
          [
            [side * -0.008, -0.010, -0.012],
            [side * 0.006, -0.105, -0.004],
            [side * 0.014, -0.215, 0.004],
            [side * 0.008, -0.285, -0.006]
          ],
          function (t) { return lerp(0.013, 0.003, t); },
          function () { return 0.004; },
          7, 3
        )
      ];
      tendrilPivot.add(new THREE.Mesh(mergeGeos(tdGeos), hairTipMat));
      headGroup.add(tendrilPivot);
      parts.tendrils.push({ pivot: tendrilPivot, side: side });
    });

    // 5. Flowing Layered Back Hair Cascade (3 Articulated Secondary-Motion Tiers!)
    var hairBackTop = new THREE.Group();
    hairBackTop.position.set(0, 0.052, -0.068);
    headGroup.add(hairBackTop);
    parts.hairTop = hairBackTop;

    var t1Locks = [];
    for (var k1 = -3; k1 <= 3; k1++) {
      var u1 = k1 / 3; // -1..+1
      t1Locks.push(buildCurvedLockGeo(
        [
          [u1 * 0.068, 0.024, -0.002],
          [u1 * 0.095, -0.070, -0.044 - (1 - Math.abs(u1)) * 0.016],
          [u1 * 0.118, -0.168, -0.068 - (1 - Math.abs(u1)) * 0.020],
          [u1 * 0.132, -0.245, -0.072 - (1 - Math.abs(u1)) * 0.014]
        ],
        function (t) { return lerp(0.036, 0.044, t); },
        function (t) { return lerp(0.015, 0.012, t); },
        7, 4
      ));
    }
    var tier1Mesh = new THREE.Mesh(mergeGeos(t1Locks), hairMat);
    tier1Mesh.castShadow = true;
    hairBackTop.add(tier1Mesh);

    var hairBackMid = new THREE.Group();
    hairBackMid.position.set(0, -0.215, -0.068);
    hairBackTop.add(hairBackMid);
    parts.hairMid = hairBackMid;

    var t2Locks = [];
    for (var k2 = -4; k2 <= 4; k2++) {
      var u2 = k2 / 4;
      var waveZ = Math.sin(u2 * Math.PI * 2) * 0.012;
      var extraLen = (1 - u2 * u2) * 0.048; // graceful natural V/U cascade shape!
      t2Locks.push(buildCurvedLockGeo(
        [
          [u2 * 0.125, 0.015, 0.005 + waveZ * 0.4],
          [u2 * 0.145, -0.088, -0.018 + waveZ],
          [u2 * 0.158, -0.188 - extraLen * 0.5, -0.012 - waveZ * 0.8],
          [u2 * 0.150, -0.268 - extraLen, -0.022 + waveZ * 0.5]
        ],
        function (t) { return lerp(0.038, 0.030, t); },
        function () { return 0.011; },
        7, 4
      ));
    }
    var tier2Mesh = new THREE.Mesh(mergeGeos(t2Locks), hairMat);
    tier2Mesh.castShadow = true;
    hairBackMid.add(tier2Mesh);

    var hairBackLow = new THREE.Group();
    hairBackLow.position.set(0, -0.238, -0.018);
    hairBackMid.add(hairBackLow);
    parts.hairLow = hairBackLow;

    var t3Locks = [];
    for (var k3 = -3; k3 <= 3; k3++) {
      var u3 = k3 / 3;
      var tipLen = (1 - u3 * u3) * 0.085;
      t3Locks.push(buildCurvedLockGeo(
        [
          [u3 * 0.132, 0.025 - (1 - u3 * u3) * 0.020, 0.004],
          [u3 * 0.140, -0.068 - tipLen * 0.4, -0.010 + (k3 % 2 === 0 ? 0.012 : -0.010)],
          [u3 * 0.122, -0.160 - tipLen * 0.85, 0.006],
          [u3 * 0.105, -0.218 - tipLen, -0.008]
        ],
        function (t) { return lerp(0.034, 0.006, t); },
        function (t) { return lerp(0.010, 0.003, t); },
        7, 4
      ));
    }
    hairBackLow.add(new THREE.Mesh(mergeGeos(t3Locks), hairTipMat));

    var hCfg = getConfig();
    var baseRigHeight = 1.652;
    rigGroup.scale.setScalar(hCfg.targetHeight / baseRigHeight);
    root.add(rigGroup);
  }

  /* ------------------------------------------------------------------------
     Dress Color Swap (Safe for Textured GLB) & Smooth Mood Lighting Harmony
     ------------------------------------------------------------------------ */
  function setDressColor(nextMode) {
    dressMode = nextMode === "pink" ? "pink" : "white";
    var pal = DRESS_PALETTES[dressMode];

    dressMats.forEach(function (m) {
      m.color.setHex(pal.fabric);
    });
    liningMats.forEach(function (m) {
      m.color.setHex(pal.lining);
    });
    trimMats.forEach(function (m) {
      m.color.setHex(pal.trim);
    });
    laceMats.forEach(function (m) {
      m.color.setHex(pal.lace);
    });
    sashMats.forEach(function (m) {
      m.color.setHex(pal.sash);
      m.emissive.setHex(pal.sash);
    });
    shoeMats.forEach(function (m) {
      m.color.setHex(pal.shoe);
    });
    soleMats.forEach(function (m) {
      m.color.setHex(pal.sole);
    });
    pearlMats.forEach(function (m) {
      m.color.setHex(pal.pearl);
    });
    goldMats.forEach(function (m) {
      m.color.setHex(pal.gold);
    });
    blossomMats.forEach(function (m) {
      m.color.setHex(pal.blossom);
      m.emissive.setHex(pal.blossom);
    });
    blossomInnerMats.forEach(function (m) {
      m.color.setHex(pal.blossomInner);
      m.emissive.setHex(pal.blossomInner);
    });

    lastSyncedMood = "";
    lastSyncedMode = "";
    syncMoodEmissive(true, 1.0);
    if (g3d && g3d.setDressSwatch) g3d.setDressSwatch(dressMode);
  }

  function syncMoodEmissive(force, dt) {
    if (!g3d) return;
    var cfg = getConfig();
    var mood = g3d.getMood() || "midnight";
    var prof = MOOD_PROFILES[mood] || MOOD_PROFILES.midnight;
    anim.lastMoodKey = mood;

    // Smooth crossfade rate (instant on force=true)
    var blendK = force ? 1.0 : Math.min(1.0, (dt || 0.016) * 2.8);

    if (mode === "glb") {
      if (!force && mood === lastSyncedMood && mode === lastSyncedMode) return;
      lastSyncedMood = mood;
      lastSyncedMode = mode;

      if (glbFillLight) {
        glbFillLight.visible = true;
        glbFillLight.color.setHex(0xffe9de);
        glbFillLight.intensity = prof.glbFillInt;
      }
      if (glbRimLight) {
        glbRimLight.visible = !!cfg.rimLight;
        glbRimLight.intensity = prof.glbRimInt;
        glbRimLight.color.setHex(prof.glbRimColor);
      }
      var glbLift = prof.glbLift;
      for (var i = 0; i < glbMaterials.length; i++) {
        var rec = glbMaterials[i];
        if (!rec.mat || !rec.mat.emissive) continue;
        if (rec.origEmissiveIntensity > 0.01) {
          rec.mat.emissive.setHex(rec.origEmissiveHex);
          rec.mat.emissiveIntensity = rec.origEmissiveIntensity;
        } else if (rec.isSkinOrBody && glbLift > 0.001) {
          rec.mat.emissive.setHex(0x281e2c);
          rec.mat.emissiveIntensity = glbLift;
        } else {
          rec.mat.emissive.setHex(rec.origEmissiveHex);
          rec.mat.emissiveIntensity = rec.origEmissiveIntensity;
        }
      }
      return;
    }

    // Procedural mode: smoothly blend tint colors, emissive balance, rim/fill lights & rain sheen
    curMood.dressEm = lerp(curMood.dressEm, prof.dressEm, blendK);
    curMood.skinEm = lerp(curMood.skinEm, prof.skinEm, blendK);
    curMood.hairEm = lerp(curMood.hairEm, prof.hairEm, blendK);
    curMood.lipEm = lerp(curMood.lipEm, prof.lipEm, blendK);
    curMood.eyeEm = lerp(curMood.eyeEm, prof.eyeEm, blendK);
    curMood.fillInt = lerp(curMood.fillInt, prof.fillInt, blendK);
    curMood.rimInt = lerp(curMood.rimInt, prof.rimInt, blendK);
    curMood.hairRough = lerp(curMood.hairRough, prof.hairRough, blendK);
    curMood.fabricRough = lerp(curMood.fabricRough, prof.fabricRough, blendK);
    curMood.skinRough = lerp(curMood.skinRough, prof.skinRough, blendK);
    curMood.shineOpacity = lerp(curMood.shineOpacity, prof.shineOpacity, blendK);
    curMood.windAmp = lerp(curMood.windAmp, prof.windAmp, blendK);
    curMood.shadowAlpha = lerp(curMood.shadowAlpha, prof.shadowAlpha, blendK);

    tmpColor.setHex(prof.dressEmColor);
    curMood.dressEmColor.lerp(tmpColor, blendK);
    tmpColor.setHex(prof.skinEmColor);
    curMood.skinEmColor.lerp(tmpColor, blendK);
    tmpColor.setHex(prof.hairEmColor);
    curMood.hairEmColor.lerp(tmpColor, blendK);
    tmpColor.setHex(prof.fillColor);
    curMood.fillColor.lerp(tmpColor, blendK);
    tmpColor.setHex(prof.rimColor);
    curMood.rimColor.lerp(tmpColor, blendK);

    if (glbFillLight) {
      glbFillLight.visible = !!cfg.rimLight;
      glbFillLight.color.copy(curMood.fillColor);
      glbFillLight.intensity = curMood.fillInt;
    }
    if (glbRimLight) {
      glbRimLight.visible = !!cfg.rimLight;
      glbRimLight.color.copy(curMood.rimColor);
      glbRimLight.intensity = curMood.rimInt;
    }

    var mi;
    for (mi = 0; mi < dressMats.length; mi++) {
      dressMats[mi].emissive.copy(curMood.dressEmColor);
      dressMats[mi].emissiveIntensity = curMood.dressEm;
      dressMats[mi].roughness = curMood.fabricRough;
    }
    for (mi = 0; mi < liningMats.length; mi++) {
      liningMats[mi].emissive.copy(curMood.dressEmColor);
      liningMats[mi].emissiveIntensity = curMood.dressEm * 0.65;
    }
    for (mi = 0; mi < trimMats.length; mi++) {
      trimMats[mi].emissive.copy(curMood.dressEmColor);
      trimMats[mi].emissiveIntensity = curMood.dressEm * 0.85;
    }
    for (mi = 0; mi < laceMats.length; mi++) {
      laceMats[mi].emissive.copy(curMood.dressEmColor);
      laceMats[mi].emissiveIntensity = curMood.dressEm * 0.85;
    }
    if (headSkinMat) {
      headSkinMat.emissive.copy(curMood.skinEmColor);
      headSkinMat.emissiveIntensity = curMood.skinEm;
    }
    if (bodySkinMat) {
      bodySkinMat.emissive.copy(curMood.skinEmColor);
      bodySkinMat.emissiveIntensity = curMood.skinEm;
      bodySkinMat.roughness = curMood.skinRough;
    }
    if (hairMat) {
      hairMat.emissive.copy(curMood.hairEmColor);
      hairMat.emissiveIntensity = curMood.hairEm;
      hairMat.roughness = curMood.hairRough;
    }
    if (hairTipMat) {
      hairTipMat.emissive.copy(curMood.hairEmColor);
      hairTipMat.emissiveIntensity = curMood.hairEm * 0.85;
      hairTipMat.roughness = curMood.hairRough + 0.05;
    }
    if (lipMat) lipMat.emissiveIntensity = curMood.lipEm;
    if (irisMat) irisMat.emissiveIntensity = curMood.eyeEm;
    if (shineMat) shineMat.opacity = curMood.shineOpacity;

    lastSyncedMood = mood;
    lastSyncedMode = mode;
  }

  /* ------------------------------------------------------------------------
     Bouquet3D Integration: Catalog Normalization, Cache, Wrap Sync & Hand Slot
     ------------------------------------------------------------------------ */
  function getBouquetApi() {
    return window.Bouquet3D || null;
  }

  function getCatalog() {
    return window.GardenCatalog || null;
  }

  function getCatalogFlower(id) {
    if (!id || typeof id !== "string") return null;
    var cat = getCatalog();
    if (!cat) return null;
    if (typeof cat.getFlower === "function") {
      var found = cat.getFlower(id);
      if (found) return found;
    }
    if (cat.flowerCatalog && Object.prototype.hasOwnProperty.call(cat.flowerCatalog, id) && cat.flowerCatalog[id]) {
      return cat.flowerCatalog[id];
    }
    return null;
  }

  function findCatalogSpeciesByColor(colorNum) {
    var cat = getCatalog();
    if (!cat || !Array.isArray(cat.flowers)) return "";
    var matchSpecies = "";
    var matchCount = 0;
    for (var i = 0; i < cat.flowers.length; i++) {
      var f = cat.flowers[i];
      if (!f || typeof f.color !== "number") continue;
      if (((f.color >>> 0) & 0xffffff) === colorNum) {
        if (!matchSpecies || matchSpecies === f.species) {
          matchSpecies = f.species || "";
          matchCount += 1;
        } else {
          return "";
        }
      }
    }
    return matchCount > 0 ? matchSpecies : "";
  }

  function isHexColorString(str) {
    if (typeof str !== "string") return false;
    var clean = str.trim().replace(/^#|^0x/i, "");
    return /^[0-9a-f]{3}$/i.test(clean) || /^[0-9a-f]{6}$/i.test(clean);
  }

  function parseFlowerColor(val, fallback) {
    if (typeof val === "number" && isFinite(val)) {
      return (val >>> 0) & 0xffffff;
    }
    if (typeof val === "string") {
      var clean = val.trim().replace(/^#|^0x/i, "");
      if (/^[0-9a-f]{6}$/i.test(clean)) return parseInt(clean, 16) & 0xffffff;
      if (/^[0-9a-f]{3}$/i.test(clean)) {
        return parseInt(clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2], 16) & 0xffffff;
      }
    }
    return typeof fallback === "number" ? (fallback & 0xffffff) : 0xf6b0c8;
  }

  function normalizeFlowerSpecies(species) {
    var bApi = getBouquetApi();
    if (bApi && typeof bApi.normalizeSpecies === "function") {
      return bApi.normalizeSpecies(species);
    }
    if (typeof species === "string") {
      var s = species.trim().toLowerCase();
      for (var i = 0; i < VALID_SPECIES.length; i++) {
        if (VALID_SPECIES[i] === s) return s;
      }
    }
    return "marigold";
  }

  function resolveWrapTheme(key) {
    var bApi = getBouquetApi();
    var fallbackKey = (bApi && typeof bApi.getWrap === "function" ? bApi.getWrap() : "ivory") || "ivory";
    var targetKey = key || activeWrapKey || fallbackKey;
    if (bApi && typeof bApi.getWrapTheme === "function") {
      var t = bApi.getWrapTheme(targetKey);
      if (t && typeof t.outer === "number" && typeof t.inner === "number" && typeof t.ribbon === "number") {
        return t;
      }
    }
    return FALLBACK_WRAP_THEMES[targetKey] || FALLBACK_WRAP_THEMES.ivory;
  }

  function cloneFlowerItem(item) {
    return {
      id: item.id !== undefined ? item.id : null,
      species: item.species,
      color: item.color
    };
  }

  function normalizeHeldInput(list) {
    if (!Array.isArray(list) || !list.length) {
      return { items: [], legacySnapshot: [], inputMode: "legacy" };
    }
    var sliced = list.slice(-MAX_HELD_FLOWERS);
    var items = [];
    var allLegacy = true;

    for (var i = 0; i < sliced.length; i++) {
      var entry = sliced[i];
      if (entry === null || entry === undefined) continue;

      if (typeof entry === "number" && isFinite(entry)) {
        var hexNum = parseFlowerColor(entry, 0xf6b0c8);
        var matchedSp = findCatalogSpeciesByColor(hexNum);
        items.push({
          id: null,
          species: matchedSp ? normalizeFlowerSpecies(matchedSp) : "rose",
          color: hexNum
        });
      } else if (typeof entry === "string") {
        var trimmed = entry.trim();
        if (!trimmed) continue;
        if (isHexColorString(trimmed)) {
          var hexFromStr = parseFlowerColor(trimmed, 0xf6b0c8);
          var spFromHex = findCatalogSpeciesByColor(hexFromStr);
          items.push({
            id: null,
            species: spFromHex ? normalizeFlowerSpecies(spFromHex) : "rose",
            color: hexFromStr
          });
        } else {
          var catItem = getCatalogFlower(trimmed);
          allLegacy = false;
          if (catItem) {
            items.push({
              id: catItem.id || trimmed,
              species: normalizeFlowerSpecies(catItem.species || "rose"),
              color: parseFlowerColor(catItem.color, 0xf6b0c8)
            });
          } else {
            items.push({
              id: trimmed,
              species: "rose",
              color: 0xf6b0c8
            });
          }
        }
      } else if (typeof entry === "object") {
        allLegacy = false;
        var rawId = (typeof entry.id === "string" && entry.id.trim()) ? entry.id.trim() : null;
        var ref = rawId ? getCatalogFlower(rawId) : null;
        var hasExplicitColor = (entry.color !== undefined && entry.color !== null)
          || (entry.colorHex !== undefined && entry.colorHex !== null)
          || (entry.hex !== undefined && entry.hex !== null);
        var rawColor = entry.color !== undefined ? entry.color
          : entry.colorHex !== undefined ? entry.colorHex
          : entry.hex;
        var parsedColor = hasExplicitColor
          ? parseFlowerColor(rawColor, ref ? ref.color : 0xf6b0c8)
          : parseFlowerColor(ref ? ref.color : 0xf6b0c8, 0xf6b0c8);
        var rawSpecies = (typeof entry.species === "string" && entry.species.trim())
          ? entry.species.trim()
          : (ref && ref.species ? ref.species : (findCatalogSpeciesByColor(parsedColor) || "rose"));
        items.push({
          id: rawId,
          species: normalizeFlowerSpecies(rawSpecies),
          color: parsedColor
        });
      }
    }

    var legacySnapshot = [];
    for (var li = 0; li < items.length; li++) {
      legacySnapshot.push(items[li].color);
    }

    return {
      items: items,
      legacySnapshot: legacySnapshot,
      inputMode: allLegacy ? "legacy" : "structured"
    };
  }

  function buildFlowerSignature(items, usesApi) {
    var partsSig = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      partsSig.push((it.id || "") + ":" + it.species + ":" + it.color.toString(16));
    }
    return (usesApi ? "api|" : "fb|") + partsSig.join(",");
  }

  function disposeHeldBouquetCache() {
    if (!bouquetAssetCache) {
      bouquetAssetCacheOwner = null;
      return;
    }
    var oldCache = bouquetAssetCache;
    var oldOwner = bouquetAssetCacheOwner;
    bouquetAssetCache = null;
    bouquetAssetCacheOwner = null;
    if (oldOwner && typeof oldOwner.disposeFlowerAssetCache === "function") {
      try { oldOwner.disposeFlowerAssetCache(oldCache); return; } catch (_) {}
    }
    var bApi = getBouquetApi();
    if (bApi && typeof bApi.disposeFlowerAssetCache === "function") {
      try { bApi.disposeFlowerAssetCache(oldCache); return; } catch (_) {}
    }
    if (typeof oldCache.dispose === "function") {
      try { oldCache.dispose(); } catch (_) {}
    }
  }

  function ensureBouquetAssetCache() {
    var bApi = getBouquetApi();
    if (!bApi || typeof bApi.createFlowerAssetCache !== "function" || typeof bApi.buildFlowerHead !== "function") {
      return null;
    }
    if (bouquetAssetCache && !bouquetAssetCache._disposed && bouquetAssetCacheOwner === bApi) {
      return bouquetAssetCache;
    }
    disposeHeldBouquetCache();
    try {
      var created = bApi.createFlowerAssetCache();
      if (created) {
        bouquetAssetCache = created;
        bouquetAssetCacheOwner = bApi;
        return created;
      }
    } catch (_) {}
    return null;
  }

  function isGeoInCache(geo, cache) {
    if (!geo || !cache) return false;
    if (Array.isArray(cache._localGeos) && cache._localGeos.indexOf(geo) !== -1) return true;
    if (cache.geos) {
      var keys = Object.keys(cache.geos);
      for (var i = 0; i < keys.length; i++) {
        if (cache.geos[keys[i]] === geo) return true;
      }
    }
    return false;
  }

  function isMatInCache(mat, cache) {
    if (!mat || !cache) return false;
    if (Array.isArray(cache._localMats) && cache._localMats.indexOf(mat) !== -1) return true;
    if (cache.mats) {
      var mk = Object.keys(cache.mats);
      for (var i = 0; i < mk.length; i++) {
        if (cache.mats[mk[i]] === mat) return true;
      }
    }
    if (cache.petalsByColor) {
      var pk = Object.keys(cache.petalsByColor);
      for (var j = 0; j < pk.length; j++) {
        if (cache.petalsByColor[pk[j]] === mat) return true;
      }
    }
    return false;
  }

  function clearHeldBouquetMeshes(resetScale) {
    if (!heldBouquetGroup) {
      heldOuterWrapMat = null;
      heldInnerWrapMat = null;
      heldRibbonMat = null;
      heldBouquetBuilt = false;
      heldBouquetUsesApi = false;
      heldBouquetPendingClear = false;
      return;
    }

    var disposedGeos = [];
    var disposedMats = [];
    var disposedCaches = [];
    var sharedGeos = [heldPetalGeo, heldLeafGeo, heldStemGeo];
    var activeCache = bouquetAssetCache;
    var bApi = getBouquetApi();

    while (heldBouquetGroup.children.length) {
      var old = heldBouquetGroup.children.pop();
      old.traverse(function (node) {
        if (node.userData && node.userData._bouquetAssetCache) {
          var nodeCache = node.userData._bouquetAssetCache;
          if (nodeCache !== activeCache && disposedCaches.indexOf(nodeCache) === -1) {
            disposedCaches.push(nodeCache);
          }
          delete node.userData._bouquetAssetCache;
        }
        if (node.geometry &&
            sharedGeos.indexOf(node.geometry) === -1 &&
            !isGeoInCache(node.geometry, activeCache) &&
            disposedGeos.indexOf(node.geometry) === -1) {
          if (typeof node.geometry.dispose === "function") node.geometry.dispose();
          disposedGeos.push(node.geometry);
        }
        if (node.material) {
          var oldMats = Array.isArray(node.material) ? node.material : [node.material];
          for (var mi = 0; mi < oldMats.length; mi++) {
            var om = oldMats[mi];
            if (!om ||
                sashMats.indexOf(om) !== -1 ||
                isMatInCache(om, activeCache) ||
                disposedMats.indexOf(om) !== -1) {
              continue;
            }
            if (typeof om.dispose === "function") om.dispose();
            disposedMats.push(om);
          }
        }
      });
    }

    for (var ci = 0; ci < disposedCaches.length; ci++) {
      var dc = disposedCaches[ci];
      if (bApi && typeof bApi.disposeFlowerAssetCache === "function") {
        try { bApi.disposeFlowerAssetCache(dc); } catch (_) {}
      } else if (typeof dc.dispose === "function") {
        try { dc.dispose(); } catch (_) {}
      }
    }

    heldOuterWrapMat = null;
    heldInnerWrapMat = null;
    heldRibbonMat = null;
    heldBouquetBuilt = false;
    heldBouquetUsesApi = false;
    heldBouquetPendingClear = false;
    if (resetScale) {
      heldBouquetScaleCur = 0.0;
      heldBouquetScaleTarget = 0.0;
      heldBouquetScaleVel = 0.0;
      heldBouquetGroup.visible = false;
      heldBouquetGroup.scale.setScalar(0.001);
    }
  }

  function applyWrapColorsImmediate(theme) {
    heldWrapCur.outer.setHex(theme.outer);
    heldWrapCur.inner.setHex(theme.inner);
    heldWrapCur.ribbon.setHex(theme.ribbon);
    heldWrapCur.emissive.setHex(theme.emissive);
    heldWrapTarget.outer.setHex(theme.outer);
    heldWrapTarget.inner.setHex(theme.inner);
    heldWrapTarget.ribbon.setHex(theme.ribbon);
    heldWrapTarget.emissive.setHex(theme.emissive);
    heldWrapBlendActive = false;

    if (heldOuterWrapMat) {
      heldOuterWrapMat.color.copy(heldWrapCur.outer);
      heldOuterWrapMat.emissive.copy(heldWrapCur.emissive);
    }
    if (heldInnerWrapMat) {
      heldInnerWrapMat.color.copy(heldWrapCur.inner);
    }
    if (heldRibbonMat) {
      heldRibbonMat.color.copy(heldWrapCur.ribbon);
      heldRibbonMat.emissive.copy(heldWrapCur.ribbon);
    }
  }

  function syncBouquetWrap(key, opts) {
    var theme = resolveWrapTheme(key);
    var changed = (activeWrapKey !== theme.key);
    activeWrapKey = theme.key;

    var immediate = !!(opts && opts.immediate);
    if (immediate || !heldBouquetBuilt) {
      applyWrapColorsImmediate(theme);
    } else {
      heldWrapTarget.outer.setHex(theme.outer);
      heldWrapTarget.inner.setHex(theme.inner);
      heldWrapTarget.ribbon.setHex(theme.ribbon);
      heldWrapTarget.emissive.setHex(theme.emissive);
      heldWrapBlendActive = true;
    }

    if (opts && opts.propagate) {
      var bApi = getBouquetApi();
      if (bApi && typeof bApi.setWrap === "function" &&
          (typeof bApi.getWrap !== "function" || bApi.getWrap() !== theme.key)) {
        try {
          bApi.setWrap(theme.key, { source: "character3d" });
        } catch (_) {}
      }
    }

    if (changed) {
      emitEvent("character3d:bouquetwrap", { key: theme.key, theme: theme });
    }
    return theme.key;
  }

  function setBouquetWrap(key, opts) {
    var options = {
      immediate: !!(opts && opts.immediate),
      propagate: !(opts && opts.propagate === false)
    };
    return syncBouquetWrap(key, options);
  }

  var GLB_FINGER_EXCLUDE_RE = /index|thumb|middle|ring|pinky|finger|metacarpal|phalanx|tip|end|nub|twist|roll|forearm|elbow|shoulder|upperarm/;
  var GLB_RIGHT_HAND_RE = /(?:^|[_.\s-])(r|right)(?:$|[_.\s-])|righthand|handr|hand_r|hand\.r|rhand|r_hand|mixamorig:?righthand|wrist_r|rightwrist|wrist\.r/;
  var GLB_LEFT_HAND_RE = /(?:^|[_.\s-])(l|left)(?:$|[_.\s-])|lefthand|handl|hand_l|hand\.l|lhand|l_hand|mixamorig:?lefthand|wrist_l|leftwrist|wrist\.l/;

  function findGlbHandNode(container, preferredSide, allowOppositeFallback) {
    if (!container) return null;
    var side = preferredSide === "left" ? "left" : "right";
    var allowFallback = allowOppositeFallback !== false;
    var customName = (side === "right" && typeof window.GARDEN_CHARACTER_HAND_NODE === "string" && window.GARDEN_CHARACTER_HAND_NODE.trim())
      ? window.GARDEN_CHARACTER_HAND_NODE.trim().toLowerCase()
      : "";
    var bestNode = null;
    var bestScore = -1;

    container.traverse(function (node) {
      if (!node || !node.name) return;
      var n = node.name.toLowerCase();
      var score = -1;
      if (customName && n === customName) {
        score = 200;
      } else if (customName && n.indexOf(customName) !== -1) {
        score = 140;
      } else if (!GLB_FINGER_EXCLUDE_RE.test(n)) {
        var isRight = GLB_RIGHT_HAND_RE.test(n);
        var isLeft = GLB_LEFT_HAND_RE.test(n);
        var isHand = /hand/.test(n);
        var isWrist = /wrist/.test(n);
        var isPref = side === "left" ? isLeft : isRight;
        var isOpp = side === "left" ? isRight : isLeft;
        if (isPref && isHand) score = 100;
        else if (isPref && isWrist) score = 88;
        else if (allowFallback && isOpp && isHand) score = 40;
        else if (allowFallback && isOpp && isWrist) score = 32;
        if (score > 0 && node.isBone) score += 12;
      }
      if (score > bestScore) {
        bestScore = score;
        bestNode = node;
      }
    });

    return bestNode;
  }

  function findGlbRightHandNode(container) {
    return findGlbHandNode(container, "right", true);
  }

  function detectGlbNodeSide(node) {
    if (!node || !node.name) return "right";
    var n = node.name.toLowerCase();
    var isLeft = GLB_LEFT_HAND_RE.test(n);
    var isRight = GLB_RIGHT_HAND_RE.test(n);
    if (isLeft && !isRight) return "left";
    return "right";
  }

  function computeNodeScaleComp(node) {
    if (!node || typeof node.getWorldScale !== "function") return 1.0;
    try {
      if (typeof node.updateWorldMatrix === "function") {
        node.updateWorldMatrix(true, false);
      } else if (typeof node.updateMatrixWorld === "function") {
        node.updateMatrixWorld(true);
      }
      node.getWorldScale(tmpVecB);
      var avg = (Math.abs(tmpVecB.x) + Math.abs(tmpVecB.y) + Math.abs(tmpVecB.z)) / 3;
      if (isFinite(avg) && avg > 0.0005 && avg < 5000) {
        return clamp(1.0 / avg, 0.001, 1000.0);
      }
    } catch (_) {}
    return 1.0;
  }

  function getHeldHand() {
    return heldFlowerItems.length > 0 ? heldBouquetSide : null;
  }

  function getFreeHand() {
    if (heldFlowerItems.length > 0) {
      return heldBouquetSide === "left" ? "right" : "left";
    }
    return "right";
  }

  function resolveHandSide(side) {
    if (side === "left" || side === "right") return side;
    if (side === "held") return heldBouquetSide;
    if (side === "free") return getFreeHand();
    return "right";
  }

  function getHandNode(side) {
    var resolved = resolveHandSide(side);
    if (mode === "glb" && glbRoot) {
      return resolved === "left" ? glbLeftHandNode : glbRightHandNode;
    }
    if (parts) {
      if (resolved === "left" && parts.leftArm && parts.leftArm.wrist) return parts.leftArm.wrist;
      if (resolved === "right" && parts.rightArm && parts.rightArm.wrist) return parts.rightArm.wrist;
    }
    return null;
  }

  function writeVecResult(outVec, x, y, z) {
    if (outVec && typeof outVec.set === "function") {
      outVec.set(x, y, z);
      return outVec;
    }
    return new THREE.Vector3(x, y, z);
  }

  function syncObjectWorldMatrix(obj) {
    if (!obj) return;
    try {
      if (typeof obj.updateWorldMatrix === "function") {
        obj.updateWorldMatrix(true, false);
      } else if (root && typeof root.updateMatrixWorld === "function") {
        root.updateMatrixWorld(true);
      }
    } catch (_) {}
  }

  function getHandWorldPosition(side, outVec) {
    if (!root) return null;
    var resolved = resolveHandSide(side);
    var node = getHandNode(resolved);
    var cfg = getConfig();
    var ok = false;

    if (node) {
      syncObjectWorldMatrix(node);
      if (mode === "glb") {
        var sc = (node === heldBouquetHandNode) ? heldBouquetScaleComp : computeNodeScaleComp(node);
        if (typeof node.localToWorld === "function") {
          tmpVecA.set(0, 0.02 * sc, 0.025 * sc);
          node.localToWorld(tmpVecA);
          ok = true;
        } else if (typeof node.getWorldPosition === "function") {
          node.getWorldPosition(tmpVecA);
          ok = true;
        }
      } else {
        if (typeof node.localToWorld === "function") {
          // Palm center in procedural wristPivot local space (matches buildHandGeo + bouquet grip)
          tmpVecA.set(0, -0.042, 0.012);
          node.localToWorld(tmpVecA);
          ok = true;
        } else if (typeof node.getWorldPosition === "function") {
          node.getWorldPosition(tmpVecA);
          ok = true;
        }
      }
    } else if (mode === "glb" && glbWrap) {
      syncObjectWorldMatrix(glbWrap);
      var sign = resolved === "left" ? -1 : 1;
      tmpVecA.set(sign * 0.24, cfg.targetHeight * (resolved === heldBouquetSide ? 0.60 : 0.56), 0.24);
      if (typeof glbWrap.localToWorld === "function") {
        glbWrap.localToWorld(tmpVecA);
        ok = true;
      }
    }

    if (!ok || !isFinite(tmpVecA.x) || !isFinite(tmpVecA.y) || !isFinite(tmpVecA.z)) {
      tmpVecA.set(root.position.x, root.position.y + 0.92, root.position.z);
    }
    return writeVecResult(outVec, tmpVecA.x, tmpVecA.y, tmpVecA.z);
  }

  function getBouquetWorldPosition(outVec) {
    if (heldBouquetGroup && heldBouquetGroup.visible && heldFlowerItems.length > 0 && typeof heldBouquetGroup.getWorldPosition === "function") {
      syncObjectWorldMatrix(heldBouquetGroup);
      heldBouquetGroup.getWorldPosition(tmpVecA);
      if (isFinite(tmpVecA.x) && isFinite(tmpVecA.y) && isFinite(tmpVecA.z)) {
        return writeVecResult(outVec, tmpVecA.x, tmpVecA.y, tmpVecA.z);
      }
    }
    return getHandWorldPosition(heldBouquetSide, outVec);
  }

  function reattachHeldBouquetToProcedural() {
    if (!heldBouquetGroup || !parts || !parts.rightArm || !parts.rightArm.wrist) {
      heldBouquetAttachMode = "detached";
      heldBouquetSide = "right";
      heldBouquetHandNode = null;
      heldBouquetScaleComp = 1.0;
      return;
    }
    var wrist = parts.rightArm.wrist;
    var needsReset = (heldBouquetGroup.parent !== wrist || heldBouquetAttachMode !== "procedural-wrist");
    if (heldBouquetGroup.parent !== wrist) {
      if (heldBouquetGroup.parent) heldBouquetGroup.parent.remove(heldBouquetGroup);
      wrist.add(heldBouquetGroup);
    }
    heldBouquetAttachMode = "procedural-wrist";
    heldBouquetSide = "right";
    heldBouquetHandNode = wrist;
    heldBouquetScaleComp = 1.0;
    if (needsReset) {
      heldBouquetPosCur.set(0.004, -0.044, 0.036);
      heldBouquetRotCur.set(0.58, 0.0, 0.16);
      heldBouquetGroup.position.copy(heldBouquetPosCur);
      heldBouquetGroup.rotation.copy(heldBouquetRotCur);
    }
    heldBouquetGroup.scale.setScalar(Math.max(0.001, heldBouquetScaleCur) * heldBouquetScaleComp);
  }

  function attachHeldBouquetToGlb() {
    if (!heldBouquetGroup || !glbWrap || !glbRoot) return;
    var cfg = getConfig();
    glbRightHandNode = findGlbHandNode(glbRoot, "right", false);
    glbLeftHandNode = findGlbHandNode(glbRoot, "left", false);
    var handNode = findGlbRightHandNode(glbRoot);
    if (heldBouquetGroup.parent) heldBouquetGroup.parent.remove(heldBouquetGroup);

    if (handNode) {
      handNode.add(heldBouquetGroup);
      heldBouquetHandNode = handNode;
      heldBouquetAttachMode = "glb-bone";
      heldBouquetSide = detectGlbNodeSide(handNode);
      heldBouquetScaleComp = computeNodeScaleComp(handNode);
      heldBouquetPosCur.set(0.0, 0.02 * heldBouquetScaleComp, 0.03 * heldBouquetScaleComp);
      heldBouquetRotCur.set(0.42, 0.0, heldBouquetSide === "left" ? -0.08 : 0.08);
    } else {
      glbWrap.add(heldBouquetGroup);
      heldBouquetHandNode = glbWrap;
      heldBouquetAttachMode = "glb-fallback";
      heldBouquetSide = "right";
      heldBouquetScaleComp = 1.0;
      heldBouquetPosCur.set(0.24, cfg.targetHeight * 0.60, 0.24);
      heldBouquetRotCur.set(0.38, -0.22, -0.14);
    }
    heldBouquetGroup.position.copy(heldBouquetPosCur);
    heldBouquetGroup.rotation.copy(heldBouquetRotCur);
    heldBouquetGroup.scale.setScalar(Math.max(0.001, heldBouquetScaleCur) * heldBouquetScaleComp);
  }

  function applyRuffleFallback(geo, height, slopeHeight) {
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

  function buildHeldBouquetMeshes(items) {
    clearHeldBouquetMeshes(false);
    if (!heldBouquetGroup || !items || !items.length) return;

    var bApi = getBouquetApi();
    var cache = ensureBouquetAssetCache();
    var useApi = !!(bApi && cache && typeof bApi.buildFlowerHead === "function");
    var ruffleFn = (bApi && typeof bApi.applyWrapRuffle === "function") ? bApi.applyWrapRuffle : applyRuffleFallback;
    var theme = resolveWrapTheme(activeWrapKey);
    activeWrapKey = theme.key;
    applyWrapColorsImmediate(theme);

    heldOuterWrapMat = new THREE.MeshStandardMaterial({
      color: theme.outer,
      roughness: 0.74,
      metalness: 0.04,
      emissive: theme.emissive,
      emissiveIntensity: 0.25,
      side: THREE.DoubleSide
    });
    heldInnerWrapMat = new THREE.MeshStandardMaterial({
      color: theme.inner,
      roughness: 0.85,
      side: THREE.DoubleSide
    });
    heldRibbonMat = new THREE.MeshStandardMaterial({
      color: theme.ribbon,
      roughness: 0.36,
      metalness: 0.16,
      emissive: theme.ribbon,
      emissiveIntensity: 0.14
    });

    var stemMat = new THREE.MeshStandardMaterial({ color: 0x2f5f3c, roughness: 0.78 });
    var leafMat = new THREE.MeshStandardMaterial({ color: 0x45705a, roughness: 0.72, side: THREE.DoubleSide });
    var breathMat = new THREE.MeshStandardMaterial({ color: 0xfffaf6, roughness: 0.5, emissive: 0x443b3a, emissiveIntensity: 0.22 });

    // Scale Bouquet3D proportions cleanly to handheld palm size (ribbon waist anchored at y = 0)
    var holder = new THREE.Group();
    holder.name = "held-bouquet-holder";
    var unitScale = 0.112; // ~21cm collar width, ~25cm above palm
    holder.scale.setScalar(unitScale);
    holder.position.y = 1.24 * unitScale;

    var outerGeo = new THREE.CylinderGeometry(0.92, 0.22, 1.85, 24, 3, true);
    ruffleFn(outerGeo, 1.85, 0.14);
    var outerCone = new THREE.Mesh(outerGeo, heldOuterWrapMat);
    outerCone.position.y = -0.32;
    holder.add(outerCone);

    var innerGeo = new THREE.CylinderGeometry(0.84, 0.185, 1.72, 24, 3, true);
    ruffleFn(innerGeo, 1.72, 0.14);
    var innerCone = new THREE.Mesh(innerGeo, heldInnerWrapMat);
    innerCone.position.y = -0.22;
    holder.add(innerCone);

    var handleGeo = new THREE.CylinderGeometry(0.215, 0.34, 0.58, 18, 2, true);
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
    var handleSkirt = new THREE.Mesh(handleGeo, heldOuterWrapMat);
    handleSkirt.position.y = -1.53;
    holder.add(handleSkirt);

    // Compact lower stems emerging beneath the flared skirt handle
    var baseStemGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.72, 5);
    for (var st = 0; st < 5; st++) {
      var sta = (st / 5) * Math.PI * 2;
      var stem = new THREE.Mesh(baseStemGeo, stemMat);
      stem.position.set(Math.cos(sta) * 0.06, -1.56, Math.sin(sta) * 0.06);
      stem.rotation.set(Math.sin(sta) * 0.14, 0, -Math.cos(sta) * 0.14);
      holder.add(stem);
    }

    // Ribbon waist band + front double-loop bow + dainty tails
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.048, 10, 24), heldRibbonMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = -1.24;
    holder.add(band);

    var bowGrp = new THREE.Group();
    bowGrp.position.set(0, -1.24, 0.28);
    var knot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), heldRibbonMat);
    knot.scale.set(1.15, 0.85, 0.85);
    bowGrp.add(knot);
    var loopGeo = new THREE.TorusGeometry(0.135, 0.036, 8, 16);
    var tailGeo = new THREE.CylinderGeometry(0.024, 0.018, 0.44, 5);
    [-1, 1].forEach(function (side) {
      var loop = new THREE.Mesh(loopGeo, heldRibbonMat);
      loop.scale.set(1.25, 0.72, 0.48);
      loop.position.set(side * 0.165, 0.02, 0.015);
      loop.rotation.z = side * -0.25;
      loop.rotation.y = side * 0.2;
      bowGrp.add(loop);

      var tail = new THREE.Mesh(tailGeo, heldRibbonMat);
      tail.scale.set(1.0, 1.0, 0.45);
      tail.position.set(side * 0.12, -0.23, 0.045);
      tail.rotation.z = side * 0.34;
      tail.rotation.x = 0.14;
      bowGrp.add(tail);
    });
    holder.add(bowGrp);

    // Eucalyptus sprigs & delicate baby's breath filler around collar rim
    var rimLeafGeo = new THREE.CircleGeometry(0.13, 8);
    rimLeafGeo.scale(0.65, 1.35, 1);
    var bbGeo = new THREE.SphereGeometry(0.026, 5, 4);
    for (var e = 0; e < 8; e++) {
      var ea = (e / 8) * Math.PI * 2 + 0.18;
      var leaf = new THREE.Mesh(rimLeafGeo, leafMat);
      leaf.position.set(Math.cos(ea) * 0.66, 0.50 + (e % 2) * 0.08, Math.sin(ea) * 0.66);
      leaf.rotation.set(-0.55, -ea + Math.PI / 2, (e % 2 ? 0.3 : -0.3));
      holder.add(leaf);

      var bb = new THREE.Mesh(bbGeo, breathMat);
      bb.position.set(Math.cos(ea + 0.25) * 0.56, 0.70 + (e % 2) * 0.10, Math.sin(ea + 0.25) * 0.56);
      holder.add(bb);
    }

    // Species-accurate flower heads arranged in golden-angle phyllotaxis
    var n = items.length;
    var goldenAngle = 2.3999632;
    var stemGeo = new THREE.CylinderGeometry(0.015, 0.019, 1.4, 5);
    var fallbackCenterMat = null;

    for (var idx = 0; idx < n; idx++) {
      var fl = items[idx];
      var frac = n === 1 ? 0 : Math.sqrt((idx + 0.35) / n);
      var theta = idx * goldenAngle;
      var rad = frac * 0.56;
      var fx = Math.cos(theta) * rad;
      var fz = Math.sin(theta) * rad;
      var fy = 0.76 + (1 - frac) * 0.30 + (fl.species === "lavender" ? 0.05 : 0);

      var fStem = new THREE.Mesh(stemGeo, stemMat);
      fStem.position.set(fx * 0.55, fy - 0.70, fz * 0.55);
      fStem.rotation.set(fz * 0.36, 0, -fx * 0.36);
      holder.add(fStem);

      var head = null;
      if (useApi) {
        try {
          head = bApi.buildFlowerHead(fl.species, fl.color, cache);
        } catch (_) {
          head = null;
        }
      }
      if (!head) {
        if (!heldPetalGeo) heldPetalGeo = new THREE.SphereGeometry(0.12, 7, 6);
        if (!fallbackCenterMat) {
          fallbackCenterMat = new THREE.MeshStandardMaterial({ color: 0xfde29c, roughness: 0.5, emissive: 0x6b4f12, emissiveIntensity: 0.25 });
        }
        head = new THREE.Group();
        var fMat = new THREE.MeshStandardMaterial({
          color: fl.color,
          roughness: 0.44,
          emissive: fl.color,
          emissiveIntensity: 0.18
        });
        for (var pk = 0; pk < 5; pk++) {
          var pa = (pk / 5) * Math.PI * 2;
          var pt = new THREE.Mesh(heldPetalGeo, fMat);
          pt.scale.set(0.95, 0.62, 1.18);
          pt.position.set(Math.cos(pa) * 0.11, 0, Math.sin(pa) * 0.11);
          head.add(pt);
        }
        var core = new THREE.Mesh(heldPetalGeo, fallbackCenterMat);
        core.scale.setScalar(0.55);
        core.position.y = 0.06;
        head.add(core);
      }
      head.userData.flowerId = fl.id !== undefined ? fl.id : null;
      head.userData.species = fl.species;
      head.userData.color = fl.color;
      head.position.set(fx, fy, fz);
      head.rotation.x += fz * 0.62;
      head.rotation.z -= fx * 0.62;
      head.rotation.y += theta;
      var sc = n === 1 ? 1.36 : n <= 3 ? 1.24 : 1.12;
      head.scale.setScalar(sc);
      holder.add(head);
    }

    heldBouquetGroup.add(holder);
    heldBouquetGroup.visible = true;
    heldBouquetBuilt = true;
    heldBouquetUsesApi = useApi;
    heldBouquetPendingClear = false;
  }

  function setHeldFlowers(list, opts) {
    var prevCount = heldFlowerItems.length;
    var norm = normalizeHeldInput(list);
    var bApi = getBouquetApi();
    var canUseApi = !!(bApi && typeof bApi.createFlowerAssetCache === "function" && typeof bApi.buildFlowerHead === "function");
    var nextSig = buildFlowerSignature(norm.items, canUseApi);
    var immediate = !!(opts && opts.immediate);

    heldFlowerItems = norm.items;
    heldInputMode = norm.inputMode;
    heldFlowers = (norm.inputMode === "legacy")
      ? norm.legacySnapshot.slice()
      : norm.items.map(cloneFlowerItem);

    if (!heldBouquetGroup) {
      heldSignature = nextSig;
      return;
    }

    if (!norm.items.length) {
      heldSignature = nextSig;
      heldBouquetScaleTarget = 0.0;
      if (immediate || !heldBouquetBuilt || heldBouquetScaleCur <= 0.025) {
        clearHeldBouquetMeshes(true);
      } else {
        heldBouquetPendingClear = true;
      }
      emitEvent("character3d:bouquetchange", {
        count: 0,
        wrap: activeWrapKey,
        items: [],
        usesApi: heldBouquetUsesApi
      });
      return;
    }

    heldBouquetPendingClear = false;
    heldBouquetScaleTarget = 1.0;

    if (!heldBouquetBuilt || heldSignature !== nextSig) {
      buildHeldBouquetMeshes(norm.items);
      heldSignature = nextSig;
      if (immediate) {
        heldBouquetScaleCur = 1.0;
        heldBouquetScaleVel = 0.0;
        heldBouquetGroup.scale.setScalar(heldBouquetScaleComp);
      } else if (prevCount === 0 || heldBouquetScaleCur < 0.05) {
        heldBouquetScaleCur = 0.04;
        heldBouquetScaleVel = 3.2;
      } else if (norm.items.length > prevCount) {
        // Gentle celebratory bloom bounce when a new flower is added (clamped to avoid jitter)
        heldBouquetScaleVel = Math.min(3.2, heldBouquetScaleVel + 1.8);
      }
    }

    heldBouquetGroup.visible = true;
    emitEvent("character3d:bouquetchange", {
      count: norm.items.length,
      wrap: activeWrapKey,
      items: norm.items.map(cloneFlowerItem),
      usesApi: heldBouquetUsesApi
    });
  }

  function updateHeldBouquetVisuals(dt, actType, act) {
    if (!heldBouquetGroup) return;

    // 1. Smooth spring appearance / shrink-out disposal (zero allocations)
    if (heldBouquetBuilt || heldBouquetPendingClear) {
      var prevS = heldBouquetScaleCur;
      if (heldBouquetScaleTarget > 0.5) {
        heldBouquetScaleCur = stepSpring(heldBouquetScaleCur, heldBouquetScaleVel, 1.0, 95, 11.5, dt);
        heldBouquetScaleVel = stepSpring._vel;
        heldBouquetScaleCur = clamp(heldBouquetScaleCur, 0.001, 1.12);
        heldBouquetGroup.visible = true;
      } else {
        heldBouquetScaleCur = damp(heldBouquetScaleCur, 0.0, 14.0, dt);
        heldBouquetScaleVel = 0;
        if (heldBouquetPendingClear && heldBouquetScaleCur <= 0.025) {
          clearHeldBouquetMeshes(true);
          return;
        }
      }
      if (isFinite(heldBouquetScaleCur) && (Math.abs(heldBouquetScaleCur - prevS) > 0.0001 || heldBouquetScaleCur > 0.001)) {
        heldBouquetGroup.scale.setScalar(Math.max(0.001, heldBouquetScaleCur) * heldBouquetScaleComp);
      }
    }

    // 2. Smooth wrap theme color synchronization
    if (heldWrapBlendActive) {
      var wk = Math.min(1.0, dt * 8.0);
      heldWrapCur.outer.lerp(heldWrapTarget.outer, wk);
      heldWrapCur.inner.lerp(heldWrapTarget.inner, wk);
      heldWrapCur.ribbon.lerp(heldWrapTarget.ribbon, wk);
      heldWrapCur.emissive.lerp(heldWrapTarget.emissive, wk);
      if (heldOuterWrapMat) {
        heldOuterWrapMat.color.copy(heldWrapCur.outer);
        heldOuterWrapMat.emissive.copy(heldWrapCur.emissive);
      }
      if (heldInnerWrapMat) heldInnerWrapMat.color.copy(heldWrapCur.inner);
      if (heldRibbonMat) {
        heldRibbonMat.color.copy(heldWrapCur.ribbon);
        heldRibbonMat.emissive.copy(heldWrapCur.ribbon);
      }
      var dr = Math.abs(heldWrapCur.outer.r - heldWrapTarget.outer.r)
        + Math.abs(heldWrapCur.ribbon.r - heldWrapTarget.ribbon.r)
        + Math.abs(heldWrapCur.inner.b - heldWrapTarget.inner.b);
      if (dr < 0.004) {
        heldWrapCur.outer.copy(heldWrapTarget.outer);
        heldWrapCur.inner.copy(heldWrapTarget.inner);
        heldWrapCur.ribbon.copy(heldWrapTarget.ribbon);
        heldWrapCur.emissive.copy(heldWrapTarget.emissive);
        if (heldOuterWrapMat) {
          heldOuterWrapMat.color.copy(heldWrapCur.outer);
          heldOuterWrapMat.emissive.copy(heldWrapCur.emissive);
        }
        if (heldInnerWrapMat) heldInnerWrapMat.color.copy(heldWrapCur.inner);
        if (heldRibbonMat) {
          heldRibbonMat.color.copy(heldWrapCur.ribbon);
          heldRibbonMat.emissive.copy(heldWrapCur.ribbon);
        }
        heldWrapBlendActive = false;
      }
    }

    // 3. Reattach guard & stabilized wrist/hand orientation compensating arm motion
    if (heldBouquetHandNode && heldBouquetGroup.parent !== heldBouquetHandNode) {
      if (heldBouquetGroup.parent) heldBouquetGroup.parent.remove(heldBouquetGroup);
      heldBouquetHandNode.add(heldBouquetGroup);
    }

    var px, py, pz, rx, ry, rz;
    var sideSign = heldBouquetSide === "left" ? -1 : 1;
    if (heldBouquetAttachMode === "procedural-wrist") {
      px = 0.004; py = -0.044; pz = 0.036;
      rx = 0.58; ry = 0.0; rz = 0.16;
      if (actType === "admire" && act > 0) {
        px = lerp(px, 0.002, act);
        py = lerp(py, -0.042, act);
        pz = lerp(pz, 0.038, act);
        rx = lerp(rx, 0.96, act);
        ry = lerp(ry, -0.22, act);
        rz = lerp(rz, 0.18, act);
      } else if (actType === "present" && act > 0) {
        px = lerp(px, 0.002, act);
        py = lerp(py, -0.042, act);
        pz = lerp(pz, 0.040, act);
        rx = lerp(rx, 1.42, act);
        ry = lerp(ry, 0.0, act);
        rz = lerp(rz, 0.04, act);
      } else if (actType === "pick" && act > 0 && anim.pickHand !== heldBouquetSide) {
        // Bouquet held upright & clear while the free hand reaches for the next flower
        px = lerp(px, 0.002, act);
        py = lerp(py, -0.042, act);
        pz = lerp(pz, 0.038, act);
        rx = lerp(rx, 0.88, act);
        ry = lerp(ry, -0.12, act);
        rz = lerp(rz, 0.12, act);
      } else if (actType === "joy" && act > 0) {
        px = lerp(px, 0.004, act);
        py = lerp(py, -0.042, act);
        pz = lerp(pz, 0.038, act);
        rx = lerp(rx, 0.72, act);
        ry = lerp(ry, -0.06, act);
        rz = lerp(rz, 0.42, act);
      }
      heldBouquetPosCur.x = damp(heldBouquetPosCur.x, px, 10, dt);
      heldBouquetPosCur.y = damp(heldBouquetPosCur.y, py, 10, dt);
      heldBouquetPosCur.z = damp(heldBouquetPosCur.z, pz, 10, dt);
      heldBouquetRotCur.x = dampAngle(heldBouquetRotCur.x, rx, 10, dt);
      heldBouquetRotCur.y = dampAngle(heldBouquetRotCur.y, ry, 10, dt);
      heldBouquetRotCur.z = dampAngle(heldBouquetRotCur.z, rz, 10, dt);
      heldBouquetGroup.position.copy(heldBouquetPosCur);
      heldBouquetGroup.rotation.copy(heldBouquetRotCur);
    } else if (heldBouquetAttachMode === "glb-bone" && heldBouquetHandNode) {
      var liveComp = computeNodeScaleComp(heldBouquetHandNode);
      if (isFinite(liveComp) && liveComp > 0.001 && liveComp < 1000.0) {
        var relDrift = Math.abs(liveComp - heldBouquetScaleComp) / Math.max(0.001, heldBouquetScaleComp);
        if (relDrift > 0.02) {
          heldBouquetScaleComp = damp(heldBouquetScaleComp, liveComp, 10, dt);
          heldBouquetGroup.scale.setScalar(Math.max(0.001, heldBouquetScaleCur) * heldBouquetScaleComp);
        }
      }
      var sc = heldBouquetScaleComp;
      px = 0.0; py = 0.02 * sc; pz = 0.03 * sc;
      rx = 0.42; ry = 0.0; rz = 0.08 * sideSign;
      if (actType === "admire" && act > 0) {
        px = lerp(px, 0.0, act);
        py = lerp(py, 0.025 * sc, act);
        pz = lerp(pz, 0.035 * sc, act);
        rx = lerp(rx, 0.72, act);
        ry = lerp(ry, -0.18 * sideSign, act);
        rz = lerp(rz, 0.06 * sideSign, act);
      } else if (actType === "present" && act > 0) {
        px = lerp(px, 0.0, act);
        py = lerp(py, 0.02 * sc, act);
        pz = lerp(pz, 0.045 * sc, act);
        rx = lerp(rx, 1.05, act);
        ry = lerp(ry, 0.0, act);
        rz = lerp(rz, 0.02 * sideSign, act);
      } else if (actType === "pick" && act > 0 && anim.pickHand !== heldBouquetSide) {
        rx = lerp(rx, 0.68, act);
        ry = lerp(ry, -0.10 * sideSign, act);
      } else if (actType === "joy" && act > 0) {
        rx = lerp(rx, 0.56, act);
        rz = lerp(rz, 0.22 * sideSign, act);
      }
      heldBouquetPosCur.x = damp(heldBouquetPosCur.x, px, 10, dt);
      heldBouquetPosCur.y = damp(heldBouquetPosCur.y, py, 10, dt);
      heldBouquetPosCur.z = damp(heldBouquetPosCur.z, pz, 10, dt);
      heldBouquetRotCur.x = dampAngle(heldBouquetRotCur.x, rx, 10, dt);
      heldBouquetRotCur.y = dampAngle(heldBouquetRotCur.y, ry, 10, dt);
      heldBouquetRotCur.z = dampAngle(heldBouquetRotCur.z, rz, 10, dt);
      heldBouquetGroup.position.copy(heldBouquetPosCur);
      heldBouquetGroup.rotation.copy(heldBouquetRotCur);
    } else if (heldBouquetAttachMode === "glb-fallback") {
      var cfg = getConfig();
      px = 0.24 * sideSign; py = cfg.targetHeight * 0.60; pz = 0.24;
      rx = 0.38; ry = -0.22 * sideSign; rz = -0.14 * sideSign;
      if (actType === "admire" && act > 0) {
        px = lerp(px, 0.08 * sideSign, act);
        py = lerp(py, cfg.targetHeight * 0.72, act);
        pz = lerp(pz, 0.26, act);
        rx = lerp(rx, 0.22, act);
        ry = lerp(ry, -0.58 * sideSign, act);
      } else if (actType === "present" && act > 0) {
        px = lerp(px, 0.0, act);
        py = lerp(py, cfg.targetHeight * 0.64, act);
        pz = lerp(pz, 0.44, act);
        rx = lerp(rx, 0.56, act);
        ry = lerp(ry, 0.0, act);
        rz = lerp(rz, 0.0, act);
      } else if (actType === "pick" && act > 0 && anim.pickHand !== heldBouquetSide) {
        px = lerp(px, 0.22 * sideSign, act);
        py = lerp(py, cfg.targetHeight * 0.66, act);
        pz = lerp(pz, 0.22, act);
        rx = lerp(rx, 0.30, act);
      } else if (actType === "joy" && act > 0) {
        py = lerp(py, cfg.targetHeight * 0.65, act);
        rx = lerp(rx, 0.32, act);
      }
      heldBouquetPosCur.x = damp(heldBouquetPosCur.x, px, 10, dt);
      heldBouquetPosCur.y = damp(heldBouquetPosCur.y, py, 10, dt);
      heldBouquetPosCur.z = damp(heldBouquetPosCur.z, pz, 10, dt);
      heldBouquetRotCur.x = dampAngle(heldBouquetRotCur.x, rx, 10, dt);
      heldBouquetRotCur.y = dampAngle(heldBouquetRotCur.y, ry, 10, dt);
      heldBouquetRotCur.z = dampAngle(heldBouquetRotCur.z, rz, 10, dt);
      heldBouquetGroup.position.copy(heldBouquetPosCur);
      heldBouquetGroup.rotation.copy(heldBouquetRotCur);
    }
  }

  function onBouquetReady() {
    var bApi = getBouquetApi();
    if (bApi && typeof bApi.getWrap === "function") {
      syncBouquetWrap(bApi.getWrap(), { immediate: !heldBouquetBuilt, propagate: false });
    }
    if (heldFlowerItems.length && !heldBouquetUsesApi) {
      heldSignature = "";
      buildHeldBouquetMeshes(heldFlowerItems);
      heldSignature = buildFlowerSignature(heldFlowerItems, true);
      heldBouquetScaleTarget = 1.0;
    }
  }

  function onBouquetWrapChange(e) {
    var detail = e && e.detail ? e.detail : null;
    if (detail && detail.source === "character3d") return;
    var nextKey = detail && detail.key ? detail.key : null;
    if (nextKey) {
      syncBouquetWrap(nextKey, { immediate: false, propagate: false });
    }
  }

  function bindBouquetListeners() {
    if (bouquetListenersBound) return;
    document.addEventListener("bouquet3d:ready", onBouquetReady, false);
    document.addEventListener("bouquet3d:wrapchange", onBouquetWrapChange, false);
    bouquetListenersBound = true;
  }

  function unbindBouquetListeners() {
    if (!bouquetListenersBound) return;
    document.removeEventListener("bouquet3d:ready", onBouquetReady, false);
    document.removeEventListener("bouquet3d:wrapchange", onBouquetWrapChange, false);
    bouquetListenersBound = false;
  }

  /* ------------------------------------------------------------------------
     Locomotion & Behavior State Machine Helpers (Zero Allocations)
     ------------------------------------------------------------------------ */
  function getTransitionDuration(fromState, toState) {
    if (toState === "admire" || toState === "present") return 0.24;
    if (fromState === "admire" || fromState === "present") return 0.36;
    if (toState === "pick" || toState === "interact" || toState === "joy") return 0.18;
    if (fromState === "pick" || fromState === "interact" || fromState === "joy") return 0.32;
    if (fromState === "idle" && toState === "walk") return 0.28;
    if (fromState === "walk" && toState === "run") return 0.22;
    if (fromState === "run" && toState === "walk") return 0.28;
    if ((fromState === "walk" || fromState === "run") && toState === "stopping") return 0.26;
    if (fromState === "stopping" && toState === "idle") return 0.34;
    if (toState === "turning" || fromState === "turning") return 0.24;
    return 0.26;
  }

  function transitionState(nextState) {
    if (anim.state === nextState) return;
    var prev = anim.state;
    var transDur = getTransitionDuration(prev, nextState);
    anim.prevState = prev;
    anim.state = nextState;
    anim.stateTime = 0;
    anim.isTransitioning = true;
    anim.transitionTimer = transDur;
    anim.transitionDur = transDur;

    // Reset idle gestures whenever leaving calm idle
    if (nextState !== "idle") {
      anim.idleElapsed = 0;
      if (anim.idleVariant !== "calm") {
        anim.idleVariant = "calm";
        anim.idleVarWeight = 0;
        anim.idleVarElapsed = 0;
        anim.idleVarTimer = 2.8 + Math.random() * 2.4;
      }
    }

    // Subtle natural blink cue when shifting into expressive or resting states
    if (anim.blinkProg < 0 && (nextState === "joy" || nextState === "turning") && anim.blinkTimer > 0.6) {
      anim.blinkTimer = Math.min(anim.blinkTimer, 0.24);
    }

    emitEvent("character3d:statechange", {
      state: nextState,
      prevState: prev,
      idleVariant: anim.idleVariant,
      mode: mode
    });
  }

  function updateBehaviorState(dt, cfg, speed) {
    anim.stateTime += dt;
    if (anim.isTransitioning) {
      anim.transitionTimer = Math.max(0, anim.transitionTimer - dt);
      if (anim.transitionTimer <= 0) anim.isTransitioning = false;
    }

    // One-shot actions own the primary state until finished
    if (anim.actionTimer > 0 && anim.actionName) {
      var aState = (anim.actionName === "pick" || anim.actionName === "interact" || anim.actionName === "joy" ||
                    anim.actionName === "admire" || anim.actionName === "present")
        ? anim.actionName
        : "interact";
      transitionState(aState);
      return;
    }

    // Hysteresis prevents rapid idle <-> walk <-> run flicker on low speeds
    var isRunning = anim.state === "run" ? (anim.smoothSpeed > 4.0) : (anim.smoothSpeed > 4.6);
    var isMoving = (anim.state === "walk" || anim.state === "run")
      ? (anim.smoothSpeed > 0.16)
      : (anim.smoothSpeed > 0.28);
    var isTurning = Math.abs(anim.turnVel) > (anim.state === "turning" ? 0.55 : 0.90);

    if (anim.stopHoldTimer > 0) anim.stopHoldTimer = Math.max(0, anim.stopHoldTimer - dt);

    if (isMoving) {
      anim.stopHoldTimer = 0;
      transitionState(isRunning ? "run" : "walk");
    } else if (anim.stopSettle > 0.18 && (anim.prevState === "walk" || anim.prevState === "run" || anim.state === "stopping")) {
      if (anim.state !== "stopping") anim.stopHoldTimer = 0.28;
      transitionState("stopping");
    } else if (anim.state === "stopping" && anim.stopHoldTimer > 0) {
      // Remain briefly in stopping settle to prevent jitter
    } else if (isTurning) {
      transitionState("turning");
    } else {
      transitionState("idle");
    }

    // Schedule organic idle micro-gestures when resting calmly in idle
    if (anim.state === "idle") {
      anim.idleElapsed += dt;
      if (!cfg.idleGestures) {
        anim.idleVariant = "calm";
        anim.idleVarWeight = damp(anim.idleVarWeight, 0, 8, dt);
        return;
      }

      if (anim.idleVariant === "calm") {
        anim.idleVarWeight = damp(anim.idleVarWeight, 0, 7, dt);
        anim.idleVarTimer -= dt;
        if (anim.idleVarTimer <= 0 && anim.idleElapsed > 1.8) {
          // Pick a novel non-repeating gesture tailored to context
          var hasFlowers = heldFlowers.length > 0;
          var moodKey = anim.lastMoodKey || "midnight";
          var pool = [];
          for (var pi = 0; pi < IDLE_VARIANTS.length; pi++) {
            var cand = IDLE_VARIANTS[pi];
            if (cand === "bouquetAdmire" && !hasFlowers) continue;
            if (cand === anim.lastIdleVariant) continue;
            pool.push(cand);
          }
          // Slightly favor bouquetAdmire when holding flowers, softSigh in rain
          var pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : "lookAround";
          if (hasFlowers && anim.lastIdleVariant !== "bouquetAdmire" && Math.random() < 0.38) {
            pick = "bouquetAdmire";
          } else if (moodKey === "rain" && anim.lastIdleVariant !== "softSigh" && Math.random() < 0.32) {
            pick = "softSigh";
          }

          anim.idleVariant = pick;
          anim.lastIdleVariant = pick;
          anim.idleVarElapsed = 0;
          anim.idleVarDir = Math.random() < 0.5 ? -1 : 1;
          anim.idleVarDur = pick === "lookAround" ? 3.8
            : pick === "bouquetAdmire" ? 3.6
            : pick === "softSigh" ? 3.0
            : pick === "hairSwayCheck" ? 3.1
            : 2.9;

          // Cue a gentle gaze shift matching the chosen idle gesture
          if (pick === "lookAround") {
            anim.gazeTargetX = anim.idleVarDir * 0.0028;
            anim.gazeTargetY = 0.0005;
            anim.gazeTimer = 2.0;
          } else if (pick === "bouquetAdmire") {
            anim.gazeTargetX = 0.0018;
            anim.gazeTargetY = -0.0018;
            anim.gazeTimer = 2.4;
          } else if (pick === "skirtSmooth") {
            anim.gazeTargetX = 0.0008 * anim.idleVarDir;
            anim.gazeTargetY = -0.0015;
            anim.gazeTimer = 1.9;
          }
        }
      } else {
        anim.idleVarElapsed += dt;
        var vp = anim.idleVarElapsed / Math.max(0.5, anim.idleVarDur);
        if (vp >= 1.0) {
          anim.idleVariant = "calm";
          anim.idleVarWeight = 0;
          anim.idleVarElapsed = 0;
          // Slightly more serene pause during rain or midnight
          var baseGap = (anim.lastMoodKey === "rain") ? 5.0 : (anim.lastMoodKey === "golden") ? 3.4 : 4.2;
          anim.idleVarTimer = baseGap + Math.random() * 3.6;
        } else {
          // Smooth bell curve: gentle ramp-in, serene hold, soft ramp-out
          var targetW = vp < 0.28
            ? smoothstep(0, 0.28, vp)
            : vp > 0.72
              ? 1.0 - smoothstep(0.72, 1.0, vp)
              : 1.0;
          anim.idleVarWeight = damp(anim.idleVarWeight, targetW, 10, dt);
        }
      }
    } else {
      anim.idleVarWeight = damp(anim.idleVarWeight, 0, 10, dt);
    }
  }

  /* ------------------------------------------------------------------------
     Trigger One-Shot Interaction Animations (Pick / Interact / Joy)
     ------------------------------------------------------------------------ */
  function triggerAction(name, duration) {
    var actionKey = name || "interact";
    var fallbackDur = actionKey === "pick" ? 1.02
      : actionKey === "joy" ? 1.32
      : actionKey === "admire" ? 2.40
      : actionKey === "present" ? 2.60
      : 0.84;
    var dur = (typeof duration === "number" && duration > 0.1) ? duration : fallbackDur;

    if (mode === "glb" && actionMeta[actionKey] && actionMeta[actionKey].duration > 0.15) {
      dur = clamp(actionMeta[actionKey].duration, 0.40, 4.0);
    }

    // Cancel any active idle fidget gracefully so action takes over seamlessly
    anim.idleVariant = "calm";
    anim.idleVarWeight = 0;
    anim.idleVarElapsed = 0;
    anim.idleElapsed = 0;

    // Reset spin accumulators cleanly when starting/retriggering joy
    if (actionKey === "joy") {
      anim.spinOffset = 0;
      glbSpinOffset = 0;
    }

    if (actionKey === "pick") {
      anim.pickHand = getFreeHand();
    }

    anim.actionName = actionKey;
    anim.actionDur = dur;
    anim.actionTimer = dur;
    anim.actionPhase = 0;
    anim.actionStrength = 0;
    anim.actionBlendOutSent = false;

    var mappedState = (actionKey === "pick" || actionKey === "interact" || actionKey === "joy" ||
                       actionKey === "admire" || actionKey === "present")
      ? actionKey
      : "interact";
    transitionState(mappedState);

    if (mode === "glb" && actions[actionKey]) {
      playGlbAction(actionKey, false, true);
    }
  }

  /* ------------------------------------------------------------------------
     Dual-Foot + Broad Skirt Terrain-Aligned Contact Shadows
     ------------------------------------------------------------------------ */
  function updateContactShadows(player, crouchBoost) {
    if (!shadowMesh || !shadowMat) return;
    var getGY = (g3d && g3d.getGroundY) ? g3d.getGroundY : null;
    var groundY = getGY ? getGY(player.x, player.z) : player.y;
    var heightGap = Math.max(0, player.y - groundY);

    shadowMesh.position.y = Math.max(0.010, groundY - player.y + 0.014);

    // Subtle terrain slope tilt so broad shadow hugs mounds without clipping half-underground
    if (getGY) {
      var gxR = getGY(player.x + 0.24, player.z);
      var gxL = getGY(player.x - 0.24, player.z);
      var gzF = getGY(player.x, player.z + 0.24);
      var gzB = getGY(player.x, player.z - 0.24);
      var slopeX = clamp((gzF - gzB) / 0.48, -0.35, 0.35);
      var slopeZ = clamp((gxR - gxL) / 0.48, -0.35, 0.35);
      var cY = Math.cos(-root.rotation.y);
      var sY = Math.sin(-root.rotation.y);
      // Transform world slope into local shadow plane Euler tilt
      shadowMesh.rotation.x = -Math.PI / 2 + (slopeX * cY - slopeZ * sY);
      shadowMesh.rotation.y = (slopeX * sY + slopeZ * cY);
    }

    var sBase = clamp(1.0 - heightGap * 0.32 + crouchBoost * 0.14, 0.58, 1.18);
    shadowMesh.scale.set(sBase * 1.02, sBase * (1.0 + anim.moveBlend * 0.14), 1);
    shadowMat.opacity = clamp(curMood.shadowAlpha - heightGap * 0.46 + crouchBoost * 0.12, 0.20, 0.88);

    // Update individual foot shadows in procedural mode (zero allocations)
    var showFeet = (mode === "procedural" && footShadows.length === 2);
    for (var fi = 0; fi < footShadows.length; fi++) {
      var fs = footShadows[fi];
      fs.mesh.visible = showFeet;
      if (!showFeet || !fs.ankleObj) continue;

      fs.ankleObj.getWorldPosition(tmpVecA);
      var fGround = getGY ? getGY(tmpVecA.x, tmpVecA.z) : player.y;
      var rigScale = rigGroup ? rigGroup.scale.y : 1.0;
      var lift = Math.max(0, (tmpVecA.y - 0.072 * rigScale) - fGround);

      tmpLocal.copy(tmpVecA);
      root.worldToLocal(tmpLocal);
      fs.mesh.position.set(tmpLocal.x, Math.max(0.011, fGround - player.y + 0.015), tmpLocal.z + 0.032);
      var fScale = clamp(1.0 + lift * 1.8, 0.88, 1.38);
      fs.mesh.scale.set(fScale, fScale * 1.55, 1);
      fs.mat.opacity = clamp((curMood.shadowAlpha + 0.14) - lift * 3.8, 0.08, 0.82);
    }
  }

  /* ------------------------------------------------------------------------
     Per-Frame Update (Safe dt clamping, Teleport Recovery, Wind & Mood Sync)
     ------------------------------------------------------------------------ */
  function update(dt, player, windTime) {
    if (!root || !visible || !player) return;

    var cfg = getConfig();
    var safeDt = clamp(typeof dt === "number" && isFinite(dt) ? dt : 0.016, 0.001, 0.05);
    var wTime = (typeof windTime === "number" && isFinite(windTime)) ? windTime : 0;

    // Track environmental wind speed from garden3d.js windTime progression
    if (anim.prevWindTime >= 0) {
      var dW = wTime - anim.prevWindTime;
      if (dW >= 0 && dW < 1.0) {
        anim.estWindRate = lerp(anim.estWindRate, clamp(dW / safeDt, 0.25, 2.5), Math.min(1, safeDt * 3.0));
      }
    }
    anim.prevWindTime = wTime;

    var yawOffset = typeof window.GARDEN_CHARACTER_YAW_OFFSET === "number"
      ? window.GARDEN_CHARACTER_YAW_OFFSET
      : 0;

    var targetYaw = player.yaw + Math.PI + yawOffset;

    // Teleport guard: reset velocity & hair/skirt impulses on sudden jumps (> 3m)
    var teleported = false;
    if (anim.hasPrevPos) {
      var dx = player.x - anim.prevX;
      var dz = player.z - anim.prevZ;
      if (dx * dx + dz * dz > 9.0) {
        teleported = true;
      }
    }
    anim.prevX = player.x;
    anim.prevZ = player.z;
    anim.hasPrevPos = true;

    root.position.set(player.x, player.y, player.z);
    if (teleported) {
      anim.prevYaw = targetYaw;
      anim.turnVel = 0;
      anim.leanX = 0;
      anim.leanZ = 0;
      anim.headLagYaw = 0;
      anim.stopSettle = 0;
    } else {
      var yawDelta = wrapAngle(targetYaw - anim.prevYaw);
      anim.prevYaw = targetYaw;
      var rawTurnVel = clamp(yawDelta / safeDt, -10, 10);
      anim.turnVel = lerp(anim.turnVel, rawTurnVel, Math.min(1, safeDt * 10));
    }
    root.rotation.y = targetYaw;

    syncMoodEmissive(false, safeDt);

    var speed = Math.max(0, player.speed || 0);
    if (teleported) {
      anim.prevSpeed = speed;
      anim.smoothSpeed = speed;
      anim.stopSettle = 0;
      anim.stopMomentum = 0;
      anim.hairLagX = 0; anim.hairLagVelX = 0;
      anim.hairLagZ = 0; anim.hairLagVelZ = 0;
      anim.skirtLagZ = 0; anim.skirtLagVelZ = 0;
      anim.skirtFlareCur = 1.0; anim.skirtFlareVel = 0;
      anim.bowLagX = 0; anim.bowLagVelX = 0;
    } else {
      var decel = anim.prevSpeed - speed;
      if (anim.prevSpeed > 1.2 && decel > 0.72) {
        var boost = clamp(decel * 0.24, 0.12, 0.65);
        anim.stopSettle = clamp(anim.stopSettle + boost, 0, 1);
        anim.stopMomentum = clamp(anim.stopMomentum + boost * 1.1, 0, 1);
      }
      anim.stopSettle = damp(anim.stopSettle, 0, 3.8, safeDt);
      anim.stopMomentum = damp(anim.stopMomentum, 0, 4.6, safeDt);
      anim.prevSpeed = speed;
    }

    // Track turning direction cleanly for head lead / blink cue
    var tSign = Math.abs(anim.turnVel) > 0.9 ? (anim.turnVel > 0 ? 1 : -1) : 0;
    if (tSign !== 0 && tSign !== anim.prevTurnSign && anim.blinkProg < 0 && anim.blinkTimer > 0.8) {
      anim.blinkTimer = Math.min(anim.blinkTimer, 0.22);
    }
    anim.prevTurnSign = tSign;
    anim.turnDir = damp(anim.turnDir, clamp(anim.turnVel * 0.45, -1, 1), 6.0, safeDt);

    anim.smoothSpeed = damp(anim.smoothSpeed, speed, 10.5, safeDt);
    var targetMove = clamp(anim.smoothSpeed / 4.2, 0, 1);
    var targetRun = clamp((anim.smoothSpeed - 4.4) / 3.2, 0, 1);
    anim.moveBlend = damp(anim.moveBlend, targetMove, 9.0, safeDt);
    anim.runBlend = damp(anim.runBlend, targetRun, 8.0, safeDt);

    // Multi-harmonic calm breathing (slightly deeper after stopping from a run)
    var breathRate = lerp(1.55, 2.55, anim.runBlend * 0.75 + anim.stopSettle * 0.4);
    anim.breath += safeDt * breathRate;
    anim.breathSub += safeDt * 0.63;
    anim.weightPhase += safeDt * (anim.lastMoodKey === "rain" ? 0.46 : 0.56);
    if (anim.moveBlend > 0.02) {
      anim.cycle += safeDt * lerp(6.6, 12.0, anim.runBlend) * (0.45 + 0.55 * anim.moveBlend);
    }

    // Advance one-shot action timer using tailored smooth envelope
    if (anim.actionTimer > 0) {
      anim.actionTimer = Math.max(0, anim.actionTimer - safeDt);
      var p = 1 - anim.actionTimer / Math.max(0.01, anim.actionDur);
      anim.actionPhase = clamp(p, 0, 1);
      anim.actionStrength = evalActionEnvelope(anim.actionPhase, anim.actionName);

      // In GLB mode, begin smooth crossfade back into locomotion just before clip end
      if (mode === "glb" && !anim.actionBlendOutSent && anim.actionDur > 0.45 && anim.actionTimer <= 0.24) {
        anim.actionBlendOutSent = true;
        var exitTarget = getDesiredGlbLocomotion();
        if (exitTarget && exitTarget !== activeActionName) {
          playGlbAction(exitTarget, true, false);
        }
      }
    } else if (anim.actionName) {
      anim.actionStrength = 0;
      anim.actionPhase = 0;
      anim.actionName = "";
      anim.actionBlendOutSent = false;
      anim.spinOffset = 0;
      glbSpinOffset = 0;
    }

    updateBehaviorState(safeDt, cfg, speed);

    var crouchBoost = (anim.actionName === "pick" ? anim.actionStrength * 0.14 : 0);

    if (mode === "glb") {
      if (mixer) {
        updateGlbLocomotion(cfg, safeDt);
        mixer.update(safeDt);
      }
      updateGlbFallbackMotion(safeDt, wTime, cfg);
      updateHeldBouquetVisuals(safeDt, anim.actionName, anim.actionStrength);
      if (glbWrap) glbWrap.updateMatrixWorld(true);
      updateContactShadows(player, crouchBoost);
      return;
    }

    updateProceduralPose(safeDt, wTime, cfg);
    updateHeldBouquetVisuals(safeDt, anim.actionName, anim.actionStrength);
    // Update matrices lightly for accurate foot world-space shadow projection
    if (rigGroup) rigGroup.updateMatrixWorld(true);
    updateContactShadows(player, crouchBoost);
  }

  /* ------------------------------------------------------------------------
     Graceful Motion Layer for Static or Partially-Animated GLB Models
     ------------------------------------------------------------------------ */
  function updateGlbFallbackMotion(dt, windTime, cfg) {
    if (!glbWrap) return;

    var hasIdleClip = !!(mixer && actions.idle);
    var hasRunClip = !!(mixer && actions.run);
    var hasWalkClip = !!(mixer && actions.walk);
    var hasActiveMoveClip = (anim.runBlend > 0.42 && hasRunClip) || (anim.moveBlend > 0.14 && (hasWalkClip || hasRunClip));
    var hasPickClip = !!(mixer && actions.pick);
    var hasInteractClip = !!(mixer && actions.interact);
    var hasJoyClip = !!(mixer && actions.joy);
    var hasAdmireClip = !!(mixer && actions.admire);
    var hasPresentClip = !!(mixer && actions.present);

    var m = anim.moveBlend;
    var r = anim.runBlend;
    var c = anim.cycle;
    var act = anim.actionStrength;
    var actType = anim.actionName;
    var calmIdle = 1 - m;
    var varW = anim.idleVarWeight * calmIdle;

    var posY = 0;
    var rotX = 0;
    var targetRotY = 0;
    var rotZ = 0;
    var scY = 1;

    if (!hasIdleClip) {
      var breath = Math.sin(anim.breath) * 0.0072 + Math.sin(anim.breathSub) * 0.0024;
      scY = 1.0 + breath * (1 - m * 0.65);
      rotZ += Math.sin(anim.weightPhase) * 0.016 * calmIdle;
      targetRotY += Math.sin(windTime * 0.34) * 0.026 * calmIdle;
      if (anim.idleVariant === "lookAround" && varW > 0.01) {
        targetRotY += Math.sin(anim.idleVarElapsed * 1.15) * 0.11 * anim.idleVarDir * varW;
      } else if (anim.idleVariant === "bouquetAdmire" && varW > 0.01) {
        rotX += 0.055 * varW;
        targetRotY += 0.06 * varW;
      } else if (anim.idleVariant === "softSigh" && varW > 0.01) {
        scY += 0.004 * Math.sin(anim.idleVarElapsed * 1.7) * varW;
        rotX += 0.025 * varW;
      }
    }

    // Subtle organic turn lean and stopping recoil even when clips are present
    rotZ += clamp(-anim.turnVel * 0.016, -0.065, 0.065) * (hasActiveMoveClip ? 0.5 : 1.0);
    rotX += anim.stopMomentum * 0.032;
    posY -= anim.stopSettle * 0.012 * (hasIdleClip ? 0.45 : 1.0);

    if (!hasActiveMoveClip && m > 0.01) {
      var bob = Math.abs(Math.sin(c)) * lerp(0.028, 0.058, r) * m;
      posY += bob;
      rotX += lerp(0, 0.065, m) + r * 0.055;
      rotZ += clamp(-anim.turnVel * 0.024, -0.095, 0.095) + Math.sin(c) * 0.02 * m;
      targetRotY += Math.sin(c) * 0.038 * m;
    }

    var targetSpin = 0;
    if (actType === "pick" && act > 0 && !hasPickClip) {
      posY -= act * 0.125;
      rotX += act * 0.28;
    } else if (actType === "interact" && act > 0 && !hasInteractClip) {
      rotX += act * 0.095;
      rotZ += Math.sin(anim.actionPhase * Math.PI * 2) * 0.025 * act;
    } else if (actType === "joy" && act > 0 && !hasJoyClip) {
      targetSpin = easeInOutQuint(anim.actionPhase) * Math.PI * 2;
      posY += act * 0.088;
      rotX -= act * 0.04;
    } else if (actType === "admire" && act > 0 && !hasAdmireClip) {
      rotX += act * 0.075;
      targetRotY += act * 0.14;
      rotZ -= act * 0.035;
    } else if (actType === "present" && act > 0 && !hasPresentClip) {
      rotX += act * 0.12;
      posY -= act * 0.018;
      targetRotY -= act * 0.03;
    }

    var smoothLam = (cfg && cfg.smoothTransitions === false) ? 35 : 11;
    glbPosYCur = damp(glbPosYCur, posY, smoothLam + 2, dt);
    glbRotXCur = damp(glbRotXCur, rotX, smoothLam, dt);
    glbRotZCur = damp(glbRotZCur, rotZ, smoothLam, dt);
    glbScaleYCur = damp(glbScaleYCur, scY, smoothLam, dt);
    glbYawCur = dampAngle(glbYawCur, targetRotY, smoothLam, dt);

    if (actType === "joy" && !hasJoyClip) {
      glbSpinOffset = targetSpin;
    } else {
      glbSpinOffset = dampAngle(glbSpinOffset, 0, 12, dt);
    }

    glbWrap.position.y = glbPosYCur;
    glbWrap.rotation.x = glbRotXCur;
    glbWrap.rotation.y = glbYawCur + glbSpinOffset;
    glbWrap.rotation.z = glbRotZCur;
    glbWrap.scale.set(1, glbScaleYCur, 1);
  }

  /* ------------------------------------------------------------------------
     Natural Blink, Gaze Drift & State-Aware Micro-Expressions
     ------------------------------------------------------------------------ */
  function updateBlinkAndGaze(dt, cfg, m, actType, act) {
    if (!parts.eyelids || !parts.eyelids.length) return;

    var exprOn = cfg.expressionDynamics !== false;
    var hasFlowers = heldFlowers.length > 0;
    var varName = anim.idleVariant;
    var varW = anim.idleVarWeight * (1 - m);

    // Derive expressive target weights from current action / idle behavior / mood
    var targetSmile = hasFlowers ? 0.36 : (anim.lastMoodKey === "golden" ? 0.22 : 0.12);
    var targetFocus = 0;
    var targetCurious = 0;
    var targetRest = 0;
    var emotion = hasFlowers ? "warm" : "serene";

    if (exprOn) {
      if (actType === "joy") {
        targetSmile = 0.62 + act * 0.38;
        emotion = "joyful";
      } else if (actType === "interact") {
        targetSmile = 0.24 + act * 0.50;
        targetCurious = act * 0.28;
        emotion = "warm";
      } else if (actType === "pick") {
        targetSmile = 0.16;
        targetFocus = act * 0.85;
        emotion = "focused";
      } else if (actType === "admire") {
        targetSmile = lerp(targetSmile, 0.78, act);
        targetFocus = act * 0.42;
        emotion = "admiring";
      } else if (actType === "present") {
        targetSmile = lerp(targetSmile, 0.86, act);
        targetCurious = act * 0.16;
        emotion = "warm";
      } else if (varName === "bouquetAdmire" && varW > 0.05) {
        targetSmile = lerp(targetSmile, 0.72, varW);
        targetFocus = varW * 0.30;
        emotion = "warm";
      } else if (varName === "lookAround" && varW > 0.05) {
        targetCurious = varW * 0.85;
        emotion = "curious";
      } else if (varName === "softSigh" && varW > 0.05) {
        targetRest = varW * 0.80;
        targetSmile = lerp(targetSmile, 0.06, varW * 0.7);
        emotion = "restful";
      } else if (varName === "skirtSmooth" && varW > 0.05) {
        targetFocus = varW * 0.45;
        emotion = "serene";
      }
    }
    anim.emotion = emotion;

    anim.exprSmile = damp(anim.exprSmile, targetSmile, 5.2, dt);
    anim.exprFocus = damp(anim.exprFocus, targetFocus, 6.0, dt);
    anim.exprCurious = damp(anim.exprCurious, targetCurious, 5.5, dt);
    anim.exprRest = damp(anim.exprRest, targetRest, 4.2, dt);

    // Subtle serene eyelid rest/squint offset (never obscures iris when open)
    var openAngle = clamp(-0.78 + anim.exprSmile * 0.09 + anim.exprRest * 0.16 + anim.exprFocus * 0.06 - anim.exprCurious * 0.04, -0.82, -0.56);

    if (!cfg.blink) {
      for (var bi = 0; bi < parts.eyelids.length; bi++) {
        parts.eyelids[bi].rotation.x = openAngle;
      }
    } else {
      if (anim.blinkProg >= 0) {
        // Soft sigh blinks close slightly more gently
        var closeRate = anim.exprRest > 0.3 ? 5.8 : 8.6;
        var openRate = anim.exprRest > 0.3 ? 4.4 : 6.4;
        anim.blinkProg += dt * (anim.blinkProg < 1.0 ? closeRate : openRate);
        var closeCurve;
        if (anim.blinkProg < 1.0) {
          closeCurve = smoothstep(0, 1, anim.blinkProg);
        } else if (anim.blinkProg < 2.0) {
          closeCurve = 1.0 - smoothstep(0, 1, anim.blinkProg - 1.0);
        } else {
          closeCurve = 0;
          anim.blinkProg = -1;
          if (anim.blinkDouble) {
            anim.blinkDouble = false;
            anim.blinkTimer = 0.16;
          } else {
            anim.blinkTimer = 2.9 + Math.random() * 3.8;
            anim.blinkDouble = Math.random() < 0.22;
          }
        }
        var lidAngle = lerp(openAngle, 0.62, closeCurve);
        for (var li = 0; li < parts.eyelids.length; li++) {
          parts.eyelids[li].rotation.x = lidAngle;
        }
      } else {
        anim.blinkTimer -= dt;
        for (var oi = 0; oi < parts.eyelids.length; oi++) {
          parts.eyelids[oi].rotation.x = damp(parts.eyelids[oi].rotation.x, openAngle, 9.0, dt);
        }
        if (anim.blinkTimer <= 0) anim.blinkProg = 0;
      }
    }

    // Subtle iris gaze lead + context-aware eye target
    anim.gazeTimer -= dt;
    if (anim.gazeTimer <= 0) {
      anim.gazeTimer = 1.8 + Math.random() * 2.8;
      var amp = 1.0 - m * 0.58;
      anim.gazeTargetX = (Math.random() * 2 - 1) * 0.0020 * amp;
      anim.gazeTargetY = (Math.random() * 2 - 1) * 0.0012 * amp;
    }

    var gxOverride = anim.gazeTargetX;
    var gyOverride = anim.gazeTargetY;
    if (actType === "pick" && act > 0.05) {
      gxOverride = lerp(gxOverride, 0.0010, act);
      gyOverride = lerp(gyOverride, -0.0020, act);
    } else if (actType === "admire" && act > 0.05) {
      gxOverride = lerp(gxOverride, 0.0020, act);
      gyOverride = lerp(gyOverride, -0.0020, act);
    } else if (actType === "present" && act > 0.05) {
      gxOverride = lerp(gxOverride, 0.0, act);
      gyOverride = lerp(gyOverride, 0.0006, act);
    } else if (varName === "bouquetAdmire" && varW > 0.05) {
      gxOverride = lerp(gxOverride, 0.0018, varW);
      gyOverride = lerp(gyOverride, -0.0018, varW);
    } else if (varName === "lookAround" && varW > 0.05) {
      gxOverride = lerp(gxOverride, Math.sin(anim.idleVarElapsed * 1.15) * 0.0026 * anim.idleVarDir, varW);
      gyOverride = lerp(gyOverride, 0.0005, varW);
    }
    var turnLead = clamp(-anim.turnVel * 0.00058, -0.0023, 0.0023);
    anim.gazeX = damp(anim.gazeX, gxOverride + turnLead, 6.5, dt);
    anim.gazeY = damp(anim.gazeY, gyOverride, 6.5, dt);
    for (var gi = 0; gi < parts.eyePivots.length; gi++) {
      parts.eyePivots[gi].position.set(anim.gazeX, anim.gazeY, 0);
    }

    // Delicate brow lift (vertical only — zero pivot swing artifact) with gentle asymmetry on curious glance
    if (parts.brows) {
      var baseLift = anim.exprSmile * 0.0022
        + anim.exprCurious * 0.0015
        - anim.exprFocus * 0.0011
        - anim.exprRest * 0.0008
        + Math.sin(anim.breath * 0.6) * 0.00055;
      for (var bri = 0; bri < parts.brows.length; bri++) {
        var br = parts.brows[bri];
        var asym = (br.side === anim.idleVarDir ? 1 : -0.35) * anim.exprCurious * 0.00085;
        br.mesh.position.y = clamp(baseLift + asym, -0.0014, 0.0038);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Procedural Pose, Idle Gestures, Damped Transitions & Secondary Cloth
     ------------------------------------------------------------------------ */
  function updateProceduralPose(dt, windTime, cfg) {
    var m = anim.moveBlend;
    var r = anim.runBlend;
    var c = anim.cycle;
    var w = windTime;
    var calmIdle = 1 - m;
    var windFactor = clamp(anim.estWindRate * 0.72 + curMood.windAmp * 0.28, 0.45, 1.85);
    var act = anim.actionStrength;
    var actType = anim.actionName;
    var settle = anim.stopSettle;
    var stopMom = anim.stopMomentum;
    var smoothOn = cfg.smoothTransitions !== false;
    var moodRain = anim.lastMoodKey === "rain" ? 1 : 0;

    // Idle gesture parameters
    var varName = anim.idleVariant;
    var varW = anim.idleVarWeight * calmIdle;
    var varP = clamp(anim.idleVarElapsed / Math.max(0.5, anim.idleVarDur), 0, 1);
    var varDir = anim.idleVarDir;

    // Organic dual-harmonic breathing (primary chest + subtle slow sub-rhythm)
    var breathWave = Math.sin(anim.breath) * 0.78 + Math.sin(anim.breathSub) * 0.22;
    var breathLift = breathWave * (0.0095 + stopMom * 0.004) * (1 - m * 0.52);
    var sighBoost = (varName === "softSigh" && varW > 0.01) ? Math.sin(varP * Math.PI) * varW : 0;
    breathLift += sighBoost * 0.009;

    // Natural contrapposto weight shift with gentle figure-eight drift
    var idleSway = (Math.sin(anim.weightPhase) * 0.015 + Math.sin(anim.weightPhase * 2.0 + 0.6) * 0.003) * calmIdle;
    var stride = Math.sin(c) * lerp(0.40, 0.70, r) * m;
    var bob = Math.abs(Math.sin(c)) * lerp(0.030, 0.066, r) * m;

    // Action posture targets
    var crouch = actType === "pick" ? act * 0.23 : (actType === "present" ? act * 0.025 : 0);
    var joyLift = actType === "joy" ? Math.sin(anim.actionPhase * Math.PI) * 0.032 : 0;
    var targetSpin = actType === "joy" ? easeInOutQuint(anim.actionPhase) * Math.PI * 2 : 0;

    // Target hip position & orientation (subtle opposing hipZ keeps idle feet grounded)
    var tHipsY = 0.89 + bob - crouch + joyLift - settle * 0.020 - sighBoost * 0.008;
    var tHipsX = idleSway;
    var tHipsRotY = Math.sin(c) * 0.088 * m + Math.sin(anim.weightPhase * 0.5) * 0.032 * calmIdle;
    var tHipsRotZ = Math.cos(c) * 0.052 * m - idleSway * 1.45;
    if (varName === "skirtSmooth" && varW > 0.01) {
      tHipsRotY += 0.06 * varDir * varW;
    }

    // Target torso lean, twist & breathing lift
    var leanTargetX = lerp(0.0, 0.076, m) + r * 0.082
      + (actType === "pick" ? act * 0.34 : 0)
      + (actType === "joy" ? -act * 0.06 : 0)
      + (actType === "admire" ? act * 0.065 : 0)
      + (actType === "present" ? act * 0.11 : 0)
      + stopMom * 0.058
      + moodRain * 0.022 * calmIdle;
    var leanTargetZ = clamp(-anim.turnVel * 0.028, -0.125, 0.125) + idleSway * 1.15;
    anim.leanX = damp(anim.leanX, leanTargetX, smoothOn ? 8.5 : 35, dt);
    anim.leanZ = damp(anim.leanZ, leanTargetZ, smoothOn ? 7.5 : 35, dt);

    var tTorsoRotX = anim.leanX + breathLift * 1.25 - sighBoost * 0.035;
    var tTorsoRotZ = anim.leanZ + (varName === "hairSwayCheck" ? 0.035 * varDir * varW : 0);
    var tTorsoRotY = -Math.sin(c) * 0.058 * m - Math.sin(anim.weightPhase * 0.5) * 0.020 * calmIdle;
    if (actType === "admire" && act > 0) {
      tTorsoRotY += act * 0.10;
    } else if (actType === "present" && act > 0) {
      tTorsoRotY -= act * 0.04;
    }
    if (varName === "lookAround" && varW > 0.01) {
      tTorsoRotY += Math.sin(varP * Math.PI * 1.5) * 0.065 * varDir * varW;
    } else if (varName === "bouquetAdmire" && varW > 0.01) {
      tTorsoRotX += 0.045 * varW;
      tTorsoRotY += 0.075 * varW;
    }
    var tTorsoPosY = 0.08 + breathLift;

    // Legs + natural heel-to-toe roll + subtle idle contrapposto grounding counter-roll
    var tLHipX = stride;
    var tRHipX = -stride;
    var tLHipZ = tHipsRotZ * -0.78 * calmIdle;
    var tRHipZ = tHipsRotZ * -0.78 * calmIdle;
    var tLKneeX = Math.max(0, -stride * lerp(0.72, 1.15, r)) + crouch * 1.08 + settle * 0.08 * calmIdle;
    var tRKneeX = Math.max(0, stride * lerp(0.72, 1.15, r)) + crouch * 1.08 + settle * 0.08 * calmIdle;
    var tLAnkleX = cfg.footRoll ? clamp(-stride * 0.42 - tLKneeX * 0.24, -0.40, 0.36) * m : 0;
    var tRAnkleX = cfg.footRoll ? clamp(stride * 0.42 - tRKneeX * 0.24, -0.40, 0.36) * m : 0;

    // Arms & articulated wrists (breath swell, bouquet carry & calm idle gestures)
    var holdLift = heldFlowers.length > 0 ? 0.56 : 0;
    var armBreath = Math.sin(anim.breath * 0.90 - 0.35);
    var tLArmX = -stride * lerp(0.55, 0.88, r) + armBreath * 0.032 - moodRain * 0.04 * calmIdle;
    var tRArmX = stride * lerp(0.55, 0.88, r) * (1 - holdLift * 0.72) - holdLift * 0.54 + armBreath * 0.024 * (1 - holdLift);
    var tLArmZ = 0.068 + m * 0.05 + r * 0.07 + Math.max(0, breathWave) * 0.018 * calmIdle + sighBoost * 0.028;
    var tRArmZ = -0.068 - m * 0.05 - r * 0.07 - Math.max(0, breathWave) * 0.014 * calmIdle - sighBoost * 0.024;
    var tLElbowX = -0.18 - m * lerp(0.14, 0.44, r) - moodRain * 0.08 * calmIdle;
    var tRElbowX = -0.18 - m * lerp(0.16, 0.54, r) - holdLift * 0.62;
    var tLWristX = Math.sin(anim.breath * 0.86 - 0.65) * 0.065;
    var tRWristX = holdLift * 0.20 + Math.sin(anim.breath * 0.86 - 0.65) * 0.042 * (1 - holdLift);
    var tLWristZ = Math.sin(anim.weightPhase * 0.8) * 0.028 * calmIdle;
    var tRWristZ = -Math.sin(anim.weightPhase * 0.8) * 0.020 * calmIdle * (1 - holdLift);

    // Subtle idle gesture hand motion (strictly clear of torso/face to avoid clipping)
    if (act <= 0.01 && varW > 0.01) {
      if (varName === "bouquetAdmire") {
        tRArmX = lerp(tRArmX, -0.78, varW);
        tRElbowX = lerp(tRElbowX, -1.04, varW);
        tRWristX = lerp(tRWristX, 0.28, varW);
        tRArmZ = lerp(tRArmZ, 0.06, varW);
      } else if (varName === "skirtSmooth") {
        var sweep = Math.sin(varP * Math.PI * 2);
        if (varDir < 0 || !heldFlowers.length) {
          tLArmX = lerp(tLArmX, -0.22 + sweep * 0.08, varW);
          tLArmZ = lerp(tLArmZ, 0.22 + Math.abs(sweep) * 0.06, varW);
          tLElbowX = lerp(tLElbowX, -0.34, varW);
          tLWristX = lerp(tLWristX, 0.14, varW);
        } else {
          tLArmX = lerp(tLArmX, -0.18 + sweep * 0.07, varW);
          tLArmZ = lerp(tLArmZ, 0.20, varW);
          tLElbowX = lerp(tLElbowX, -0.30, varW);
        }
      } else if (varName === "hairSwayCheck") {
        tLArmX = lerp(tLArmX, -0.46, varW);
        tLArmZ = lerp(tLArmZ, 0.24, varW);
        tLElbowX = lerp(tLElbowX, -0.96, varW);
        tLWristZ = lerp(tLWristZ, -0.14, varW);
      } else if (varName === "softSigh") {
        tLElbowX -= sighBoost * 0.12;
      }
    }

    // One-shot expressive actions override smoothly via damped pose blending
    if (actType === "pick" && act > 0) {
      if (anim.pickHand === "left") {
        // Reach with the free left hand while steadying the held bouquet in the right hand
        tLArmX = lerp(tLArmX, -0.96, act);
        tLElbowX = lerp(tLElbowX, -0.22, act);
        tLWristX = lerp(tLWristX, 0.26, act);
        tLArmZ = lerp(tLArmZ, 0.12, act);
        tRArmX = lerp(tRArmX, -0.60, act);
        tRElbowX = lerp(tRElbowX, -0.96, act);
        tRWristX = lerp(tRWristX, 0.26, act);
        tRArmZ = lerp(tRArmZ, 0.04, act);
        tRWristZ = lerp(tRWristZ, 0.08, act);
      } else {
        tRArmX = lerp(tRArmX, -0.96, act);
        tRElbowX = lerp(tRElbowX, -0.22, act);
        tRWristX = lerp(tRWristX, 0.26, act);
        tLArmX = lerp(tLArmX, 0.14, act * 0.65);
        tLArmZ = lerp(tLArmZ, 0.18, act);
      }
    } else if (actType === "interact" && act > 0) {
      var wave = Math.sin(anim.actionPhase * Math.PI * 2.5) * 0.10 * act;
      tRArmX = lerp(tRArmX, -0.78, act);
      tRElbowX = lerp(tRElbowX, -0.48 + wave * 0.5, act);
      tRArmZ = lerp(tRArmZ, -0.18 + wave, act);
      tRWristX = lerp(tRWristX, 0.16, act);
      tLArmZ = lerp(tLArmZ, 0.13, act);
    } else if (actType === "joy" && act > 0) {
      tLArmX = lerp(tLArmX, -0.42, act);
      tRArmX = lerp(tRArmX, -0.42, act);
      tLArmZ = lerp(tLArmZ, 0.58, act);
      tRArmZ = lerp(tRArmZ, -0.58, act);
      tLElbowX = lerp(tLElbowX, -0.32, act);
      tRElbowX = lerp(tRElbowX, -0.32, act);
      tLWristX = lerp(tLWristX, 0.16, act);
      tRWristX = lerp(tRWristX, 0.18, act);
    } else if (actType === "admire" && act > 0) {
      tRArmX = lerp(tRArmX, -0.58, act);
      tRElbowX = lerp(tRElbowX, -1.04, act);
      tRArmZ = lerp(tRArmZ, 0.08, act);
      tRWristX = lerp(tRWristX, 0.22, act);
      tRWristZ = lerp(tRWristZ, 0.10, act);
      tLArmX = lerp(tLArmX, -0.34, act);
      tLElbowX = lerp(tLElbowX, -0.62, act);
      tLArmZ = lerp(tLArmZ, 0.16, act);
      tLWristX = lerp(tLWristX, 0.10, act);
    } else if (actType === "present" && act > 0) {
      tRArmX = lerp(tRArmX, -0.96, act);
      tRElbowX = lerp(tRElbowX, -0.34, act);
      tRArmZ = lerp(tRArmZ, 0.10, act);
      tRWristX = lerp(tRWristX, 0.10, act);
      tRWristZ = lerp(tRWristZ, -0.04, act);
      tLArmX = lerp(tLArmX, -0.58, act);
      tLElbowX = lerp(tLElbowX, -0.56, act);
      tLArmZ = lerp(tLArmZ, -0.04, act);
      tLWristX = lerp(tLWristX, 0.14, act);
    }

    // Head look-around, turn lead & expressive gesture tilt
    anim.headLagYaw = damp(anim.headLagYaw, clamp(-anim.turnVel * 0.048, -0.20, 0.20), 6.5, dt);
    var tHeadY = Math.sin(w * 0.34) * 0.082 * (1 - m * 0.58) + anim.headLagYaw;
    var tHeadX = -0.028 + Math.sin(anim.breath * 0.58) * 0.022 + stopMom * 0.024;
    var tHeadZ = Math.sin(w * 0.45) * 0.022 - idleSway * 0.72;

    if (actType === "pick" && act > 0) {
      tHeadX = lerp(tHeadX, 0.26, act);
      tHeadY = lerp(tHeadY, anim.pickHand === "left" ? -0.10 : 0.08, act);
    } else if (actType === "interact" && act > 0) {
      tHeadX = lerp(tHeadX, -0.05, act);
      tHeadZ = lerp(tHeadZ, 0.055, act);
    } else if (actType === "joy" && act > 0) {
      tHeadX = lerp(tHeadX, -0.09, act);
      tHeadZ = lerp(tHeadZ, 0.06, act);
    } else if (actType === "admire" && act > 0) {
      tHeadX = lerp(tHeadX, 0.24, act);
      tHeadY = lerp(tHeadY, 0.16, act);
      tHeadZ = lerp(tHeadZ, -0.08, act);
    } else if (actType === "present" && act > 0) {
      tHeadX = lerp(tHeadX, -0.07, act);
      tHeadZ = lerp(tHeadZ, 0.05, act);
    } else if (varW > 0.01) {
      if (varName === "lookAround") {
        tHeadY += Math.sin(varP * Math.PI * 1.65) * 0.24 * varDir * varW;
        tHeadX += -0.03 * Math.sin(varP * Math.PI) * varW;
        tHeadZ += 0.045 * varDir * varW;
      } else if (varName === "bouquetAdmire") {
        tHeadX += 0.22 * varW;
        tHeadY += 0.14 * varW;
        tHeadZ += -0.065 * varW;
      } else if (varName === "skirtSmooth") {
        tHeadX += 0.16 * varW;
        tHeadY += 0.08 * varDir * varW;
      } else if (varName === "hairSwayCheck") {
        tHeadZ += 0.095 * varDir * varW;
        tHeadY += -0.09 * varDir * varW;
      } else if (varName === "softSigh") {
        tHeadX += (-0.045 + Math.max(0, varP - 0.45) * 0.16) * varW;
      }
    }

    // Apply smooth exponential damping across the whole pose (instant on first frame)
    if (!pose.initialized || !smoothOn) {
      pose.hipsY = tHipsY; pose.hipsX = tHipsX; pose.hipsRotY = tHipsRotY; pose.hipsRotZ = tHipsRotZ;
      pose.torsoRotX = tTorsoRotX; pose.torsoRotY = tTorsoRotY; pose.torsoRotZ = tTorsoRotZ; pose.torsoPosY = tTorsoPosY;
      pose.lHipX = tLHipX; pose.rHipX = tRHipX; pose.lHipZ = tLHipZ; pose.rHipZ = tRHipZ;
      pose.lKneeX = tLKneeX; pose.rKneeX = tRKneeX; pose.lAnkleX = tLAnkleX; pose.rAnkleX = tRAnkleX;
      pose.lArmX = tLArmX; pose.rArmX = tRArmX; pose.lArmZ = tLArmZ; pose.rArmZ = tRArmZ;
      pose.lElbowX = tLElbowX; pose.rElbowX = tRElbowX;
      pose.lWristX = tLWristX; pose.rWristX = tRWristX; pose.lWristZ = tLWristZ; pose.rWristZ = tRWristZ;
      pose.headRotX = tHeadX; pose.headRotY = tHeadY; pose.headRotZ = tHeadZ;
      pose.initialized = true;
    } else {
      var lamBody = 12.5;
      var lamLimb = act > 0.02 ? 13.5 : 10.5;
      var lamHead = 8.5;
      pose.hipsY = damp(pose.hipsY, tHipsY, lamBody, dt);
      pose.hipsX = damp(pose.hipsX, tHipsX, 9.0, dt);
      pose.hipsRotY = dampAngle(pose.hipsRotY, tHipsRotY, lamBody, dt);
      pose.hipsRotZ = damp(pose.hipsRotZ, tHipsRotZ, lamBody, dt);
      pose.torsoRotX = damp(pose.torsoRotX, tTorsoRotX, lamBody, dt);
      pose.torsoRotY = damp(pose.torsoRotY, tTorsoRotY, 10.5, dt);
      pose.torsoRotZ = damp(pose.torsoRotZ, tTorsoRotZ, 10.5, dt);
      pose.torsoPosY = damp(pose.torsoPosY, tTorsoPosY, 14.0, dt);
      pose.lHipX = damp(pose.lHipX, tLHipX, 14.5, dt);
      pose.rHipX = damp(pose.rHipX, tRHipX, 14.5, dt);
      pose.lHipZ = damp(pose.lHipZ, tLHipZ, 10.0, dt);
      pose.rHipZ = damp(pose.rHipZ, tRHipZ, 10.0, dt);
      pose.lKneeX = damp(pose.lKneeX, tLKneeX, 14.5, dt);
      pose.rKneeX = damp(pose.rKneeX, tRKneeX, 14.5, dt);
      pose.lAnkleX = damp(pose.lAnkleX, tLAnkleX, 14.5, dt);
      pose.rAnkleX = damp(pose.rAnkleX, tRAnkleX, 14.5, dt);
      pose.lArmX = damp(pose.lArmX, tLArmX, lamLimb, dt);
      pose.rArmX = damp(pose.rArmX, tRArmX, lamLimb, dt);
      pose.lArmZ = damp(pose.lArmZ, tLArmZ, lamLimb, dt);
      pose.rArmZ = damp(pose.rArmZ, tRArmZ, lamLimb, dt);
      pose.lElbowX = damp(pose.lElbowX, tLElbowX, lamLimb, dt);
      pose.rElbowX = damp(pose.rElbowX, tRElbowX, lamLimb, dt);
      pose.lWristX = damp(pose.lWristX, tLWristX, 10.5, dt);
      pose.rWristX = damp(pose.rWristX, tRWristX, 10.5, dt);
      pose.lWristZ = damp(pose.lWristZ, tLWristZ, 10.5, dt);
      pose.rWristZ = damp(pose.rWristZ, tRWristZ, 10.5, dt);
      pose.headRotX = damp(pose.headRotX, tHeadX, lamHead, dt);
      pose.headRotY = damp(pose.headRotY, tHeadY, lamHead, dt);
      pose.headRotZ = damp(pose.headRotZ, tHeadZ, lamHead, dt);
    }

    if (actType === "joy") {
      anim.spinOffset = targetSpin;
    } else {
      anim.spinOffset = dampAngle(anim.spinOffset, 0, 12.0, dt);
    }

    // Write damped pose values into scene pivots
    parts.hips.position.y = pose.hipsY;
    parts.hips.position.x = pose.hipsX;
    parts.hips.rotation.y = pose.hipsRotY + anim.spinOffset;
    parts.hips.rotation.z = pose.hipsRotZ;

    parts.torso.rotation.x = pose.torsoRotX;
    parts.torso.rotation.z = pose.torsoRotZ;
    parts.torso.rotation.y = pose.torsoRotY;
    parts.torso.position.y = pose.torsoPosY;

    parts.leftLeg.hip.rotation.x = pose.lHipX;
    parts.rightLeg.hip.rotation.x = pose.rHipX;
    parts.leftLeg.hip.rotation.z = pose.lHipZ;
    parts.rightLeg.hip.rotation.z = pose.rHipZ;
    parts.leftLeg.knee.rotation.x = pose.lKneeX;
    parts.rightLeg.knee.rotation.x = pose.rKneeX;
    parts.leftLeg.ankle.rotation.x = pose.lAnkleX;
    parts.rightLeg.ankle.rotation.x = pose.rAnkleX;

    parts.leftArm.shoulder.rotation.x = pose.lArmX;
    parts.rightArm.shoulder.rotation.x = pose.rArmX;
    parts.leftArm.shoulder.rotation.z = pose.lArmZ;
    parts.rightArm.shoulder.rotation.z = pose.rArmZ;
    parts.leftArm.elbow.rotation.x = pose.lElbowX;
    parts.rightArm.elbow.rotation.x = pose.rElbowX;
    if (parts.leftArm.wrist) {
      parts.leftArm.wrist.rotation.x = pose.lWristX;
      parts.leftArm.wrist.rotation.z = pose.lWristZ;
    }
    if (parts.rightArm.wrist) {
      parts.rightArm.wrist.rotation.x = pose.rWristX;
      parts.rightArm.wrist.rotation.z = pose.rWristZ;
    }

    parts.head.rotation.y = pose.headRotY;
    parts.head.rotation.x = pose.headRotX;
    parts.head.rotation.z = pose.headRotZ;

    updateBlinkAndGaze(dt, cfg, m, actType, act);

    // Secondary spring-damped wind-responsive hair cascade
    if (cfg.hairPhysics) {
      var targetHairX = lerp(0.06, 0.42, m) + r * 0.26 + Math.sin(c * 2) * 0.045 * m + stopMom * 0.16;
      var targetHairZ = clamp(anim.turnVel * 0.064, -0.24, 0.24) + (actType === "joy" ? act * 0.10 : 0);
      anim.hairLagX = stepSpring(anim.hairLagX, anim.hairLagVelX, targetHairX, 34, 8.5, dt);
      anim.hairLagVelX = stepSpring._vel;
      anim.hairLagZ = stepSpring(anim.hairLagZ, anim.hairLagVelZ, targetHairZ, 30, 8.0, dt);
      anim.hairLagVelZ = stepSpring._vel;

      var hairWindX = (Math.sin(w * 1.45) * 0.058 + Math.cos(w * 0.85) * 0.028) * windFactor;
      var hairWindZ = (Math.sin(w * 1.15 + 0.6) * 0.072) * windFactor + anim.hairLagZ;

      parts.hairTop.rotation.x = anim.hairLagX * 0.50 + hairWindX;
      parts.hairTop.rotation.z = hairWindZ * 0.42;
      parts.hairMid.rotation.x = anim.hairLagX * 0.48 + Math.sin(w * 1.88 - 0.8) * 0.082 * windFactor;
      parts.hairMid.rotation.z = hairWindZ * 0.70;
      parts.hairLow.rotation.x = anim.hairLagX * 0.44 + Math.sin(w * 2.18 - 1.4) * 0.115 * windFactor;
      parts.hairLow.rotation.z = hairWindZ * 0.96;

      if (parts.tendrils) {
        for (var ti = 0; ti < parts.tendrils.length; ti++) {
          var td = parts.tendrils[ti];
          td.pivot.rotation.x = anim.hairLagX * 0.34 + Math.sin(w * 1.55 + td.side) * 0.052 * windFactor + settle * 0.06;
          td.pivot.rotation.z = anim.hairLagZ * 0.56 + Math.sin(w * 1.2 + td.side * 0.7) * 0.038 * windFactor;
        }
      }
    }

    if (parts.backBow) {
      var targetBowX = Math.sin(c * 2) * 0.06 * m + stopMom * 0.14 + (actType === "joy" ? act * 0.10 : 0);
      anim.bowLagX = stepSpring(anim.bowLagX, anim.bowLagVelX, targetBowX, 38, 9.0, dt);
      anim.bowLagVelX = stepSpring._vel;
      parts.backBow.rotation.x = anim.bowLagX + Math.sin(w * 1.48) * 0.048 * windFactor;
      parts.backBow.rotation.z = cfg.hairPhysics ? (anim.hairLagZ * 0.48) : clamp(anim.turnVel * 0.03, -0.14, 0.14);
    }

    // Zero-allocation spring-smoothed silk-jacquard skirt & lace overskirt cloth wave
    if (cfg.skirtWave && skirtGeo && skirtBasePos) {
      var targetFlare = 1.0 + m * 0.068 + r * 0.095 + (actType === "joy" ? act * 0.25 : 0) + settle * 0.05;
      var targetTrailZ = -lerp(0.0, 0.14, m) - r * 0.11 + stopMom * 0.06;
      anim.skirtFlareCur = stepSpring(anim.skirtFlareCur, anim.skirtFlareVel, targetFlare, 32, 8.8, dt);
      anim.skirtFlareVel = stepSpring._vel;
      anim.skirtLagZ = stepSpring(anim.skirtLagZ, anim.skirtLagVelZ, targetTrailZ, 30, 8.5, dt);
      anim.skirtLagVelZ = stepSpring._vel;

      var arr = skirtGeo.attributes.position.array;
      var flareDelta = anim.skirtFlareCur - 1.0;
      var trailZ = anim.skirtLagZ;
      var sideSwing = clamp(anim.turnVel * 0.038, -0.16, 0.16) + anim.hairLagZ * 0.18;
      var sinC = Math.sin(c);
      var wAmp = 0.028 * windFactor;
      var wCosAmp = 0.024 * windFactor;

      for (var i = 0; i < skirtVertCount; i++) {
        var d = skirtDropArr[i];
        var d2 = skirtDrop2Arr[i];
        var idx = i * 3;
        var ang = skirtAngArr[i];

        var wave = Math.sin(w * 1.75 + ang * 3.0 - d * 3.4) * wAmp * d2;
        var strideKick = sinC * skirtSinAngArr[i] * 0.028 * m * d;
        var radialScale = 1.0 + flareDelta * d2;

        arr[idx] = skirtBasePos[idx] * radialScale + (wave * 0.86 + sideSwing * d2 + strideKick);
        arr[idx + 1] = skirtBasePos[idx + 1] + (wave > 0 ? wave : -wave) * 0.12;
        arr[idx + 2] = skirtBasePos[idx + 2] * radialScale + trailZ * d2 + Math.cos(w * 1.42 + ang * 2.0) * wCosAmp * d2;
      }
      skirtGeo.attributes.position.needsUpdate = true;
      skirtNormalFrame = (skirtNormalFrame + 1) & 1; // every 2nd frame: silky smooth shading, half the CPU cost
      if (skirtNormalFrame === 0) {
        skirtGeo.computeVertexNormals();
      }

      if (laceGeo && laceBasePos) {
        var lArr = laceGeo.attributes.position.array;
        for (var li = 0; li < laceVertCount; li++) {
          var ld2 = laceDrop2Arr[li];
          var lIdx = li * 3;
          var la = laceAngArr[li];
          var lw = Math.sin(w * 1.95 + la * 3.0 - 0.5) * 0.022 * windFactor * ld2;
          lArr[lIdx] = laceBasePos[lIdx] * (1.0 + flareDelta * 0.82 * ld2) + lw + sideSwing * 0.55 * ld2;
          lArr[lIdx + 1] = laceBasePos[lIdx + 1];
          lArr[lIdx + 2] = laceBasePos[lIdx + 2] * (1.0 + flareDelta * 0.82 * ld2) + trailZ * 0.55 * ld2 + Math.cos(w * 1.55 + la * 2.0) * 0.018 * windFactor * ld2;
        }
        laceGeo.attributes.position.needsUpdate = true;
      }
    }
  }

  /* ------------------------------------------------------------------------
     GLB Character Loader (assets/fatema.glb + PBR Texture Safety)
     ------------------------------------------------------------------------ */
  function getDesiredGlbLocomotion() {
    if (anim.runBlend > 0.42 && actions.run) return "run";
    if (anim.moveBlend > 0.14 && actions.walk) return "walk";
    if (actions.idle) return "idle";
    if (actions.walk) return "walk";
    return "";
  }

  function playGlbAction(name, loopFlag, forceRestart) {
    if (!actions[name]) return;
    if (loopFlag && activeActionName === name && !forceRestart) return;
    var next = actions[name];
    var fadeDur = getTransitionDuration(activeActionName || "idle", name);
    var prev = (activeActionName && actions[activeActionName]) ? actions[activeActionName] : null;

    next.enabled = true;
    next.setEffectiveTimeScale(1.0);
    next.setEffectiveWeight(1.0);
    next.reset();
    next.setLoop(loopFlag ? THREE.LoopRepeat : THREE.LoopOnce, loopFlag ? Infinity : 1);
    next.clampWhenFinished = !loopFlag;

    if (prev && prev !== next) {
      prev.crossFadeTo(next, fadeDur, false);
    } else if (!prev) {
      next.fadeIn(fadeDur * 0.75);
    }
    next.play();
    activeActionName = name;
    activeActionIsOneShot = !loopFlag;
  }

  function updateGlbLocomotion(cfg, dt) {
    if (anim.actionTimer > 0) return;
    var stepDt = (typeof dt === "number" && isFinite(dt)) ? clamp(dt, 0.001, 0.05) : 0.016;
    var desired = getDesiredGlbLocomotion();
    if (desired) {
      playGlbAction(desired, true, false);
      if (cfg && cfg.speedMatchClips && actions[desired]) {
        if (desired === "walk") {
          actions[desired].timeScale = damp(actions[desired].timeScale, clamp(anim.smoothSpeed / 2.9, 0.72, 1.38), 10, stepDt);
        } else if (desired === "run") {
          actions[desired].timeScale = damp(actions[desired].timeScale, clamp(anim.smoothSpeed / 6.0, 0.78, 1.35), 10, stepDt);
        } else {
          actions[desired].timeScale = 1.0;
        }
      }
    }
  }

  function configureGlbMaterials(container) {
    glbMaterials = [];
    var seen = [];

    container.traverse(function (obj) {
      if (!obj.isMesh) return;
      obj.frustumCulled = false;
      obj.castShadow = true;
      obj.receiveShadow = true;

      var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(function (mat) {
        if (!mat || seen.indexOf(mat) !== -1) return;
        seen.push(mat);

        var idName = ((obj.name || "") + " " + (mat.name || "")).toLowerCase();

        if (mat.map) {
          mat.map.encoding = THREE.sRGBEncoding;
          mat.map.anisotropy = Math.min(8, mat.map.anisotropy || 4);
          mat.map.needsUpdate = true;
        }
        if (mat.emissiveMap) {
          mat.emissiveMap.encoding = THREE.sRGBEncoding;
          mat.emissiveMap.needsUpdate = true;
        }
        if (/lace|flower|hair|petal|dress|skirt|gown|ribbon|frill/.test(idName)) {
          mat.side = THREE.DoubleSide;
        }
        if (/eye/.test(idName) && typeof mat.roughness === "number") {
          mat.roughness = Math.min(mat.roughness, 0.22);
        }

        glbMaterials.push({
          mat: mat,
          origEmissiveHex: mat.emissive ? mat.emissive.getHex() : 0x000000,
          origEmissiveIntensity: typeof mat.emissiveIntensity === "number" ? mat.emissiveIntensity : 0,
          isSkinOrBody: !/eye/.test(idName)
        });
      });
    });
  }

  var GLB_TEX_KEYS = [
    "map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap",
    "aoMap", "alphaMap", "bumpMap", "lightMap", "displacementMap", "envMap"
  ];

  function disposeObjectTree(container) {
    if (!container) return;
    var geos = [];
    var mats = [];
    var texs = [];
    container.traverse(function (obj) {
      if (obj.geometry && geos.indexOf(obj.geometry) === -1) {
        obj.geometry.dispose();
        geos.push(obj.geometry);
      }
      if (obj.material) {
        var list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (var i = 0; i < list.length; i++) {
          var m = list[i];
          if (!m || mats.indexOf(m) !== -1) continue;
          for (var k = 0; k < GLB_TEX_KEYS.length; k++) {
            var tex = m[GLB_TEX_KEYS[k]];
            if (tex && typeof tex.dispose === "function" && texs.indexOf(tex) === -1) {
              tex.dispose();
              texs.push(tex);
            }
          }
          m.dispose();
          mats.push(m);
        }
      }
    });
  }

  function disposeGlbWrap() {
    // Rescue heldBouquetGroup from GLB bone/wrap before disposing GLB tree
    if (heldBouquetGroup && glbWrap && (heldBouquetAttachMode === "glb-bone" || heldBouquetAttachMode === "glb-fallback")) {
      reattachHeldBouquetToProcedural();
    }
    if (mixer) {
      if (mixerFinishedHandler) {
        mixer.removeEventListener("finished", mixerFinishedHandler);
        mixerFinishedHandler = null;
      }
      mixer.stopAllAction();
      if (glbRoot) mixer.uncacheRoot(glbRoot);
      mixer = null;
    }
    actions = {};
    actionMeta = {};
    activeActionName = "";
    activeActionIsOneShot = false;
    glbMaterials = [];
    glbYawCur = 0;
    glbPosYCur = 0;
    glbRotXCur = 0;
    glbRotZCur = 0;
    glbScaleYCur = 1;
    glbSpinOffset = 0;
    if (glbWrap) {
      if (root) root.remove(glbWrap);
      disposeObjectTree(glbWrap);
      glbWrap = null;
    }
    glbRightHandNode = null;
    glbLeftHandNode = null;
    glbRoot = null;
  }

  function loadGLB(url) {
    if (!url || !THREE.GLTFLoader) {
      console.warn("[Character3D] GLTFLoader not loaded; staying on procedural avatar.");
      return Promise.resolve(false);
    }
    var reqSeq = ++glbLoadSeq;
    if (g3d) g3d.setLoaderProgress(12, "চরিত্র লোড হচ্ছে…", true);

    return new Promise(function (resolve) {
      var loader = new THREE.GLTFLoader();

      loader.load(
        url,
        function (gltf) {
          if (reqSeq !== glbLoadSeq) {
            disposeObjectTree(gltf && gltf.scene);
            resolve(false);
            return;
          }

          if (!gltf || !gltf.scene) {
            if (g3d) g3d.setLoaderProgress(0, "", false);
            resolve(false);
            return;
          }

          disposeGlbWrap();

          var cfg = getConfig();
          glbWrap = new THREE.Group();
          glbWrap.name = "glb-fatema-wrap";
          glbRoot = gltf.scene;
          glbWrap.add(glbRoot);

          glbRoot.updateMatrixWorld(true);
          var box = new THREE.Box3().setFromObject(glbRoot);
          var sz = new THREE.Vector3();
          box.getSize(sz);
          var rawScale = (isFinite(sz.y) && sz.y > 0.01) ? cfg.targetHeight / sz.y : 1;
          var sc = (isFinite(rawScale) && rawScale > 0.01 && rawScale < 100) ? rawScale : 1;
          glbRoot.scale.setScalar(sc);

          glbRoot.updateMatrixWorld(true);
          var box2 = new THREE.Box3().setFromObject(glbRoot);
          var center2 = new THREE.Vector3();
          box2.getCenter(center2);
          if (isFinite(center2.x)) glbRoot.position.x -= center2.x;
          if (isFinite(center2.z)) glbRoot.position.z -= center2.z;
          if (isFinite(box2.min.y)) glbRoot.position.y -= box2.min.y;

          configureGlbMaterials(glbRoot);
          root.add(glbWrap);

          if (rigGroup) rigGroup.visible = false;
          if (glbFillLight) glbFillLight.visible = true;
          if (glbRimLight) glbRimLight.visible = !!cfg.rimLight;
          mode = "glb";
          attachHeldBouquetToGlb();

          var clipNames = [];
          var mapped = {};
          if (gltf.animations && gltf.animations.length) {
            mixer = new THREE.AnimationMixer(glbRoot);
            mixerFinishedHandler = function (ev) {
              if (!activeActionIsOneShot || !ev || !ev.action) return;
              if (activeActionName && actions[activeActionName] === ev.action) {
                activeActionIsOneShot = false;
                anim.actionTimer = 0;
                anim.actionStrength = 0;
                anim.actionPhase = 0;
                anim.actionName = "";
                anim.actionBlendOutSent = false;
                var back = getDesiredGlbLocomotion();
                if (back) playGlbAction(back, true, false);
              }
            };
            mixer.addEventListener("finished", mixerFinishedHandler);
            var badLocoRe = /runstop|run_stop|walkstop|walk_stop|combat|viseme|vsm|(?:^|[_-])(stop|start|end|land|fall|jump|atk|attack|block|throw|thrown|hit|rct|react|gpound|electro|carbonite|wobble|brute|ewok|cap|shield|weapon|dual|invisible|unused)(?:$|[_-]|\d)/;
            var transitionRe = /active2passive|passive2active|2passive|2active|to_active|to_passive|active_to_passive|passive_to_active|transition/;
            var idleCandidates = [];
            var pickBest = function (list, re, excludeRe) {
              for (var ci = 0; ci < list.length; ci++) {
                var cItem = list[ci];
                var nm = (cItem.name || "").toLowerCase();
                if (excludeRe && excludeRe.test(nm)) continue;
                if (re.test(nm)) return cItem;
              }
              return null;
            };
            var bindClip = function (slot, clipObj) {
              if (!clipObj) return;
              actions[slot] = mixer.clipAction(clipObj);
              actionMeta[slot] = { duration: clipObj.duration || 0.85 };
              mapped[slot] = clipObj.name;
            };

            gltf.animations.forEach(function (clip) {
              clipNames.push(clip.name);
              var n = (clip.name || "").toLowerCase();
              if (/idle|stand|breath/.test(n) && !transitionRe.test(n) && !badLocoRe.test(n)) {
                var score = 1;
                if (/idle.*passive/.test(n)) score = 4;
                else if (/idle.*active$/.test(n)) score = 3;
                else if (/(?:^|[_-])idle(?:$|[_-]|\d)/.test(n) && !/specific/.test(n)) score = 2;
                idleCandidates.push({ clip: clip, score: score });
              }
            });

            if (idleCandidates.length) {
              idleCandidates.sort(function (a, b) { return b.score - a.score; });
              bindClip("idle", idleCandidates[0].clip);
            }

            bindClip("walk", pickBest(gltf.animations, /(?:^|[_-])(walk|stroll)(?:$|[_-]|loop|\d)/, badLocoRe));
            bindClip("run", pickBest(gltf.animations, /(?:^|[_-])(run|jog|sprint)(?:$|[_-]|loop|\d)/, badLocoRe));
            bindClip("pick", pickBest(gltf.animations, /(?:^|[_-])(pick|pickup|gather|crouch|bend)(?:$|[_-]|\d)/, badLocoRe));
            bindClip("interact", pickBest(gltf.animations, /(?:^|[_-])(interact|wave|greet|bow|use)(?:$|[_-]|\d)/, badLocoRe));
            bindClip("joy", pickBest(gltf.animations, /(?:^|[_-])(joy|happy|twirl|dance|celebrate|cheer)(?:$|[_-]|\d)/, badLocoRe));
            bindClip("admire", pickBest(gltf.animations, /(?:^|[_-])(admire|inspect|smell|look[_ -]?flower|bouquet)(?:$|[_-]|\d)/, badLocoRe));
            bindClip("present", pickBest(gltf.animations, /(?:^|[_-])(present|offer|give|gift|handout|holdout)(?:$|[_-]|\d)/, badLocoRe));

            if (actions.idle) playGlbAction("idle", true);
            else if (actions.walk) playGlbAction("walk", true);
          }

          console.log("[Character3D v4] GLB loaded:", url, "| Height scaled:", sc.toFixed(3), "| Clips:", clipNames.length, "| Mapped:", mapped);

          lastSyncedMood = "";
          lastSyncedMode = "";
          syncMoodEmissive(true, 1.0);
          emitEvent("character3d:modechange", { mode: "glb", url: url, clips: mapped });

          if (g3d) {
            g3d.setLoaderProgress(100, "প্রস্তুত!", true);
            setTimeout(function () { g3d.setLoaderProgress(100, "", false); }, 320);
          }
          resolve(true);
        },
        function (xhr) {
          if (reqSeq !== glbLoadSeq) return;
          if (g3d && xhr.total) {
            g3d.setLoaderProgress(Math.round((xhr.loaded / xhr.total) * 100), "চরিত্র লোড হচ্ছে…", true);
          }
        },
        function (err) {
          if (reqSeq !== glbLoadSeq) {
            resolve(false);
            return;
          }
          console.warn("[Character3D v4] Failed to load GLB:", url, err);
          if (g3d) g3d.setLoaderProgress(0, "", false);
          disposeGlbWrap();
          mode = "procedural";
          if (rigGroup) rigGroup.visible = true;
          reattachHeldBouquetToProcedural();
          lastSyncedMood = "";
          lastSyncedMode = "";
          syncMoodEmissive(true, 1.0);
          emitEvent("character3d:modechange", { mode: "procedural", fallback: true });
          resolve(false);
        }
      );
    });
  }

  function dispose() {
    unbindBouquetListeners();
    disposeGlbWrap();
    heldFlowers = [];
    heldFlowerItems = [];
    heldInputMode = "legacy";
    heldSignature = "";
    clearHeldBouquetMeshes(true);
    disposeHeldBouquetCache();
    if (heldBouquetGroup && heldBouquetGroup.parent) {
      heldBouquetGroup.parent.remove(heldBouquetGroup);
    }
    heldBouquetGroup = null;
    heldBouquetHandNode = null;
    glbRightHandNode = null;
    glbLeftHandNode = null;
    heldBouquetSide = "right";
    heldBouquetAttachMode = "detached";
    heldBouquetScaleComp = 1.0;
    heldWrapBlendActive = false;
    activeWrapKey = "ivory";
    if (heldPetalGeo) { heldPetalGeo.dispose(); heldPetalGeo = null; }
    if (heldLeafGeo) { heldLeafGeo.dispose(); heldLeafGeo = null; }
    if (heldStemGeo) { heldStemGeo.dispose(); heldStemGeo = null; }
    if (shadowMesh) {
      if (shadowMesh.geometry) shadowMesh.geometry.dispose();
      if (shadowMat) shadowMat.dispose();
      shadowMesh = null;
      shadowMat = null;
    }
    for (var fi = 0; fi < footShadows.length; fi++) {
      if (footShadows[fi].mesh.geometry) footShadows[fi].mesh.geometry.dispose();
      if (footShadows[fi].mat) footShadows[fi].mat.dispose();
    }
    footShadows = [];
    if (rigGroup) {
      disposeObjectTree(rigGroup);
      if (root) root.remove(rigGroup);
      rigGroup = null;
    }
    for (var ti = 0; ti < procTextures.length; ti++) {
      if (procTextures[ti] && typeof procTextures[ti].dispose === "function") {
        procTextures[ti].dispose();
      }
    }
    procTextures = [];
    if (root && root.parent) root.parent.remove(root);
    root = null;
    glbFillLight = null;
    glbRimLight = null;
    skirtGeo = null;
    skirtBasePos = null;
    skirtDropArr = null;
    skirtDrop2Arr = null;
    skirtAngArr = null;
    skirtSinAngArr = null;
    skirtCosAngArr = null;
    skirtVertCount = 0;
    laceGeo = null;
    laceBasePos = null;
    laceDrop2Arr = null;
    laceAngArr = null;
    laceVertCount = 0;
    headSkinMat = null;
    bodySkinMat = null;
    hairMat = null;
    hairTipMat = null;
    lipMat = null;
    irisMat = null;
    shineMat = null;
    lashMat = null;
    resetAnimState();
    attached = false;
    g3d = null;
  }

  /* ------------------------------------------------------------------------
     Mount Into Garden3D Scene
     ------------------------------------------------------------------------ */
  function attach(api) {
    if (attached || !api || !api.getScene()) return;
    attached = true;
    g3d = api;

    root = new THREE.Group();
    root.name = "fatema-character";
    root.rotation.order = "YXZ";

    // Broad ambient dress shadow + dual foot contact shadows
    var shadowGeo = new THREE.PlaneGeometry(0.96, 0.96);
    shadowMat = new THREE.MeshBasicMaterial({
      map: makeShadowTexture("broad"),
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.014;
    root.add(shadowMesh);

    // Local portrait fill light & cool/warm mood rim separation light (shared safely between procedural & GLB)
    glbFillLight = new THREE.PointLight(0xffe0d6, 0.42, 4.4, 2.0);
    glbFillLight.position.set(0.45, 1.95, 1.55);
    glbFillLight.visible = true;
    root.add(glbFillLight);

    glbRimLight = new THREE.PointLight(0xc2d2ff, 0.62, 4.4, 2.0);
    glbRimLight.position.set(-0.65, 2.20, -1.35);
    glbRimLight.visible = true;
    root.add(glbRimLight);

    buildProceduralRig();
    bindBouquetListeners();
    var initWrapApi = getBouquetApi();
    syncBouquetWrap(
      (initWrapApi && typeof initWrapApi.getWrap === "function") ? initWrapApi.getWrap() : "ivory",
      { immediate: true, propagate: false }
    );

    // Create dual individual foot contact shadows linked to left/right ankle pivots
    var footTex = makeShadowTexture("foot");
    var footList = [parts.leftLeg.ankle, parts.rightLeg.ankle];
    footShadows = [];
    for (var fi = 0; fi < footList.length; fi++) {
      var fMat = new THREE.MeshBasicMaterial({
        map: footTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false
      });
      var fMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), fMat);
      fMesh.rotation.x = -Math.PI / 2;
      fMesh.position.y = 0.015;
      root.add(fMesh);
      footShadows.push({ mesh: fMesh, mat: fMat, ankleObj: footList[fi] });
    }

    g3d.getScene().add(root);

    var p = g3d.getPlayerState();
    var yawOffset = typeof window.GARDEN_CHARACTER_YAW_OFFSET === "number"
      ? window.GARDEN_CHARACTER_YAW_OFFSET
      : 0;
    resetAnimState();
    root.position.set(p.x, p.y, p.z);
    anim.prevX = p.x;
    anim.prevZ = p.z;
    anim.hasPrevPos = true;
    anim.prevYaw = p.yaw + Math.PI + yawOffset;
    root.rotation.y = anim.prevYaw;

    syncMoodEmissive(true, 1.0);
    if (rigGroup) rigGroup.updateMatrixWorld(true);
    updateContactShadows(p, 0);

    var charApi = {
      version: CHAR_VERSION,
      update: update,
      setDressColor: setDressColor,
      getDressColor: function () { return dressMode; },
      setVisible: function (on) {
        visible = !!on;
        if (root) root.visible = visible;
      },
      triggerAction: triggerAction,
      setHeldFlowers: setHeldFlowers,
      getHeldFlowers: function () {
        return heldInputMode === "legacy"
          ? heldFlowers.slice()
          : heldFlowerItems.map(cloneFlowerItem);
      },
      getHeldFlowerDetails: function () {
        return heldFlowerItems.map(cloneFlowerItem);
      },
      getHeldFlowerColors: function () {
        var out = [];
        for (var ci = 0; ci < heldFlowerItems.length; ci++) {
          out.push(heldFlowerItems[ci].color);
        }
        return out;
      },
      getHeldFlowerIds: function () {
        var out = [];
        for (var ii = 0; ii < heldFlowerItems.length; ii++) {
          if (heldFlowerItems[ii].id) out.push(heldFlowerItems[ii].id);
        }
        return out;
      },
      setBouquetWrap: setBouquetWrap,
      getBouquetWrap: function () { return activeWrapKey; },
      admireBouquet: function (duration) { triggerAction("admire", duration); },
      presentBouquet: function (duration) { triggerAction("present", duration); },
      getHandWorldPosition: getHandWorldPosition,
      getBouquetWorldPosition: getBouquetWorldPosition,
      getHeldHand: getHeldHand,
      getFreeHand: getFreeHand,
      getActivePickHand: function () { return anim.pickHand || "right"; },
      getPosition: function () { return root ? root.position : null; },
      getGroup: function () { return root; },
      getMode: function () { return mode; },
      getState: function () {
        return {
          version: CHAR_VERSION,
          mode: mode,
          dressMode: dressMode,
          visible: visible,
          heldCount: heldFlowerItems.length,
          heldFlowerIds: heldFlowerItems.map(function (it) { return it.id; }).filter(Boolean),
          bouquetWrap: activeWrapKey,
          bouquetVisible: !!(heldBouquetGroup && heldBouquetGroup.visible),
          bouquetScale: Number(heldBouquetScaleCur.toFixed(3)),
          bouquetAttachment: heldBouquetAttachMode,
          heldHand: getHeldHand(),
          freeHand: getFreeHand(),
          pickHand: anim.pickHand || "right",
          bouquetUsesApi: heldBouquetUsesApi,
          moveBlend: Number(anim.moveBlend.toFixed(3)),
          runBlend: Number(anim.runBlend.toFixed(3)),
          activeAction: anim.actionName || activeActionName || "idle",
          locomotionState: anim.state,
          prevState: anim.prevState,
          stateTime: Number(anim.stateTime.toFixed(2)),
          idleVariant: anim.idleVariant,
          isTransitioning: anim.isTransitioning,
          actionPhase: Number(anim.actionPhase.toFixed(3)),
          emotion: anim.emotion,
          clips: Object.keys(actions)
        };
      },
      loadGLB: loadGLB,
      dispose: dispose
    };

    window.Character3D = charApi;
    g3d.setExternalCharacter(charApi);
    emitEvent("character3d:ready", charApi);

    if (window.GARDEN_CHARACTER_GLB) {
      loadGLB(window.GARDEN_CHARACTER_GLB);
    }
  }

  if (window.Garden3D && window.Garden3D.isReady && window.Garden3D.isReady()) {
    attach(window.Garden3D);
  } else {
    document.addEventListener("garden3d:ready", function (e) {
      attach(e.detail || window.Garden3D);
    });
  }
})();

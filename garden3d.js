/* ==========================================================================
   A GARDEN MADE OF YOU — 3D LIVING GARDEN ORCHESTRATOR (garden3d.js) v7
   Three.js r128 · Orchestrates GardenTextures + GardenShaders + GardenAssets
   Planar Mirror Water · Procedural PMREM IBL · Pure-WebGL HDR Bloom & ACES
   Always-On 360° Garden Drag + Explore Orbit + Fling Inertia
   Full backward compatibility with character3d.js, interactions3d.js, bouquet3d.js
   ========================================================================== */
(function () {
  "use strict";

  var THREE = window.THREE;
  var sceneEl = document.getElementById("scene-2");
  var stageEl = document.getElementById("garden-stage");
  if (!sceneEl || !stageEl) return;

  /* ------------------------------------------------------------------------
     World Layout Constants (shared with character3d.js & interactions3d.js)
     ------------------------------------------------------------------------ */
  var FENCE_BOUNDS = { xMin: -32.0, xMax: 32.0, zMin: -35.0, zMax: 42.0 };
  var WORLD_BOUNDS = { xMin: -30.0, xMax: 30.0, zMin: -33.0, zMax: 40.0 };
  var FENCE_POS = 42.0; // legacy fallback scalar (max extent)
  var PLAYER_RADIUS = 0.46;
  var WALK_SPEED = 4.6;
  var RUN_SPEED = 7.9;
  var EYE_HEIGHT = 1.68;

  var LAYOUT = {
    pond: { x: 0, z: 0, waterRadius: 8.85, rimRadius: 9.7, collideRadius: 10.15 },
    arch: { x: 0, z: 32, postHalfSpan: 2.75 },
    gazebo: {
      x: 0,
      z: -26,
      floorY: 0.42,
      radius: 4.65,
      pillarRadius: 4.45,
      stepsZStart: -19.1,
      stepsZEnd: -21.7,
      stepsHalfW: 1.72,
      table: { x: 0, z: -26, radius: 0.88, topY: 1.26 }
    },
    spawn: { x: 0, z: 35.8, yaw: 0 },
    signpost: { x: 5.2, z: 30.0, rotY: -0.32, collideRadius: 0.28 },
    sakuraSpots: [
      [-9.6, 30.8, 1.0], [9.6, 30.8, 0.96],
      [-26.2, 20.5, 0.92], [26.2, 20.5, 0.94],
      [-11.8, -28.8, 1.06], [11.8, -28.8, 1.04]
    ],
    willowSpots: [
      [-13.8, -6.6, 0.65], [14.2, -5.8, -2.55], [-13.5, 8.8, 0.35]
    ],
    benches: [
      { x: -8.3, z: 8.8, rotY: -0.756 },
      { x: 8.3, z: 8.8, rotY: 0.756 },
      { x: -8.3, z: -8.8, rotY: -2.385 },
      { x: 8.3, z: -8.8, rotY: 2.385 }
    ],
    fence: FENCE_BOUNDS,
    worldBounds: WORLD_BOUNDS,
    lanes: [
      { id: "tulip",     nameBn: "টিউলিপ",        nameEn: "Tulips",           xMin: -22.2, xMax: -8.8,  zMin: 15.6,  zMax: 25.4, colors: [0xf6b0c8, 0xfce0d4, 0xdcaee8, 0xf083a8] },
      { id: "rose",      nameBn: "গোলাপ",         nameEn: "Roses",            xMin: 8.8,   xMax: 22.2,  zMin: 15.6,  zMax: 25.4, colors: [0xc44b6c, 0xe88ca2, 0xf8e6dd, 0x9e324f] },
      { id: "sunflower", nameBn: "সূর্যমুখী",      nameEn: "Sunflowers",       xMin: -28.0, xMax: -16.2, zMin: -5.4,  zMax: 7.4,  subBeds: [
        { xMin: -28.0, xMax: -16.2, zMin: -5.4, zMax: -1.1 },
        { xMin: -28.0, xMax: -16.2, zMin: 3.1,  zMax: 7.4 }
      ], colors: [0xf2be3e, 0xe59d28, 0xf8d465] },
      { id: "lily",      nameBn: "লিলি",          nameEn: "Lilies",           xMin: 16.2,  xMax: 28.0,  zMin: -5.4,  zMax: 7.4,  subBeds: [
        { xMin: 16.2,  xMax: 28.0,  zMin: -5.4, zMax: -1.1 },
        { xMin: 16.2,  xMax: 28.0,  zMin: 3.1,  zMax: 7.4 }
      ], colors: [0xfff6ee, 0xfce0e8, 0xf6e6c8, 0xf8c9d7] },
      { id: "lavender",  nameBn: "ল্যাভেন্ডার",    nameEn: "Lavender",         xMin: -24.2, xMax: -10.8, zMin: -25.4, zMax: -14.6, colors: [0xa990d6, 0x8d74c4, 0xc3b0e4] },
      { id: "daisy",     nameBn: "ডেইজি ও গাঁদা", nameEn: "Daisy & Marigold", xMin: 10.8,  xMax: 24.2,  zMin: -25.4, zMax: -14.6, colors: [0xfffaf2, 0xf4ae32, 0xf7cf6e, 0xe98224] }
    ]
  };

  var SPOTS = [
    { id: "pond",      label: "পদ্ম পুকুর",      x: 0,     z: 12.4,  yaw: 0 },
    { id: "tulip",     label: "টিউলিপ",         x: -15.5, z: 12.8,  yaw: 0.04 },
    { id: "rose",      label: "গোলাপ",          x: 15.5,  z: 12.8,  yaw: -0.04 },
    { id: "sunflower", label: "সূর্যমুখী",       x: -13.6, z: 1.0,   yaw: Math.PI / 2 },
    { id: "lily",      label: "লিলি",           x: 13.6,  z: 1.0,   yaw: -Math.PI / 2 },
    { id: "lavender",  label: "ল্যাভেন্ডার",     x: -17.5, z: -11.6, yaw: 0 },
    { id: "daisy",     label: "ডেইজি ও গাঁদা",  x: 17.5,  z: -11.6, yaw: 0 },
    { id: "gazebo",    label: "গ্যাজেবো",        x: 0,     z: -15.4, yaw: 0 }
  ];

  var LANTERN_XZ = [
    [-3.0, 27.5], [3.0, 27.5], [-2.8, 19.5], [2.8, 19.5],
    [-2.8, 14.4], [2.8, 14.4], [-2.8, -14.4], [2.8, -14.4],
    [-3.1, -18.5], [3.1, -18.5], [-13.6, -2.0], [13.6, -2.0],
    [-18.6, 12.6], [18.6, 12.6]
  ];

  var MOODS = {
    midnight: {
      skyTop: 0x090b1d,
      skyHorizon: 0x261d3e,
      skyGlow: 0x623b68,
      sunDir: [-0.42, 0.34, -0.84],
      sunColor: 0xd8e0ff,
      sunSize: 0.0,
      moonDir: [0.36, 0.44, -0.82],
      starStrength: 1.0,
      cloudStrength: 0.14,
      fogColor: 0x161228,
      fogDensity: 0.0105,
      hemiSky: 0x7686c2,
      hemiGround: 0x261f2b,
      hemiInt: 0.80,
      dirColor: 0xcfd7ff,
      dirInt: 0.96,
      fillColor: 0xf4a8c4,
      fillInt: 0.36,
      exposure: 1.06,
      bloomStrength: 0.46,
      warmth: -0.01,
      flowerGlow: 0.28,
      lanternGlow: 1.08,
      fireflyAlpha: 1.0,
      rainAlpha: 0.0,
      windStrength: 0.85,
      pondMist: 0.24,
      waterDeep: 0x0b162a,
      waterShallow: 0x1b2b4a,
      waterRim: 0x4b5c86,
      waterReflect: 0xaabcf2,
      grassTint: 0x5c7c68
    },
    rain: {
      skyTop: 0x151e2c,
      skyHorizon: 0x354354,
      skyGlow: 0x526174,
      sunDir: [0.2, 0.55, -0.8],
      sunColor: 0xc4d4e8,
      sunSize: 0.0,
      moonDir: [-0.3, 0.6, -0.75],
      starStrength: 0.1,
      cloudStrength: 0.88,
      fogColor: 0x2a3544,
      fogDensity: 0.0145,
      hemiSky: 0x9ab0c8,
      hemiGround: 0x2a3034,
      hemiInt: 0.96,
      dirColor: 0xbdd0e6,
      dirInt: 0.78,
      fillColor: 0x8ea4be,
      fillInt: 0.38,
      exposure: 1.02,
      bloomStrength: 0.40,
      warmth: -0.025,
      flowerGlow: 0.16,
      lanternGlow: 1.22,
      fireflyAlpha: 0.28,
      rainAlpha: 0.9,
      windStrength: 1.6,
      pondMist: 0.34,
      waterDeep: 0x13202e,
      waterShallow: 0x2a3d4f,
      waterRim: 0x61758a,
      waterReflect: 0xc0d2e4,
      grassTint: 0x557564
    },
    golden: {
      skyTop: 0x2b325c,
      skyHorizon: 0xe39a6d,
      skyGlow: 0xf7cf92,
      sunDir: [-0.52, 0.22, -0.82],
      sunColor: 0xffd79e,
      sunSize: 1.0,
      moonDir: [0.4, 0.6, 0.6],
      starStrength: 0.12,
      cloudStrength: 0.32,
      fogColor: 0x9b6e68,
      fogDensity: 0.0082,
      hemiSky: 0xffcfa0,
      hemiGround: 0x5b3b34,
      hemiInt: 0.90,
      dirColor: 0xffca8b,
      dirInt: 1.54,
      fillColor: 0xf4a8c0,
      fillInt: 0.44,
      exposure: 1.02,
      bloomStrength: 0.36,
      warmth: 0.055,
      flowerGlow: 0.12,
      lanternGlow: 0.64,
      fireflyAlpha: 0.65,
      rainAlpha: 0.0,
      windStrength: 0.7,
      pondMist: 0.16,
      waterDeep: 0x28344c,
      waterShallow: 0x68545c,
      waterRim: 0xdca88a,
      waterReflect: 0xffdfb0,
      grassTint: 0x869a60
    }
  };

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function isMobileDevice() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") || window.innerWidth < 760;
  }
  function isLowEndDevice(rendererRef) {
    var mem = (typeof navigator.deviceMemory === "number" && navigator.deviceMemory > 0) ? navigator.deviceMemory : null;
    var cores = (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency > 0) ? navigator.hardwareConcurrency : null;
    if (mem !== null && mem <= 2) return true;
    if (cores !== null && cores <= 2) return true;
    if (mem !== null && cores !== null && mem <= 3 && cores <= 4) return true;
    if (rendererRef && rendererRef.capabilities && typeof rendererRef.capabilities.maxTextureSize === "number" && rendererRef.capabilities.maxTextureSize > 0 && rendererRef.capabilities.maxTextureSize <= 2048) {
      return true;
    }
    return false;
  }
  /* phone budget: modest resolution, stepped down further if frames stay slow */
  var perfScale = 1, perfMs = 0, perfN = 0;
  function pixelRatio() {
    var d = window.devicePixelRatio || 1;
    return isMobileDevice() ? Math.min(d, isLowEnd ? 0.9 : 1.15) * perfScale : Math.min(d, isLowEnd ? 1 : 1.75);
  }
  function watchFrameRate(ms) {
    if (!isMobileDevice() || ms > 250) return;
    perfMs += ms; perfN++;
    if (perfMs < 2500) return;
    if (perfMs / perfN > 28 && perfScale > 0.68) { perfScale -= 0.12; handleResize(); }
    perfMs = 0; perfN = 0;
  }
  /* draw fewer plants; chosen by ground cell so stems and heads stay together */
  function thinPlants() {
    scene.traverse(function (o) {
      if (!o.isInstancedMesh || o.userData.keep || o.count < 150) return;
      var m = o.instanceMatrix.array, c = o.instanceColor && o.instanceColor.array, k = 0;
      for (var i = 0; i < o.count; i++) {
        var h = Math.sin(Math.round(m[i * 16 + 12] * 2.5) * 12.9898 + Math.round(m[i * 16 + 14] * 2.5) * 78.233) * 43758.5453;
        if (h - Math.floor(h) > 0.55) continue;
        m.copyWithin(k * 16, i * 16, i * 16 + 16);
        if (c) c.copyWithin(k * 3, i * 3, i * 3 + 3);
        k++;
      }
      o.count = k;
      o.instanceMatrix.needsUpdate = true;
      if (c) o.instanceColor.needsUpdate = true;
    });
  }
  function getActiveMoodKey() {
    var k =
      document.documentElement.getAttribute("data-v2-mood") ||
      (document.body && document.body.getAttribute("data-v2-mood")) ||
      "midnight";
    return MOODS[k] ? k : "midnight";
  }

  /* ------------------------------------------------------------------------
     Mutable Runtime State
     ------------------------------------------------------------------------ */
  var initialized = false;
  var failedInit = false;
  var contextLost = false;
  var isLowEnd = false;
  var sceneActive = false;
  var exploring = false;
  var autoWalk = false;
  var runToggle = false;
  var rafId = 0;
  var lastTime = 0;
  var elapsed = 0;
  var windTime = 0;
  var dressMode = "white";
  var flowerCount = 0;
  var totalFlowers = 21;
  var noteCount = 0;
  var totalNotes = 8;

  // Player state (yaw=0 looks North toward -Z)
  var player = {
    x: LAYOUT.spawn.x,
    y: 0,
    z: LAYOUT.spawn.z,
    yaw: LAYOUT.spawn.yaw,
    vx: 0,
    vz: 0,
    speed: 0,
    isMoving: false,
    isRunning: false,
    isGrounded: true
  };

  // Unwrapped Spherical 360° Orbit Camera State (intro preview + explore mode)
  var cam = {
    yaw: 0,
    targetYaw: 0,
    pitch: 0.2,
    targetPitch: 0.2,
    dist: 4.35,
    targetDist: 4.35,
    actualDist: 4.35,
    velYaw: 0,
    velPitch: 0,
    lastDragTime: 0,
    lookAtY: 1.24,
    focusX: LAYOUT.spawn.x,
    focusY: 1.24,
    focusZ: LAYOUT.spawn.z,
    introYaw: 0,
    introTargetYaw: 0,
    introPitch: 0.24,
    introTargetPitch: 0.24,
    introDist: 27.5,
    introTargetDist: 27.5,
    introVelYaw: 0,
    introVelPitch: 0,
    introUserControlled: false,
    shownOrbitHint: false
  };

  var glide = null;
  var joy = { x: 0, y: 0, active: false, pointerId: null };
  var keys = Object.create(null);
  var activePointers = new Map();
  var lastPinchDist = 0;
  var tapCandidate = null;
  var activeSpotId = "";
  var rainRippleTimer = 0;
  var petalRippleTimer = 0;
  var toastTimer = 0;
  var orbitHintTimer = 0;
  var rippleCursor = 0;

  // External bridges (registered by character3d.js & interactions3d.js)
  var externalChar = null;
  var interactionHandler = null;
  var updatables = [];
  var onDressToggleCb = null;
  var onBouquetClickCb = null;
  var onInteractClickCb = null;

  // Three.js & modular asset handles
  var renderer, scene, camera, canvas;
  var hemiLight, dirLight, fillLight;
  var textures = null;
  var sharedUniforms = null;
  var skyUniforms = null;
  var pondData = null;
  var gazeboData = null;
  var lanternData = null;
  var fxData = null;
  var fairyBulbMat = null;
  var lanternCoreMat = null;
  var lanternHaloMat = null;
  var envMaps = {};
  var activeEnvKey = "";
  var postProc = null;

  // Planar mirror water reflection handles
  var mirrorRT = null;
  var mirrorCam = null;
  var mirrorBias = null;
  var mirrorMatrix = null;
  var mirrorClipPlane = null;
  var useMirror = false;

  // Wish lanterns
  var wishLanterns = [];
  var wishPadGeo, wishPadMat, wishGlowGeo, wishGlowMat;

  var disposables = [];
  var collidersCircle = [];
  var collidersSegment = [];
  var cameraObstacles = [];
  var moodCur = null;
  var moodTargetStates = null;
  var mistTintColor = null;
  var moodTargetKey = getActiveMoodKey();
  var moodObserver = null;
  var sceneObserver = null;
  var joystickListeners = [];
  var inputListeners = [];
  var contextListeners = [];
  var sceneEventListeners = [];
  var joystickBound = false;
  var inputsBound = false;
  var sceneEventsBound = false;
  var lastNotifiedSceneActive = null;
  var disposed = false;
  var raycaster = null;
  var tapNdc = null;
  var tapWaterPlane = null;
  var tapHitVec = null;
  var tempMat = null;
  var tempVec = null;
  var tempQuat = null;
  var tempEuler = null;
  var dummyObj = null;

  // UI refs
  var uiRoot, enterWrap, enterBtn, exitBtn, dressBtn, dressDot, bouquetBtn, bouquetBadge, statsEl;
  var spotWrap, spotButtons = [];
  var dpadEl, dpadCore, dpadArrows = {}, joyHintEl;
  var interactWrap, interactBtn, interactIconEl, interactLabelEl, interactKeyEl;
  var runBtn, autoBtn, toastEl, loaderEl, loaderFillEl, loaderSubEl;

  /* ------------------------------------------------------------------------
     Single-Source-of-Truth Terrain Height & Collision Solver
     ------------------------------------------------------------------------ */
  function getGroundY(x, z) {
    if (window.GardenShaders && typeof window.GardenShaders.getWalkableY === "function") {
      return window.GardenShaders.getWalkableY(x, z, LAYOUT);
    }
    var g = LAYOUT.gazebo;
    var dx = x - g.x;
    var dz = z - g.z;
    if (Math.hypot(dx, dz) <= g.radius - 0.12) return g.floorY;
    if (Math.abs(dx) <= g.stepsHalfW + 0.18 && z >= g.stepsZEnd && z <= g.stepsZStart) {
      return clamp((g.stepsZStart - z) / (g.stepsZStart - g.stepsZEnd), 0, 1) * g.floorY;
    }
    return 0;
  }

  function buildCollisionMap() {
    collidersCircle = [];
    collidersSegment = [];
    cameraObstacles = [];

    collidersCircle.push({ x: LAYOUT.pond.x, z: LAYOUT.pond.z, r: LAYOUT.pond.collideRadius });

    var archL = { x: LAYOUT.arch.x - LAYOUT.arch.postHalfSpan, z: LAYOUT.arch.z, r: 0.48 };
    var archR = { x: LAYOUT.arch.x + LAYOUT.arch.postHalfSpan, z: LAYOUT.arch.z, r: 0.48 };
    collidersCircle.push(archL, archR);
    cameraObstacles.push(
      { x: archL.x, z: archL.z, r: 0.56, maxY: 5.8 },
      { x: archR.x, z: archR.z, r: 0.56, maxY: 5.8 }
    );

    var g = LAYOUT.gazebo;
    var pillars = [];
    for (var i = 0; i < 8; i++) {
      var ang = (i + 0.5) * (Math.PI / 4);
      var px = g.x + Math.sin(ang) * g.pillarRadius;
      var pz = g.z + Math.cos(ang) * g.pillarRadius;
      pillars.push({ x: px, z: pz });
      collidersCircle.push({ x: px, z: pz, r: 0.3 });
      cameraObstacles.push({ x: px, z: pz, r: 0.48, maxY: g.floorY + 3.9 });
    }
    for (var j = 0; j < 7; j++) {
      collidersSegment.push({
        ax: pillars[j].x, az: pillars[j].z,
        bx: pillars[j + 1].x, bz: pillars[j + 1].z,
        r: 0.18
      });
    }
    var cheekZMid = (g.stepsZStart + g.stepsZEnd) * 0.5;
    var cheekHalfLen = 1.375 - 0.16;
    [-1, 1].forEach(function (side) {
      var cx = g.x + side * (g.stepsHalfW + 0.16);
      collidersSegment.push({
        ax: cx, az: cheekZMid - cheekHalfLen,
        bx: cx, bz: cheekZMid + cheekHalfLen,
        r: 0.16
      });
    });

    collidersCircle.push({ x: g.table.x, z: g.table.z, r: g.table.radius });

    LAYOUT.benches.forEach(function (b) {
      var sx = Math.cos(b.rotY) * 0.62;
      var sz = -Math.sin(b.rotY) * 0.62;
      collidersCircle.push({ x: b.x - sx, z: b.z - sz, r: 0.55 });
      collidersCircle.push({ x: b.x + sx, z: b.z + sz, r: 0.55 });
      collidersCircle.push({ x: b.x, z: b.z, r: 0.52 });
    });

    LANTERN_XZ.forEach(function (pt) {
      collidersCircle.push({ x: pt[0], z: pt[1], r: 0.34 });
    });

    if (LAYOUT.signpost) {
      collidersCircle.push({
        x: LAYOUT.signpost.x,
        z: LAYOUT.signpost.z,
        r: LAYOUT.signpost.collideRadius || 0.28
      });
    }

    (LAYOUT.sakuraSpots || []).forEach(function (sp) {
      collidersCircle.push({ x: sp[0], z: sp[1], r: +(0.38 * sp[2]).toFixed(3) });
    });

    (LAYOUT.willowSpots || []).forEach(function (ws) {
      collidersCircle.push({ x: ws[0], z: ws[1], r: 0.55 });
    });
  }

  function resolveCollisions(x, z, radius) {
    var r = radius || PLAYER_RADIUS;
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < collidersCircle.length; i++) {
        var c = collidersCircle[i];
        var dx = x - c.x;
        var dz = z - c.z;
        var minD = c.r + r;
        var d2 = dx * dx + dz * dz;
        if (d2 < minD * minD) {
          var d = Math.sqrt(d2) || 0.0001;
          var push = minD - d;
          x += (dx / d) * push;
          z += (dz / d) * push;
        }
      }
      for (var s = 0; s < collidersSegment.length; s++) {
        var seg = collidersSegment[s];
        var abx = seg.bx - seg.ax;
        var abz = seg.bz - seg.az;
        var abLen2 = abx * abx + abz * abz || 1;
        var t = clamp(((x - seg.ax) * abx + (z - seg.az) * abz) / abLen2, 0, 1);
        var cx = seg.ax + abx * t;
        var cz = seg.az + abz * t;
        var sx = x - cx;
        var sz = z - cz;
        var minS = seg.r + r;
        var sd2 = sx * sx + sz * sz;
        if (sd2 < minS * minS) {
          var sd = Math.sqrt(sd2) || 0.0001;
          x += (sx / sd) * (minS - sd);
          z += (sz / sd) * (minS - sd);
        }
      }
      x = clamp(x, WORLD_BOUNDS.xMin, WORLD_BOUNDS.xMax);
      z = clamp(z, WORLD_BOUNDS.zMin, WORLD_BOUNDS.zMax);
    }
    return { x: x, z: z };
  }

  function solveCameraDistance(fx, fy, fz, dirX, dirY, dirZ, maxDist) {
    var safeDist = maxDist;
    var bMinX = FENCE_BOUNDS.xMin + 0.85;
    var bMaxX = FENCE_BOUNDS.xMax - 0.85;
    var bMinZ = FENCE_BOUNDS.zMin + 0.85;
    var bMaxZ = FENCE_BOUNDS.zMax - 0.85;

    if (dirX > 0.0001) safeDist = Math.min(safeDist, (bMaxX - fx) / dirX);
    else if (dirX < -0.0001) safeDist = Math.min(safeDist, (bMinX - fx) / dirX);
    if (dirZ > 0.0001) safeDist = Math.min(safeDist, (bMaxZ - fz) / dirZ);
    else if (dirZ < -0.0001) safeDist = Math.min(safeDist, (bMinZ - fz) / dirZ);

    var a = dirX * dirX + dirZ * dirZ;
    if (a > 0.0001) {
      for (var i = 0; i < cameraObstacles.length; i++) {
        var obs = cameraObstacles[i];
        var ox = fx - obs.x;
        var oz = fz - obs.z;
        var b = 2 * (ox * dirX + oz * dirZ);
        var c = ox * ox + oz * oz - obs.r * obs.r;
        var disc = b * b - 4 * a * c;
        if (disc <= 0) continue;
        var tHit = (-b - Math.sqrt(disc)) / (2 * a);
        if (tHit > 0.15 && tHit < safeDist) {
          var hitY = fy + dirY * tHit;
          if (hitY <= obs.maxY) {
            safeDist = Math.min(safeDist, Math.max(1.25, tHit - 0.16));
          }
        }
      }
    }

    return clamp(safeDist, 1.35, maxDist);
  }

  function track(resource) {
    if (resource) disposables.push(resource);
    return resource;
  }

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

  function clearToastTimer() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = 0;
    }
  }

  function hideToast() {
    clearToastTimer();
    if (toastEl) toastEl.classList.remove("is-visible");
  }

  function clearOrbitHintTimer() {
    if (orbitHintTimer) {
      clearTimeout(orbitHintTimer);
      orbitHintTimer = 0;
    }
  }

  function resetJoy() {
    joy.x = 0;
    joy.y = 0;
    joy.active = false;
    joy.pointerId = null;
    if (dpadEl) dpadEl.classList.remove("is-active");
    if (dpadCore) dpadCore.style.transform = "translate3d(0,0,0)";
    if (dpadArrows) {
      if (dpadArrows.up) dpadArrows.up.classList.remove("is-lit");
      if (dpadArrows.down) dpadArrows.down.classList.remove("is-lit");
      if (dpadArrows.left) dpadArrows.left.classList.remove("is-lit");
      if (dpadArrows.right) dpadArrows.right.classList.remove("is-lit");
    }
  }

  function clearTransientInput() {
    Object.keys(keys).forEach(function (k) { keys[k] = false; });
    activePointers.clear();
    lastPinchDist = 0;
    tapCandidate = null;
    resetJoy();
    if (canvas) canvas.classList.remove("is-dragging");
    cam.velYaw = 0;
    cam.velPitch = 0;
    cam.introVelYaw = 0;
    cam.introVelPitch = 0;
  }

  /* ------------------------------------------------------------------------
     SVG Icon Library (Minimal Luxury Hairline Strokes)
     ------------------------------------------------------------------------ */
  var ICONS = {
    walk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="5" r="2"/><path d="M9 21l2.2-6 3.3 2.5V21M7 13l3.5-4 3 2 3.5-1"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    bouquet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M7.5 11.5a2.5 2.5 0 1 0-1-4.8"/><path d="M16.5 11.5a2.5 2.5 0 1 1 1-4.8"/><path d="M8 13l4 8 4-8"/><path d="M9.5 17h5"/></svg>',
    run: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
    auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="5" x2="8" y2="19"/><line x1="16" y1="5" x2="16" y2="19"/></svg>',
    arrowUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>',
    arrowDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    letter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7z"/></svg>',
    water: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.2 6 10.5a6 6 0 1 1-12 0C6 9.2 12 3 12 3z"/></svg>',
    flower: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.6"/><path d="M12 4a3 3 0 0 1 2.2 5A3 3 0 0 1 19 12a3 3 0 0 1-4.8 2.4A3 3 0 0 1 12 20a3 3 0 0 1-2.2-5A3 3 0 0 1 5 12a3 3 0 0 1 4.8-2.4A3 3 0 0 1 12 4z"/></svg>'
  };

  /* ------------------------------------------------------------------------
     Build HUD DOM
     ------------------------------------------------------------------------ */
  function buildUI() {
    if (disposed || uiRoot) return;

    uiRoot = document.createElement("div");
    uiRoot.className = "g3d-ui";

    enterWrap = document.createElement("div");
    enterWrap.className = "g3d-enter-wrap";
    enterBtn = document.createElement("button");
    enterBtn.type = "button";
    enterBtn.className = "g3d-enter-btn";
    enterBtn.innerHTML = ICONS.walk + '<span>হাঁটো · Enter 3D Garden</span>';
    enterWrap.appendChild(enterBtn);
    uiRoot.appendChild(enterWrap);

    var hud = document.createElement("div");
    hud.className = "g3d-hud";

    var topbar = document.createElement("div");
    topbar.className = "g3d-topbar";

    var topLeft = document.createElement("div");
    topLeft.className = "g3d-topbar-left";

    exitBtn = document.createElement("button");
    exitBtn.type = "button";
    exitBtn.className = "g3d-pill-btn";
    exitBtn.innerHTML = ICONS.back + '<span>Exit</span>';
    topLeft.appendChild(exitBtn);

    dressBtn = document.createElement("button");
    dressBtn.type = "button";
    dressBtn.className = "g3d-pill-btn";
    dressBtn.title = "Switch Dress Color";
    dressBtn.innerHTML = '<span class="g3d-swatch-dot"></span><span class="g3d-hide-xs">Dress</span>';
    dressDot = dressBtn.querySelector(".g3d-swatch-dot");
    dressBtn.style.display = "none";
    topLeft.appendChild(dressBtn);

    var topRight = document.createElement("div");
    topRight.className = "g3d-topbar-right";

    bouquetBtn = document.createElement("button");
    bouquetBtn.type = "button";
    bouquetBtn.className = "g3d-pill-btn g3d-pill-btn--next";
    bouquetBtn.innerHTML = ICONS.bouquet + '<span>Bouquet</span><span class="g3d-badge-count">0</span>';
    bouquetBadge = bouquetBtn.querySelector(".g3d-badge-count");
    topRight.appendChild(bouquetBtn);

    topbar.appendChild(topLeft);
    topbar.appendChild(topRight);
    hud.appendChild(topbar);

    spotWrap = document.createElement("div");
    spotWrap.className = "g3d-spots";
    spotButtons = SPOTS.map(function (s) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "g3d-spot-chip";
      btn.dataset.spot = s.id;
      btn.textContent = s.label;
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        teleportToSpot(s);
      });
      spotWrap.appendChild(btn);
      return btn;
    });
    hud.appendChild(spotWrap);

    statsEl = document.createElement("div");
    statsEl.className = "g3d-stats";
    statsEl.style.display = "none";
    hud.appendChild(statsEl);

    dpadEl = document.createElement("div");
    dpadEl.className = "g3d-dpad";
    dpadEl.setAttribute("aria-label", "Move around garden");
    dpadEl.innerHTML =
      '<div class="g3d-dpad-ring"></div>' +
      '<div class="g3d-dpad-arrow g3d-dpad-arrow--up">' + ICONS.arrowUp + '</div>' +
      '<div class="g3d-dpad-arrow g3d-dpad-arrow--down">' + ICONS.arrowDown + '</div>' +
      '<div class="g3d-dpad-arrow g3d-dpad-arrow--left">' + ICONS.arrowLeft + '</div>' +
      '<div class="g3d-dpad-arrow g3d-dpad-arrow--right">' + ICONS.arrowRight + '</div>' +
      '<div class="g3d-dpad-core"></div>' +
      '<div class="g3d-joy-hint">হাঁটতে টানো</div>';
    dpadCore = dpadEl.querySelector(".g3d-dpad-core");
    joyHintEl = dpadEl.querySelector(".g3d-joy-hint");
    dpadArrows.up = dpadEl.querySelector(".g3d-dpad-arrow--up");
    dpadArrows.down = dpadEl.querySelector(".g3d-dpad-arrow--down");
    dpadArrows.left = dpadEl.querySelector(".g3d-dpad-arrow--left");
    dpadArrows.right = dpadEl.querySelector(".g3d-dpad-arrow--right");
    hud.appendChild(dpadEl);

    interactWrap = document.createElement("div");
    interactWrap.className = "g3d-interact-wrap";
    interactBtn = document.createElement("button");
    interactBtn.type = "button";
    interactBtn.className = "g3d-interact-btn";
    interactBtn.innerHTML =
      '<span class="g3d-interact-icon">' + ICONS.sparkle + '</span>' +
      '<span class="g3d-interact-label">Interact</span>' +
      '<span class="g3d-interact-key">E</span>';
    interactIconEl = interactBtn.querySelector(".g3d-interact-icon");
    interactLabelEl = interactBtn.querySelector(".g3d-interact-label");
    interactKeyEl = interactBtn.querySelector(".g3d-interact-key");
    interactWrap.appendChild(interactBtn);
    hud.appendChild(interactWrap);

    var side = document.createElement("div");
    side.className = "g3d-side-actions";
    var sideRow = document.createElement("div");
    sideRow.className = "g3d-side-row";

    runBtn = document.createElement("button");
    runBtn.type = "button";
    runBtn.className = "g3d-run-btn";
    runBtn.innerHTML = ICONS.run + '<span>Run</span>';
    sideRow.appendChild(runBtn);

    autoBtn = document.createElement("button");
    autoBtn.type = "button";
    autoBtn.className = "g3d-auto-btn";
    autoBtn.innerHTML = ICONS.auto + '<span>Auto</span>';
    sideRow.appendChild(autoBtn);

    side.appendChild(sideRow);

    var kbHint = document.createElement("div");
    kbHint.className = "g3d-kb-hint";
    kbHint.textContent = "Drag 360° Rotate · WASD / Joystick Walk · Scroll Zoom · E Interact";
    side.appendChild(kbHint);
    hud.appendChild(side);

    uiRoot.appendChild(hud);
    sceneEl.appendChild(uiRoot);

    toastEl = document.createElement("div");
    toastEl.className = "g3d-toast";
    document.body.appendChild(toastEl);

    loaderEl = document.createElement("div");
    loaderEl.className = "g3d-loader";
    loaderEl.innerHTML =
      '<div class="g3d-loader-card">' +
      '<h3 class="g3d-loader-title">Entering the Garden</h3>' +
      '<p class="g3d-loader-sub">বাগান সাজানো হচ্ছে…</p>' +
      '<div class="g3d-loader-track"><div class="g3d-loader-fill"></div></div>' +
      '</div>';
    loaderFillEl = loaderEl.querySelector(".g3d-loader-fill");
    loaderSubEl = loaderEl.querySelector(".g3d-loader-sub");
    sceneEl.appendChild(loaderEl);

    [enterWrap, topbar, spotWrap, interactWrap, side].forEach(isolateElementEvents);

    enterBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setExploring(true);
    });
    exitBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setExploring(false);
    });
    dressBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var next = dressMode === "white" ? "pink" : "white";
      setDressSwatch(next);
      if (externalChar && typeof externalChar.setDressColor === "function") {
        externalChar.setDressColor(next);
      }
      if (onDressToggleCb) onDressToggleCb(next);
      showToast(next === "pink" ? "প্যাস্টেল পিংক ড্রেস 🌸" : "আইভরি হোয়াইট ড্রেস 🤍", 1800);
    });
    bouquetBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (onBouquetClickCb) {
        onBouquetClickCb();
      } else {
        goScene(3);
      }
    });
    interactBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      triggerInteract();
    });
    runBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      runToggle = !runToggle;
      runBtn.classList.toggle("is-active", runToggle);
    });
    autoBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setAutoWalk(!autoWalk);
    });

    bindJoystick();
  }

  function isolateElementEvents(el) {
    ["touchstart", "touchmove", "touchend", "pointerdown", "pointermove", "pointerup"].forEach(function (ev) {
      el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
  }

  function bindJoystick() {
    if (joystickBound || disposed || !dpadEl || !dpadCore) return;
    joystickBound = true;
    var maxR = 36;

    function updateFromClient(clientX, clientY) {
      var rect = dpadEl.getBoundingClientRect();
      var cx = rect.left + rect.width * 0.5;
      var cy = rect.top + rect.height * 0.5;
      var dx = clientX - cx;
      var dy = clientY - cy;
      var r = Math.min(maxR, rect.width * 0.34);
      var d = Math.hypot(dx, dy);
      if (d > r) {
        dx = (dx / d) * r;
        dy = (dy / d) * r;
      }
      joy.x = dx / r;
      joy.y = dy / r;
      dpadCore.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)";
      dpadArrows.up.classList.toggle("is-lit", joy.y < -0.25);
      dpadArrows.down.classList.toggle("is-lit", joy.y > 0.25);
      dpadArrows.left.classList.toggle("is-lit", joy.x < -0.25);
      dpadArrows.right.classList.toggle("is-lit", joy.x > 0.25);
      if (Math.hypot(joy.x, joy.y) > 0.16 && autoWalk) setAutoWalk(false);
    }

    addTrackedListener(joystickListeners, dpadEl, "pointerdown", function (e) {
      e.stopPropagation();
      e.preventDefault();
      joy.active = true;
      joy.pointerId = e.pointerId;
      dpadEl.classList.add("is-active");
      if (joyHintEl) joyHintEl.style.opacity = "0";
      try { dpadEl.setPointerCapture(e.pointerId); } catch (_) {}
      updateFromClient(e.clientX, e.clientY);
    }, { passive: false }, false);

    addTrackedListener(joystickListeners, dpadEl, "pointermove", function (e) {
      if (!joy.active || e.pointerId !== joy.pointerId) return;
      e.stopPropagation();
      e.preventDefault();
      updateFromClient(e.clientX, e.clientY);
    }, { passive: false }, false);

    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) {
      addTrackedListener(joystickListeners, dpadEl, ev, function (e) {
        if (joy.pointerId !== null && e.pointerId !== undefined && e.pointerId !== joy.pointerId) return;
        e.stopPropagation();
        resetJoy();
      }, { passive: true }, false);
    });

    ["touchstart", "touchmove"].forEach(function (ev) {
      addTrackedListener(joystickListeners, dpadEl, ev, function (e) {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }, { passive: false }, false);
    });

    addTrackedListener(joystickListeners, window, "blur", resetJoy, false, false);
  }

  /* ------------------------------------------------------------------------
     Smooth 360° Orbit Drag / Pinch / Tap / Keyboard Controls
     ------------------------------------------------------------------------ */
  function bindInputs() {
    if (inputsBound || disposed || !canvas) return;
    inputsBound = true;

    addTrackedListener(inputListeners, canvas, "contextmenu", function (e) {
      if (sceneActive) e.preventDefault();
    }, false, false);

    addTrackedListener(inputListeners, canvas, "pointerdown", function (e) {
      if (!sceneActive) return;
      e.stopPropagation();

      if (!exploring) {
        cam.introUserControlled = true;
        cam.introTargetYaw = cam.introYaw;
        cam.introTargetPitch = cam.introPitch;
        cam.introVelYaw = 0;
        cam.introVelPitch = 0;
      } else {
        glide = null;
        cam.velYaw = 0;
        cam.velPitch = 0;
      }

      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
      canvas.classList.add("is-dragging");
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}

      if (activePointers.size === 1) {
        tapCandidate = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      } else {
        tapCandidate = null;
        if (activePointers.size === 2) {
          var pts = Array.from(activePointers.values());
          lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      }
    }, { passive: false }, false);

    addTrackedListener(inputListeners, canvas, "pointermove", function (e) {
      if (!sceneActive || !activePointers.has(e.pointerId)) return;
      if (e.pointerType === "mouse" && e.buttons === 0) {
        onPointerEnd(e);
        return;
      }

      e.stopPropagation();
      e.preventDefault();

      var now = performance.now();
      var prev = activePointers.get(e.pointerId);
      var dx = e.clientX - prev.x;
      var dy = e.clientY - prev.y;
      var moveDt = Math.max(0.008, (now - prev.t) * 0.001);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: now });

      if (activePointers.size === 1) {
        if (tapCandidate && Math.hypot(e.clientX - tapCandidate.x, e.clientY - tapCandidate.y) > 8) {
          tapCandidate = null;
        }
        var sens = isMobileDevice() ? 0.0086 : 0.0072;
        var dYaw = -dx * sens;

        if (!exploring) {
          var dIntroPitch = dy * sens * 0.65;
          cam.introTargetYaw += dYaw;
          cam.introTargetPitch = clamp(cam.introTargetPitch + dIntroPitch, 0.08, 0.95);
          cam.introVelYaw = lerp(cam.introVelYaw, clamp(dYaw / moveDt, -6.5, 6.5), 0.55);
          cam.introVelPitch = lerp(cam.introVelPitch, clamp(dIntroPitch / moveDt, -3.5, 3.5), 0.55);
          cam.lastDragTime = now;
        } else {
          var dPitch = externalChar ? (dy * sens * 0.72) : (-dy * sens * 0.72);
          cam.targetYaw += dYaw;
          if (externalChar) {
            cam.targetPitch = clamp(cam.targetPitch + dPitch, -0.18, 1.18);
          } else {
            cam.targetPitch = clamp(cam.targetPitch + dPitch, -0.42, 0.58);
          }
          cam.velYaw = lerp(cam.velYaw, clamp(dYaw / moveDt, -7.2, 7.2), 0.55);
          cam.velPitch = lerp(cam.velPitch, clamp(dPitch / moveDt, -4.0, 4.0), 0.55);
          cam.lastDragTime = now;
          glide = null;
        }
      } else if (activePointers.size === 2) {
        var pts = Array.from(activePointers.values());
        var pd = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0) {
          if (!exploring) {
            cam.introTargetDist = clamp(cam.introTargetDist - (pd - lastPinchDist) * 0.048, 14.0, 30.0);
          } else if (externalChar) {
            cam.targetDist = clamp(cam.targetDist - (pd - lastPinchDist) * 0.017, 1.9, 9.8);
          }
        }
        lastPinchDist = pd;
      }
    }, { passive: false }, false);

    function onPointerEnd(e) {
      if (!activePointers.has(e.pointerId)) return;
      if (sceneActive) e.stopPropagation();
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;
      if (activePointers.size === 0) {
        canvas.classList.remove("is-dragging");
        if (performance.now() - cam.lastDragTime > 95) {
          cam.velYaw = 0;
          cam.velPitch = 0;
          cam.introVelYaw = 0;
          cam.introVelPitch = 0;
        }
      }

      if (tapCandidate && tapCandidate.id === e.pointerId && sceneActive) {
        var dtTap = performance.now() - tapCandidate.t;
        if (dtTap < 330) handleWorldTap(e.clientX, e.clientY);
        tapCandidate = null;
      }
    }

    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) {
      addTrackedListener(inputListeners, canvas, ev, onPointerEnd, { passive: true }, false);
    });

    ["touchstart", "touchmove"].forEach(function (ev) {
      addTrackedListener(inputListeners, canvas, ev, function (e) {
        if (!sceneActive) return;
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }, { passive: false }, false);
    });

    addTrackedListener(inputListeners, canvas, "wheel", function (e) {
      if (!sceneActive) return;
      e.preventDefault();
      if (!exploring) {
        cam.introUserControlled = true;
        cam.introTargetDist = clamp(cam.introTargetDist + e.deltaY * 0.018, 14.0, 30.0);
      } else if (externalChar) {
        cam.targetDist = clamp(cam.targetDist + e.deltaY * 0.0046, 1.9, 9.8);
      } else {
        camera.fov = clamp(camera.fov + e.deltaY * 0.02, 42, 70);
        camera.updateProjectionMatrix();
      }
    }, { passive: false }, false);

    addTrackedListener(inputListeners, window, "keydown", function (e) {
      if (!exploring || !sceneActive) return;
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea") return;

      var k = e.key.toLowerCase();
      if (k === "w" || k === "a" || k === "s" || k === "d" || k.indexOf("arrow") === 0) {
        keys[k] = true;
        if (autoWalk) setAutoWalk(false);
        glide = null;
      } else if (k === "shift") {
        keys.shift = true;
      } else if (k === "e" || k === " ") {
        if (interactWrap && interactWrap.classList.contains("is-visible")) {
          e.preventDefault();
          triggerInteract();
        }
      } else if (k === "escape") {
        var openModal = document.querySelector(".g3d-note-modal.is-open");
        if (!openModal) setExploring(false);
      }
    }, false, false);

    addTrackedListener(inputListeners, window, "keyup", function (e) {
      var k = e.key.toLowerCase();
      keys[k] = false;
      if (k === "shift") keys.shift = false;
    }, false, false);

    addTrackedListener(inputListeners, window, "blur", clearTransientInput, false, false);

    addTrackedListener(inputListeners, document, "visibilitychange", function () {
      if (document.hidden) {
        clearTransientInput();
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (initialized && sceneActive && !contextLost && !disposed) {
        lastTime = performance.now();
        cancelAnimationFrame(rafId);
        rafId = 0;
        loop(lastTime);
      }
    }, false, false);

    addTrackedListener(inputListeners, window, "pagehide", function (e) {
      if (e && e.persisted) return;
      dispose();
    }, false, false);

    addTrackedListener(inputListeners, window, "resize", handleResize, { passive: true }, false);
  }

  function handleWorldTap(clientX, clientY) {
    if (!raycaster || !camera) return;
    var rect = canvas.getBoundingClientRect();
    var ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    var ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    tapNdc.set(ndcX, ndcY);
    raycaster.setFromCamera(tapNdc, camera);

    if (exploring && interactionHandler && typeof interactionHandler.onTapWorld === "function") {
      if (interactionHandler.onTapWorld(raycaster)) return;
    }

    if (raycaster.ray.intersectPlane(tapWaterPlane, tapHitVec)) {
      if (Math.hypot(tapHitVec.x - LAYOUT.pond.x, tapHitVec.z - LAYOUT.pond.z) <= LAYOUT.pond.waterRadius - 0.15) {
        spawnRipple(tapHitVec.x, tapHitVec.z, 1.0);
        if (Math.random() < 0.35) spawnWishLantern(tapHitVec.x, tapHitVec.z);
      }
    }
  }

  function triggerInteract() {
    if (onInteractClickCb) {
      onInteractClickCb();
    } else if (interactionHandler && typeof interactionHandler.onInteract === "function") {
      interactionHandler.onInteract();
    }
  }

  /* ------------------------------------------------------------------------
     Mood Cloning, Lighting & Orchestrated Scene Build
     ------------------------------------------------------------------------ */
  function cloneMoodState(key) {
    var m = MOODS[key] || MOODS.midnight;
    return {
      skyTop: new THREE.Color(m.skyTop),
      skyHorizon: new THREE.Color(m.skyHorizon),
      skyGlow: new THREE.Color(m.skyGlow),
      sunDir: new THREE.Vector3(m.sunDir[0], m.sunDir[1], m.sunDir[2]).normalize(),
      sunColor: new THREE.Color(m.sunColor),
      sunSize: m.sunSize,
      moonDir: new THREE.Vector3(m.moonDir[0], m.moonDir[1], m.moonDir[2]).normalize(),
      starStrength: m.starStrength,
      cloudStrength: m.cloudStrength,
      fogColor: new THREE.Color(m.fogColor),
      fogDensity: m.fogDensity,
      hemiSky: new THREE.Color(m.hemiSky),
      hemiGround: new THREE.Color(m.hemiGround),
      hemiInt: m.hemiInt,
      dirColor: new THREE.Color(m.dirColor),
      dirInt: m.dirInt,
      fillColor: new THREE.Color(m.fillColor),
      fillInt: m.fillInt,
      exposure: m.exposure,
      bloomStrength: m.bloomStrength,
      warmth: m.warmth,
      flowerGlow: m.flowerGlow,
      lanternGlow: m.lanternGlow,
      fireflyAlpha: m.fireflyAlpha,
      rainAlpha: m.rainAlpha,
      windStrength: m.windStrength,
      pondMist: m.pondMist,
      waterDeep: new THREE.Color(m.waterDeep),
      waterShallow: new THREE.Color(m.waterShallow),
      waterRim: new THREE.Color(m.waterRim),
      waterReflect: new THREE.Color(m.waterReflect),
      grassTint: new THREE.Color(m.grassTint)
    };
  }

  function buildLighting(isMobile, lowEnd) {
    hemiLight = new THREE.HemisphereLight(moodCur.hemiSky, moodCur.hemiGround, moodCur.hemiInt);
    scene.add(hemiLight);

    dirLight = new THREE.DirectionalLight(moodCur.dirColor, moodCur.dirInt);
    dirLight.position.set(-22, 34, 18);
    var useShadows = !lowEnd;
    dirLight.castShadow = useShadows;
    if (useShadows) {
      var sSize = isMobile ? 512 : 2048;
      var sHalf = isMobile ? 30 : 40;
      dirLight.shadow.mapSize.set(sSize, sSize);
      dirLight.shadow.camera.left = -sHalf;
      dirLight.shadow.camera.right = sHalf;
      dirLight.shadow.camera.top = sHalf;
      dirLight.shadow.camera.bottom = -sHalf;
      dirLight.shadow.camera.near = isMobile ? 6 : 2;
      dirLight.shadow.camera.far = isMobile ? 95 : 115;
      dirLight.shadow.bias = isMobile ? -0.0005 : -0.00045;
      dirLight.shadow.normalBias = isMobile ? 0.045 : 0.035;
    }
    scene.add(dirLight);

    fillLight = new THREE.DirectionalLight(moodCur.fillColor, moodCur.fillInt);
    fillLight.position.set(22, 16, -24);
    scene.add(fillLight);
  }

  function initThree() {
    if (disposed || initialized || failedInit) return;
    if (!window.THREE || !window.GardenTextures || !window.GardenShaders || !window.GardenAssets) {
      failedInit = true;
      console.warn("[Garden3D] Missing required 3D modules — falling back to 2D view.");
      return;
    }

    THREE = window.THREE;
    var GT = window.GardenTextures;
    var GS = window.GardenShaders;
    var GA = window.GardenAssets;
    var isMobile = isMobileDevice();

    try {
      canvas = document.createElement("canvas");
      canvas.id = "g3d-canvas";
      canvas.setAttribute("aria-label", "Interactive 3D romantic garden");
      canvas.style.pointerEvents = "auto";
      canvas.style.touchAction = "none";
      stageEl.appendChild(canvas);

      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: !isMobile,
        alpha: false,
        powerPreference: "high-performance"
      });
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = MOODS[moodTargetKey].exposure;
      isLowEnd = isLowEndDevice(renderer);
      renderer.shadowMap.enabled = !isLowEnd && !isMobile;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.localClippingEnabled = false;
      var w = stageEl.clientWidth || window.innerWidth;
      var h = Math.max(1, stageEl.clientHeight || window.innerHeight);
      var dpr = pixelRatio();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);

      addTrackedListener(contextListeners, canvas, "webglcontextlost", function (e) {
        e.preventDefault();
        contextLost = true;
        clearTransientInput();
        cancelAnimationFrame(rafId);
        rafId = 0;
        showToast("3D view paused — restoring…", 2500);
      }, false, false);
      addTrackedListener(contextListeners, canvas, "webglcontextrestored", function () {
        contextLost = false;
        lastTime = performance.now();
        if (sceneActive && !document.hidden && !disposed) {
          cancelAnimationFrame(rafId);
          rafId = 0;
          loop(lastTime);
        }
      }, false, false);

      scene = new THREE.Scene();
      moodCur = cloneMoodState(moodTargetKey);
      scene.fog = new THREE.FogExp2(moodCur.fogColor.getHex(), moodCur.fogDensity);
      scene.background = moodCur.fogColor.clone();

      camera = new THREE.PerspectiveCamera(w < 760 ? 60 : 54, w / h, 0.15, 250);

      raycaster = new THREE.Raycaster();
      tapNdc = new THREE.Vector2();
      tapWaterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.055);
      tapHitVec = new THREE.Vector3();
      mistTintColor = new THREE.Color(0xe6eeff);
      moodTargetStates = Object.create(null);
      Object.keys(MOODS).forEach(function (mk) {
        moodTargetStates[mk] = cloneMoodState(mk);
      });
      tempMat = new THREE.Matrix4();
      tempVec = new THREE.Vector3();
      tempQuat = new THREE.Quaternion();
      tempEuler = new THREE.Euler(0, 0, 0, "YXZ");
      dummyObj = new THREE.Object3D();

      /* 1. Generate all procedural PBR textures, leaf cards & mood PMREM env maps */
      textures = GT.createFactory(renderer, isMobile, track);
      Object.keys(MOODS).forEach(function (mk) {
        envMaps[mk] = textures.buildMoodEnvMap(MOODS[mk]);
      });
      if (envMaps[moodTargetKey]) {
        scene.environment = envMaps[moodTargetKey];
        activeEnvKey = moodTargetKey;
      }

      /* 2. Build 3D Lantern coords on exact terrain heightfield & shared shader bus */
      var lanternPts = LANTERN_XZ.map(function (xz) {
        return [xz[0], GS.getTerrainY(xz[0], xz[1], LAYOUT) + 3.03, xz[1]];
      });
      sharedUniforms = GS.createSharedUniforms(moodCur, lanternPts, FENCE_BOUNDS);

      /* 3. Lighting, Atmospheric Sky Dome & Collisions */
      buildCollisionMap();
      buildLighting(isMobile, isLowEnd);

      var skyRes = GS.createSkyDomeMaterial(moodCur, sharedUniforms);
      skyUniforms = skyRes.uniforms;
      var skyMesh = new THREE.Mesh(track(new THREE.SphereGeometry(185, 36, 20)), track(skyRes.material));
      scene.add(skyMesh);

      /* 4. Planar Mirror Reflection Render Target (graceful fallback if unavailable) */
      try {
        if (isMobile) throw new Error("no mirror on phones");
        var mScale = isMobile ? 0.35 : 0.5;
        mirrorRT = track(new THREE.WebGLRenderTarget(
          Math.max(128, Math.floor(w * dpr * mScale)),
          Math.max(128, Math.floor(h * dpr * mScale)),
          { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false }
        ));
        mirrorCam = new THREE.PerspectiveCamera();
        mirrorBias = new THREE.Matrix4().set(
          0.5, 0.0, 0.0, 0.5,
          0.0, 0.5, 0.0, 0.5,
          0.0, 0.0, 0.5, 0.5,
          0.0, 0.0, 0.0, 1.0
        );
        mirrorMatrix = new THREE.Matrix4();
        mirrorClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.055);
        useMirror = true;
      } catch (mErr) {
        useMirror = false;
      }

      /* 5. Build complete procedural botanical & architectural world */
      var ctx = {
        scene: scene,
        T: textures,
        S: GS,
        shared: sharedUniforms,
        LAYOUT: LAYOUT,
        LANTERN_XZ: LANTERN_XZ,
        FENCE_POS: FENCE_POS,
        FENCE_BOUNDS: FENCE_BOUNDS,
        WORLD_BOUNDS: WORLD_BOUNDS,
        track: track,
        isMobile: isMobile,
        moodCur: moodCur
      };

      /* HDR-friendly warm emissive materials trigger selective bloom softly */
      fairyBulbMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.32, 0.72) }));
      lanternCoreMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.05, 1.48, 0.78) }));
      lanternHaloMat = track(new THREE.SpriteMaterial({
        map: textures.bokehTex,
        color: 0xffd296,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));

      GA.buildTerrainAndPaths(ctx);
      pondData = GA.buildPond(ctx, mirrorRT ? mirrorRT.texture : null, useMirror);
      gazeboData = GA.buildGazebo(ctx, fairyBulbMat);
      GA.buildArch(ctx, fairyBulbMat);
      GA.buildFlowerBeds(ctx);
      GA.buildDenseGarden(ctx);
      GA.buildTrees(ctx);
      GA.buildBenches(ctx);
      lanternData = GA.buildLanterns(ctx, lanternPts, lanternCoreMat, lanternHaloMat);
      GA.buildFenceAndSignpost(ctx);
      fxData = GA.buildWildlifeAndFX(ctx);
      if (fxData && fxData.fireflyUniforms) fxData.fireflyUniforms.uPixelRatio.value = dpr;

      /* Floating wish lantern shared pool */
      wishPadGeo = track(new THREE.CylinderGeometry(0.18, 0.14, 0.04, 10));
      wishPadMat = track(new THREE.MeshStandardMaterial({ color: 0xf4c8d4, roughness: 0.55 }));
      wishGlowGeo = track(new THREE.CylinderGeometry(0.08, 0.095, 0.18, 8));
      wishGlowMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.42, 0.68) }));

      /* 6. Pure-WebGL HDR Selective Bloom + ACES + DSLR Split-Tone Post-Processor */
      postProc = isMobile ? null : GS.createPostProcessor(renderer, Math.max(2, Math.floor(w * dpr)), Math.max(2, Math.floor(h * dpr)), isMobile);

      if (isMobile) thinPlants();
      bindInputs();
      stageEl.classList.add("g3d-ready");
      sceneEl.classList.add("g3d-active");
      applyMoodImmediate(moodTargetKey);

      initialized = true;
      lastTime = performance.now();
      if (sceneActive && !document.hidden) loop(lastTime);

      document.dispatchEvent(new CustomEvent("garden3d:ready", { detail: window.Garden3D }));
    } catch (err) {
      failedInit = true;
      clearTrackedListeners(inputListeners);
      inputsBound = false;
      clearTrackedListeners(contextListeners);
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
      console.warn("[Garden3D] WebGL fallback to 2D SVG:", err);
    }
  }

  /* ------------------------------------------------------------------------
     Dynamic FX Helpers (Ripples, Floating Wish Lanterns, Petal Bursts)
     ------------------------------------------------------------------------ */
  function spawnRipple(x, z, intensity) {
    if (!pondData || !pondData.waterUniforms) return;
    pondData.waterUniforms.uRipples.value[rippleCursor].set(x, z, elapsed, intensity || 1.0);
    rippleCursor = (rippleCursor + 1) % 6;
  }

  function spawnWishLantern(x, z) {
    if (!scene || !wishPadGeo) return;
    if (wishLanterns.length > 8) {
      var oldest = wishLanterns.shift();
      scene.remove(oldest.mesh);
    }
    var grp = new THREE.Group();
    var pad = new THREE.Mesh(wishPadGeo, wishPadMat);
    var glow = new THREE.Mesh(wishGlowGeo, wishGlowMat);
    glow.position.y = 0.1;
    grp.add(pad, glow);
    grp.position.set(x, 0.08, z);
    scene.add(grp);
    wishLanterns.push({
      mesh: grp,
      age: 0,
      dx: (Math.random() - 0.5) * 0.22,
      dz: (Math.random() - 0.5) * 0.22
    });
    spawnRipple(x, z, 1.15);
  }

  function scatterButterflies(x, z) {
    if (!fxData || !fxData.butterflies) return;
    for (var i = 0; i < fxData.butterflies.length; i++) {
      var b = fxData.butterflies[i];
      if (Math.hypot(b.x - x, b.z - z) < 5.5) b.scatterBoost = 1.0;
    }
  }

  function spawnPetalBurst(x, y, z, count) {
    if (!fxData || !fxData.petalData || !fxData.petalData.length) return;
    var pList = fxData.petalData;
    var n = Math.min(count || 16, pList.length);
    for (var i = 0; i < n; i++) {
      var p = pList[Math.floor(Math.random() * pList.length)];
      p.x = x + (Math.random() - 0.5) * 0.9;
      p.y = y + 0.4 + Math.random() * 0.8;
      p.z = z + (Math.random() - 0.5) * 0.9;
      p.vy = 0.3 + Math.random() * 0.45;
    }
  }

  /* ------------------------------------------------------------------------
     Mood Transition & Shared Uniform Sync
     ------------------------------------------------------------------------ */
  function applyMoodImmediate(key) {
    moodTargetKey = MOODS[key] ? key : "midnight";
    if (!scene) return;
    moodCur = cloneMoodState(moodTargetKey);
    if (envMaps[moodTargetKey] && activeEnvKey !== moodTargetKey) {
      scene.environment = envMaps[moodTargetKey];
      activeEnvKey = moodTargetKey;
    }
    syncUniformsToMood();
    renderer.toneMappingExposure = moodCur.exposure;
  }

  function updateMoodTransition(dt) {
    if (!moodTargetStates) return;
    var tgt = moodTargetStates[moodTargetKey];
    if (!tgt || !moodCur) return;
    if (envMaps[moodTargetKey] && activeEnvKey !== moodTargetKey) {
      scene.environment = envMaps[moodTargetKey];
      activeEnvKey = moodTargetKey;
    }
    var k = Math.min(1, dt * 1.45);
    moodCur.skyTop.lerp(tgt.skyTop, k);
    moodCur.skyHorizon.lerp(tgt.skyHorizon, k);
    moodCur.skyGlow.lerp(tgt.skyGlow, k);
    moodCur.sunDir.lerp(tgt.sunDir, k).normalize();
    moodCur.sunColor.lerp(tgt.sunColor, k);
    moodCur.sunSize = lerp(moodCur.sunSize, tgt.sunSize, k);
    moodCur.moonDir.lerp(tgt.moonDir, k).normalize();
    moodCur.starStrength = lerp(moodCur.starStrength, tgt.starStrength, k);
    moodCur.cloudStrength = lerp(moodCur.cloudStrength, tgt.cloudStrength, k);
    moodCur.fogColor.lerp(tgt.fogColor, k);
    moodCur.fogDensity = lerp(moodCur.fogDensity, tgt.fogDensity, k);
    moodCur.hemiSky.lerp(tgt.hemiSky, k);
    moodCur.hemiGround.lerp(tgt.hemiGround, k);
    moodCur.hemiInt = lerp(moodCur.hemiInt, tgt.hemiInt, k);
    moodCur.dirColor.lerp(tgt.dirColor, k);
    moodCur.dirInt = lerp(moodCur.dirInt, tgt.dirInt, k);
    moodCur.fillColor.lerp(tgt.fillColor, k);
    moodCur.fillInt = lerp(moodCur.fillInt, tgt.fillInt, k);
    moodCur.exposure = lerp(moodCur.exposure, tgt.exposure, k);
    moodCur.bloomStrength = lerp(moodCur.bloomStrength, tgt.bloomStrength, k);
    moodCur.warmth = lerp(moodCur.warmth, tgt.warmth, k);
    moodCur.flowerGlow = lerp(moodCur.flowerGlow, tgt.flowerGlow, k);
    moodCur.lanternGlow = lerp(moodCur.lanternGlow, tgt.lanternGlow, k);
    moodCur.fireflyAlpha = lerp(moodCur.fireflyAlpha, tgt.fireflyAlpha, k);
    moodCur.rainAlpha = lerp(moodCur.rainAlpha, tgt.rainAlpha, k);
    moodCur.windStrength = lerp(moodCur.windStrength, tgt.windStrength, k);
    moodCur.pondMist = lerp(moodCur.pondMist, tgt.pondMist, k);
    moodCur.waterDeep.lerp(tgt.waterDeep, k);
    moodCur.waterShallow.lerp(tgt.waterShallow, k);
    moodCur.waterRim.lerp(tgt.waterRim, k);
    moodCur.waterReflect.lerp(tgt.waterReflect, k);
    moodCur.grassTint.lerp(tgt.grassTint, k);
    syncUniformsToMood();
  }

  function syncUniformsToMood() {
    scene.fog.color.copy(moodCur.fogColor);
    scene.fog.density = moodCur.fogDensity;
    scene.background.copy(moodCur.fogColor);
    renderer.toneMappingExposure = moodCur.exposure;

    hemiLight.color.copy(moodCur.hemiSky);
    hemiLight.groundColor.copy(moodCur.hemiGround);
    hemiLight.intensity = moodCur.hemiInt;
    dirLight.color.copy(moodCur.dirColor);
    dirLight.intensity = moodCur.dirInt;
    /* Keep key directional light elevated above horizon so shadows stay clean */
    var keyVec = moodCur.sunSize > 0.15 ? moodCur.sunDir : moodCur.moonDir;
    dirLight.position.set(keyVec.x * 42, Math.max(18, keyVec.y * 42 + 12), keyVec.z * 42);
    fillLight.color.copy(moodCur.fillColor);
    fillLight.intensity = moodCur.fillInt;

    if (sharedUniforms) {
      sharedUniforms.uTime.value = elapsed;
      sharedUniforms.uWindStrength.value = moodCur.windStrength;
      sharedUniforms.uWetness.value = clamp(moodCur.rainAlpha * 1.15, 0, 1);
      sharedUniforms.uLanternGlow.value = moodCur.lanternGlow;
      sharedUniforms.uSunDir.value.copy(moodCur.sunDir);
      sharedUniforms.uSunColor.value.copy(moodCur.sunColor);
      sharedUniforms.uDirColor.value.copy(moodCur.dirColor);
      sharedUniforms.uFogColor.value.copy(moodCur.fogColor);
      sharedUniforms.uFogDensity.value = moodCur.fogDensity;
      sharedUniforms.uGrassTint.value.copy(moodCur.grassTint);
      sharedUniforms.uFlowerGlow.value = moodCur.flowerGlow;
      sharedUniforms.uPondMist.value = moodCur.pondMist;
    }

    if (skyUniforms) {
      skyUniforms.uTopColor.value.copy(moodCur.skyTop);
      skyUniforms.uHorizonColor.value.copy(moodCur.skyHorizon);
      skyUniforms.uGlowColor.value.copy(moodCur.skyGlow);
      skyUniforms.uSunSize.value = moodCur.sunSize;
      skyUniforms.uMoonDir.value.copy(moodCur.moonDir);
      skyUniforms.uStarStrength.value = moodCur.starStrength;
      skyUniforms.uCloudStrength.value = moodCur.cloudStrength;
    }

    if (pondData && pondData.waterUniforms) {
      var wu = pondData.waterUniforms;
      wu.uDeepColor.value.copy(moodCur.waterDeep);
      wu.uShallowColor.value.copy(moodCur.waterShallow);
      wu.uRimColor.value.copy(moodCur.waterRim);
      wu.uReflectColor.value.copy(moodCur.waterReflect);
      wu.uRainStrength.value = moodCur.rainAlpha;
    }
    if (pondData && pondData.mistMat) {
      pondData.mistMat.opacity = moodCur.pondMist;
      pondData.mistMat.color.copy(moodCur.fogColor).lerp(mistTintColor, 0.72);
    }

    if (lanternHaloMat) lanternHaloMat.opacity = 0.56 * clamp(moodCur.lanternGlow, 0.25, 1.25);
    if (fxData && fxData.fireflyUniforms) fxData.fireflyUniforms.uAlpha.value = moodCur.fireflyAlpha;
    if (fxData && fxData.rainMat) {
      fxData.rainMat.opacity = moodCur.rainAlpha * 0.44;
      fxData.rainLines.visible = moodCur.rainAlpha > 0.03;
    }
    if (fxData && fxData.rayMat) {
      fxData.rayMat.opacity = clamp(moodCur.sunSize * 0.085, 0, 0.09);
    }
  }

  /* ------------------------------------------------------------------------
     State Transitions & Navigation
     ------------------------------------------------------------------------ */
  function setExploring(on) {
    if (disposed) return;
    if (on && !initialized) initThree();
    if (!initialized) return;
    exploring = !!on;
    sceneEl.classList.toggle("g3d-exploring", exploring);
    document.body.classList.toggle("g3d-is-exploring", exploring);

    if (exploring) {
      cam.velYaw = 0;
      cam.velPitch = 0;
      cam.introVelYaw = 0;
      cam.introVelPitch = 0;
      cam.focusX = player.x;
      cam.focusY = player.y + cam.lookAtY;
      cam.focusZ = player.z;
      cam.actualDist = cam.dist;

      glide = {
        fromX: player.x, fromZ: player.z,
        fromYaw: cam.yaw, fromPitch: cam.pitch,
        toX: player.x, toZ: player.z,
        toYaw: cam.yaw + wrapAngle(player.yaw - cam.yaw),
        toPitch: externalChar ? 0.2 : 0.0,
        t: 0, dur: 0.68
      };
      if (externalChar && externalChar.setVisible) externalChar.setVisible(true);

      if (!cam.shownOrbitHint) {
        clearOrbitHintTimer();
        orbitHintTimer = setTimeout(function () {
          orbitHintTimer = 0;
          if (!disposed && sceneActive && exploring && !cam.shownOrbitHint) {
            cam.shownOrbitHint = true;
            showToast("স্ক্রিন ড্র্যাগ করে ৩৬০° ঘোরাও · জয়স্টিক টানলে ক্যারেক্টার হাঁটবে", 3400);
          }
        }, 850);
      }
    } else {
      clearOrbitHintTimer();
      setAutoWalk(false);
      glide = null;
      clearTransientInput();
      cam.introTargetYaw = cam.introYaw;
      cam.introTargetPitch = cam.introPitch;
      cam.introUserControlled = false;
      setInteractPrompt({ visible: false });
      cam.yaw = cam.yaw + wrapAngle(0 - cam.yaw);
      cam.targetYaw = cam.yaw;
    }
  }

  function setAutoWalk(on) {
    autoWalk = !!on;
    if (autoBtn) {
      autoBtn.classList.toggle("is-active", autoWalk);
      autoBtn.innerHTML = (autoWalk ? ICONS.pause : ICONS.auto) + "<span>" + (autoWalk ? "Pause" : "Auto") + "</span>";
    }
  }

  function teleportToSpot(spot) {
    if (!spot) return;
    setAutoWalk(false);
    setActiveSpot(spot.id);
    cam.velYaw = 0;
    cam.velPitch = 0;
    glide = {
      fromX: player.x, fromZ: player.z,
      fromYaw: cam.yaw, fromPitch: cam.pitch,
      toX: spot.x, toZ: spot.z,
      toYaw: cam.yaw + wrapAngle(spot.yaw - cam.yaw),
      toPitch: externalChar ? 0.2 : 0.02,
      t: 0, dur: 0.85
    };
  }

  function setActiveSpot(id) {
    activeSpotId = id;
    spotButtons.forEach(function (btn) {
      btn.classList.toggle("is-active", btn.dataset.spot === id);
    });
  }

  function goScene(sceneNum) {
    var sm = window.SceneManager;
    var result;
    var hasSmMethod = false;
    if (sm) {
      if (typeof sm.goToScene === "function") {
        hasSmMethod = true;
        result = sm.goToScene(sceneNum);
      } else if (typeof sm.goTo === "function") {
        hasSmMethod = true;
        result = sm.goTo(sceneNum);
      } else if (typeof sm.go === "function") {
        hasSmMethod = true;
        result = sm.go(sceneNum);
      } else if (typeof sm.setScene === "function") {
        hasSmMethod = true;
        result = sm.setScene(sceneNum);
      } else if (sceneNum === 3 && typeof sm.next === "function") {
        hasSmMethod = true;
        result = sm.next();
      }
    }
    if (hasSmMethod) {
      var accepted = result === true || (result === undefined && !sceneEl.classList.contains("is-active"));
      if (accepted && exploring && (!sceneEl.classList.contains("is-active") || Number(sceneNum) !== 2)) {
        setExploring(false);
      }
      return accepted;
    }
    var targetBtn =
      document.querySelector(
        '#progress-nav [data-go-scene="' + sceneNum + '"], [data-go-scene="' + sceneNum + '"], [data-scene-target="' + sceneNum + '"], [data-goto="' + sceneNum + '"]'
      ) ||
      (sceneNum === 3 ? sceneEl.querySelector(".garden-footer-nav .btn-next, .garden-footer-nav button:last-of-type") : null);
    if (targetBtn) {
      var wasActive = sceneEl.classList.contains("is-active");
      targetBtn.click();
      var transitioned = !wasActive || !sceneEl.classList.contains("is-active");
      if (transitioned && exploring && !sceneEl.classList.contains("is-active")) {
        setExploring(false);
      }
      return transitioned;
    }
    return false;
  }

  /* ------------------------------------------------------------------------
     Movement, Spherical Orbit Camera, Wildlife & Planar Mirror Pass
     ------------------------------------------------------------------------ */
  function updateMovement(dt) {
    if (!exploring) return;

    if (glide) {
      glide.t += dt / glide.dur;
      var u = clamp(glide.t, 0, 1);
      var ease = 1 - Math.pow(1 - u, 3);
      player.x = lerp(glide.fromX, glide.toX, ease);
      player.z = lerp(glide.fromZ, glide.toZ, ease);
      var gYaw = lerp(glide.fromYaw, glide.toYaw, ease);
      var gPitch = lerp(glide.fromPitch, glide.toPitch, ease);
      cam.yaw = cam.targetYaw = gYaw;
      cam.pitch = cam.targetPitch = gPitch;
      player.yaw = gYaw;
      player.y = getGroundY(player.x, player.z);
      player.speed = 0;
      player.isMoving = false;
      player.isRunning = false;
      if (u >= 1) glide = null;
      return;
    }

    var fwd = 0, strafe = 0;
    if (keys.w || keys.arrowup) fwd += 1;
    if (keys.s || keys.arrowdown) fwd -= 1;
    if (keys.d || keys.arrowright) strafe += 1;
    if (keys.a || keys.arrowleft) strafe -= 1;

    if (joy.active) {
      fwd = -joy.y;
      strafe = joy.x;
    } else if (autoWalk) {
      fwd = 0.72;
    }

    var mag = Math.hypot(fwd, strafe);
    var running = (keys.shift || runToggle) && mag > 0.25 && !autoWalk;
    var maxSpeed = running ? RUN_SPEED : WALK_SPEED;

    if (mag > 0.08) {
      if (mag > 1) { fwd /= mag; strafe /= mag; mag = 1; }
      var fx = -Math.sin(cam.yaw);
      var fz = -Math.cos(cam.yaw);
      var rx = Math.cos(cam.yaw);
      var rz = -Math.sin(cam.yaw);
      var mx = fx * fwd + rx * strafe;
      var mz = fz * fwd + rz * strafe;
      var mLen = Math.hypot(mx, mz) || 1;
      mx /= mLen; mz /= mLen;

      player.vx = lerp(player.vx, mx * maxSpeed * mag, Math.min(1, dt * 10));
      player.vz = lerp(player.vz, mz * maxSpeed * mag, Math.min(1, dt * 10));

      var desiredYaw = Math.atan2(-mx, -mz);
      player.yaw += wrapAngle(desiredYaw - player.yaw) * Math.min(1, dt * 11);

      if (activeSpotId) setActiveSpot("");
    } else {
      player.vx = lerp(player.vx, 0, Math.min(1, dt * 12));
      player.vz = lerp(player.vz, 0, Math.min(1, dt * 12));
    }

    var resolved = resolveCollisions(player.x + player.vx * dt, player.z + player.vz * dt, PLAYER_RADIUS);
    player.x = resolved.x;
    player.z = resolved.z;
    player.y = lerp(player.y, getGroundY(player.x, player.z), Math.min(1, dt * 14));
    player.speed = Math.hypot(player.vx, player.vz);
    player.isMoving = player.speed > 0.25;
    player.isRunning = player.isMoving && player.speed > WALK_SPEED + 0.9;
  }

  function updateCamera(dt) {
    if (!exploring) {
      if (!cam.introUserControlled) {
        cam.introTargetYaw += dt * 0.06;
      } else if (activePointers.size === 0) {
        if (Math.abs(cam.introVelYaw) > 0.005 || Math.abs(cam.introVelPitch) > 0.005) {
          cam.introTargetYaw += cam.introVelYaw * dt;
          cam.introTargetPitch = clamp(cam.introTargetPitch + cam.introVelPitch * dt, 0.08, 0.95);
          var iDecay = Math.exp(-5.0 * dt);
          cam.introVelYaw *= iDecay;
          cam.introVelPitch *= iDecay;
        } else {
          cam.introVelYaw = 0;
          cam.introVelPitch = 0;
        }
      }

      var kIntro = 1 - Math.exp(-12 * dt);
      cam.introYaw = lerp(cam.introYaw, cam.introTargetYaw, kIntro);
      cam.introPitch = lerp(cam.introPitch, cam.introTargetPitch, kIntro);
      cam.introDist = lerp(cam.introDist, cam.introTargetDist, kIntro);

      var cp = Math.cos(cam.introPitch);
      var ix = Math.sin(cam.introYaw) * cp * cam.introDist;
      var iy = 1.5 + Math.sin(cam.introPitch) * cam.introDist;
      var iz = -2.0 + Math.cos(cam.introYaw) * cp * cam.introDist;
      camera.position.set(ix, Math.max(1.2, iy), iz);
      camera.lookAt(0, 1.5, -2.0);
      return;
    }

    if (activePointers.size === 0 && !glide) {
      if (Math.abs(cam.velYaw) > 0.005 || Math.abs(cam.velPitch) > 0.005) {
        cam.targetYaw += cam.velYaw * dt;
        cam.targetPitch = clamp(
          cam.targetPitch + cam.velPitch * dt,
          externalChar ? -0.18 : -0.42,
          externalChar ? 1.18 : 0.58
        );
        var decay = Math.exp(-5.0 * dt);
        cam.velYaw *= decay;
        cam.velPitch *= decay;
      } else {
        cam.velYaw = 0;
        cam.velPitch = 0;
      }
    }

    if (externalChar) {
      var kOrb = 1 - Math.exp(-14 * dt);
      var kDist = 1 - Math.exp(-10 * dt);
      var kFoc = 1 - Math.exp(-12 * dt);

      cam.yaw = lerp(cam.yaw, cam.targetYaw, kOrb);
      cam.pitch = lerp(cam.pitch, cam.targetPitch, kOrb);
      cam.dist = lerp(cam.dist, cam.targetDist, kDist);

      cam.focusX = lerp(cam.focusX, player.x, kFoc);
      cam.focusY = lerp(cam.focusY, player.y + cam.lookAtY, kFoc);
      cam.focusZ = lerp(cam.focusZ, player.z, kFoc);

      var cosP = Math.cos(cam.pitch);
      var dirX = Math.sin(cam.yaw) * cosP;
      var dirY = Math.sin(cam.pitch);
      var dirZ = Math.cos(cam.yaw) * cosP;

      var safeDist = solveCameraDistance(cam.focusX, cam.focusY, cam.focusZ, dirX, dirY, dirZ, cam.dist);
      var kCol = safeDist < cam.actualDist ? (1 - Math.exp(-22 * dt)) : (1 - Math.exp(-7 * dt));
      cam.actualDist = lerp(cam.actualDist, safeDist, kCol);

      var finalX = cam.focusX + dirX * cam.actualDist;
      var finalZ = cam.focusZ + dirZ * cam.actualDist;
      var finalY = cam.focusY + dirY * cam.actualDist;

      var minCamY = getGroundY(finalX, finalZ) + 0.42;
      if (finalY < minCamY) finalY = minCamY;

      if (Math.hypot(cam.focusX - LAYOUT.gazebo.x, cam.focusZ - LAYOUT.gazebo.z) < LAYOUT.gazebo.radius - 0.3 &&
          Math.hypot(finalX - LAYOUT.gazebo.x, finalZ - LAYOUT.gazebo.z) < LAYOUT.gazebo.radius + 0.8) {
        finalY = Math.min(finalY, LAYOUT.gazebo.floorY + 3.25);
      }

      camera.position.set(finalX, finalY, finalZ);
      camera.lookAt(cam.focusX, cam.focusY + 0.08, cam.focusZ);
    } else {
      var kFp = 1 - Math.exp(-14 * dt);
      cam.yaw = lerp(cam.yaw, cam.targetYaw, kFp);
      cam.pitch = lerp(cam.pitch, cam.targetPitch, kFp);
      camera.position.set(player.x, player.y + EYE_HEIGHT, player.z);
      var fx = -Math.sin(cam.yaw) * Math.cos(cam.pitch);
      var fy = Math.sin(cam.pitch);
      var fz = -Math.cos(cam.yaw) * Math.cos(cam.pitch);
      camera.lookAt(player.x + fx * 10, player.y + EYE_HEIGHT + fy * 10, player.z + fz * 10);
    }
  }

  function updateAmbient(dt) {
    /* Koi fish swimming sinuously beneath water surface */
    if (pondData && pondData.koiList) {
      pondData.koiList.forEach(function (k) {
        k.angle += k.speed * dt;
        var rWob = k.radius + Math.sin(elapsed * 0.85 + k.wobble) * 0.32;
        var nx = LAYOUT.pond.x + Math.cos(k.angle) * rWob;
        var nz = LAYOUT.pond.z + Math.sin(k.angle) * rWob;
        var tx = -Math.sin(k.angle) * Math.sign(k.speed || 1);
        var tz = Math.cos(k.angle) * Math.sign(k.speed || 1);
        k.group.position.set(nx, k.y, nz);
        k.group.rotation.y = Math.atan2(tx, tz);
        k.tail.rotation.y = Math.sin(elapsed * 7.8 + k.wobble) * 0.38;
      });
    }

    /* Drifting pond mist ribbons */
    if (pondData && pondData.mistList) {
      pondData.mistList.forEach(function (m, i) {
        m.ang += m.spd * dt;
        m.mesh.position.set(
          LAYOUT.pond.x + Math.cos(m.ang) * (2.6 + (i % 2) * 1.4),
          m.baseY + Math.sin(elapsed * 0.55 + i) * 0.04,
          LAYOUT.pond.z + Math.sin(m.ang) * (2.6 + (i % 2) * 1.4)
        );
        m.mesh.rotation.z = m.ang * 0.5;
      });
    }

    /* Organic lantern flame flicker + table candle breathing */
    if (lanternData && lanternData.lights) {
      lanternData.lights.forEach(function (item) {
        var flick = 0.90 + 0.10 * Math.sin(elapsed * 4.3 + item.phase) + 0.05 * Math.sin(elapsed * 9.7 + item.phase * 1.7);
        item.light.intensity = item.base * moodCur.lanternGlow * flick;
      });
    }
    if (gazeboData && gazeboData.tableCandle) {
      var cScale = 0.92 + 0.14 * Math.sin(elapsed * 6.5) + 0.08 * Math.sin(elapsed * 13.1);
      gazeboData.tableCandle.scale.set(1, cScale, 1);
    }

    /* Veined butterflies */
    if (fxData && fxData.butterflies) {
      fxData.butterflies.forEach(function (b) {
        b.scatterBoost = Math.max(0, b.scatterBoost - dt * 0.85);
        b.ang += (Math.sin(elapsed * 0.9 + b.ph) * 0.9 + b.scatterBoost * 1.8) * dt;
        var spd = b.spd * (1 + b.scatterBoost * 2.1);
        b.x += Math.cos(b.ang) * spd * dt;
        b.z += Math.sin(b.ang) * spd * dt;
        var bPad = 2.0;
        if (b.x < WORLD_BOUNDS.xMin + bPad || b.x > WORLD_BOUNDS.xMax - bPad ||
            b.z < WORLD_BOUNDS.zMin + bPad || b.z > WORLD_BOUNDS.zMax - bPad) {
          var wbCX = (WORLD_BOUNDS.xMin + WORLD_BOUNDS.xMax) * 0.5;
          var wbCZ = (WORLD_BOUNDS.zMin + WORLD_BOUNDS.zMax) * 0.5;
          b.ang = Math.atan2(wbCZ - b.z, wbCX - b.x);
          b.x = clamp(b.x, WORLD_BOUNDS.xMin + 0.5, WORLD_BOUNDS.xMax - 0.5);
          b.z = clamp(b.z, WORLD_BOUNDS.zMin + 0.5, WORLD_BOUNDS.zMax - 0.5);
        }
        var gy = getGroundY(b.x, b.z);
        b.y = Math.max(gy + 0.85, 1.35 + Math.sin(elapsed * 2.3 + b.ph) * 0.45 + b.scatterBoost * 0.9);
        b.group.position.set(b.x, b.y, b.z);
        b.group.rotation.y = -b.ang + Math.PI / 2;
        var flap = Math.sin(elapsed * (16 + b.scatterBoost * 14) + b.ph) * 0.88;
        b.lw.rotation.y = flap;
        b.rw.rotation.y = -flap;
      });
    }

    /* Iridescent dragonflies skimming above the pond */
    if (fxData && fxData.dragonflies) {
      fxData.dragonflies.forEach(function (d) {
        d.ang += d.spd * dt;
        var rD = d.r + Math.sin(elapsed * 1.4 + d.ph) * 0.9;
        var dx = Math.cos(d.ang) * rD;
        var dz = Math.sin(d.ang) * rD;
        var vx = -Math.sin(d.ang);
        var vz = Math.cos(d.ang);
        d.group.position.set(dx, d.y + Math.sin(elapsed * 3.1 + d.ph) * 0.14, dz);
        d.group.rotation.y = Math.atan2(vx, vz);
        var buzz = Math.sin(elapsed * 42 + d.ph) * 0.36;
        d.lw.rotation.z = buzz;
        d.rw.rotation.z = -buzz;
      });
    }

    /* Sky birds soaring & gently flapping */
    if (fxData && fxData.birds) {
      fxData.birds.forEach(function (bd) {
        bd.ang += bd.spd * dt;
        var bx = Math.cos(bd.ang) * bd.r;
        var bz = Math.sin(bd.ang) * bd.r;
        bd.group.position.set(bx, bd.y + Math.sin(elapsed * 0.6 + bd.ph) * 0.8, bz);
        bd.group.rotation.y = -bd.ang;
        var flapB = Math.sin(elapsed * 5.2 + bd.ph) * 0.42;
        bd.lw.rotation.z = flapB;
        bd.rw.rotation.z = -flapB;
      });
    }

    /* Falling petals (+ occasional real pond ripples on splashdown) */
    if (fxData && fxData.petalInst && fxData.petalData) {
      petalRippleTimer += dt;
      var pArr = fxData.petalData;
      var wStr = moodCur.windStrength || 0.8;
      for (var i = 0; i < pArr.length; i++) {
        var p = pArr[i];
        p.y -= p.vy * dt;
        p.x += Math.sin(windTime * 0.9 + p.ph) * 0.55 * wStr * dt + 0.18 * wStr * dt;
        p.z += Math.cos(windTime * 0.7 + p.ph * 1.2) * 0.45 * wStr * dt;
        var pFloor = Math.max(0.08, getGroundY(p.x, p.z) + 0.08);
        if (p.y < pFloor) {
          if (petalRippleTimer > 0.65 && Math.hypot(p.x - LAYOUT.pond.x, p.z - LAYOUT.pond.z) < LAYOUT.pond.waterRadius - 0.4) {
            spawnRipple(p.x, p.z, 0.34);
            petalRippleTimer = 0;
          }
          p.y = 8.5 + Math.random() * 4.5;
          p.x = (WORLD_BOUNDS.xMin + 1.0) + Math.random() * (WORLD_BOUNDS.xMax - WORLD_BOUNDS.xMin - 2.0);
          p.z = (WORLD_BOUNDS.zMin + 1.0) + Math.random() * (WORLD_BOUNDS.zMax - WORLD_BOUNDS.zMin - 2.0);
        }
        dummyObj.position.set(p.x, p.y, p.z);
        dummyObj.rotation.set(elapsed * p.spin + p.ph, elapsed * 0.8 + p.ph, Math.sin(elapsed * 1.6 + p.ph) * 0.8);
        dummyObj.scale.setScalar(1.0);
        dummyObj.updateMatrix();
        fxData.petalInst.setMatrixAt(i, dummyObj.matrix);
      }
      fxData.petalInst.instanceMatrix.needsUpdate = true;
    }

    /* Diagonal rain streaks + ambient pond splash ripples */
    if (fxData && fxData.rainLines && fxData.rainLines.visible) {
      var rPos = fxData.rainLines.geometry.attributes.position.array;
      for (var r = 0; r < rPos.length; r += 6) {
        rPos[r] -= 0.45 * dt;
        rPos[r + 1] -= 17.5 * dt;
        if (rPos[r + 1] < 0) {
          rPos[r + 1] = 18.0 + Math.random() * 4.0;
          rPos[r] = FENCE_BOUNDS.xMin + Math.random() * (FENCE_BOUNDS.xMax - FENCE_BOUNDS.xMin);
          rPos[r + 2] = FENCE_BOUNDS.zMin + Math.random() * (FENCE_BOUNDS.zMax - FENCE_BOUNDS.zMin);
        }
        rPos[r + 3] = rPos[r] - 0.16;
        rPos[r + 4] = rPos[r + 1] - 0.82;
        rPos[r + 5] = rPos[r + 2];
      }
      fxData.rainLines.geometry.attributes.position.needsUpdate = true;

      rainRippleTimer += dt;
      if (rainRippleTimer > 0.45) {
        rainRippleTimer = 0;
        var ra = Math.random() * Math.PI * 2;
        var rr = Math.sqrt(Math.random()) * (LAYOUT.pond.waterRadius - 0.8);
        spawnRipple(LAYOUT.pond.x + Math.cos(ra) * rr, LAYOUT.pond.z + Math.sin(ra) * rr, 0.42);
      }
    }

    /* Drifting floating wish lotus lanterns on pond */
    for (var wi = wishLanterns.length - 1; wi >= 0; wi--) {
      var wl = wishLanterns[wi];
      wl.age += dt;
      wl.mesh.position.x += wl.dx * dt;
      wl.mesh.position.z += wl.dz * dt;
      wl.mesh.position.y = 0.08 + Math.sin(elapsed * 2.2 + wi) * 0.014;
      wl.mesh.rotation.y += dt * 0.25;
      var distP = Math.hypot(wl.mesh.position.x - LAYOUT.pond.x, wl.mesh.position.z - LAYOUT.pond.z);
      if (distP > LAYOUT.pond.waterRadius - 0.75) {
        wl.dx = -wl.dx;
        wl.dz = -wl.dz;
      }
      if (wl.age > 28) {
        scene.remove(wl.mesh);
        wishLanterns.splice(wi, 1);
      }
    }
  }

  function renderPlanarMirror() {
    if (!useMirror || !mirrorRT || !pondData || !pondData.waterMesh || !mirrorCam) return;
    if (camera.position.y <= 0.14) return;

    var waterY = 0.055;
    mirrorCam.fov = camera.fov;
    mirrorCam.aspect = camera.aspect;
    mirrorCam.near = camera.near;
    mirrorCam.far = camera.far;
    mirrorCam.position.set(camera.position.x, waterY * 2 - camera.position.y, camera.position.z);

    tempVec.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position);
    tempVec.y = waterY * 2 - tempVec.y;
    mirrorCam.up.set(0, 1, 0);
    mirrorCam.lookAt(tempVec);
    mirrorCam.updateMatrixWorld();
    mirrorCam.updateProjectionMatrix();

    mirrorMatrix.copy(mirrorBias);
    mirrorMatrix.multiply(mirrorCam.projectionMatrix);
    mirrorMatrix.multiply(mirrorCam.matrixWorldInverse);
    pondData.waterUniforms.uMirrorMatrix.value.copy(mirrorMatrix);

    /* Hide water plane, underwater koi & mist planes during mirror pass */
    pondData.waterMesh.visible = false;
    var kVis = [];
    if (pondData.koiList) {
      for (var i = 0; i < pondData.koiList.length; i++) {
        kVis.push(pondData.koiList[i].group.visible);
        pondData.koiList[i].group.visible = false;
      }
    }
    var mVis = [];
    if (pondData.mistList) {
      for (var j = 0; j < pondData.mistList.length; j++) {
        mVis.push(pondData.mistList[j].mesh.visible);
        pondData.mistList[j].mesh.visible = false;
      }
    }

    var prevTone = renderer.toneMapping;
    var prevTarget = renderer.getRenderTarget();
    var prevClipping = renderer.clippingPlanes;
    var prevShadowAuto = renderer.shadowMap.autoUpdate;
    try {
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.clippingPlanes = [mirrorClipPlane];
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(mirrorRT);
      renderer.clear();
      renderer.render(scene, mirrorCam);
    } finally {
      renderer.setRenderTarget(prevTarget);
      renderer.clippingPlanes = prevClipping;
      renderer.shadowMap.autoUpdate = prevShadowAuto;
      renderer.toneMapping = prevTone;

      pondData.waterMesh.visible = true;
      if (pondData.koiList) {
        for (var a = 0; a < pondData.koiList.length; a++) pondData.koiList[a].group.visible = kVis[a];
      }
      if (pondData.mistList) {
        for (var b = 0; b < pondData.mistList.length; b++) pondData.mistList[b].mesh.visible = mVis[b];
      }
    }
  }

  function loop(now) {
    if (!sceneActive || contextLost || !initialized || disposed) {
      rafId = 0;
      return;
    }
    if (document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);

    watchFrameRate(now - lastTime);
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;
    elapsed += dt;
    windTime += dt * (moodCur ? moodCur.windStrength : 1);

    updateMoodTransition(dt);
    updateMovement(dt);
    updateAmbient(dt);

    if (externalChar && typeof externalChar.update === "function") {
      externalChar.update(dt, player, windTime);
    }
    if (interactionHandler && typeof interactionHandler.update === "function") {
      interactionHandler.update(dt, player, elapsed);
    }
    for (var i = 0; i < updatables.length; i++) updatables[i](dt, player, elapsed);

    updateCamera(dt);
    renderPlanarMirror();

    if (postProc) {
      postProc.render(scene, camera, moodCur.exposure, moodCur.bloomStrength, moodCur.warmth);
    } else {
      renderer.render(scene, camera);
    }
  }

  function handleResize() {
    if (!initialized || !renderer || !camera) return;
    var isMobile = isMobileDevice();
    var w = stageEl.clientWidth || window.innerWidth;
    var h = Math.max(1, stageEl.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.fov = w < 760 ? 60 : 54;
    camera.updateProjectionMatrix();
    var dpr = pixelRatio();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (fxData && fxData.fireflyUniforms) fxData.fireflyUniforms.uPixelRatio.value = dpr;
    if (postProc) postProc.resize(Math.max(2, Math.floor(w * dpr)), Math.max(2, Math.floor(h * dpr)));
    if (mirrorRT) {
      var mScale = isMobile ? 0.35 : 0.5;
      mirrorRT.setSize(Math.max(128, Math.floor(w * dpr * mScale)), Math.max(128, Math.floor(h * dpr * mScale)));
    }
  }

  /* ------------------------------------------------------------------------
     HUD Helpers exposed on window.Garden3D
     ------------------------------------------------------------------------ */
  function showToast(msg, duration) {
    if (disposed || !toastEl || !msg) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearToastTimer();
    toastTimer = setTimeout(function () {
      toastTimer = 0;
      if (toastEl) toastEl.classList.remove("is-visible");
    }, duration || 2400);
  }

  function setStats(opts) {
    if (!statsEl || !opts) return;
    if (typeof opts.flowers === "number") flowerCount = opts.flowers;
    if (typeof opts.totalFlowers === "number") totalFlowers = opts.totalFlowers;
    if (typeof opts.notes === "number") noteCount = opts.notes;
    if (typeof opts.totalNotes === "number") totalNotes = opts.totalNotes;
    if (bouquetBadge) bouquetBadge.textContent = String(flowerCount);
    statsEl.style.display = "inline-flex";
    statsEl.innerHTML =
      "<span>ফুল <b>" + flowerCount + "/" + totalFlowers + "</b></span>" +
      '<span class="g3d-stats-sep"></span>' +
      "<span>চিঠি <b>" + noteCount + "/" + totalNotes + "</b></span>";
  }

  function setInteractPrompt(opts) {
    if (!interactWrap) return;
    if (!opts || !opts.visible) {
      interactWrap.classList.remove("is-visible");
      return;
    }
    interactBtn.className = "g3d-interact-btn" + (opts.variant ? " g3d-interact-btn--" + opts.variant : "");
    interactIconEl.innerHTML = ICONS[opts.icon] || ICONS.sparkle;
    interactLabelEl.textContent = opts.label || "Interact";
    interactKeyEl.textContent = opts.key || "E";
    interactWrap.classList.add("is-visible");
  }

  function setDressSwatch(mode) {
    dressMode = mode === "pink" ? "pink" : "white";
    if (dressDot) dressDot.classList.toggle("g3d-swatch-dot--pink", dressMode === "pink");
  }

  function setLoaderProgress(pct, subText, visible) {
    if (!loaderEl) return;
    if (typeof pct === "number") loaderFillEl.style.width = clamp(pct, 0, 100) + "%";
    if (subText) loaderSubEl.textContent = subText;
    loaderEl.classList.toggle("is-visible", !!visible);
  }

  /* ------------------------------------------------------------------------
     Scene Lifecycle & Mood Observers (Lazy Init)
     ------------------------------------------------------------------------ */
  function applySceneActive(active) {
    if (disposed) return;
    active = !!active;
    if (active === sceneActive && (initialized || failedInit || (!active && lastNotifiedSceneActive === false))) {
      return;
    }
    var wasActive = sceneActive;
    sceneActive = active;

    if (active) {
      buildUI();
      var didInit = false;
      if (!initialized && !failedInit) {
        initThree();
        didInit = initialized;
      }
      if (!didInit) handleResize();
      lastTime = performance.now();
      cancelAnimationFrame(rafId);
      rafId = 0;
      if (initialized && !contextLost && !document.hidden) loop(lastTime);
    } else {
      cancelAnimationFrame(rafId);
      rafId = 0;
      clearOrbitHintTimer();
      clearTransientInput();
      if (wasActive) hideToast();
      if (exploring) setExploring(false);
    }
    if (interactionHandler && typeof interactionHandler.onSceneChange === "function" && lastNotifiedSceneActive !== active) {
      lastNotifiedSceneActive = active;
      interactionHandler.onSceneChange(active);
    } else if (lastNotifiedSceneActive !== active && !interactionHandler) {
      lastNotifiedSceneActive = active;
    }
  }

  function syncSceneVisibility() {
    applySceneActive(sceneEl.classList.contains("is-active"));
  }

  function isGardenEvent(e) {
    var d = e && e.detail ? e.detail : null;
    if (!d) return false;
    return Number(d.scene) === 2 || Number(d.to) === 2 || d.element === sceneEl;
  }

  function isGardenExitEvent(e) {
    var d = e && e.detail ? e.detail : null;
    if (!d) return false;
    return Number(d.scene) === 2 || Number(d.from) === 2 || d.element === sceneEl;
  }

  function onSceneEnter(e) {
    if (disposed) return;
    if (isGardenEvent(e)) {
      applySceneActive(true);
    } else if (!sceneEl.classList.contains("is-active") && (sceneActive || exploring)) {
      applySceneActive(false);
    }
  }

  function onSceneExit(e) {
    if (disposed) return;
    if (isGardenExitEvent(e)) {
      clearOrbitHintTimer();
      hideToast();
      clearTransientInput();
      applySceneActive(false);
    }
  }

  function onSceneReplay() {
    if (disposed) return;
    clearOrbitHintTimer();
    hideToast();
    setAutoWalk(false);
    glide = null;
    clearTransientInput();
    if (exploring) setExploring(false);
    applySceneActive(false);
  }

  function bindSceneEvents() {
    if (sceneEventsBound || disposed) return;
    sceneEventsBound = true;
    addTrackedListener(sceneEventListeners, document, "scene:enter", onSceneEnter, false, false);
    addTrackedListener(sceneEventListeners, document, "scene:exit", onSceneExit, false, false);
    addTrackedListener(sceneEventListeners, document, "scene:replay", onSceneReplay, false, false);
  }

  function clearWishLanterns() {
    while (wishLanterns.length) {
      var wl = wishLanterns.pop();
      if (scene && wl && wl.mesh) scene.remove(wl.mesh);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    sceneActive = false;
    exploring = false;
    cancelAnimationFrame(rafId);
    rafId = 0;
    clearOrbitHintTimer();
    hideToast();
    setAutoWalk(false);
    glide = null;
    clearTransientInput();
    setInteractPrompt({ visible: false });

    if (sceneObserver) { sceneObserver.disconnect(); sceneObserver = null; }
    if (moodObserver) { moodObserver.disconnect(); moodObserver = null; }

    clearTrackedListeners(sceneEventListeners);
    sceneEventsBound = false;
    clearTrackedListeners(joystickListeners);
    joystickBound = false;
    clearTrackedListeners(inputListeners);
    inputsBound = false;
    clearTrackedListeners(contextListeners);

    clearWishLanterns();

    if (postProc && typeof postProc.dispose === "function") {
      postProc.dispose();
      postProc = null;
    }
    if (textures && typeof textures.disposePMREM === "function") {
      textures.disposePMREM();
    }

    var seenDisp = [];
    for (var i = 0; i < disposables.length; i++) {
      var res = disposables[i];
      if (!res || seenDisp.indexOf(res) !== -1) continue;
      seenDisp.push(res);
      if (typeof res.dispose === "function") {
        try { res.dispose(); } catch (_) {}
      }
    }
    disposables.length = 0;
    envMaps = {};
    activeEnvKey = "";
    mirrorRT = null;
    initialized = false;

    if (renderer) {
      try { renderer.dispose(); } catch (_) {}
      renderer = null;
    }
  }

  function watchObservers() {
    sceneObserver = new MutationObserver(syncSceneVisibility);
    sceneObserver.observe(sceneEl, { attributes: true, attributeFilter: ["class"] });

    moodObserver = new MutationObserver(function () {
      var next = getActiveMoodKey();
      if (next !== moodTargetKey) moodTargetKey = next;
    });
    moodObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-v2-mood"] });
    if (document.body) {
      moodObserver.observe(document.body, { attributes: true, attributeFilter: ["data-v2-mood"] });
    }
  }

  /* ------------------------------------------------------------------------
     Public API Bridge (character3d.js, interactions3d.js, bouquet3d.js)
     ------------------------------------------------------------------------ */
  window.Garden3D = {
    isReady: function () { return initialized; },
    isExploring: function () { return exploring; },
    getScene: function () { return scene; },
    getCamera: function () { return camera; },
    getRenderer: function () { return renderer; },
    getCanvas: function () { return canvas; },
    getLayout: function () { return LAYOUT; },
    getSpots: function () { return SPOTS; },
    getMood: function () { return moodTargetKey; },
    getWindTime: function () { return windTime; },
    getElapsed: function () { return elapsed; },
    getGroundY: getGroundY,
    getPlayerState: function () { return player; },
    getButterflies: function () { return fxData && fxData.butterflies ? fxData.butterflies : []; },
    setExploring: setExploring,
    teleportTo: function (x, z, yaw) {
      player.x = x; player.z = z;
      player.y = getGroundY(x, z);
      cam.focusX = x; cam.focusY = player.y + cam.lookAtY; cam.focusZ = z;
      if (typeof yaw === "number") {
        player.yaw = yaw;
        cam.yaw = cam.targetYaw = yaw;
      }
      cam.velYaw = 0; cam.velPitch = 0;
      glide = null;
    },
    setExternalCharacter: function (charApi) {
      externalChar = charApi;
      if (dressBtn) dressBtn.style.display = "inline-flex";
      cam.focusX = player.x;
      cam.focusY = player.y + cam.lookAtY;
      cam.focusZ = player.z;
      cam.targetYaw = cam.yaw;
      cam.targetPitch = cam.pitch;
      cam.actualDist = cam.dist;
      cam.velYaw = 0;
      cam.velPitch = 0;
    },
    setInteractionHandler: function (handler) {
      interactionHandler = handler;
      lastNotifiedSceneActive = null;
      if (handler && typeof handler.init === "function" && initialized) {
        handler.init(window.Garden3D);
      }
    },
    addUpdatable: function (fn) { if (typeof fn === "function") updatables.push(fn); },
    setStats: setStats,
    setInteractPrompt: setInteractPrompt,
    showToast: showToast,
    setDressSwatch: setDressSwatch,
    setLoaderProgress: setLoaderProgress,
    setOnDressToggle: function (cb) { onDressToggleCb = cb; },
    setOnBouquetClick: function (cb) { onBouquetClickCb = cb; },
    setOnInteractClick: function (cb) { onInteractClickCb = cb; },
    spawnRipple: spawnRipple,
    spawnWishLantern: spawnWishLantern,
    spawnPetalBurst: spawnPetalBurst,
    scatterButterflies: scatterButterflies,
    goScene: goScene,
    dispose: dispose
  };

  buildUI();
  watchObservers();
  bindSceneEvents();
  syncSceneVisibility();
})();

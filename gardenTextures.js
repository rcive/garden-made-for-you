/* ==========================================================================
   A GARDEN MADE OF YOU — Procedural PBR Texture & Botanical Card Factory
   File: gardenTextures.js (Zero external downloads · Three.js r128)
   Generates tiled Albedo / Normal / Roughness / AO maps, alpha-cutout leaf
   & blossom twig cards, shaped wing sprites, signpost canvas, and PMREM envs.
   ========================================================================== */
(function () {
  "use strict";

  var THREE = window.THREE;

  function createRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2i(x, y, seed) {
    var h = (x * 374761393 + y * 668265263 + (seed || 0) * 1442695041) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function smoothstep(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  /* Seamless periodic value noise over period P */
  function periodicNoise(u, v, period, seed) {
    var x = u * period;
    var y = v * period;
    var ix = Math.floor(x);
    var iy = Math.floor(y);
    var fx = smoothstep(x - ix);
    var fy = smoothstep(y - iy);
    var x0 = ((ix % period) + period) % period;
    var y0 = ((iy % period) + period) % period;
    var x1 = (x0 + 1) % period;
    var y1 = (y0 + 1) % period;
    var a = hash2i(x0, y0, seed);
    var b = hash2i(x1, y0, seed);
    var c = hash2i(x0, y1, seed);
    var d = hash2i(x1, y1, seed);
    return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
  }

  function periodicFbm(u, v, basePeriod, octaves, seed) {
    var sum = 0, amp = 0.5, norm = 0, p = basePeriod;
    for (var i = 0; i < octaves; i++) {
      sum += periodicNoise(u, v, p, seed + i * 97) * amp;
      norm += amp;
      amp *= 0.5;
      p *= 2;
    }
    return sum / (norm || 1);
  }

  /* Seamless Worley cellular distance (f1, edge = f2 - f1, cellId) */
  function periodicWorley(u, v, cells, seed) {
    var x = u * cells;
    var y = v * cells;
    var ix = Math.floor(x);
    var iy = Math.floor(y);
    var f1 = 999, f2 = 999, cid = 0;
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var cx = ((ix + dx) % cells + cells) % cells;
        var cy = ((iy + dy) % cells + cells) % cells;
        var px = ix + dx + 0.14 + hash2i(cx, cy, seed) * 0.72;
        var py = iy + dy + 0.14 + hash2i(cx, cy, seed + 53) * 0.72;
        var ddx = px - x;
        var ddy = py - y;
        var d = Math.sqrt(ddx * ddx + ddy * ddy);
        if (d < f1) {
          f2 = f1;
          f1 = d;
          cid = hash2i(cx, cy, seed + 131);
        } else if (d < f2) {
          f2 = d;
        }
      }
    }
    return { f1: f1, f2: f2, edge: f2 - f1, id: cid };
  }

  function makeCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h || w;
    return c;
  }

  /* Dilate RGB from opaque neighbors into transparent pixels (2 passes) to eliminate dark mip halos */
  function bleedAlphaEdges(canvas) {
    try {
      var w = canvas.width, h = canvas.height;
      var ctx = canvas.getContext("2d");
      var img = ctx.getImageData(0, 0, w, h);
      var d = img.data;
      var filled = new Uint8Array(w * h);
      for (var p = 0; p < w * h; p++) {
        if (d[p * 4 + 3] > 20) filled[p] = 1;
      }
      for (var pass = 0; pass < 2; pass++) {
        var copy = new Uint8ClampedArray(d);
        var nextFilled = new Uint8Array(filled);
        for (var y = 0; y < h; y++) {
          for (var x = 0; x < w; x++) {
            var pi = y * w + x;
            if (filled[pi]) continue;
            var idx = pi * 4;
            var r = 0, g = 0, b = 0, cnt = 0;
            for (var dy = -1; dy <= 1; dy++) {
              var ny = y + dy;
              if (ny < 0 || ny >= h) continue;
              for (var dx = -1; dx <= 1; dx++) {
                var nx = x + dx;
                if (nx < 0 || nx >= w || (dx === 0 && dy === 0)) continue;
                var npi = ny * w + nx;
                if (filled[npi]) {
                  var nidx = npi * 4;
                  r += copy[nidx]; g += copy[nidx + 1]; b += copy[nidx + 2];
                  cnt++;
                }
              }
            }
            if (cnt > 0) {
              d[idx] = Math.round(r / cnt);
              d[idx + 1] = Math.round(g / cnt);
              d[idx + 2] = Math.round(b / cnt);
              nextFilled[pi] = 1;
            }
          }
        }
        filled = nextFilled;
      }
      ctx.putImageData(img, 0, 0);
    } catch (e) {}
    return canvas;
  }

  /* Sobel tangent-space normal map from float height array [0..1] */
  function heightToNormalCanvas(heights, size, strength) {
    var c = makeCanvas(size, size);
    var ctx = c.getContext("2d");
    var img = ctx.createImageData(size, size);
    var d = img.data;
    var st = strength || 3.0;
    function at(x, y) {
      var xx = ((x % size) + size) % size;
      var yy = ((y % size) + size) % size;
      return heights[yy * size + xx];
    }
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var tl = at(x - 1, y - 1), tc = at(x, y - 1), tr = at(x + 1, y - 1);
        var ml = at(x - 1, y),                        mr = at(x + 1, y);
        var bl = at(x - 1, y + 1), bc = at(x, y + 1), br = at(x + 1, y + 1);
        var dx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
        var dy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
        var nx = -dx * st;
        var ny = -dy * st;
        var nz = 1.0;
        var len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        var i = (y * size + x) * 4;
        d[i]     = Math.round((nx / len * 0.5 + 0.5) * 255);
        d[i + 1] = Math.round((ny / len * 0.5 + 0.5) * 255);
        d[i + 2] = Math.round((nz / len * 0.5 + 0.5) * 255);
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function configureTex(canvas, isColor, repeatX, repeatY, trackFn, aniso) {
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = repeatX ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (repeatX && repeatY) tex.repeat.set(repeatX, repeatY);
    tex.encoding = isColor ? THREE.sRGBEncoding : THREE.LinearEncoding;
    if (aniso) tex.anisotropy = aniso;
    tex.needsUpdate = true;
    return trackFn ? trackFn(tex) : tex;
  }

  function createFactory(renderer, isMobile, trackFn) {
    THREE = window.THREE;
    var maxAniso = renderer && renderer.capabilities
      ? Math.min(isMobile ? 2 : 4, renderer.capabilities.getMaxAnisotropy() || 1)
      : 1;
    var isLowEnd = isMobile && (typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4);
    var baseRes = isLowEnd ? 192 : (isMobile ? 256 : 512);

    function buildPBRFromSampler(res, repeatX, repeatY, normalStrength, sampler) {
      var cAlb = makeCanvas(res, res);
      var cRgh = makeCanvas(res, res);
      var xA = cAlb.getContext("2d");
      var xR = cRgh.getContext("2d");
      var iA = xA.createImageData(res, res);
      var iR = xR.createImageData(res, res);
      var dA = iA.data, dR = iR.data;
      var heights = new Float32Array(res * res);

      for (var y = 0; y < res; y++) {
        var v = y / res;
        for (var x = 0; x < res; x++) {
          var u = x / res;
          var s = sampler(u, v);
          heights[y * res + x] = clamp(s.h, 0, 1);
          var idx = (y * res + x) * 4;
          dA[idx]     = Math.round(clamp(s.r, 0, 1) * 255);
          dA[idx + 1] = Math.round(clamp(s.g, 0, 1) * 255);
          dA[idx + 2] = Math.round(clamp(s.b, 0, 1) * 255);
          dA[idx + 3] = 255;
          var rg = Math.round(clamp(s.rough, 0, 1) * 255);
          dR[idx] = dR[idx + 1] = dR[idx + 2] = rg;
          dR[idx + 3] = 255;
        }
      }
      xA.putImageData(iA, 0, 0);
      xR.putImageData(iR, 0, 0);
      var cNrm = heightToNormalCanvas(heights, res, normalStrength);

      return {
        map: configureTex(cAlb, true, repeatX, repeatY, trackFn, maxAniso),
        normalMap: configureTex(cNrm, false, repeatX, repeatY, trackFn, maxAniso),
        roughnessMap: configureTex(cRgh, false, repeatX, repeatY, trackFn, maxAniso)
      };
    }

    /* 1. Lush Meadow Grass + Moss + Clover Turf PBR */
    function createGrassPBR() {
      var res = baseRes;
      var cAlb = makeCanvas(res, res);
      var cRgh = makeCanvas(res, res);
      var xA = cAlb.getContext("2d");
      var xR = cRgh.getContext("2d");
      var iA = xA.createImageData(res, res);
      var iR = xR.createImageData(res, res);
      var heights = new Float32Array(res * res);

      for (var y = 0; y < res; y++) {
        var v = y / res;
        for (var x = 0; x < res; x++) {
          var u = x / res;
          var macro = periodicFbm(u, v, 4, 4, 101);
          var micro = periodicFbm(u, v, 16, 3, 211);
          var moss = smoothstep(clamp((macro - 0.52) * 3.0, 0, 1));
          var h = macro * 0.45 + micro * 0.55;
          heights[y * res + x] = h;
          var idx = (y * res + x) * 4;
          var r = lerp(0.24, 0.44, micro) * lerp(1.0, 0.86, moss);
          var g = lerp(0.38, 0.62, micro) * lerp(1.0, 1.04, moss);
          var b = lerp(0.21, 0.34, micro) * lerp(1.0, 0.72, moss);
          iA.data[idx]     = Math.round(clamp(r, 0, 1) * 255);
          iA.data[idx + 1] = Math.round(clamp(g, 0, 1) * 255);
          iA.data[idx + 2] = Math.round(clamp(b, 0, 1) * 255);
          iA.data[idx + 3] = 255;
          var rg = Math.round(clamp(lerp(0.95, 0.76, micro), 0, 1) * 255);
          iR.data[idx] = iR.data[idx + 1] = iR.data[idx + 2] = rg;
          iR.data[idx + 3] = 255;
        }
      }
      xA.putImageData(iA, 0, 0);
      xR.putImageData(iR, 0, 0);

      /* Paint thousands of crisp directional grass blades over the turf */
      var rng = createRng(91234);
      xA.lineCap = "round";
      var strokes = isMobile ? 2200 : 4800;
      for (var i = 0; i < strokes; i++) {
        var bx = rng() * res;
        var by = rng() * res;
        var ang = (rng() - 0.5) * 2.2;
        var len = 3 + rng() * (res * 0.024);
        var l = rng();
        xA.strokeStyle = l > 0.78
          ? "rgba(132, 168, 92, 0.30)"
          : l > 0.42
            ? "rgba(74, 118, 62, 0.28)"
            : "rgba(38, 64, 36, 0.26)";
        xA.lineWidth = 0.8 + rng() * 1.1;
        xA.beginPath();
        xA.moveTo(bx, by);
        xA.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * len);
        xA.stroke();
      }
      /* Tiny subtle clover specks */
      for (var cl = 0; cl < 90; cl++) {
        var cx = rng() * res, cy = rng() * res;
        xA.fillStyle = rng() > 0.25 ? "rgba(92,138,68,0.34)" : "rgba(232,230,206,0.28)";
        xA.beginPath();
        xA.arc(cx, cy, 0.9 + rng() * 1.4, 0, Math.PI * 2);
        xA.fill();
      }

      var cNrm = heightToNormalCanvas(heights, res, 3.6);
      return {
        map: configureTex(cAlb, true, 16, 16, trackFn, maxAniso),
        normalMap: configureTex(cNrm, false, 16, 16, trackFn, maxAniso),
        roughnessMap: configureTex(cRgh, false, 16, 16, trackFn, maxAniso)
      };
    }

    /* 2. Beveled Flagstone Paver & Cobblestone PBR */
    function createFlagstonePBR() {
      return buildPBRFromSampler(baseRes, 1, 1, 5.2, function (u, v) {
        var w = periodicWorley(u, v, 3, 409);
        var grain = periodicFbm(u, v, 10, 4, 513);
        var speck = periodicNoise(u, v, 32, 607);
        var bevel = smoothstep(clamp((w.edge - 0.03) / 0.14, 0, 1));
        var h = bevel * (0.72 + grain * 0.22 + speck * 0.06);
        var tone = 0.72 + w.id * 0.22 + (grain - 0.5) * 0.16;
        var warm = w.id * 0.11;
        var moss = smoothstep(clamp((0.10 - w.edge) / 0.08, 0, 1)) * smoothstep(clamp(grain * 1.3 - 0.35, 0, 1));
        var r = lerp((0.60 + warm) * tone, 0.22, moss);
        var g = lerp((0.57 + warm * 0.6) * tone, 0.34, moss);
        var b = lerp(0.53 * tone, 0.19, moss);
        var rough = lerp(0.92, 0.62 + grain * 0.22, bevel);
        return { h: h, r: r, g: g, b: b, rough: rough };
      });
    }

    /* 3. Rich Dark Garden Mulch / Soil PBR */
    function createSoilMulchPBR() {
      return buildPBRFromSampler(baseRes, 4, 4, 5.5, function (u, v) {
        var n1 = periodicFbm(u, v, 6, 4, 701);
        var n2 = periodicWorley(u, v, 12, 743);
        var chip = smoothstep(clamp((n2.edge - 0.06) * 2.2, 0, 1));
        var h = n1 * 0.55 + chip * 0.45;
        var dark = 0.55 + n1 * 0.55;
        var bark = n2.id > 0.76 ? 0.18 : 0.0;
        return {
          h: h,
          r: (0.20 + bark * 0.55) * dark,
          g: (0.14 + bark * 0.32) * dark,
          b: (0.10 + bark * 0.18) * dark,
          rough: lerp(0.98, 0.78, chip * n1)
        };
      });
    }

    /* 4. Crushed Gravel Path Bed PBR */
    function createGravelPBR() {
      return buildPBRFromSampler(baseRes, 4, 4, 5.0, function (u, v) {
        var w = periodicWorley(u, v, 18, 881);
        var dust = periodicFbm(u, v, 8, 3, 907);
        var stone = smoothstep(clamp((w.edge - 0.02) / 0.12, 0, 1));
        var t = 0.62 + w.id * 0.32 + (dust - 0.5) * 0.18;
        return {
          h: stone * (0.65 + w.id * 0.35),
          r: lerp(0.32, 0.66 * t, stone),
          g: lerp(0.29, 0.61 * t, stone),
          b: lerp(0.25, 0.54 * t, stone),
          rough: lerp(0.96, 0.76, stone)
        };
      });
    }

    /* 5. Ridged Tree Bark PBR (with crevices + moss hints) */
    function createBarkPBR() {
      return buildPBRFromSampler(baseRes, 2, 3, 6.2, function (u, v) {
        var warp = periodicFbm(u, v, 4, 3, 1103) * 0.14;
        var ridge = periodicFbm(u + warp, v * 0.35, 10, 4, 1151);
        var fine = periodicNoise(u, v, 24, 1193);
        var groove = Math.pow(ridge, 1.35);
        var h = groove * 0.8 + fine * 0.2;
        var moss = smoothstep(clamp((0.36 - groove) * 2.2, 0, 1)) * smoothstep(clamp(periodicFbm(u, v, 5, 3, 1213) - 0.45, 0, 1));
        var r = lerp(lerp(0.18, 0.36, groove), 0.18, moss);
        var g = lerp(lerp(0.13, 0.27, groove), 0.30, moss);
        var b = lerp(lerp(0.11, 0.22, groove), 0.16, moss);
        return { h: h, r: r, g: g, b: b, rough: lerp(0.96, 0.82, groove) };
      });
    }

    /* 6. Weathered Cedar Wood Grain PBR */
    function createWoodPBR() {
      return buildPBRFromSampler(baseRes, 2, 1, 3.2, function (u, v) {
        var warp = periodicFbm(u, v, 4, 3, 1301) * 0.08;
        var rings = Math.sin((v * 18.0 + warp * 22.0) * Math.PI * 2) * 0.5 + 0.5;
        var fiber = periodicFbm(u * 0.5, v, 14, 3, 1327);
        var plankGap = smoothstep(clamp(Math.abs(((v * 4) % 1) - 0.5) * 14 - 6.3, 0, 1));
        var h = (rings * 0.35 + fiber * 0.65) * (1 - plankGap * 0.7);
        var t = 0.74 + rings * 0.18 + (fiber - 0.5) * 0.16;
        return {
          h: h,
          r: lerp(0.46 * t, 0.15, plankGap),
          g: lerp(0.32 * t, 0.10, plankGap),
          b: lerp(0.22 * t, 0.08, plankGap),
          rough: lerp(0.68, 0.90, 1 - rings * 0.5)
        };
      });
    }

    /* 7. Scalloped Slate Roof Shingles PBR */
    function createShinglePBR() {
      return buildPBRFromSampler(baseRes, 3, 3, 5.4, function (u, v) {
        var rows = 8, cols = 6;
        var ry = v * rows;
        var rowIdx = Math.floor(ry);
        var fy = ry - rowIdx;
        var cx = (u * cols + (rowIdx % 2) * 0.5);
        var colIdx = Math.floor(cx);
        var fx = cx - colIdx;
        var arch = Math.sqrt(Math.max(0, 1 - Math.pow((fx - 0.5) * 2, 2))) * 0.25;
        var lip = smoothstep(clamp((fy - arch) / 0.14, 0, 1));
        var seam = smoothstep(clamp((Math.abs(fx - 0.5) - 0.44) * 16, 0, 1));
        var cid = hash2i(colIdx % cols, rowIdx % rows, 1511);
        var weather = periodicFbm(u, v, 8, 3, 1543);
        var h = (0.35 + fy * 0.55) * lip * (1 - seam * 0.55);
        var shade = (0.72 + cid * 0.24) * lerp(0.45, 1.0, lip) * (1 - seam * 0.3);
        var moss = smoothstep(clamp((0.25 - fy) * 3.0, 0, 1)) * smoothstep(clamp(weather - 0.48, 0, 1));
        return {
          h: h,
          r: lerp(0.22 * shade, 0.18, moss * 0.6),
          g: lerp(0.24 * shade, 0.30, moss * 0.6),
          b: lerp(0.32 * shade, 0.19, moss * 0.6),
          rough: lerp(0.72, 0.48, weather * lip)
        };
      });
    }

    /* 8. Dressed Limestone / Ashlar Masonry PBR */
    function createStoneWallPBR() {
      return buildPBRFromSampler(baseRes, 2, 2, 4.4, function (u, v) {
        var rows = 5, cols = 3;
        var ry = v * rows;
        var rowIdx = Math.floor(ry);
        var fy = ry - rowIdx;
        var cx = u * cols + (rowIdx % 2) * 0.5;
        var colIdx = Math.floor(cx);
        var fx = cx - colIdx;
        var mortar = Math.min(fy, 1 - fy) < 0.06 || Math.min(fx, 1 - fx) < 0.035;
        var bevel = smoothstep(clamp(Math.min(Math.min(fy, 1 - fy) / 0.11, Math.min(fx, 1 - fx) / 0.07), 0, 1));
        var cid = hash2i(colIdx % cols, rowIdx % rows, 1709);
        var n = periodicFbm(u, v, 10, 4, 1741);
        var h = mortar ? 0.15 : (0.55 + bevel * 0.3 + n * 0.15);
        var t = 0.78 + cid * 0.18 + (n - 0.5) * 0.16;
        return {
          h: h,
          r: mortar ? 0.46 : 0.78 * t,
          g: mortar ? 0.44 : 0.74 * t,
          b: mortar ? 0.40 : 0.68 * t,
          rough: mortar ? 0.96 : lerp(0.86, 0.64, n)
        };
      });
    }

    /* 9. Hammered Cast/Wrought Iron PBR */
    function createIronPBR() {
      return buildPBRFromSampler(128, 2, 2, 2.4, function (u, v) {
        var w = periodicWorley(u, v, 8, 1901);
        var n = periodicFbm(u, v, 8, 3, 1933);
        var wear = smoothstep(clamp((n - 0.55) * 3.0, 0, 1));
        var h = 0.4 + w.f1 * 0.4 + n * 0.2;
        return {
          h: h,
          r: lerp(0.11, 0.22, wear),
          g: lerp(0.11, 0.22, wear),
          b: lerp(0.14, 0.25, wear),
          rough: lerp(0.56, 0.28, wear)
        };
      });
    }

    /* 10. Sunflower Fibonacci Seed Disc */
    function createSunflowerDiscTex() {
      var sz = 256;
      var c = makeCanvas(sz, sz);
      var ctx = c.getContext("2d");
      var cx = sz / 2, cy = sz / 2;
      var g = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx);
      g.addColorStop(0.0, "#1c1209");
      g.addColorStop(0.62, "#2f1b0a");
      g.addColorStop(0.86, "#5b320e");
      g.addColorStop(1.0, "#9e6b18");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sz, sz);
      var ga = 2.399963229728653;
      for (var i = 0; i < 420; i++) {
        var r = Math.sqrt(i / 420) * (cx - 10);
        var a = i * ga;
        var sx = cx + Math.cos(a) * r;
        var sy = cy + Math.sin(a) * r;
        var szDot = 2.1 + (r / cx) * 3.2;
        ctx.fillStyle = i > 300 ? "#b8821d" : i > 170 ? "#693b11" : "#3a210c";
        ctx.beginPath();
        ctx.arc(sx, sy, szDot, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,215,120,0.28)";
        ctx.beginPath();
        ctx.arc(sx - 0.8, sy - 0.8, szDot * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      return configureTex(c, true, 0, 0, trackFn, maxAniso);
    }

    /* 11. Veined Waxy Lily Pad Texture */
    function createLilyPadTex() {
      var sz = 256;
      var c = makeCanvas(sz, sz);
      var ctx = c.getContext("2d");
      var cx = sz / 2, cy = sz / 2;
      var g = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx);
      g.addColorStop(0.0, "#4c7a49");
      g.addColorStop(0.68, "#2f5f3c");
      g.addColorStop(0.92, "#2a4e34");
      g.addColorStop(1.0, "#4d3c2e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sz, sz);
      ctx.strokeStyle = "rgba(130, 180, 108, 0.34)";
      ctx.lineWidth = 2.0;
      for (var i = 0; i < 20; i++) {
        var a = (i / 20) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * cx * 0.96, cy + Math.sin(a) * cy * 0.96);
        ctx.stroke();
      }
      var rng = createRng(3211);
      for (var d = 0; d < 18; d++) {
        var da = rng() * Math.PI * 2, dr = 18 + rng() * (cx - 32);
        var dx = cx + Math.cos(da) * dr, dy = cy + Math.sin(da) * dr;
        ctx.fillStyle = "rgba(215, 240, 255, 0.38)";
        ctx.beginPath();
        ctx.arc(dx, dy, 1.5 + rng() * 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
      return configureTex(c, true, 0, 0, trackFn, maxAniso);
    }

    /* 12. High-Res Alpha-Cutout Leaf & Twig Cluster Card (Oak / Sakura / Rose / Hydrangea) */
    function createLeafClusterCard(kind, seed) {
      var sz = isMobile ? 256 : 512;
      var c = makeCanvas(sz, sz);
      var ctx = c.getContext("2d");
      ctx.clearRect(0, 0, sz, sz);
      var rng = createRng(seed || 505);

      var palettes = {
        emerald:   ["#1f422b", "#2a5735", "#3c7040", "#4f8848", "#6da058"],
        darkOak:   ["#163322", "#21462d", "#2d5b36", "#3d703f", "#52894a"],
        sakura:    ["#f2b2ca", "#fad0e0", "#ffe4ee", "#fff2f6", "#e690b2"],
        roseFoliage: ["#1d3a24", "#274e2f", "#356639", "#467a44", "#5c3034"],
        hydrangea: ["#7f9ee0", "#a6bdf0", "#d4b0e6", "#f2bfd8", "#e8eefc"],
        boxwood:   ["#1b3d24", "#25502d", "#336837", "#468042", "#5d964f"]
      };
      var pal = palettes[kind] || palettes.emerald;
      var isBlossom = (kind === "sakura" || kind === "hydrangea");

      /* Delicate woody branching stems radiating upward */
      ctx.strokeStyle = isBlossom ? "#5a3d38" : "#3b2c20";
      ctx.lineCap = "round";
      var cx = sz * 0.5, by = sz * 0.90;
      for (var b = 0; b < 5; b++) {
        var ang = -Math.PI / 2 + (b - 2) * 0.42 + (rng() - 0.5) * 0.14;
        var len = sz * (0.42 + rng() * 0.34);
        var mx = cx + Math.cos(ang) * len * 0.52 + (rng() - 0.5) * sz * 0.08;
        var my = by + Math.sin(ang) * len * 0.52;
        var ex = cx + Math.cos(ang) * len;
        var ey = by + Math.sin(ang) * len;
        ctx.lineWidth = sz * 0.011;
        ctx.beginPath();
        ctx.moveTo(cx, by);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.stroke();
      }

      function drawLeaf(x, y, ang, lw, lh, col) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(lw * 0.65, -lh * 0.25, lw * 0.72, -lh * 0.78, 0, -lh);
        ctx.bezierCurveTo(-lw * 0.72, -lh * 0.78, -lw * 0.65, -lh * 0.25, 0, 0);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,215,0.20)";
        ctx.lineWidth = Math.max(1, sz * 0.003);
        ctx.beginPath();
        ctx.moveTo(0, -lh * 0.06);
        ctx.lineTo(0, -lh * 0.88);
        ctx.stroke();
        ctx.restore();
      }

      function drawPetalCluster(x, y, rad, col) {
        ctx.save();
        ctx.translate(x, y);
        var petals = kind === "sakura" ? 5 : 4;
        for (var p = 0; p < petals; p++) {
          var pa = (p / petals) * Math.PI * 2 + rng() * 0.4;
          ctx.save();
          ctx.rotate(pa);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(0, -rad * 0.55, rad * 0.44, rad * 0.64, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = kind === "sakura" ? "#f0a060" : "#fff5cc";
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      var count = isBlossom ? 48 : 66;
      for (var i = 0; i < count; i++) {
        var r = Math.pow(rng(), 0.58) * sz * 0.40;
        var a = rng() * Math.PI * 2;
        var lx = sz * 0.5 + Math.cos(a) * r;
        var ly = sz * 0.49 + Math.sin(a) * r * 0.92;
        var col = pal[Math.floor(rng() * pal.length)];
        if (isBlossom) {
          if (kind === "sakura" && rng() < 0.16) {
            drawLeaf(lx, ly, a + Math.PI * 0.5, sz * 0.045, sz * 0.095, "#426a3c");
          } else {
            drawPetalCluster(lx, ly, sz * (0.042 + rng() * 0.036), col);
          }
        } else {
          var lAng = Math.atan2(ly - sz * 0.65, lx - sz * 0.5) + Math.PI / 2 + (rng() - 0.5) * 0.9;
          var lw = sz * (0.055 + rng() * 0.042);
          var lh = sz * (0.11 + rng() * 0.085);
          drawLeaf(lx, ly, lAng, lw, lh, col);
        }
      }

      return configureTex(bleedAlphaEdges(c), true, 0, 0, trackFn, maxAniso);
    }

    /* 13. Hanging Weeping Willow Leaf Curtain Alpha Card */
    function createWillowDrapeCard(seed) {
      var w = isMobile ? 128 : 256;
      var h = isMobile ? 256 : 512;
      var c = makeCanvas(w, h);
      var ctx = c.getContext("2d");
      ctx.clearRect(0, 0, w, h);
      var rng = createRng(seed || 707);
      var cols = ["#2e5630", "#3d6b38", "#508040", "#68984c", "#82ad5a"];

      var strands = 7;
      for (var s = 0; s < strands; s++) {
        var sx = w * (0.12 + (s / (strands - 1)) * 0.76) + (rng() - 0.5) * w * 0.06;
        var len = h * (0.58 + rng() * 0.39);
        var sway = (rng() - 0.5) * w * 0.14;
        ctx.strokeStyle = "#526336";
        ctx.lineWidth = Math.max(1.2, w * 0.01);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.quadraticCurveTo(sx + sway, len * 0.5, sx + sway * 0.5, len);
        ctx.stroke();

        var leaves = 22;
        for (var l = 0; l < leaves; l++) {
          var t = 0.04 + (l / leaves) * 0.94;
          var mt = 1 - t;
          var lx = mt * mt * sx + 2 * mt * t * (sx + sway) + t * t * (sx + sway * 0.5);
          var ly = mt * mt * 0 + 2 * mt * t * (len * 0.5) + t * t * len;
          var side = (l % 2 === 0 ? 1 : -1);
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(side * (0.35 + rng() * 0.38) + Math.PI);
          ctx.fillStyle = cols[Math.floor(rng() * cols.length)];
          ctx.beginPath();
          ctx.ellipse(0, -h * 0.036, w * 0.018, h * 0.042, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      return configureTex(bleedAlphaEdges(c), true, 0, 0, trackFn, maxAniso);
    }

    /* 14. Feathered Fern Frond Alpha Card */
    function createFernFrondCard() {
      var w = isMobile ? 128 : 256;
      var h = isMobile ? 256 : 512;
      var c = makeCanvas(w, h);
      var ctx = c.getContext("2d");
      ctx.clearRect(0, 0, w, h);
      var cx = w * 0.5;
      ctx.strokeStyle = "#2d5228";
      ctx.lineWidth = w * 0.022;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx, h * 0.96);
      ctx.lineTo(cx, h * 0.06);
      ctx.stroke();

      var pairs = 18;
      for (var i = 0; i < pairs; i++) {
        var t = i / (pairs - 1);
        var py = lerp(h * 0.90, h * 0.10, t);
        var env = Math.sin(t * Math.PI * 0.92 + 0.14);
        var plen = w * 0.44 * Math.pow(Math.max(0.05, env), 0.75);
        var pw = h * 0.022 * (1 - t * 0.45);
        for (var side = -1; side <= 1; side += 2) {
          ctx.save();
          ctx.translate(cx, py);
          ctx.rotate(side * (Math.PI * 0.5 - 0.32 - t * 0.22));
          var g = ctx.createLinearGradient(0, 0, 0, -plen);
          g.addColorStop(0, "#1f4725");
          g.addColorStop(0.55, "#366c33");
          g.addColorStop(1, "#629b4a");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(pw, -plen * 0.3, pw * 0.8, -plen * 0.8, 0, -plen);
          ctx.bezierCurveTo(-pw * 0.8, -plen * 0.8, -pw, -plen * 0.3, 0, 0);
          ctx.fill();
          ctx.restore();
        }
      }
      return configureTex(bleedAlphaEdges(c), true, 0, 0, trackFn, maxAniso);
    }

    /* 15. Cascading Wisteria Blossom Alpha Card (for entrance arch!) */
    function createWisteriaCard() {
      var w = isMobile ? 128 : 256;
      var h = isMobile ? 256 : 512;
      var c = makeCanvas(w, h);
      var ctx = c.getContext("2d");
      ctx.clearRect(0, 0, w, h);
      var rng = createRng(884);
      var cols = ["#7e62b8", "#9e84d4", "#bba4e6", "#d8c8f5", "#f0d4eb", "#fff2fa"];
      for (var s = 0; s < 5; s++) {
        var sx = w * (0.18 + s * 0.16);
        var len = h * (0.52 + rng() * 0.42);
        for (var y = h * 0.04; y < len; y += h * 0.032) {
          var t = y / len;
          var spread = (1 - t * 0.72) * w * 0.12;
          var n = t < 0.75 ? 3 : 2;
          for (var k = 0; k < n; k++) {
            var fx = sx + (rng() - 0.5) * spread * 2;
            var fy = y + (rng() - 0.5) * h * 0.025;
            var rx = w * (0.04 + (1 - t) * 0.038);
            ctx.fillStyle = cols[Math.min(cols.length - 1, Math.floor(t * cols.length * 0.85 + rng() * 1.4))];
            ctx.beginPath();
            ctx.ellipse(fx, fy, rx, rx * 1.25, (rng() - 0.5) * 0.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      return configureTex(bleedAlphaEdges(c), true, 0, 0, trackFn, maxAniso);
    }

    /* 16. Veined Butterfly Wing Alpha Texture */
    function createButterflyWingTex() {
      var sz = 128;
      var c = makeCanvas(sz, sz);
      var ctx = c.getContext("2d");
      ctx.clearRect(0, 0, sz, sz);
      /* Upper forewing */
      var g1 = ctx.createLinearGradient(0, sz * 0.5, sz * 0.9, sz * 0.12);
      g1.addColorStop(0.0, "#f8e2e8");
      g1.addColorStop(0.65, "#ffffff");
      g1.addColorStop(1.0, "#ffd4e6");
      ctx.fillStyle = g1;
      ctx.beginPath();
      ctx.moveTo(4, sz * 0.48);
      ctx.bezierCurveTo(sz * 0.25, sz * 0.04, sz * 0.96, sz * 0.02, sz * 0.95, sz * 0.34);
      ctx.bezierCurveTo(sz * 0.92, sz * 0.52, sz * 0.45, sz * 0.54, 4, sz * 0.48);
      ctx.fill();
      /* Lower hindwing */
      ctx.beginPath();
      ctx.moveTo(4, sz * 0.50);
      ctx.bezierCurveTo(sz * 0.45, sz * 0.50, sz * 0.78, sz * 0.62, sz * 0.70, sz * 0.86);
      ctx.bezierCurveTo(sz * 0.54, sz * 0.98, sz * 0.16, sz * 0.82, 4, sz * 0.50);
      ctx.fill();
      /* Delicate dark margin & vein lines */
      ctx.strokeStyle = "rgba(38, 22, 34, 0.55)";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(6, sz * 0.48); ctx.quadraticCurveTo(sz * 0.45, sz * 0.22, sz * 0.88, sz * 0.22);
      ctx.moveTo(6, sz * 0.48); ctx.quadraticCurveTo(sz * 0.52, sz * 0.34, sz * 0.90, sz * 0.38);
      ctx.moveTo(6, sz * 0.50); ctx.quadraticCurveTo(sz * 0.38, sz * 0.66, sz * 0.62, sz * 0.80);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath(); ctx.arc(sz * 0.78, sz * 0.24, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sz * 0.56, sz * 0.76, 3.8, 0, Math.PI * 2); ctx.fill();
      return configureTex(bleedAlphaEdges(c), true, 0, 0, trackFn, 1);
    }

    /* 17. Cinematic Bokeh Halo / Petal Sprite / Contact AO */
    function createBokehTex() {
      var sz = 128;
      var c = makeCanvas(sz, sz);
      var ctx = c.getContext("2d");
      var g = ctx.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
      g.addColorStop(0.0, "rgba(255,252,240,1.0)");
      g.addColorStop(0.20, "rgba(255,236,204,0.68)");
      g.addColorStop(0.55, "rgba(255,214,168,0.18)");
      g.addColorStop(1.0, "rgba(255,196,152,0.0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sz, sz);
      return configureTex(c, true, 0, 0, trackFn, 1);
    }

    function createPetalParticleTex() {
      var sz = 96;
      var c = makeCanvas(sz, sz);
      var ctx = c.getContext("2d");
      ctx.clearRect(0, 0, sz, sz);
      ctx.save();
      ctx.translate(sz / 2, sz * 0.55);
      var g = ctx.createLinearGradient(0, sz * 0.34, 0, -sz * 0.42);
      g.addColorStop(0.0, "#f4a4c0");
      g.addColorStop(0.45, "#ffdbe8");
      g.addColorStop(1.0, "#fff8fb");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, sz * 0.34);
      ctx.bezierCurveTo(sz * 0.36, sz * 0.14, sz * 0.38, -sz * 0.28, sz * 0.08, -sz * 0.38);
      ctx.quadraticCurveTo(0, -sz * 0.30, -sz * 0.08, -sz * 0.38);
      ctx.bezierCurveTo(-sz * 0.38, -sz * 0.28, -sz * 0.36, sz * 0.14, 0, sz * 0.34);
      ctx.fill();
      ctx.restore();
      return configureTex(bleedAlphaEdges(c), true, 0, 0, trackFn, 1);
    }

    function createContactAOTex() {
      var sz = 128;
      var c = makeCanvas(sz, sz);
      var ctx = c.getContext("2d");
      var g = ctx.createRadialGradient(sz / 2, sz / 2, 2, sz / 2, sz / 2, sz / 2);
      g.addColorStop(0.0, "rgba(6, 10, 8, 0.58)");
      g.addColorStop(0.48, "rgba(6, 10, 8, 0.30)");
      g.addColorStop(0.82, "rgba(6, 10, 8, 0.08)");
      g.addColorStop(1.0, "rgba(6, 10, 8, 0.0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sz, sz);
      return configureTex(c, true, 0, 0, trackFn, 1);
    }

    function createMistTex() {
      var sz = 256;
      var c = makeCanvas(sz, sz);
      var ctx = c.getContext("2d");
      var img = ctx.createImageData(sz, sz);
      for (var y = 0; y < sz; y++) {
        for (var x = 0; x < sz; x++) {
          var u = x / sz, v = y / sz;
          var dx = (u - 0.5) * 2, dy = (v - 0.5) * 2;
          var falloff = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
          falloff = smoothstep(falloff);
          var n = periodicFbm(u, v, 3, 4, 2411);
          var alpha = Math.pow(falloff, 1.5) * smoothstep(clamp(n * 1.4 - 0.18, 0, 1));
          var idx = (y * sz + x) * 4;
          img.data[idx] = 225; img.data[idx + 1] = 232; img.data[idx + 2] = 248;
          img.data[idx + 3] = Math.round(clamp(alpha, 0, 1) * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      return configureTex(c, true, 0, 0, trackFn, 1);
    }

    /* 18. Embossed Wooden Signpost Typography Texture */
    function createSignTexture(title, sub) {
      var c = makeCanvas(512, 256);
      var ctx = c.getContext("2d");
      var g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "#4b3222");
      g.addColorStop(0.5, "#3a2518");
      g.addColorStop(1, "#2a1a10");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      /* Fine wood streaks */
      var rng = createRng(9912);
      for (var i = 0; i < 90; i++) {
        ctx.fillStyle = rng() > 0.5 ? "rgba(255,210,165,0.04)" : "rgba(0,0,0,0.08)";
        ctx.fillRect(0, rng() * 256, 512, 1 + rng() * 3);
      }
      /* Double ornate gold inlay border */
      ctx.strokeStyle = "rgba(244, 208, 152, 0.72)";
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, 484, 228);
      ctx.strokeStyle = "rgba(244, 208, 152, 0.34)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(24, 24, 464, 208);
      /* Corner rosettes */
      [[34, 34], [478, 34], [34, 222], [478, 222]].forEach(function (pt) {
        ctx.fillStyle = "rgba(244,208,152,0.68)";
        ctx.beginPath(); ctx.arc(pt[0], pt[1], 4.5, 0, Math.PI * 2); ctx.fill();
      });
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.font = "italic 600 40px Georgia, serif";
      ctx.fillText(title, 258, 104);
      ctx.fillStyle = "#fff1db";
      ctx.fillText(title, 256, 102);

      ctx.strokeStyle = "rgba(244,208,152,0.48)";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(148, 138); ctx.lineTo(364, 138); ctx.stroke();

      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.font = "500 32px 'Noto Serif Bengali', serif";
      ctx.fillText(sub, 258, 178);
      ctx.fillStyle = "#f9cad8";
      ctx.fillText(sub, 256, 176);

      return configureTex(c, true, 0, 0, trackFn, maxAniso);
    }

    /* 19. Procedural Equirectangular PMREM Environment Map per Mood (Zero HDR download!) */
    var pmrem = (renderer && THREE.PMREMGenerator) ? new THREE.PMREMGenerator(renderer) : null;
    var pmremTargets = [];
    if (pmrem && pmrem.compileEquirectangularShader) pmrem.compileEquirectangularShader();

    function buildMoodEnvMap(mood) {
      if (!pmrem) return null;
      var w = 256, h = 128;
      var c = makeCanvas(w, h);
      var ctx = c.getContext("2d");
      var top = new THREE.Color(mood.skyTop);
      var hor = new THREE.Color(mood.skyHorizon);
      var glow = new THREE.Color(mood.skyGlow);
      var grd = new THREE.Color(mood.hemiGround);
      var sun = new THREE.Color(mood.sunColor);

      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0.0, "#" + top.getHexString());
      g.addColorStop(0.38, "#" + top.clone().lerp(hor, 0.65).getHexString());
      g.addColorStop(0.49, "#" + glow.getHexString());
      g.addColorStop(0.54, "#" + grd.clone().lerp(hor, 0.35).getHexString());
      g.addColorStop(1.0, "#" + grd.getHexString());
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      /* Key light hot lobe (gives rich specular highlights on metal, wet stone, water!) */
      var dirArr = mood.sunSize > 0.1 ? mood.sunDir : mood.moonDir;
      var dx = dirArr[0], dy = dirArr[1], dz = dirArr[2];
      var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      dx /= len; dy /= len; dz /= len;
      var uL = (Math.atan2(dz, dx) / (Math.PI * 2) + 0.5) * w;
      var vL = (0.5 - Math.asin(clamp(dy, -1, 1)) / Math.PI) * h;
      var rg = ctx.createRadialGradient(uL, vL, 2, uL, vL, 42);
      var sCol = mood.sunSize > 0.1 ? sun : new THREE.Color(0xc8d8ff);
      rg.addColorStop(0.0, "rgba(" + Math.round(sCol.r * 255) + "," + Math.round(sCol.g * 255) + "," + Math.round(sCol.b * 255) + ",0.95)");
      rg.addColorStop(0.4, "rgba(" + Math.round(sCol.r * 255) + "," + Math.round(sCol.g * 255) + "," + Math.round(sCol.b * 255) + ",0.35)");
      rg.addColorStop(1.0, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);

      /* Warm ground lantern ring bounce along lower horizon */
      var lb = ctx.createLinearGradient(0, h * 0.48, 0, h * 0.65);
      var lAlpha = clamp(mood.lanternGlow * 0.18, 0.04, 0.24);
      lb.addColorStop(0.0, "rgba(255, 198, 122, " + lAlpha + ")");
      lb.addColorStop(1.0, "rgba(255, 168, 92, 0.0)");
      ctx.fillStyle = lb;
      ctx.fillRect(0, h * 0.48, w, h * 0.18);

      var eqTex = new THREE.CanvasTexture(c);
      eqTex.mapping = THREE.EquirectangularReflectionMapping;
      eqTex.encoding = THREE.sRGBEncoding;
      eqTex.needsUpdate = true;

      var rt = pmrem.fromEquirectangular(eqTex);
      eqTex.dispose();
      pmremTargets.push(rt);
      return rt.texture;
    }

    return {
      createRng: createRng,
      grassPBR: createGrassPBR(),
      flagstonePBR: createFlagstonePBR(),
      soilPBR: createSoilMulchPBR(),
      gravelPBR: createGravelPBR(),
      barkPBR: createBarkPBR(),
      woodPBR: createWoodPBR(),
      shinglePBR: createShinglePBR(),
      stoneWallPBR: createStoneWallPBR(),
      ironPBR: createIronPBR(),
      sunflowerDiscTex: createSunflowerDiscTex(),
      lilyPadTex: createLilyPadTex(),
      leafEmerald: createLeafClusterCard("emerald", 401),
      leafDarkOak: createLeafClusterCard("darkOak", 409),
      leafSakura: createLeafClusterCard("sakura", 419),
      leafRose: createLeafClusterCard("roseFoliage", 431),
      leafHydrangea: createLeafClusterCard("hydrangea", 443),
      leafBoxwood: createLeafClusterCard("boxwood", 457),
      willowDrape: createWillowDrapeCard(707),
      fernFrond: createFernFrondCard(),
      wisteriaCard: createWisteriaCard(),
      butterflyWingTex: createButterflyWingTex(),
      bokehTex: createBokehTex(),
      petalTex: createPetalParticleTex(),
      contactAOTex: createContactAOTex(),
      mistTex: createMistTex(),
      signTex: createSignTexture("A Garden Made of You", "ফাতেমার জন্য"),
      buildMoodEnvMap: buildMoodEnvMap,
      disposePMREM: function () {
        for (var ti = 0; ti < pmremTargets.length; ti++) {
          if (pmremTargets[ti] && pmremTargets[ti].dispose) pmremTargets[ti].dispose();
        }
        pmremTargets.length = 0;
        if (pmrem) {
          pmrem.dispose();
          pmrem = null;
        }
      }
    };
  }

  window.GardenTextures = {
    createFactory: createFactory,
    createRng: createRng
  };
})();

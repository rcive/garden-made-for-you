/* ==========================================================================
   A GARDEN MADE OF YOU — Shaders, Terrain Heightfield & Post-Processing
   File: gardenShaders.js (Zero external addons · Three.js r128)
   Provides:
     - Single-source-of-truth sculpted terrain heightfield (getGroundY)
     - Physical atmospheric sky dome (Rayleigh/Mie scatter, clouds, stars, moon)
     - Shadow-receiving PBR onBeforeCompile hooks (unified wind, SSS, wetness,
       macro turf anti-tiling, reflective rain puddles, ALL 14 lantern pools)
     - Photoreal pond water (planar mirror pass, depth absorption, caustics,
       dual scrolling normal waves, interactive concentric ripples)
     - Lightweight pure-WebGL HDR Selective Bloom + DSLR Color Grade pipeline
   ========================================================================== */
(function () {
  "use strict";

  var THREE = window.THREE;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /* ------------------------------------------------------------------------
     Single Source of Truth: Sculpted Garden Terrain Heightfield
     - Center paths, flower beds & plaza remain flat/walkable (y = 0)
     - Pond basin smoothly carves downward into sandy sloped bowl (y = -0.62)
     - Gazebo deck & steps preserve exact LAYOUT.gazebo.floorY collision height
     - Outer perimeter (r > 31) lifts into gentle rolling meadow berms/hills
     ------------------------------------------------------------------------ */
  function getTerrainY(x, z, LAYOUT) {
    var p = LAYOUT.pond;
    var rPond = Math.hypot(x - p.x, z - p.z);

    /* Pond carved bowl slightly outside water rim for seamless muddy slope */
    if (rPond < p.waterRadius + 0.7) {
      var bt = smoothstep(p.waterRadius + 0.7, p.waterRadius - 3.6, rPond);
      return -0.66 * bt;
    }

    /* Keep playable garden flat and fence piers level; lift rolling hills outside rectangular fence */
    var fb = (LAYOUT && LAYOUT.fence) || { xMin: -32.0, xMax: 32.0, zMin: -35.0, zMax: 42.0 };
    var dRect = Math.max(fb.xMin - x, x - fb.xMax, fb.zMin - z, z - fb.zMax);
    var hill = 0;
    var rCenter = Math.hypot(x, z);
    var outerMask = smoothstep(0.5, 22.0, dRect);
    if (outerMask > 0.001) {
      var ridge = Math.sin(x * 0.068 + 0.7) * Math.cos(z * 0.062 - 0.5) * 0.5 + 0.5;
      var detail = Math.sin(x * 0.14 - z * 0.11) * 0.5 + 0.5;
      var entranceClear = smoothstep(4.5, 11.5, Math.abs(x)) + smoothstep(fb.zMax + 1.0, fb.zMax - 12.0, z);
      entranceClear = clamp(entranceClear, 0, 1);
      var gazeboClear = smoothstep(6.2, 12.0, Math.hypot(x - LAYOUT.gazebo.x, z - LAYOUT.gazebo.z));
      hill = outerMask * entranceClear * gazeboClear * (1.25 + ridge * 2.15 + detail * 0.75);
    }

    /* Gentle natural micro-undulation outside beds, paths & fence border */
    var meadowMask = smoothstep(12.2, 18.0, rCenter) * smoothstep(0.0, -4.5, dRect);
    var pathClear = smoothstep(2.6, 5.2, Math.abs(x));
    if (Math.abs(x) > 11.5) pathClear *= smoothstep(1.8, 3.8, Math.abs(z - 1.0));
    var gClear = smoothstep(5.8, 9.2, Math.hypot(x - LAYOUT.gazebo.x, z - LAYOUT.gazebo.z));
    var bedsClear = 1.0;
    for (var i = 0; i < LAYOUT.lanes.length; i++) {
      var l = LAYOUT.lanes[i];
      var sub = l.subBeds || [l];
      for (var bi = 0; bi < sub.length; bi++) {
        var b = sub[bi];
        var dx = Math.max(b.xMin - 1.2 - x, 0, x - (b.xMax + 1.2));
        var dz = Math.max(b.zMin - 1.2 - z, 0, z - (b.zMax + 1.2));
        bedsClear *= smoothstep(0.0, 1.4, Math.hypot(dx, dz));
      }
    }
    var micro = meadowMask * pathClear * gClear * bedsClear * (
      (Math.sin(x * 0.21) * Math.cos(z * 0.19) * 0.5 + 0.5) * 0.12
    );

    return hill + micro;
  }

  function getWalkableY(x, z, LAYOUT) {
    var g = LAYOUT.gazebo;
    var distG = Math.hypot(x - g.x, z - g.z);
    if (distG <= g.radius - 0.12) return g.floorY;
    if (Math.abs(x - g.x) <= g.stepsHalfW + 0.18 && z >= g.stepsZEnd && z <= g.stepsZStart) {
      var t = clamp((g.stepsZStart - z) / (g.stepsZStart - g.stepsZEnd), 0, 1);
      return t * g.floorY;
    }
    return getTerrainY(x, z, LAYOUT);
  }

  /* ------------------------------------------------------------------------
     Shared Uniform Bus (Single update per frame drives every shader!)
     ------------------------------------------------------------------------ */
  function createSharedUniforms(moodCur, lanternPts, fenceBounds) {
    THREE = window.THREE;
    var arr = [];
    for (var i = 0; i < 14; i++) {
      var pt = lanternPts[i] || [999, 2.8, 999];
      arr.push(new THREE.Vector3(pt[0], pt[1], pt[2]));
    }
    var fb = fenceBounds || { xMin: -32.0, xMax: 32.0, zMin: -35.0, zMax: 42.0 };
    return {
      uTime:        { value: 0 },
      uFenceBounds: { value: new THREE.Vector4(fb.xMin, fb.xMax, fb.zMin, fb.zMax) },
      uWindStrength:{ value: moodCur.windStrength },
      uWetness:     { value: clamp(moodCur.rainAlpha * 1.15, 0, 1) },
      uLanternGlow: { value: moodCur.lanternGlow },
      uLanternPos:  { value: arr },
      uSunDir:      { value: moodCur.sunDir.clone() },
      uSunColor:    { value: moodCur.sunColor.clone() },
      uDirColor:    { value: moodCur.dirColor.clone() },
      uFogColor:    { value: moodCur.fogColor.clone() },
      uFogDensity:  { value: moodCur.fogDensity },
      uGrassTint:   { value: moodCur.grassTint.clone() },
      uFlowerGlow:  { value: moodCur.flowerGlow },
      uPondMist:    { value: moodCur.pondMist || 0.25 }
    };
  }

  /* Fast analytical GLSL pool light over ALL 14 lanterns (early radius cull + rsqrt) */
  var GLSL_LANTERN_FUNC = [
    "vec3 g3dLanternLight(vec3 wp, vec3 wn, float upBias) {",
    "  vec3 sum = vec3(0.0);",
    "  vec3 warm = vec3(1.0, 0.72, 0.36);",
    "  for (int i = 0; i < 14; i++) {",
    "    vec3 d = uLanternPos[i] - wp;",
    "    float distSq = dot(d, d);",
    "    if (distSq > 182.25) continue;",
    "    float distSqBias = distSq + 1.35;",
    "    float dist = sqrt(distSqBias);",
    "    float att = 1.0 / (distSqBias * 0.165 + 0.42);",
    "    float fall = (1.0 - smoothstep(0.0, 13.5, dist));",
    "    float fall2 = fall * fall;",
    "    vec3 ld = d / max(dist, 0.001);",
    "    float ndl = mix(max(dot(wn, ld), 0.0), 1.0, upBias);",
    "    sum += warm * (att * fall2 * (0.28 + 0.72 * ndl));",
    "  }",
    "  return sum * uLanternGlow * 0.62;",
    "}"
  ].join("\n");

  var GLSL_NOISE_2D = [
    "float g3dHash(vec2 p) {",
    "  p = fract(p * vec2(127.1, 311.7));",
    "  p += dot(p, p + 34.23);",
    "  return fract(p.x * p.y);",
    "}",
    "float g3dNoise(vec2 p) {",
    "  vec2 i = floor(p); vec2 f = fract(p);",
    "  f = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(g3dHash(i), g3dHash(i + vec2(1.0, 0.0)), f.x),",
    "             mix(g3dHash(i + vec2(0.0, 1.0)), g3dHash(i + vec2(1.0, 1.0)), f.x), f.y);",
    "}",
    "float g3dFbm(vec2 p) {",
    "  return g3dNoise(p) * 0.55 + g3dNoise(p * 2.13 + 7.1) * 0.30 + g3dNoise(p * 4.31 - 3.7) * 0.15;",
    "}"
  ].join("\n");

  function attachUniforms(shader, shared) {
    Object.keys(shared).forEach(function (k) {
      shader.uniforms[k] = shared[k];
    });
  }

  /* ------------------------------------------------------------------------
     1. Physical Atmospheric Sky Dome Shader (Rayleigh/Mie + FBM Clouds + Stars)
     ------------------------------------------------------------------------ */
  function createSkyDomeMaterial(moodCur, shared) {
    THREE = window.THREE;
    var uniforms = {
      uTopColor:      { value: moodCur.skyTop.clone() },
      uHorizonColor:  { value: moodCur.skyHorizon.clone() },
      uGlowColor:     { value: moodCur.skyGlow.clone() },
      uSunDir:        shared.uSunDir,
      uSunColor:      shared.uSunColor,
      uSunSize:       { value: moodCur.sunSize },
      uMoonDir:       { value: moodCur.moonDir.clone() },
      uStarStrength:  { value: moodCur.starStrength },
      uCloudStrength: { value: moodCur.cloudStrength },
      uWetness:       shared.uWetness,
      uTime:          shared.uTime
    };

    var mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: uniforms,
      vertexShader: [
        "varying vec3 vDir;",
        "void main() {",
        "  vDir = normalize(position);",
        "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform vec3 uTopColor, uHorizonColor, uGlowColor, uSunDir, uSunColor, uMoonDir;",
        "uniform float uSunSize, uStarStrength, uCloudStrength, uWetness, uTime;",
        "varying vec3 vDir;",
        GLSL_NOISE_2D,
        "void main() {",
        "  vec3 d = normalize(vDir);",
        "  float h = clamp(d.y, 0.0, 1.0);",
        "  /* Rayleigh zenith-to-horizon scatter */",
        "  float rayleighPow = pow(max(h, 0.0001), 0.44);",
        "  vec3 col = mix(uHorizonColor, uTopColor, rayleighPow);",
        "  /* Atmospheric horizon glow band */",
        "  float band = exp(-abs(d.y - 0.015) * 4.4);",
        "  col = mix(col, uGlowColor, band * 0.56);",
        "  /* Mie forward scattering around sun/moon direction */",
        "  vec3 sDir = normalize(uSunDir);",
        "  float sd = max(dot(d, sDir), 0.0);",
        "  if (uSunSize > 0.01) {",
        "    float mie = pow(sd, 5.0) * 0.34 + pow(sd, 24.0) * 0.36 + pow(sd, 160.0) * 0.9;",
        "    float sunDisk = smoothstep(0.9968, 0.9986, sd);",
        "    col += uSunColor * (mie + sunDisk * 3.4) * uSunSize;",
        "    /* Warm sunset horizon smear */",
        "    col += uGlowColor * pow(sd, 3.0) * exp(-abs(d.y) * 5.0) * 0.28 * uSunSize;",
        "  }",
        "  /* Subtle Milky Way dust band + crisp twinkling stars */",
        "  if (uStarStrength > 0.02 && d.y > 0.02) {",
        "    float mwAxis = abs(d.x * 0.62 + d.y * 0.48 - d.z * 0.55);",
        "    float mwMask = exp(-mwAxis * mwAxis * 14.0) * smoothstep(0.05, 0.38, d.y);",
        "    if (mwMask > 0.015) {",
        "      float mwNoise = g3dFbm(d.xz / (d.y + 0.35) * 3.8);",
        "      col += vec3(0.40, 0.46, 0.72) * mwMask * mwNoise * 0.22 * uStarStrength;",
        "    }",
        "    vec2 suv1 = d.xz / (d.y + 0.14) * 34.0;",
        "    vec2 c1 = floor(suv1); vec2 f1 = fract(suv1) - 0.5;",
        "    float r1 = g3dHash(c1);",
        "    if (r1 > 0.955) {",
        "      float tw = 0.58 + 0.42 * sin(uTime * (1.4 + r1 * 3.2) + r1 * 62.0);",
        "      float st = (1.0 - smoothstep(0.01, 0.16, length(f1))) * tw;",
        "      vec3 sTint = mix(vec3(0.86, 0.90, 1.0), vec3(1.0, 0.92, 0.80), fract(r1 * 23.7));",
        "      col += sTint * st * 1.55 * uStarStrength * smoothstep(0.04, 0.32, d.y);",
        "    }",
        "    vec2 suv2 = d.xz / (d.y + 0.2) * 58.0 + 13.7;",
        "    vec2 c2 = floor(suv2); vec2 f2 = fract(suv2) - 0.5;",
        "    float r2 = g3dHash(c2);",
        "    if (r2 > 0.968) {",
        "      float st2 = (1.0 - smoothstep(0.02, 0.14, length(f2))) * (0.65 + 0.35 * sin(uTime * 2.1 + r2 * 40.0));",
        "      col += vec3(0.88, 0.91, 1.0) * st2 * 0.85 * uStarStrength * smoothstep(0.08, 0.42, d.y);",
        "    }",
        "  }",
        "  /* Soft cratered Moon disk + atmospheric halo */",
        "  vec3 mDir = normalize(uMoonDir);",
        "  float md = max(dot(d, mDir), 0.0);",
        "  if (uStarStrength > 0.08) {",
        "    float moonHalo = pow(md, 10.0) * 0.22 + pow(md, 64.0) * 0.38;",
        "    float moonDisk = smoothstep(0.9966, 0.9979, md);",
        "    float crater = (moonDisk > 0.001) ? (0.88 + 0.14 * g3dFbm(d.xy * 120.0 + d.z * 80.0)) : 1.0;",
        "    col += vec3(0.86, 0.90, 1.0) * (moonHalo + moonDisk * 2.4 * crater) * uStarStrength;",
        "  }",
        "  /* Volumetric-feel layered drifting FBM clouds */",
        "  if (uCloudStrength > 0.02 && d.y > 0.01) {",
        "    vec2 cuv = d.xz / (d.y + 0.22) * 1.65 + vec2(uTime * 0.010, uTime * 0.004);",
        "    float n1 = g3dFbm(cuv);",
        "    float n2 = g3dFbm(cuv * 2.0 - vec2(uTime * 0.008, -uTime * 0.005));",
        "    float density = smoothstep(0.42, 0.78, n1 * 0.68 + n2 * 0.32);",
        "    float edgeLit = smoothstep(0.40, 0.60, n1) * (1.0 - smoothstep(0.60, 0.86, n1));",
        "    vec3 darkCloud = mix(uHorizonColor * 0.52, vec3(0.14, 0.17, 0.24), 0.45 + uWetness * 0.35);",
        "    vec3 litCloud = mix(uGlowColor * 1.15, uSunColor * 1.25, uSunSize * 0.55);",
        "    vec3 cloudCol = mix(darkCloud, litCloud, clamp(edgeLit * 0.9 + pow(max(sd, md * 0.6), 4.0) * 0.65, 0.0, 1.0));",
        "    float mask = density * smoothstep(0.01, 0.24, d.y) * uCloudStrength;",
        "    col = mix(col, cloudCol, mask * 0.78);",
        "  }",
        "  gl_FragColor = vec4(col, 1.0);",
        "}"
      ].join("\n")
    });
    return { material: mat, uniforms: uniforms };
  }

  /* ------------------------------------------------------------------------
     2. Macro-Blended Wettable Terrain Material (Zero Tile Grid + Puddles + 14 Lamps)
     ------------------------------------------------------------------------ */
  function createTerrainMaterial(grassPBR, shared) {
    THREE = window.THREE;
    var mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: grassPBR.map,
      normalMap: grassPBR.normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: grassPBR.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
      envMapIntensity: 0.65
    });
    mat.customProgramCacheKey = function () { return "g3d_terrain_v7"; };
    mat.onBeforeCompile = function (shader) {
      attachUniforms(shader, shared);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vG3dWPos;\nvarying vec3 vG3dWNorm;")
        .replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\n" +
          "vec4 g3dWp = modelMatrix * vec4(transformed, 1.0);\n" +
          "vG3dWPos = g3dWp.xyz;\n" +
          "vG3dWNorm = normalize(mat3(modelMatrix) * objectNormal);"
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\n" +
          "uniform float uWetness, uLanternGlow, uTime;\n" +
          "uniform vec3 uGrassTint, uLanternPos[14];\n" +
          "uniform vec4 uFenceBounds;\n" +
          "varying vec3 vG3dWPos;\nvarying vec3 vG3dWNorm;\n" +
          GLSL_NOISE_2D + "\n" + GLSL_LANTERN_FUNC
        )
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n" +
          "float gMac1 = g3dFbm(vG3dWPos.xz * 0.065);\n" +
          "float gMac2 = g3dFbm(vG3dWPos.xz * 0.19 + 4.3);\n" +
          "vec3 gPatch = mix(vec3(0.76, 0.86, 0.72), vec3(1.16, 1.08, 0.86), gMac1);\n" +
          "gPatch = mix(gPatch, vec3(0.68, 0.90, 0.68), smoothstep(0.55, 0.85, gMac2) * 0.45);\n" +
          "diffuseColor.rgb *= uGrassTint * gPatch * 1.15;\n" +
          "/* Natural pond shoreline damp sand & pebble transition */\n" +
          "float rP = length(vG3dWPos.xz);\n" +
          "float shoreMask = (1.0 - smoothstep(8.2, 10.8, rP));\n" +
          "vec3 sandCol = mix(vec3(0.24, 0.21, 0.16), vec3(0.11, 0.10, 0.08), (1.0 - smoothstep(7.6, 9.2, rP)));\n" +
          "diffuseColor.rgb = mix(diffuseColor.rgb, sandCol, shoreMask * 0.88);\n" +
          "/* Subtle worn dirt rim along main central & E/W cross paths */\n" +
          "float zBoundFade = (1.0 - smoothstep(uFenceBounds.w - 8.5, uFenceBounds.w - 3.5, vG3dWPos.z)) * smoothstep(uFenceBounds.z + 3.0, uFenceBounds.z + 8.5, vG3dWPos.z);\n" +
          "float dCenter = (1.0 - smoothstep(1.4, 3.1, abs(vG3dWPos.x))) * smoothstep(9.8, 12.6, rP) * zBoundFade;\n" +
          "float dCross = (1.0 - smoothstep(1.0, 2.4, abs(vG3dWPos.z - 1.0))) * smoothstep(12.2, 13.8, abs(vG3dWPos.x)) * (1.0 - smoothstep(uFenceBounds.y - 4.0, uFenceBounds.y - 1.6, abs(vG3dWPos.x)));\n" +
          "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.19, 0.14), max(dCenter, dCross) * 0.34);\n" +
          "/* Soft canopy & hedge border shade framing compact rectangular fence */\n" +
          "float dFence = max(max(uFenceBounds.x - vG3dWPos.x, vG3dWPos.x - uFenceBounds.y), max(uFenceBounds.z - vG3dWPos.z, vG3dWPos.z - uFenceBounds.w));\n" +
          "diffuseColor.rgb *= mix(1.0, 0.72, smoothstep(-2.5, 4.5, dFence));\n" +
          "/* Rain mood wet darkening */\n" +
          "diffuseColor.rgb *= mix(1.0, 0.70, uWetness);"
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\n" +
          "float pNoise = g3dFbm(vG3dWPos.xz * 0.32 + 11.2);\n" +
          "float puddle = smoothstep(0.56, 0.72, pNoise) * uWetness * (1.0 - smoothstep(0.02, 0.15, vG3dWPos.y));\n" +
          "roughnessFactor = mix(roughnessFactor, 0.34, uWetness * 0.65);\n" +
          "roughnessFactor = mix(roughnessFactor, 0.07, puddle);"
        )
        .replace(
          "#include <lights_fragment_end>",
          "#include <lights_fragment_end>\n" +
          "vec3 lPool = g3dLanternLight(vG3dWPos, normalize(vG3dWNorm), 0.35);\n" +
          "reflectedLight.directDiffuse += diffuseColor.rgb * lPool * 1.45;\n" +
          "/* Subtle puddle specular shimmer */\n" +
          "reflectedLight.indirectSpecular += vec3(0.22, 0.28, 0.36) * puddle * 0.55;"
        );
    };
    return mat;
  }

  /* ------------------------------------------------------------------------
     3. Unified PBR Botanical Shader Patch (Wind + SSS Translucency + 14 Lamps)
     Works on flowers, stems, grass tufts, tree leaf cards, willow drapes, ferns!
     ------------------------------------------------------------------------ */
  function patchBotanicalMaterial(mat, shared, opts) {
    var o = opts || {};
    var swayAmp = typeof o.swayAmp === "number" ? o.swayAmp : 0.085;
    var swayFreq = typeof o.swayFreq === "number" ? o.swayFreq : 1.55;
    var sssStrength = typeof o.sss === "number" ? o.sss : 0.42;
    var glowBoost = typeof o.glowBoost === "number" ? o.glowBoost : 0.0;
    var heightNorm = typeof o.heightNorm === "number" ? o.heightNorm : 1.0;
    var droopMode = o.droopMode ? 1.0 : 0.0; // willow drapes sway strongest at bottom!
    var key = "g3d_bot_" + swayAmp.toFixed(3) + "_" + sssStrength.toFixed(2) + "_" + glowBoost.toFixed(2) + "_" + droopMode;

    mat.customProgramCacheKey = function () { return key; };
    mat.onBeforeCompile = function (shader) {
      attachUniforms(shader, shared);
      shader.uniforms.uSwayAmp = { value: swayAmp };
      shader.uniforms.uSwayFreq = { value: swayFreq };
      shader.uniforms.uSSS = { value: sssStrength };
      shader.uniforms.uGlowBoost = { value: glowBoost };
      shader.uniforms.uHNorm = { value: heightNorm };
      shader.uniforms.uDroop = { value: droopMode };

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\n" +
          "uniform float uTime, uWindStrength, uSwayAmp, uSwayFreq, uHNorm, uDroop;\n" +
          "varying vec3 vG3dWPos;\nvarying vec3 vG3dWNorm;\nvarying float vG3dH;"
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n" +
          "vec3 gBase = vec3(0.0);\n" +
          "#ifdef USE_INSTANCING\n" +
          "  gBase = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;\n" +
          "#else\n" +
          "  gBase = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;\n" +
          "#endif\n" +
          "float gRawH = uDroop > 0.5 ? clamp(-position.y / max(uHNorm, 0.05), 0.0, 1.25) : clamp(position.y / max(uHNorm, 0.05), 0.0, 1.25);\n" +
          "float gMask = gRawH;\n" +
          "vG3dH = gRawH;\n" +
          "float gust = sin(uTime * 0.55 + gBase.x * 0.14 + gBase.z * 0.11) * 0.45 + 0.55;\n" +
          "float ph = gBase.x * 0.42 + gBase.z * 0.37;\n" +
          "float sx = sin(uTime * uSwayFreq + ph) * uSwayAmp * uWindStrength * gMask * gust;\n" +
          "float sz = cos(uTime * (uSwayFreq * 0.78) + ph * 1.27) * uSwayAmp * 0.62 * uWindStrength * gMask * gust;\n" +
          "transformed.x += sx;\n" +
          "transformed.z += sz;"
        )
        .replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\n" +
          "vec4 g3dWp = vec4(transformed, 1.0);\n" +
          "#ifdef USE_INSTANCING\n" +
          "  g3dWp = instanceMatrix * g3dWp;\n" +
          "#endif\n" +
          "g3dWp = modelMatrix * g3dWp;\n" +
          "vG3dWPos = g3dWp.xyz;\n" +
          "vec3 g3dWn = objectNormal;\n" +
          "#ifdef USE_INSTANCING\n" +
          "  g3dWn = mat3(instanceMatrix) * g3dWn;\n" +
          "#endif\n" +
          "vG3dWNorm = normalize(mat3(modelMatrix) * g3dWn);"
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\n" +
          "uniform float uWetness, uLanternGlow, uFlowerGlow, uSSS, uGlowBoost;\n" +
          "uniform vec3 uSunDir, uSunColor, uLanternPos[14];\n" +
          "varying vec3 vG3dWPos;\nvarying vec3 vG3dWNorm;\nvarying float vG3dH;\n" +
          GLSL_LANTERN_FUNC
        )
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n" +
          "/* Gentle base-to-tip ambient occlusion + rich color depth */\n" +
          "diffuseColor.rgb *= mix(0.68, 1.12, clamp(vG3dH, 0.0, 1.0));\n" +
          "diffuseColor.rgb *= mix(1.0, 0.84, uWetness);"
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\n" +
          "roughnessFactor = mix(roughnessFactor, 0.24, uWetness * 0.65);"
        )
        .replace(
          "#include <lights_fragment_end>",
          "#include <lights_fragment_end>\n" +
          "vec3 g3dN = normalize(vG3dWNorm);\n" +
          "if (!gl_FrontFacing) g3dN = -g3dN;\n" +
          "vec3 g3dVD = normalize(cameraPosition - vG3dWPos);\n" +
          "/* Backlight Subsurface Scattering glow through petals & leaves */\n" +
          "float back = pow(clamp(dot(g3dVD, -normalize(uSunDir)), 0.0, 1.0), 2.6);\n" +
          "float sideWrap = clamp(0.45 - dot(g3dN, normalize(uSunDir)) * 0.45, 0.15, 1.0);\n" +
          "reflectedLight.directDiffuse += diffuseColor.rgb * uSunColor * (back * 0.85 + sideWrap * 0.18) * uSSS;\n" +
          "/* Warm amber glow pools from ALL 14 garden lanterns */\n" +
          "reflectedLight.directDiffuse += diffuseColor.rgb * g3dLanternLight(vG3dWPos, g3dN, 0.65) * 1.15;\n" +
          "/* Subtle night-time velvet luminance boost (keeps petals visible in moonlight!) */\n" +
          "totalEmissiveRadiance += diffuseColor.rgb * uFlowerGlow * uGlowBoost;"
        );
    };
    return mat;
  }

  /* ------------------------------------------------------------------------
     4. Wettable Architectural / Stone / Wood / Iron Material Patch
     ------------------------------------------------------------------------ */
  function patchWetSurfaceMaterial(mat, shared, wetScale) {
    var ws = typeof wetScale === "number" ? wetScale : 0.75;
    mat.customProgramCacheKey = function () { return "g3d_wet_" + ws.toFixed(2); };
    mat.onBeforeCompile = function (shader) {
      attachUniforms(shader, shared);
      shader.uniforms.uWetScale = { value: ws };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vG3dWPos;\nvarying vec3 vG3dWNorm;")
        .replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\n" +
          "vec4 g3dWp = vec4(transformed, 1.0);\n" +
          "#ifdef USE_INSTANCING\n" +
          "  g3dWp = instanceMatrix * g3dWp;\n" +
          "#endif\n" +
          "g3dWp = modelMatrix * g3dWp;\n" +
          "vG3dWPos = g3dWp.xyz;\n" +
          "vec3 g3dWn = objectNormal;\n" +
          "#ifdef USE_INSTANCING\n" +
          "  g3dWn = mat3(instanceMatrix) * g3dWn;\n" +
          "#endif\n" +
          "vG3dWNorm = normalize(mat3(modelMatrix) * g3dWn);"
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\n" +
          "uniform float uWetness, uWetScale, uLanternGlow;\n" +
          "uniform vec3 uLanternPos[14];\n" +
          "varying vec3 vG3dWPos;\nvarying vec3 vG3dWNorm;\n" +
          GLSL_LANTERN_FUNC
        )
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n" +
          "diffuseColor.rgb *= mix(1.0, 0.72, uWetness * uWetScale);"
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\n" +
          "float upFace = smoothstep(0.15, 0.85, normalize(vG3dWNorm).y);\n" +
          "roughnessFactor = mix(roughnessFactor, 0.14, uWetness * uWetScale * (0.45 + 0.55 * upFace));"
        )
        .replace(
          "#include <lights_fragment_end>",
          "#include <lights_fragment_end>\n" +
          "reflectedLight.directDiffuse += diffuseColor.rgb * g3dLanternLight(vG3dWPos, normalize(vG3dWNorm), 0.25) * 1.25;"
        );
    };
    return mat;
  }

  /* ------------------------------------------------------------------------
     5. Photoreal Pond Water Shader (Planar Mirror + Depth + Caustics + Ripples)
     ------------------------------------------------------------------------ */
  function createWaterMaterial(moodCur, shared, mirrorTex, useMirror) {
    THREE = window.THREE;
    var rippleArr = [];
    for (var i = 0; i < 6; i++) rippleArr.push(new THREE.Vector4(999, 999, -20, 0));

    var uniforms = {
      uTime:         shared.uTime,
      uDeepColor:    { value: moodCur.waterDeep.clone() },
      uShallowColor: { value: moodCur.waterShallow.clone() },
      uRimColor:     { value: moodCur.waterRim.clone() },
      uReflectColor: { value: moodCur.waterReflect.clone() },
      uSunDir:       shared.uSunDir,
      uSunColor:     shared.uSunColor,
      uRainStrength: { value: moodCur.rainAlpha },
      uFogColor:     shared.uFogColor,
      uFogDensity:   shared.uFogDensity,
      uLanternGlow:  shared.uLanternGlow,
      uLanternPos:   shared.uLanternPos,
      uRipples:      { value: rippleArr },
      uMirrorTex:    { value: mirrorTex || null },
      uMirrorMatrix: { value: new THREE.Matrix4() },
      uUseMirror:    { value: (useMirror && mirrorTex) ? 1.0 : 0.0 }
    };

    var mat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: uniforms,
      vertexShader: [
        "uniform mat4 uMirrorMatrix;",
        "varying vec3 vWorldPos;",
        "varying vec4 vMirrorCoord;",
        "void main() {",
        "  vec4 wp = modelMatrix * vec4(position, 1.0);",
        "  vWorldPos = wp.xyz;",
        "  vMirrorCoord = uMirrorMatrix * wp;",
        "  gl_Position = projectionMatrix * viewMatrix * wp;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uTime, uRainStrength, uFogDensity, uLanternGlow, uUseMirror;",
        "uniform vec3 uDeepColor, uShallowColor, uRimColor, uReflectColor, uSunDir, uSunColor, uFogColor, uLanternPos[14];",
        "uniform vec4 uRipples[6];",
        "uniform sampler2D uMirrorTex;",
        "varying vec3 vWorldPos;",
        "varying vec4 vMirrorCoord;",
        GLSL_NOISE_2D,
        GLSL_LANTERN_FUNC,
        "float causticPattern(vec2 p, float t) {",
        "  float a = sin(p.x * 3.1 + t * 0.9 + cos(p.y * 2.4 - t * 0.7));",
        "  float b = cos(p.y * 3.5 - t * 0.8 + sin(p.x * 2.7 + t * 0.6));",
        "  return pow(max(0.0, 1.0 - abs(a + b) * 0.55), 3.0);",
        "}",
        "void main() {",
        "  vec2 p = vWorldPos.xz;",
        "  float dist = length(p);",
        "  float edge = smoothstep(5.6, 8.85, dist);",
        "  /* Dual scrolling wind ripples + organic micro-normals */",
        "  float n1 = g3dFbm(p * 0.62 + vec2(uTime * 0.14, uTime * 0.08));",
        "  float n2 = g3dFbm(p * 1.15 - vec2(uTime * 0.10, -uTime * 0.12));",
        "  float w = (n1 - 0.5) * 0.08 + (n2 - 0.5) * 0.05;",
        "  vec2 grad = vec2(",
        "    g3dNoise(p * 1.3 + vec2(0.08 + uTime * 0.18, uTime * 0.1)) - g3dNoise(p * 1.3 + vec2(-0.08 + uTime * 0.18, uTime * 0.1)),",
        "    g3dNoise(p * 1.3 + vec2(uTime * 0.18, 0.08 + uTime * 0.1)) - g3dNoise(p * 1.3 + vec2(uTime * 0.18, -0.08 + uTime * 0.1))",
        "  ) * 0.42;",
        "  /* Interactive concentric ripples (wish lanterns, taps, rain, falling petals) */",
        "  float ripSum = 0.0;",
        "  for (int i = 0; i < 6; i++) {",
        "    vec4 rp = uRipples[i];",
        "    float age = uTime - rp.z;",
        "    if (age > 0.0 && age < 4.0 && rp.w > 0.01) {",
        "      float rd = length(p - rp.xy);",
        "      float waveR = age * 2.15;",
        "      float ring = sin((rd - waveR) * 10.5) * exp(-abs(rd - waveR) * 1.7) * exp(-age * 0.68) * rp.w;",
        "      ripSum += ring;",
        "      grad += normalize(p - rp.xy + 0.001) * ring * 0.18;",
        "    }",
        "  }",
        "  /* Subtle rain-hit sparkling ripples across pond */",
        "  if (uRainStrength > 0.04) {",
        "    vec2 rc = floor(p * 0.9); vec2 rf = fract(p * 0.9) - 0.5;",
        "    float rSeed = g3dHash(rc);",
        "    float rPhase = fract(uTime * 0.95 + rSeed * 12.0);",
        "    float rDist = length(rf);",
        "    float rRing = exp(-abs(rDist - rPhase * 0.48) * 34.0) * (1.0 - rPhase) * uRainStrength;",
        "    ripSum += rRing * 0.9;",
        "    grad += normalize(rf + 0.001) * rRing * 0.16;",
        "  }",
        "  vec3 n = normalize(vec3(grad.x, 1.0, grad.y));",
        "  vec3 viewDir = normalize(cameraPosition - vWorldPos);",
        "  float ndv = max(dot(n, viewDir), 0.0);",
        "  float fres = 0.05 + 0.95 * pow(max(1.0 - ndv, 0.0001), 3.6);",
        "  /* Depth absorption: clear shallow emerald rim → deep sapphire center */",
        "  vec3 body = mix(uDeepColor, uShallowColor, clamp(0.18 + w * 0.8 + edge * 0.72, 0.0, 1.0));",
        "  /* Animated underwater caustics near shallow shoreline */",
        "  float caus = causticPattern(p + n.xz * 0.4, uTime) * smoothstep(2.0, 8.2, dist) * (1.0 - smoothstep(8.2, 8.95, dist));",
        "  body += mix(vec3(0.42, 0.72, 0.68), uSunColor, 0.35) * caus * (0.28 + 0.25 * (1.0 - uRainStrength));",
        "  /* Planar mirror reflection blended with sky Fresnel fallback */",
        "  vec3 refl = uReflectColor;",
        "  if (uUseMirror > 0.5) {",
        "    vec2 muv = vMirrorCoord.xy / max(vMirrorCoord.w, 0.0001);",
        "    float distFade = (1.0 - smoothstep(6.2, 8.9, dist));",
        "    muv += n.xz * mix(0.022, 0.042, 1.0 - ndv) * distFade;",
        "    muv = clamp(muv, vec2(0.002), vec2(0.998));",
        "    vec3 mSample = texture2D(uMirrorTex, muv).rgb;",
        "    refl = mix(uReflectColor * 0.78, mSample, 0.84);",
        "  }",
        "  vec3 col = mix(body, refl, clamp(fres * 0.80 + 0.08, 0.0, 0.90));",
        "  /* Crisp specular glints from sun/moon */",
        "  vec3 halfV = normalize(normalize(uSunDir) + viewDir);",
        "  float spec = pow(max(dot(n, halfV), 0.0), 140.0) * 1.45 + pow(max(dot(n, halfV), 0.0), 28.0) * 0.22;",
        "  col += uSunColor * spec * (1.0 - uRainStrength * 0.6);",
        "  /* Warm reflected lantern pools shimmering across pond ripples */",
        "  col += g3dLanternLight(vWorldPos, n, 0.75) * vec3(1.0, 0.82, 0.62) * 0.85;",
        "  /* Ripple crest bright highlight & shoreline damp rim */",
        "  col += vec3(0.96, 0.90, 0.95) * max(ripSum, 0.0) * 0.32;",
        "  col = mix(col, uRimColor, smoothstep(8.15, 8.85, dist) * 0.42);",
        "  float fd = length(cameraPosition - vWorldPos);",
        "  float fogF = 1.0 - exp(-uFogDensity * uFogDensity * fd * fd);",
        "  col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));",
        "  float alpha = mix(0.95, 0.62, smoothstep(7.2, 8.85, dist));",
        "  gl_FragColor = vec4(col, alpha);",
        "}"
      ].join("\n")
    });
    return { material: mat, uniforms: uniforms };
  }

  /* ------------------------------------------------------------------------
     6. Pure-WebGL Selective Bloom + ACES Filmic + DSLR Color Grade Pipeline
     Zero external EffectComposer/UnrealBloomPass CDN files needed!
     ------------------------------------------------------------------------ */
  function createPostProcessor(renderer, width, height, isMobile) {
    THREE = window.THREE;
    var sceneRT = null;
    var brightRT = null;
    var blurRT1 = null;
    var quadGeo = null;
    var orthoCam = null;
    var brightMat = null;
    var blurMat = null;
    var compMat = null;
    var quadScene = null;
    var quadMesh = null;
    var disposed = false;

    function safeDispose(res) {
      if (res && typeof res.dispose === "function") {
        try { res.dispose(); } catch (_) {}
      }
    }

    function cleanupResources() {
      if (renderer && typeof renderer.getRenderTarget === "function") {
        try {
          var activeRT = renderer.getRenderTarget();
          if (activeRT && (activeRT === sceneRT || activeRT === brightRT || activeRT === blurRT1)) {
            renderer.setRenderTarget(null);
          }
        } catch (_) {}
      }
      if (brightMat && brightMat.uniforms && brightMat.uniforms.tInput) {
        brightMat.uniforms.tInput.value = null;
      }
      if (blurMat && blurMat.uniforms && blurMat.uniforms.tInput) {
        blurMat.uniforms.tInput.value = null;
      }
      if (compMat && compMat.uniforms) {
        if (compMat.uniforms.tScene) compMat.uniforms.tScene.value = null;
        if (compMat.uniforms.tBloom) compMat.uniforms.tBloom.value = null;
      }
      if (quadScene && quadMesh) {
        try { quadScene.remove(quadMesh); } catch (_) {}
      }
      if (quadMesh) quadMesh.material = null;

      safeDispose(sceneRT);
      safeDispose(brightRT);
      safeDispose(blurRT1);
      safeDispose(quadGeo);
      safeDispose(brightMat);
      safeDispose(blurMat);
      safeDispose(compMat);

      sceneRT = null;
      brightRT = null;
      blurRT1 = null;
      quadGeo = null;
      orthoCam = null;
      brightMat = null;
      blurMat = null;
      compMat = null;
      quadScene = null;
      quadMesh = null;
    }

    function clampRTSize(val, maxDim, fallback) {
      var n = (typeof val === "number" && isFinite(val) && val > 0) ? val : fallback;
      n = Math.floor(n);
      if (n < 2) n = 2;
      if (n > maxDim) n = maxDim;
      return n;
    }

    try {
      if (!renderer || !THREE) return null;
      var maxTexSize = (renderer.capabilities && typeof renderer.capabilities.maxTextureSize === "number" && renderer.capabilities.maxTextureSize > 0)
        ? renderer.capabilities.maxTextureSize
        : 4096;
      var fallbackW = (renderer.domElement && renderer.domElement.width > 0) ? renderer.domElement.width : 2;
      var fallbackH = (renderer.domElement && renderer.domElement.height > 0) ? renderer.domElement.height : 2;
      /* width/height are expected in physical drawing-buffer pixels (caller applies capped DPR). */
      var curW = clampRTSize(width, maxTexSize, fallbackW);
      var curH = clampRTSize(height, maxTexSize, fallbackH);

      var useHalf = !!(
        renderer.capabilities &&
        renderer.capabilities.isWebGL2 &&
        renderer.extensions &&
        renderer.extensions.get("EXT_color_buffer_float")
      );
      var rtType = useHalf ? THREE.HalfFloatType : THREE.UnsignedByteType;
      var bw = Math.min(maxTexSize, Math.max(64, Math.floor(curW * 0.45)));
      var bh = Math.min(maxTexSize, Math.max(64, Math.floor(curH * 0.45)));

      sceneRT = new THREE.WebGLRenderTarget(curW, curH, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        generateMipmaps: false,
        type: rtType,
        depthBuffer: true,
        stencilBuffer: false
      });
      brightRT = new THREE.WebGLRenderTarget(bw, bh, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        generateMipmaps: false,
        type: rtType,
        depthBuffer: false,
        stencilBuffer: false
      });
      blurRT1 = new THREE.WebGLRenderTarget(bw, bh, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        generateMipmaps: false,
        type: rtType,
        depthBuffer: false,
        stencilBuffer: false
      });

      quadGeo = new THREE.PlaneGeometry(2, 2);
      orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      brightMat = new THREE.ShaderMaterial({
        uniforms: {
          tInput: { value: sceneRT.texture },
          uThreshold: { value: useHalf ? 0.92 : 0.72 }
        },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: [
          "uniform sampler2D tInput;",
          "uniform float uThreshold;",
          "varying vec2 vUv;",
          "void main() {",
          "  vec3 c = texture2D(tInput, vUv).rgb;",
          "  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));",
          "  float knee = 0.24;",
          "  float soft = clamp((lum - uThreshold + knee) / (2.0 * knee), 0.0, 1.0);",
          "  float contrib = max(lum - uThreshold, 0.0) + soft * soft * knee * 0.45;",
          "  contrib = contrib / max(lum, 0.0001);",
          "  gl_FragColor = vec4(c * max(contrib, 0.0), 1.0);",
          "}"
        ].join("\n"),
        depthTest: false, depthWrite: false
      });

      blurMat = new THREE.ShaderMaterial({
        uniforms: {
          tInput: { value: null },
          uDir: { value: new THREE.Vector2(1 / bw, 0) }
        },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: [
          "uniform sampler2D tInput;",
          "uniform vec2 uDir;",
          "varying vec2 vUv;",
          "void main() {",
          "  vec3 s = texture2D(tInput, vUv).rgb * 0.227027;",
          "  s += texture2D(tInput, vUv + uDir * 1.384615).rgb * 0.316216;",
          "  s += texture2D(tInput, vUv - uDir * 1.384615).rgb * 0.316216;",
          "  s += texture2D(tInput, vUv + uDir * 3.230769).rgb * 0.070270;",
          "  s += texture2D(tInput, vUv - uDir * 3.230769).rgb * 0.070270;",
          "  gl_FragColor = vec4(s, 1.0);",
          "}"
        ].join("\n"),
        depthTest: false, depthWrite: false
      });

      compMat = new THREE.ShaderMaterial({
        uniforms: {
          tScene:         { value: sceneRT.texture },
          tBloom:         { value: brightRT.texture },
          uExposure:      { value: 1.06 },
          uBloomStrength: { value: isMobile ? 0.34 : 0.44 },
          uSaturation:    { value: 1.08 },
          uWarmth:        { value: 0.03 }
        },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: [
          "uniform sampler2D tScene, tBloom;",
          "uniform float uExposure, uBloomStrength, uSaturation, uWarmth;",
          "varying vec2 vUv;",
          "vec3 acesFilm(vec3 x) {",
          "  float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;",
          "  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);",
          "}",
          "void main() {",
          "  vec3 hdr = texture2D(tScene, vUv).rgb + texture2D(tBloom, vUv).rgb * uBloomStrength;",
          "  hdr *= uExposure;",
          "  vec3 col = acesFilm(hdr);",
          "  /* DSLR Cinematic Split-Toning (deep cool-olive shadows, warm creamy highlights) */",
          "  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));",
          "  col += vec3(-0.014, 0.004, 0.020) * (1.0 - smoothstep(0.0, 0.48, lum));",
          "  col += vec3(uWarmth * 1.15, uWarmth * 0.45, -uWarmth * 0.55) * smoothstep(0.42, 1.0, lum);",
          "  /* Balanced natural saturation */",
          "  col = mix(vec3(lum), col, uSaturation);",
          "  /* Subtle lens vignette */",
          "  vec2 q = vUv - 0.5;",
          "  float vig = 1.0 - dot(q, q) * 0.42;",
          "  col *= clamp(vig, 0.72, 1.0);",
          "  /* Accurate piecewise linear -> sRGB encode */",
          "  col = max(col, vec3(0.0));",
          "  vec3 srgbLo = col * 12.92;",
          "  vec3 srgbHi = 1.055 * pow(col, vec3(1.0 / 2.4)) - 0.055;",
          "  col = mix(srgbLo, srgbHi, step(vec3(0.0031308), col));",
          "  /* Subtle anti-banding dither for dark sky and shadow gradients */",
          "  float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * (1.0 / 255.0);",
          "  col = clamp(col + dither, 0.0, 1.0);",
          "  gl_FragColor = vec4(col, 1.0);",
          "}"
        ].join("\n"),
        depthTest: false, depthWrite: false
      });

      quadScene = new THREE.Scene();
      quadMesh = new THREE.Mesh(quadGeo, brightMat);
      quadScene.add(quadMesh);

      var prevTone = renderer.toneMapping;
      return {
        render: function (scene, camera, exposure, bloomStrength, warmth) {
          if (disposed || !sceneRT || !brightRT || !blurRT1 || !compMat || !brightMat || !blurMat) return;
          compMat.uniforms.uExposure.value = exposure;
          compMat.uniforms.uBloomStrength.value = bloomStrength;
          compMat.uniforms.uWarmth.value = warmth;

          var prevTarget = typeof renderer.getRenderTarget === "function" ? renderer.getRenderTarget() : null;
          prevTone = renderer.toneMapping;
          renderer.toneMapping = THREE.NoToneMapping;

          try {
            /* 1. Render scene into offscreen RT */
            renderer.setRenderTarget(sceneRT);
            renderer.render(scene, camera);

            /* 2. Extract bright regions */
            quadMesh.material = brightMat;
            renderer.setRenderTarget(brightRT);
            renderer.render(quadScene, orthoCam);

            /* 3. Two-iteration separable Gaussian blur */
            var passes = isMobile ? 1 : 2;
            for (var p = 0; p < passes; p++) {
              var spread = p === 0 ? 1.0 : 2.15;
              quadMesh.material = blurMat;
              blurMat.uniforms.tInput.value = brightRT.texture;
              blurMat.uniforms.uDir.value.set(spread / bw, 0);
              renderer.setRenderTarget(blurRT1);
              renderer.render(quadScene, orthoCam);

              blurMat.uniforms.tInput.value = blurRT1.texture;
              blurMat.uniforms.uDir.value.set(0, spread / bh);
              renderer.setRenderTarget(brightRT);
              renderer.render(quadScene, orthoCam);
            }

            /* 4. Final composite to screen */
            quadMesh.material = compMat;
            renderer.setRenderTarget(null);
            renderer.render(quadScene, orthoCam);
          } catch (err) {
            try { renderer.setRenderTarget(prevTarget); } catch (_) {}
            throw err;
          } finally {
            if (blurMat && blurMat.uniforms && blurMat.uniforms.tInput) blurMat.uniforms.tInput.value = null;
            renderer.toneMapping = prevTone;
          }
        },
        resize: function (w, h) {
          if (disposed || !sceneRT || !brightRT || !blurRT1) return;
          var nw = clampRTSize(w, maxTexSize, curW);
          var nh = clampRTSize(h, maxTexSize, curH);
          if (nw === curW && nh === curH) return;
          curW = nw;
          curH = nh;
          var nbw = Math.min(maxTexSize, Math.max(64, Math.floor(curW * 0.45)));
          var nbh = Math.min(maxTexSize, Math.max(64, Math.floor(curH * 0.45)));
          sceneRT.setSize(curW, curH);
          if (nbw !== bw || nbh !== bh) {
            bw = nbw;
            bh = nbh;
            brightRT.setSize(bw, bh);
            blurRT1.setSize(bw, bh);
            if (blurMat && blurMat.uniforms && blurMat.uniforms.uDir) {
              blurMat.uniforms.uDir.value.set(1 / bw, 0);
            }
          }
        },
        dispose: function () {
          if (disposed) return;
          disposed = true;
          cleanupResources();
        }
      };
    } catch (e) {
      disposed = true;
      cleanupResources();
      return null;
    }
  }

  window.GardenShaders = {
    getTerrainY: getTerrainY,
    getWalkableY: getWalkableY,
    createSharedUniforms: createSharedUniforms,
    createSkyDomeMaterial: createSkyDomeMaterial,
    createTerrainMaterial: createTerrainMaterial,
    patchBotanicalMaterial: patchBotanicalMaterial,
    patchWetSurfaceMaterial: patchWetSurfaceMaterial,
    createWaterMaterial: createWaterMaterial,
    createPostProcessor: createPostProcessor
  };
})();

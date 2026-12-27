/* ==========================================================================
   A GARDEN MADE OF YOU — Procedural Botanical & Architectural World Builders
   File: gardenAssets.js (Zero external .glb · Three.js r128)
   Handcrafts sculpted terrain, beveled flagstones, cobblestone flower beds,
   6 botanical flower species, curved grass clumps, 3 recursive tree types
   (Sakura, Weeping Willow, Emerald Oak), luxury gazebo, floral lattice arch,
   scrolled benches, Victorian lanterns, swimming koi, dragonflies, & FX.
   ========================================================================== */
(function () {
  "use strict";

  var THREE = window.THREE;

  /* ------------------------------------------------------------------------
     Utility Helpers & r128-safe BufferGeometry Merger
     ------------------------------------------------------------------------ */
  function mergeGeos(list, disposeSources) {
    THREE = window.THREE;
    var prepared = [];
    var toDispose = disposeSources ? [] : null;
    var totalVerts = 0;
    for (var i = 0; i < list.length; i++) {
      var raw = list[i];
      if (!raw) continue;
      var g = raw.index ? raw.toNonIndexed() : raw.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) {
        var uvArr = new Float32Array(g.attributes.position.count * 2);
        g.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
      }
      totalVerts += g.attributes.position.count;
      prepared.push(g);
      if (toDispose && toDispose.indexOf(raw) === -1) {
        toDispose.push(raw);
      }
    }
    var pos = new Float32Array(totalVerts * 3);
    var nrm = new Float32Array(totalVerts * 3);
    var uvs = new Float32Array(totalVerts * 2);
    var pOff = 0, uOff = 0;
    for (var j = 0; j < prepared.length; j++) {
      var pg = prepared[j];
      pos.set(pg.attributes.position.array, pOff);
      nrm.set(pg.attributes.normal.array, pOff);
      uvs.set(pg.attributes.uv.array, uOff);
      pOff += pg.attributes.position.array.length;
      uOff += pg.attributes.uv.array.length;
      if (typeof pg.dispose === "function") pg.dispose();
    }
    if (toDispose) {
      for (var d = 0; d < toDispose.length; d++) {
        if (typeof toDispose[d].dispose === "function") toDispose[d].dispose();
      }
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
    out.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    return out;
  }

  /* Create a single curved, tapered, cupped petal geometry rooted at (0,0,0) */
  function makeCuppedPetalGeo(length, width, cup, arch, curlTip, segL, segW) {
    var g = new THREE.PlaneGeometry(width, length, segW || 3, segL || 5);
    g.translate(0, length * 0.5, 0);
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var t = Math.max(0, y / Math.max(0.0001, length));
      var nx = x / Math.max(0.0001, width * 0.5);
      var profile = Math.sin(Math.pow(t, 0.72) * Math.PI);
      if (t > 0.85) profile = Math.max(0.12, profile);
      var px = x * profile;
      var zCup = (nx * nx) * cup * profile;
      var zArch = Math.sin(t * Math.PI * 0.85) * arch;
      var zCurl = Math.pow(Math.max(0, t - 0.55) / 0.45, 2) * curlTip;
      pos.setXYZ(i, px, y * (1 - Math.abs(curlTip) * 0.25 * t * t), zCup + zArch - zCurl);
    }
    g.computeVertexNormals();
    return g;
  }

  /* Make a rock/boulder deformed by organic multi-frequency waves */
  function makeOrganicBoulderGeo(radius, detail, seed) {
    var g = new THREE.IcosahedronGeometry(radius, detail || 2);
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      var n = 1.0
        + Math.sin(vx * 2.1 + seed) * Math.cos(vz * 1.9 - seed * 0.7) * 0.16
        + Math.sin(vy * 3.2 + vx * 2.5 + seed * 1.3) * 0.08
        + Math.cos(vz * 4.1 - vy * 2.8 + seed * 0.5) * 0.04;
      pos.setXYZ(i, vx * n, vy * n * 0.62, vz * n);
    }
    g.computeVertexNormals();
    return g;
  }

  function getContactAOCache(ctx) {
    if (!ctx._aoCache) {
      ctx._aoCache = { geo: null, mats: Object.create(null) };
    }
    return ctx._aoCache;
  }

  function addContactAO(scene, x, z, y, rx, rz, opacity, tex, track, cache, rotY) {
    var op = opacity || 0.52;
    var g, m;
    if (cache) {
      if (!cache.geo) {
        cache.geo = track(new THREE.PlaneGeometry(1, 1));
        cache.geo.rotateX(-Math.PI / 2);
      }
      var matKey = op.toFixed(3);
      if (!cache.mats[matKey]) {
        cache.mats[matKey] = track(new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: op,
          depthWrite: false
        }));
      }
      g = cache.geo;
      m = cache.mats[matKey];
    } else {
      g = track(new THREE.PlaneGeometry(1, 1));
      g.rotateX(-Math.PI / 2);
      m = track(new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: op,
        depthWrite: false
      }));
    }
    var mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y + 0.018, z);
    mesh.scale.set(rx * 2, 1, rz * 2);
    if (rotY) mesh.rotation.y = rotY;
    mesh.renderOrder = 1;
    scene.add(mesh);
    return mesh;
  }

  /* Build organic curved stem TubeGeometry */
  function makeCurvedStemGeo(h, rBot, rTop, bendX, bendZ) {
    var curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(bendX * 0.45, h * 0.48, bendZ * 0.45),
      new THREE.Vector3(bendX, h, bendZ)
    ]);
    var g = new THREE.TubeGeometry(curve, 5, rBot, 5, false);
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var py = pos.getY(i);
      var t = Math.max(0, Math.min(1, py / Math.max(0.01, h)));
      var pMid = curve.getPoint(t);
      var taper = 1 + (rTop / rBot - 1) * t;
      pos.setX(i, pMid.x + (pos.getX(i) - pMid.x) * taper);
      pos.setZ(i, pMid.z + (pos.getZ(i) - pMid.z) * taper);
    }
    g.computeVertexNormals();
    return g;
  }

  /* ------------------------------------------------------------------------
     1. Sculpted Terrain, Curved Flagstone Paths & Cobblestone Flower Beds
     ------------------------------------------------------------------------ */
  /* Single-source-of-truth flower bed mound height (shared by soil & blooms) */
  var BED_SOIL_PAD = 0.35;
  var BED_SOIL_BASE_Y = 0.03;
  var BED_MOUND_AMP = 0.16;

  function getFlowerBedMoundY(x, z, bed) {
    var w = bed.xMax - bed.xMin;
    var d = bed.zMax - bed.zMin;
    var cx = (bed.xMin + bed.xMax) * 0.5;
    var cz = (bed.zMin + bed.zMax) * 0.5;
    var ux = (x - cx) / ((w + BED_SOIL_PAD) * 0.5);
    var uz = (z - cz) / ((d + BED_SOIL_PAD) * 0.5);
    var mound = Math.max(0, 1 - Math.max(ux * ux, uz * uz));
    return BED_SOIL_BASE_Y + Math.sqrt(mound) * BED_MOUND_AMP;
  }

  function buildTerrainAndPaths(ctx) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var LAYOUT = ctx.LAYOUT, track = ctx.track, isMobile = ctx.isMobile;
    var getY = function (x, z) { return S.getTerrainY(x, z, LAYOUT); };
    var rng = T.createRng(18421);

    /* Continuous radial-density terrain mesh (tighter resolution near pond/beds) */
    var seg = isMobile ? 76 : 112;
    var terrainGeo = track(new THREE.PlaneGeometry(148, 148, seg, seg));
    terrainGeo.rotateX(-Math.PI / 2);
    var pos = terrainGeo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i), vz = pos.getZ(i);
      pos.setY(i, getY(vx, vz));
    }
    terrainGeo.computeVertexNormals();
    var terrainMat = track(S.createTerrainMaterial(T.grassPBR, shared));
    var terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    /* Crushed-gravel bed strips along all main paths */
    var gravelMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xbcb0a2,
      map: T.gravelPBR.map,
      normalMap: T.gravelPBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: T.gravelPBR.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1
    }), shared, 0.72));

    var strip1 = new THREE.Mesh(track(new THREE.PlaneGeometry(3.6, 26.5)), gravelMat);
    strip1.rotation.x = -Math.PI / 2; strip1.position.set(0, 0.012, 23.0); strip1.receiveShadow = true;
    scene.add(strip1);

    var strip2 = new THREE.Mesh(track(new THREE.PlaneGeometry(3.6, 12.2)), gravelMat);
    strip2.rotation.x = -Math.PI / 2; strip2.position.set(0, 0.012, -16.0); strip2.receiveShadow = true;
    scene.add(strip2);

    var ringGravel = new THREE.Mesh(track(new THREE.RingGeometry(9.65, 13.7, 64)), gravelMat);
    ringGravel.rotation.x = -Math.PI / 2; ringGravel.position.y = 0.012; ringGravel.receiveShadow = true;
    scene.add(ringGravel);

    var westCross = new THREE.Mesh(track(new THREE.PlaneGeometry(16.2, 2.55)), gravelMat);
    westCross.rotation.x = -Math.PI / 2; westCross.position.set(-21.2, 0.012, 1.0); westCross.receiveShadow = true;
    scene.add(westCross);
    var eastCross = new THREE.Mesh(track(new THREE.PlaneGeometry(16.2, 2.55)), gravelMat);
    eastCross.rotation.x = -Math.PI / 2; eastCross.position.set(21.2, 0.012, 1.0); eastCross.receiveShadow = true;
    scene.add(eastCross);

    /* Gently beveled irregular flagstone pavers (InstancedMesh) */
    var stoneShape = new THREE.Shape();
    stoneShape.moveTo(-0.52, -0.34);
    stoneShape.quadraticCurveTo(-0.58, 0.05, -0.44, 0.36);
    stoneShape.quadraticCurveTo(-0.04, 0.44, 0.46, 0.32);
    stoneShape.quadraticCurveTo(0.58, -0.02, 0.42, -0.36);
    stoneShape.quadraticCurveTo(0.02, -0.42, -0.52, -0.34);
    var stoneGeo = track(new THREE.ExtrudeGeometry(stoneShape, {
      depth: 0.045, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.032, bevelSegments: 2
    }));
    stoneGeo.rotateX(Math.PI / 2);

    var stoneMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.flagstonePBR.map,
      normalMap: T.flagstonePBR.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: T.flagstonePBR.roughnessMap,
      roughness: 0.80,
      metalness: 0.04,
      envMapIntensity: 0.85
    }), shared, 0.88));

    var stoneCoords = [];
    /* Central entrance & north gazebo approach */
    for (var z = 36.2; z >= 10.6; z -= 1.24) {
      stoneCoords.push({ x: (rng() - 0.5) * 0.52 + Math.sin(z * 0.25) * 0.16, z: z, sx: 1.08 + rng() * 0.28, sz: 0.92 + rng() * 0.25 });
      if (rng() > 0.38) stoneCoords.push({ x: (rng() > 0.5 ? 0.92 : -0.92) + (rng() - 0.5) * 0.2, z: z + (rng() - 0.5) * 0.42, sx: 0.62 + rng() * 0.24, sz: 0.58 + rng() * 0.22 });
    }
    for (var zn = -10.4; zn >= -19.0; zn -= 1.26) {
      stoneCoords.push({ x: (rng() - 0.5) * 0.45, z: zn, sx: 1.05 + rng() * 0.26, sz: 0.9 + rng() * 0.22 });
      if (rng() > 0.42) stoneCoords.push({ x: (rng() > 0.5 ? 0.95 : -0.95), z: zn + (rng() - 0.5) * 0.4, sx: 0.6 + rng() * 0.2, sz: 0.56 + rng() * 0.2 });
    }
    /* Circular pond promenade pavers */
    for (var ai = 0; ai < 48; ai++) {
      var ang = (ai / 48) * Math.PI * 2;
      var rad = 11.45 + (rng() - 0.5) * 1.15;
      stoneCoords.push({ x: Math.cos(ang) * rad, z: Math.sin(ang) * rad, sx: 0.98 + rng() * 0.32, sz: 0.85 + rng() * 0.28, rotY: -ang });
      if (ai % 2 === 0) {
        var r2 = 12.65 + (rng() - 0.5) * 0.55;
        stoneCoords.push({ x: Math.cos(ang + 0.06) * r2, z: Math.sin(ang + 0.06) * r2, sx: 0.64 + rng() * 0.22, sz: 0.56 + rng() * 0.18, rotY: -ang });
      }
    }
    /* West & East cross lane stepping stones */
    for (var sx = -27.5; sx <= -13.6; sx += 1.48) {
      stoneCoords.push({ x: sx, z: 1.0 + (rng() - 0.5) * 0.5, sx: 0.88 + rng() * 0.26, sz: 0.78 + rng() * 0.22 });
    }
    for (var ex = 13.6; ex <= 27.5; ex += 1.48) {
      stoneCoords.push({ x: ex, z: 1.0 + (rng() - 0.5) * 0.5, sx: 0.88 + rng() * 0.26, sz: 0.78 + rng() * 0.22 });
    }

    var stoneInst = track(new THREE.InstancedMesh(stoneGeo, stoneMat, stoneCoords.length));
    stoneInst.receiveShadow = true;
    var dummy = new THREE.Object3D();
    var cTmp = new THREE.Color();
    for (var si = 0; si < stoneCoords.length; si++) {
      var sc = stoneCoords[si];
      dummy.position.set(sc.x, getY(sc.x, sc.z) + 0.062, sc.z);
      dummy.rotation.set((rng() - 0.5) * 0.02, sc.rotY !== undefined ? sc.rotY : rng() * Math.PI * 2, (rng() - 0.5) * 0.02);
      dummy.scale.set(sc.sx, 1, sc.sz);
      dummy.updateMatrix();
      stoneInst.setMatrixAt(si, dummy.matrix);
      var shade = 0.80 + rng() * 0.28;
      cTmp.setRGB(shade * 1.02, shade * 0.99, shade * 0.94);
      stoneInst.setColorAt(si, cTmp);
    }
    stoneInst.instanceMatrix.needsUpdate = true;
    if (stoneInst.instanceColor) stoneInst.instanceColor.needsUpdate = true;
    scene.add(stoneInst);

    /* Organic Mounded Mulch Flower Beds + Cobblestone Edging Curbs */
    var soilMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0x719a58,
      map: T.grassPBR.map,
      normalMap: T.grassPBR.normalMap,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: T.grassPBR.roughnessMap,
      roughness: 0.96,
      metalness: 0.02
    }), shared, 0.82));

    var curbGeo = track(makeOrganicBoulderGeo(0.24, 1, 3.7));
    var curbMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.stoneWallPBR.map,
      normalMap: T.stoneWallPBR.normalMap,
      roughness: 0.84,
      metalness: 0.04
    }), shared, 0.82));

    var curbList = [];
    LAYOUT.lanes.forEach(function (lane) {
      var beds = lane.subBeds || [lane];
      beds.forEach(function (bed) {
        var w = bed.xMax - bed.xMin;
        var d = bed.zMax - bed.zMin;
        var cx = (bed.xMin + bed.xMax) * 0.5;
        var cz = (bed.zMin + bed.zMax) * 0.5;

        /* Mounded soil bed plane */
        var soilG = track(new THREE.PlaneGeometry(w + BED_SOIL_PAD, d + BED_SOIL_PAD, 16, 12));
        soilG.rotateX(-Math.PI / 2);
        var sp = soilG.attributes.position;
        for (var k = 0; k < sp.count; k++) {
          sp.setY(k, getFlowerBedMoundY(cx + sp.getX(k), cz + sp.getZ(k), bed));
        }
        soilG.computeVertexNormals();
        var soilMesh = new THREE.Mesh(soilG, soilMat);
        soilMesh.position.set(cx, 0.0, cz);
        soilMesh.receiveShadow = true;
        scene.add(soilMesh);

        /* Rounded organic cobblestone perimeter ring */
        var perimCount = Math.floor((w + d) * 2 / 0.42);
        for (var ci = 0; ci < perimCount; ci++) {
          var t = (ci / perimCount) * 2 * (w + d);
          var bx, bz;
          if (t < w) { bx = bed.xMin + t; bz = bed.zMin - 0.16; }
          else if (t < w + d) { bx = bed.xMax + 0.16; bz = bed.zMin + (t - w); }
          else if (t < 2 * w + d) { bx = bed.xMax - (t - w - d); bz = bed.zMax + 0.16; }
          else { bx = bed.xMin - 0.16; bz = bed.zMax - (t - 2 * w - d); }
          curbList.push({ x: bx + (rng() - 0.5) * 0.08, z: bz + (rng() - 0.5) * 0.08, sx: 0.85 + rng() * 0.55, sy: 0.55 + rng() * 0.35, sz: 0.78 + rng() * 0.45 });
        }
      });
    });

    var curbInst = track(new THREE.InstancedMesh(curbGeo, curbMat, curbList.length));
    curbInst.castShadow = !isMobile;
    curbInst.receiveShadow = true;
    for (var qi = 0; qi < curbList.length; qi++) {
      var cb = curbList[qi];
      dummy.position.set(cb.x, getY(cb.x, cb.z) + 0.06, cb.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(cb.sx, cb.sy, cb.sz);
      dummy.updateMatrix();
      curbInst.setMatrixAt(qi, dummy.matrix);
      var sh = 0.68 + rng() * 0.34;
      cTmp.setRGB(sh * 1.02, sh, sh * 0.94);
      curbInst.setColorAt(qi, cTmp);
    }
    curbInst.instanceMatrix.needsUpdate = true;
    if (curbInst.instanceColor) curbInst.instanceColor.needsUpdate = true;
    scene.add(curbInst);

    return { terrainMesh: terrainMesh };
  }

  /* ------------------------------------------------------------------------
     2. Photoreal Lotus Pond (Planar Water + Lotuses + Swimming Koi + Reeds + Mist)
     ------------------------------------------------------------------------ */
  function buildPond(ctx, mirrorTex, useMirror) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var LAYOUT = ctx.LAYOUT, track = ctx.track, isMobile = ctx.isMobile, moodCur = ctx.moodCur;
    var p = LAYOUT.pond;
    var rng = T.createRng(22917);

    /* Water surface plane */
    var waterGeo = track(new THREE.CircleGeometry(p.waterRadius, isMobile ? 48 : 64));
    waterGeo.rotateX(-Math.PI / 2);
    var waterRes = S.createWaterMaterial(moodCur, shared, mirrorTex, useMirror);
    track(waterRes.material);
    var waterMesh = new THREE.Mesh(waterGeo, waterRes.material);
    waterMesh.position.set(p.x, 0.055, p.z);
    waterMesh.receiveShadow = false;
    scene.add(waterMesh);

    /* Mossy shoreline boulders clustering organically around rim */
    var rockMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.stoneWallPBR.map,
      normalMap: T.stoneWallPBR.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.86,
      metalness: 0.03
    }), shared, 0.92));

    var rockGeo = track(makeOrganicBoulderGeo(0.55, 2, 1.9));
    var rimRocks = isMobile ? 36 : 56;
    var rockInst = track(new THREE.InstancedMesh(rockGeo, rockMat, rimRocks));
    rockInst.castShadow = !isMobile;
    rockInst.receiveShadow = true;
    var dummy = new THREE.Object3D(), cTmp = new THREE.Color();
    for (var ri = 0; ri < rimRocks; ri++) {
      var a = (ri / rimRocks) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      /* Keep front north & south gentle viewing gaps clear */
      var rad = p.waterRadius + 0.15 + rng() * 0.85;
      var rx = p.x + Math.cos(a) * rad, rz = p.z + Math.sin(a) * rad;
      var sc = 0.55 + rng() * 1.15;
      dummy.position.set(rx, -0.02 + rng() * 0.08, rz);
      dummy.rotation.set(rng() * 0.35, rng() * Math.PI * 2, rng() * 0.35);
      dummy.scale.set(sc * (0.85 + rng() * 0.55), sc * (0.55 + rng() * 0.45), sc * (0.8 + rng() * 0.5));
      dummy.updateMatrix();
      rockInst.setMatrixAt(ri, dummy.matrix);
      var mossy = rng() > 0.55;
      cTmp.setRGB(mossy ? 0.38 : 0.50 + rng() * 0.22, mossy ? 0.48 : 0.48 + rng() * 0.20, mossy ? 0.36 : 0.45 + rng() * 0.18);
      rockInst.setColorAt(ri, cTmp);
    }
    rockInst.instanceMatrix.needsUpdate = true;
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
    scene.add(rockInst);

    /* Veined cupped lily pads with classic V-notch */
    var padGeo = track(new THREE.CircleGeometry(0.46, 18, 0.22, Math.PI * 2 - 0.44));
    padGeo.rotateX(-Math.PI / 2);
    var pPos = padGeo.attributes.position;
    for (var pi = 0; pi < pPos.count; pi++) {
      var pr = Math.hypot(pPos.getX(pi), pPos.getZ(pi)) / 0.46;
      pPos.setY(pi, Math.pow(pr, 3) * 0.045);
    }
    padGeo.computeVertexNormals();
    var padMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.lilyPadTex,
      roughness: 0.36,
      metalness: 0.05,
      side: THREE.DoubleSide
    }), shared, { swayAmp: 0.025, swayFreq: 1.1, sss: 0.35, heightNorm: 0.2 }));

    var padCount = isMobile ? 26 : 38;
    var padInst = track(new THREE.InstancedMesh(padGeo, padMat, padCount));
    padInst.receiveShadow = true;
    var lotusCenters = [];
    for (var li = 0; li < padCount; li++) {
      var la = rng() * Math.PI * 2;
      var lr = 1.6 + Math.pow(rng(), 0.72) * (p.waterRadius - 2.35);
      var lx = p.x + Math.cos(la) * lr, lz = p.z + Math.sin(la) * lr;
      var ls = 0.65 + rng() * 0.92;
      dummy.position.set(lx, 0.072, lz);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(ls, 1, ls);
      dummy.updateMatrix();
      padInst.setMatrixAt(li, dummy.matrix);
      var gShift = 0.78 + rng() * 0.32;
      cTmp.setRGB(gShift * 0.9, gShift * 1.05, gShift * 0.88);
      padInst.setColorAt(li, cTmp);
      if (li < 22 && rng() > 0.22) lotusCenters.push({ x: lx + (rng() - 0.5) * 0.3, z: lz + (rng() - 0.5) * 0.3, sc: 0.82 + rng() * 0.45 });
    }
    padInst.instanceMatrix.needsUpdate = true;
    if (padInst.instanceColor) padInst.instanceColor.needsUpdate = true;
    scene.add(padInst);

    /* Sculpted Multi-Petal Pink & Ivory Lotus Blooms */
    var petalParts = [];
    for (var ring = 0; ring < 3; ring++) {
      var nPet = ring === 0 ? 7 : ring === 1 ? 8 : 6;
      var tilt = ring === 0 ? 1.18 : ring === 1 ? 0.76 : 0.36;
      var len = ring === 0 ? 0.24 : ring === 1 ? 0.21 : 0.16;
      var wid = ring === 0 ? 0.11 : ring === 1 ? 0.10 : 0.08;
      for (var k = 0; k < nPet; k++) {
        var pg = makeCuppedPetalGeo(len, wid, 0.032, 0.035, 0.025, 4, 2);
        pg.rotateX(tilt);
        pg.rotateY((k / nPet) * Math.PI * 2 + ring * 0.42);
        petalParts.push(pg);
      }
    }
    var lotusGeo = track(mergeGeos(petalParts, true));
    var lotusMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.02,
      side: THREE.DoubleSide
    }), shared, { swayAmp: 0.03, swayFreq: 1.25, sss: 0.68, glowBoost: 0.28, heightNorm: 0.35 }));
    var coreGeo = track(new THREE.SphereGeometry(0.055, 8, 6));
    var coreMat = track(new THREE.MeshBasicMaterial({ color: 0xffc852 }));

    var lotusInst = track(new THREE.InstancedMesh(lotusGeo, lotusMat, lotusCenters.length));
    var coreInst = track(new THREE.InstancedMesh(coreGeo, coreMat, lotusCenters.length));
    for (var j = 0; j < lotusCenters.length; j++) {
      var lc = lotusCenters[j];
      dummy.position.set(lc.x, 0.092, lc.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.setScalar(lc.sc);
      dummy.updateMatrix();
      lotusInst.setMatrixAt(j, dummy.matrix);
      coreInst.setMatrixAt(j, dummy.matrix);
      if (rng() > 0.35) cTmp.setHex(rng() > 0.5 ? 0xfcb8d2 : 0xf48eb6);
      else cTmp.setHex(0xfff4f0);
      lotusInst.setColorAt(j, cTmp);
    }
    lotusInst.instanceMatrix.needsUpdate = true;
    if (lotusInst.instanceColor) lotusInst.instanceColor.needsUpdate = true;
    coreInst.instanceMatrix.needsUpdate = true;
    scene.add(lotusInst, coreInst);

    /* Shoreline Reeds & Cattails */
    var stalkParts = [];
    for (var rs = 0; rs < 4; rs++) {
      var h = 1.1 + rs * 0.22;
      var sg = makeCurvedStemGeo(h, 0.024, 0.01, (rs - 1.5) * 0.14, (rs % 2 === 0 ? 1 : -1) * 0.08);
      stalkParts.push(sg);
    }
    var reedGeo = track(mergeGeos(stalkParts, true));
    var reedMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.72, metalness: 0.02
    }), shared, { swayAmp: 0.14, swayFreq: 1.65, sss: 0.45, heightNorm: 1.5 }));
    var catHeadGeo = track(new THREE.CylinderGeometry(0.036, 0.034, 0.22, 6));
    catHeadGeo.translate(0, 1.32, 0);
    var catHeadMat = track(new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.96 }));

    var reedClusters = isMobile ? 22 : 34;
    var reedInst = track(new THREE.InstancedMesh(reedGeo, reedMat, reedClusters));
    var catInst = track(new THREE.InstancedMesh(catHeadGeo, catHeadMat, reedClusters));
    for (var rd = 0; rd < reedClusters; rd++) {
      var rAng = rng() * Math.PI * 2;
      /* Avoid blocking straight front vista at z=+8.85 (angle ~ PI/2) */
      if (Math.abs(Math.sin(rAng) - 1.0) < 0.08) rAng += 0.45;
      var rRad = p.waterRadius - 0.15 + rng() * 0.65;
      var rx2 = p.x + Math.cos(rAng) * rRad, rz2 = p.z + Math.sin(rAng) * rRad;
      dummy.position.set(rx2, -0.06, rz2);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.75 + rng() * 0.55);
      dummy.updateMatrix();
      reedInst.setMatrixAt(rd, dummy.matrix);
      catInst.setMatrixAt(rd, dummy.matrix);
      cTmp.setHex(rng() > 0.45 ? 0x466d3c : 0x5c7c42);
      reedInst.setColorAt(rd, cTmp);
    }
    reedInst.instanceMatrix.needsUpdate = true;
    if (reedInst.instanceColor) reedInst.instanceColor.needsUpdate = true;
    catInst.instanceMatrix.needsUpdate = true;
    scene.add(reedInst, catInst);

    /* Animated Sinuous Swimming Koi Fish under pond surface */
    var koiList = [];
    var koiBodyGeo = track(new THREE.SphereGeometry(0.11, 10, 8));
    koiBodyGeo.scale(0.65, 0.55, 2.3);
    var koiTailGeo = track(new THREE.ConeGeometry(0.10, 0.24, 4));
    koiTailGeo.rotateX(Math.PI / 2);
    koiTailGeo.scale(0.22, 1.0, 1.0);
    koiTailGeo.translate(0, 0, -0.28);
    var koiColors = [0xff6b2e, 0xfff5e8, 0xf24a24, 0xffaa38, 0xff5232, 0xfcf2dc, 0xff7c38];
    var koiMats = Object.create(null);
    for (var fi = 0; fi < (isMobile ? 5 : 8); fi++) {
      var fg = new THREE.Group();
      var kCol = koiColors[fi % koiColors.length];
      var fm = koiMats[kCol];
      if (!fm) {
        fm = track(new THREE.MeshStandardMaterial({ color: kCol, roughness: 0.25, emissive: kCol, emissiveIntensity: 0.18 }));
        koiMats[kCol] = fm;
      }
      var body = new THREE.Mesh(koiBodyGeo, fm);
      var tail = new THREE.Mesh(koiTailGeo, fm);
      fg.add(body, tail);
      scene.add(fg);
      koiList.push({
        group: fg,
        tail: tail,
        radius: 2.2 + rng() * 4.4,
        angle: rng() * Math.PI * 2,
        speed: (0.18 + rng() * 0.14) * (rng() > 0.5 ? 1 : -1),
        wobble: rng() * Math.PI * 2,
        y: -0.055 - rng() * 0.08
      });
    }

    /* Drifting Soft Pond Mist Planes */
    var mistList = [];
    var mistMat = track(new THREE.MeshBasicMaterial({
      map: T.mistTex,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      color: 0xdce6ff
    }));
    var mistGeo = track(new THREE.PlaneGeometry(8.5, 8.5));
    mistGeo.rotateX(-Math.PI / 2);
    for (var mi = 0; mi < (isMobile ? 3 : 5); mi++) {
      var mm = new THREE.Mesh(mistGeo, mistMat);
      var ma = (mi / 5) * Math.PI * 2;
      mm.position.set(p.x + Math.cos(ma) * 3.0, 0.16 + mi * 0.04, p.z + Math.sin(ma) * 3.0);
      mm.renderOrder = 2;
      scene.add(mm);
      mistList.push({ mesh: mm, ang: ma, spd: 0.045 + rng() * 0.03, baseY: 0.16 + mi * 0.035 });
    }

    return {
      waterMesh: waterMesh,
      waterUniforms: waterRes.uniforms,
      koiList: koiList,
      mistList: mistList,
      mistMat: mistMat
    };
  }

  /* ------------------------------------------------------------------------
     3. Luxury Double-Tier Octagonal Gazebo (Exact LAYOUT.gazebo Dimensions!)
     ------------------------------------------------------------------------ */
  function buildGazebo(ctx, fairyMat) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var g = ctx.LAYOUT.gazebo, track = ctx.track, isMobile = ctx.isMobile;
    var aoCache = getContactAOCache(ctx);
    var grp = new THREE.Group();
    grp.position.set(g.x, 0, g.z);
    scene.add(grp);

    var stoneMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.stoneWallPBR.map,
      normalMap: T.stoneWallPBR.normalMap,
      roughnessMap: T.stoneWallPBR.roughnessMap,
      roughness: 0.78, metalness: 0.04
    }), shared, 0.78));
    var ivoryMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xf4ede2, roughness: 0.56, metalness: 0.05
    }), shared, 0.55));
    var ironMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.ironPBR.map,
      normalMap: T.ironPBR.normalMap,
      roughnessMap: T.ironPBR.roughnessMap,
      roughness: 0.42, metalness: 0.78
    }), shared, 0.85));
    var roofMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.shinglePBR.map,
      normalMap: T.shinglePBR.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: T.shinglePBR.roughnessMap,
      roughness: 0.68, metalness: 0.14
    }), shared, 0.90));
    var brassMat = track(new THREE.MeshStandardMaterial({
      color: 0xd4a95a, roughness: 0.28, metalness: 0.92, envMapIntensity: 1.4
    }));

    /* Octagonal beveled stone plinth */
    var plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(g.radius, g.radius + 0.34, g.floorY, 8)), stoneMat);
    plinth.position.y = g.floorY * 0.5;
    plinth.rotation.y = Math.PI / 8;
    plinth.receiveShadow = true; plinth.castShadow = true;
    grp.add(plinth);
    addContactAO(scene, g.x, g.z, 0, g.radius + 1.25, g.radius + 1.25, 0.52, T.contactAOTex, track, aoCache);

    /* Dressed marble floor inlay disc */
    var floorTrim = new THREE.Mesh(track(new THREE.CylinderGeometry(g.radius - 0.18, g.radius - 0.18, 0.04, 8)), ivoryMat);
    floorTrim.position.y = g.floorY - 0.01;
    floorTrim.rotation.y = Math.PI / 8;
    floorTrim.receiveShadow = true;
    grp.add(floorTrim);

    /* Stepped entrance stair ramp + cheek walls matching collision stepsZStart..End */
    var stepGeo = track(new THREE.BoxGeometry(g.stepsHalfW * 2, g.floorY / 3 + 0.01, 0.96));
    for (var s = 0; s < 3; s++) {
      var stY = (s + 0.5) * (g.floorY / 3);
      var stZ = (g.stepsZStart - g.z) - s * 0.85;
      var stepMesh = new THREE.Mesh(stepGeo, stoneMat);
      stepMesh.position.set(0, stY, stZ);
      stepMesh.receiveShadow = true; stepMesh.castShadow = true;
      grp.add(stepMesh);
    }
    var cheekGeo = track(new THREE.BoxGeometry(0.32, g.floorY + 0.24, 2.75));
    [-1, 1].forEach(function (side) {
      var cheek = new THREE.Mesh(cheekGeo, stoneMat);
      cheek.position.set(side * (g.stepsHalfW + 0.16), (g.floorY + 0.24) * 0.5, (g.stepsZStart + g.stepsZEnd) * 0.5 - g.z);
      cheek.castShadow = true; cheek.receiveShadow = true;
      grp.add(cheek);
    });

    /* Fluted Lathe Column profile */
    var colPts = [
      new THREE.Vector2(0.0, 0), new THREE.Vector2(0.26, 0), new THREE.Vector2(0.26, 0.18),
      new THREE.Vector2(0.19, 0.28), new THREE.Vector2(0.16, 0.55), new THREE.Vector2(0.135, 3.15),
      new THREE.Vector2(0.18, 3.30), new THREE.Vector2(0.24, 3.45), new THREE.Vector2(0.24, 3.60),
      new THREE.Vector2(0.0, 3.60)
    ];
    var colGeo = track(new THREE.LatheGeometry(colPts, isMobile ? 10 : 16));

    var pillarPts = [];
    for (var i = 0; i < 8; i++) {
      var ang = (i + 0.5) * (Math.PI / 4);
      var px = Math.sin(ang) * g.pillarRadius;
      var pz = Math.cos(ang) * g.pillarRadius;
      pillarPts.push(new THREE.Vector3(px, g.floorY, pz));
      var col = new THREE.Mesh(colGeo, ivoryMat);
      col.position.set(px, g.floorY, pz);
      col.castShadow = true; col.receiveShadow = true;
      grp.add(col);
      addContactAO(scene, g.x + px, g.z + pz, g.floorY, 0.48, 0.48, 0.46, T.contactAOTex, track, aoCache);
    }

    /* Wrought-iron spindle balustrade between 7 closed sides (leave front open!) */
    var railLen = 2 * g.pillarRadius * Math.sin(Math.PI / 8);
    var railTopGeo = track(new THREE.BoxGeometry(0.10, 0.08, railLen));
    var railBotGeo = track(new THREE.BoxGeometry(0.10, 0.06, railLen));
    var spindleGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 0.82, 5));
    for (var b = 0; b < 7; b++) {
      var a = pillarPts[b], c = pillarPts[b + 1];
      var dx = c.x - a.x, dz = c.z - a.z;
      var midX = (a.x + c.x) * 0.5, midZ = (a.z + c.z) * 0.5;
      var rot = Math.atan2(dx, dz);
      var railTop = new THREE.Mesh(railTopGeo, ironMat);
      railTop.position.set(midX, g.floorY + 0.96, midZ); railTop.rotation.y = rot;
      var railBot = new THREE.Mesh(railBotGeo, ironMat);
      railBot.position.set(midX, g.floorY + 0.14, midZ); railBot.rotation.y = rot;
      grp.add(railTop, railBot);
      for (var sp = 1; sp <= 8; sp++) {
        var t = sp / 9;
        var spM = new THREE.Mesh(spindleGeo, ironMat);
        spM.position.set(a.x + dx * t, g.floorY + 0.55, a.z + dz * t);
        grp.add(spM);
      }
    }

    /* Catenary warm Edison fairy string lights draping across all 8 arches */
    var bulbGeo = track(new THREE.SphereGeometry(0.052, 8, 6));
    var bulbPos = [];
    for (var sIdx = 0; sIdx < 8; sIdx++) {
      var p1 = pillarPts[sIdx], p2 = pillarPts[(sIdx + 1) % 8];
      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(p1.x, g.floorY + 3.25, p1.z),
        new THREE.Vector3((p1.x + p2.x) * 0.5, g.floorY + 2.75, (p1.z + p2.z) * 0.5),
        new THREE.Vector3(p2.x, g.floorY + 3.25, p2.z)
      ]);
      var wire = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 12, 0.012, 4, false)), ironMat);
      grp.add(wire);
      for (var bl = 1; bl <= 6; bl++) {
        bulbPos.push(curve.getPoint(bl / 7));
      }
    }
    var bulbInst = track(new THREE.InstancedMesh(bulbGeo, fairyMat, bulbPos.length));
    var dummy = new THREE.Object3D();
    for (var bi = 0; bi < bulbPos.length; bi++) {
      dummy.position.copy(bulbPos[bi]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bulbInst.setMatrixAt(bi, dummy.matrix);
    }
    bulbInst.instanceMatrix.needsUpdate = true;
    grp.add(bulbInst);

    /* Wind-Billowing Sheer Ivory Corner Curtains tied back to pillars */
    var curtainMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xfff8f2, roughness: 0.90, metalness: 0.0,
      transparent: true, opacity: 0.62, side: THREE.DoubleSide
    }), shared, { swayAmp: 0.14, swayFreq: 1.35, sss: 0.52, droopMode: true, heightNorm: 2.8 }));
    var curtainGeo = track(new THREE.PlaneGeometry(0.86, 2.95, 6, 12));
    curtainGeo.translate(0, -1.475, 0);
    var cPos = curtainGeo.attributes.position;
    for (var v = 0; v < cPos.count; v++) {
      var ty = -cPos.getY(v) / 2.95;
      var pinch = 1.0 - 0.58 * Math.exp(-Math.pow((ty - 0.62) / 0.16, 2));
      cPos.setX(v, cPos.getX(v) * pinch);
      cPos.setZ(v, Math.sin(cPos.getX(v) * 9.0) * 0.06);
    }
    curtainGeo.computeVertexNormals();
    for (var ci = 0; ci < 8; ci++) {
      var pp = pillarPts[ci];
      var cm = new THREE.Mesh(curtainGeo, curtainMat);
      cm.position.set(pp.x * 0.96, g.floorY + 3.24, pp.z * 0.96);
      cm.rotation.y = Math.atan2(pp.x, pp.z) + Math.PI * 0.5;
      grp.add(cm);
    }

    /* Upper Cornice Ring + Double-Tier Scalloped Shingled Cupola Roof + Brass Finial */
    var cornice = new THREE.Mesh(track(new THREE.CylinderGeometry(g.radius + 0.52, g.radius + 0.28, 0.34, 8)), ivoryMat);
    cornice.position.y = g.floorY + 3.68; cornice.rotation.y = Math.PI / 8; cornice.castShadow = true;
    grp.add(cornice);

    var lowerRoof = new THREE.Mesh(track(new THREE.ConeGeometry(g.radius + 1.05, 2.15, 8)), roofMat);
    lowerRoof.position.y = g.floorY + 4.88; lowerRoof.rotation.y = Math.PI / 8; lowerRoof.castShadow = true; lowerRoof.receiveShadow = true;
    grp.add(lowerRoof);

    var lanternDrum = new THREE.Mesh(track(new THREE.CylinderGeometry(1.48, 1.48, 0.72, 8)), ivoryMat);
    lanternDrum.position.y = g.floorY + 6.0; lanternDrum.rotation.y = Math.PI / 8;
    grp.add(lanternDrum);

    var upperRoof = new THREE.Mesh(track(new THREE.ConeGeometry(1.95, 1.42, 8)), roofMat);
    upperRoof.position.y = g.floorY + 7.05; upperRoof.rotation.y = Math.PI / 8; upperRoof.castShadow = true;
    grp.add(upperRoof);

    var finialPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.16, 0.05), new THREE.Vector2(0.08, 0.25),
      new THREE.Vector2(0.14, 0.42), new THREE.Vector2(0.04, 0.78), new THREE.Vector2(0, 0.96)
    ];
    var finial = new THREE.Mesh(track(new THREE.LatheGeometry(finialPts, 10)), brassMat);
    finial.position.y = g.floorY + 7.72;
    grp.add(finial);

    /* Ornate Pedestal Round Table matching exact LAYOUT.gazebo.table */
    var tH = g.table.topY - g.floorY;
    var pedPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.42, 0), new THREE.Vector2(0.36, 0.09),
      new THREE.Vector2(0.12, 0.26), new THREE.Vector2(0.09, tH * 0.55), new THREE.Vector2(0.16, tH * 0.72),
      new THREE.Vector2(0.08, tH - 0.08), new THREE.Vector2(0.32, tH - 0.04)
    ];
    var ped = new THREE.Mesh(track(new THREE.LatheGeometry(pedPts, 14)), ironMat);
    ped.position.y = g.floorY; ped.castShadow = true;
    grp.add(ped);
    var tableTop = new THREE.Mesh(track(new THREE.CylinderGeometry(g.table.radius, g.table.radius * 0.96, 0.06, 24)), ivoryMat);
    tableTop.position.y = g.table.topY - 0.03; tableTop.receiveShadow = true; tableTop.castShadow = true;
    grp.add(tableTop);
    addContactAO(scene, g.table.x, g.table.z, g.floorY, 1.0, 1.0, 0.48, T.contactAOTex, track, aoCache);

    /* Centerpiece Glass Cloche Candle Hurricane Lantern on table */
    var candleBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 12)), brassMat);
    candleBase.position.y = g.table.topY + 0.02;
    var candleWax = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10)), track(new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.6 })));
    candleWax.position.y = g.table.topY + 0.12;
    var candleFlame = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 8, 6)), fairyMat);
    candleFlame.position.y = g.table.topY + 0.23;
    var glassShade = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 12, 1, true)), track(new THREE.MeshStandardMaterial({ color: 0xfff8eb, transparent: true, opacity: 0.26, roughness: 0.08, side: THREE.DoubleSide })));
    glassShade.position.y = g.table.topY + 0.18;
    grp.add(candleBase, candleWax, candleFlame, glassShade);

    return { group: grp, tableCandle: candleFlame };
  }

  /* ------------------------------------------------------------------------
     4. Climbing-Rose & Cascading Wisteria Lattice Entrance Arch
     ------------------------------------------------------------------------ */
  function buildArch(ctx, fairyMat) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var a = ctx.LAYOUT.arch, track = ctx.track, isMobile = ctx.isMobile;
    var aoCache = getContactAOCache(ctx);
    var rng = T.createRng(4522);
    var grp = new THREE.Group();
    grp.position.set(a.x, 0, a.z);
    scene.add(grp);

    var stoneMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.stoneWallPBR.map, normalMap: T.stoneWallPBR.normalMap, roughness: 0.78
    }), shared, 0.78));
    var woodMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xf4eee6, map: T.woodPBR.map, normalMap: T.woodPBR.normalMap, roughness: 0.62
    }), shared, 0.65));

    var plinthGeo = track(new THREE.BoxGeometry(0.76, 0.65, 0.76));
    var archPostGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 3.65, 10));
    var archBarGeo = track(new THREE.BoxGeometry(0.06, 0.06, 0.62));
    [-1, 1].forEach(function (side) {
      var px = side * a.postHalfSpan;
      var plinth = new THREE.Mesh(plinthGeo, stoneMat);
      plinth.position.set(px, 0.325, 0); plinth.castShadow = true; plinth.receiveShadow = true;
      var postF = new THREE.Mesh(archPostGeo, woodMat);
      postF.position.set(px, 2.38, 0.28); postF.castShadow = true;
      var postB = postF.clone(); postB.position.set(px, 2.38, -0.28);
      grp.add(plinth, postF, postB);
      addContactAO(scene, a.x + px, a.z, 0, 0.92, 0.92, 0.56, T.contactAOTex, track, aoCache);
      /* Lattice crossbars */
      for (var r = 0; r < 6; r++) {
        var bar = new THREE.Mesh(archBarGeo, woodMat);
        bar.position.set(px, 1.0 + r * 0.56, 0);
        grp.add(bar);
      }
    });

    /* Twin curved arched overhead beams */
    [-0.28, 0.28].forEach(function (zOff) {
      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-a.postHalfSpan, 4.18, zOff),
        new THREE.Vector3(-1.85, 5.25, zOff),
        new THREE.Vector3(0, 5.62, zOff),
        new THREE.Vector3(1.85, 5.25, zOff),
        new THREE.Vector3(a.postHalfSpan, 4.18, zOff)
      ]);
      var beam = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 24, 0.11, 8, false)), woodMat);
      beam.castShadow = true;
      grp.add(beam);
    });
    for (var ti = 0; ti <= 10; ti++) {
      var ang = Math.PI * (ti / 10);
      var tx = -Math.cos(ang) * a.postHalfSpan;
      var ty = 4.18 + Math.sin(ang) * 1.44;
      var slat = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.08, 0.88)), woodMat);
      slat.position.set(tx, ty, 0); slat.rotation.z = ang - Math.PI / 2;
      grp.add(slat);
    }

    /* Dense climbing foliage cards + pink roses + drooping wisteria racemes */
    var foliageMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.leafRose, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.68
    }), shared, { swayAmp: 0.07, swayFreq: 1.5, sss: 0.45, heightNorm: 5.5 }));
    var leafCardGeo = track(new THREE.PlaneGeometry(1.15, 1.15));
    var leafInst = track(new THREE.InstancedMesh(leafCardGeo, foliageMat, 48));
    var dummy = new THREE.Object3D();
    for (var li = 0; li < 48; li++) {
      var t2 = li / 47;
      var lx, ly;
      if (t2 < 0.25) { lx = -a.postHalfSpan + (rng() - 0.5) * 0.42; ly = 1.2 + (t2 / 0.25) * 3.0; }
      else if (t2 > 0.75) { lx = a.postHalfSpan + (rng() - 0.5) * 0.42; ly = 4.2 - ((t2 - 0.75) / 0.25) * 3.0; }
      else {
        var aa = Math.PI * ((t2 - 0.25) / 0.5);
        lx = -Math.cos(aa) * a.postHalfSpan; ly = 4.18 + Math.sin(aa) * 1.48;
      }
      dummy.position.set(lx + (rng() - 0.5) * 0.35, ly + (rng() - 0.5) * 0.25, (rng() - 0.5) * 0.72);
      dummy.rotation.set(rng() * 0.9, rng() * Math.PI * 2, rng() * 0.9);
      dummy.scale.setScalar(0.68 + rng() * 0.48);
      dummy.updateMatrix();
      leafInst.setMatrixAt(li, dummy.matrix);
    }
    leafInst.instanceMatrix.needsUpdate = true;
    grp.add(leafInst);

    /* Cascading wisteria blossom hangs under arch crest */
    var wistMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.wisteriaCard, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.58
    }), shared, { swayAmp: 0.12, swayFreq: 1.4, sss: 0.58, droopMode: true, heightNorm: 1.4 }));
    var wistGeo = track(new THREE.PlaneGeometry(0.75, 1.35));
    wistGeo.translate(0, -0.675, 0);
    for (var wi = 0; wi < 10; wi++) {
      var wa = Math.PI * (0.14 + (wi / 9) * 0.72);
      var wm = new THREE.Mesh(wistGeo, wistMat);
      wm.position.set(-Math.cos(wa) * (a.postHalfSpan - 0.15), 4.18 + Math.sin(wa) * 1.38, (rng() - 0.5) * 0.5);
      wm.rotation.y = rng() * Math.PI;
      wm.scale.setScalar(0.72 + rng() * 0.45);
      grp.add(wm);
    }

    /* Warm fairy lights woven across arch */
    var bGeo = track(new THREE.SphereGeometry(0.05, 8, 6));
    var fInst = track(new THREE.InstancedMesh(bGeo, fairyMat, 22));
    for (var fi = 0; fi < 22; fi++) {
      var fa = Math.PI * (fi / 21);
      dummy.position.set(-Math.cos(fa) * a.postHalfSpan, 4.15 + Math.sin(fa) * 1.45, Math.sin(fi * 1.8) * 0.35);
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      fInst.setMatrixAt(fi, dummy.matrix);
    }
    fInst.instanceMatrix.needsUpdate = true;
    grp.add(fInst);

    return { group: grp };
  }

  /* ------------------------------------------------------------------------
     5. Six Real Botanical Flower Species (Cupped Petals + Stems + Basal Leaves)
     ------------------------------------------------------------------------ */
  function buildSpeciesGeometry(id) {
    var parts = [];
    if (id === "tulip") {
      for (var w = 0; w < 2; w++) {
        for (var i = 0; i < 3; i++) {
          var p = makeCuppedPetalGeo(0.24, 0.135, 0.046, 0.045, -0.025, 4, 2);
          p.rotateX(w === 0 ? 0.36 : 0.22);
          p.rotateY((i * Math.PI * 2 / 3) + w * (Math.PI / 3));
          p.translate(0, 0.52, 0);
          parts.push(p);
        }
      }
    } else if (id === "rose") {
      /* 12-petal Fibonacci spiral rosette */
      var ga = 2.3999632;
      for (var r = 0; r < 12; r++) {
        var t = r / 11;
        var pR = makeCuppedPetalGeo(0.11 + t * 0.08, 0.095 + t * 0.055, 0.032, 0.028, 0.022 * t, 4, 2);
        pR.rotateX(0.24 + t * 0.88);
        pR.rotateY(r * ga);
        pR.translate(0, 0.50 - t * 0.02, 0);
        parts.push(pR);
      }
    } else if (id === "sunflower") {
      for (var s = 0; s < 16; s++) {
        var pS = makeCuppedPetalGeo(0.22, 0.068, 0.012, 0.018, 0.015, 3, 2);
        pS.rotateX(1.36 + (s % 2) * 0.14);
        pS.rotateY((s / 16) * Math.PI * 2);
        parts.push(pS);
      }
      var sfG = mergeGeos(parts, true);
      sfG.rotateX(0.95);
      sfG.translate(0, 1.24, 0.06);
      return sfG;
    } else if (id === "lily") {
      for (var l = 0; l < 6; l++) {
        var pL = makeCuppedPetalGeo(0.28, 0.105, 0.024, 0.072, 0.092, 5, 2);
        pL.rotateX(0.76 + (l % 2) * 0.28);
        pL.rotateY((l / 6) * Math.PI * 2);
        pL.translate(0, 0.62, 0);
        parts.push(pL);
      }
    } else if (id === "lavender") {
      /* Multi-ring bulbous floret spike */
      for (var lv = 0; lv < 7; lv++) {
        var y = 0.44 + lv * 0.055;
        var rad = 0.036 * (1 - lv * 0.08);
        var fl = new THREE.SphereGeometry(rad, 5, 4);
        fl.scale(1.1, 1.45, 1.1);
        fl.translate((lv % 2 === 0 ? 1 : -1) * 0.018, y, ((lv * 3) % 2 === 0 ? 1 : -1) * 0.014);
        parts.push(fl);
      }
    } else {
      /* Daisy / Marigold crisp notched petals */
      for (var d = 0; d < 12; d++) {
        var pD = makeCuppedPetalGeo(0.145, 0.048, 0.010, 0.014, 0.010, 3, 1);
        pD.rotateX(1.38 + (d % 2) * 0.16);
        pD.rotateY((d / 12) * Math.PI * 2);
        pD.translate(0, 0.44, 0);
        parts.push(pD);
      }
    }
    return mergeGeos(parts, true);
  }

  function buildStemLeafGeo(id) {
    var h = id === "sunflower" ? 1.24 : id === "lily" ? 0.62 : id === "daisy" ? 0.44 : 0.52;
    var r = id === "sunflower" ? 0.032 : 0.016;
    var parts = [makeCurvedStemGeo(h, r, r * 0.68, 0.035, 0.015)];
    var leafN = id === "tulip" ? 2 : id === "lavender" ? 4 : 3;
    for (var i = 0; i < leafN; i++) {
      var lg = makeCuppedPetalGeo(id === "sunflower" ? 0.34 : 0.28, id === "sunflower" ? 0.22 : 0.085, 0.025, 0.06, 0.06, 4, 2);
      lg.rotateX(0.55 + i * 0.22);
      lg.rotateY((i / leafN) * Math.PI * 2 + 0.5);
      lg.translate(0, id === "tulip" ? 0.06 : 0.12 + i * 0.05, 0);
      parts.push(lg);
    }
    return mergeGeos(parts, true);
  }

  function buildFlowerBeds(ctx) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var LAYOUT = ctx.LAYOUT, track = ctx.track, isMobile = ctx.isMobile;
    var rng = T.createRng(33107);

    var stemMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.66, metalness: 0.02, side: THREE.DoubleSide
    }), shared, { swayAmp: 0.08, swayFreq: 1.55, sss: 0.42, heightNorm: 0.85 }));

    var sfDiscGeo = track(new THREE.CircleGeometry(0.115, 14));
    sfDiscGeo.rotateX(-0.62);
    sfDiscGeo.translate(0, 1.24, 0.09);
    var sfDiscMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      map: T.sunflowerDiscTex, roughness: 0.86, side: THREE.DoubleSide
    }), shared, { swayAmp: 0.08, swayFreq: 1.55, sss: 0.15, heightNorm: 1.25 }));

    var daisyCoreGeo = track(new THREE.SphereGeometry(0.05, 8, 6));
    daisyCoreGeo.scale(1, 0.55, 1);
    daisyCoreGeo.translate(0, 0.45, 0);
    var daisyCoreMat = track(new THREE.MeshStandardMaterial({ color: 0xe69f24, roughness: 0.72 }));

    var dummy = new THREE.Object3D(), cTmp = new THREE.Color();

    LAYOUT.lanes.forEach(function (lane) {
      var bloomGeo = track(buildSpeciesGeometry(lane.id));
      var slGeo = track(buildStemLeafGeo(lane.id));
      var bloomMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
        color: 0xffffff, roughness: 0.46, metalness: 0.02, side: THREE.DoubleSide
      }), shared, {
        swayAmp: lane.id === "sunflower" ? 0.09 : 0.075,
        swayFreq: 1.55,
        sss: lane.id === "tulip" || lane.id === "lily" ? 0.72 : 0.48,
        glowBoost: lane.id === "lily" ? 0.34 : 0.18,
        heightNorm: lane.id === "sunflower" ? 1.3 : 0.65
      }));

      var count = lane.id === "sunflower" ? (isMobile ? 90 : 150) : (isMobile ? 165 : 280);
      var originalCount = count;
      var extraCount = isMobile ? 330 : 650;
      count += extraCount;
      var bInst = track(new THREE.InstancedMesh(bloomGeo, bloomMat, count));
      var sInst = track(new THREE.InstancedMesh(slGeo, stemMat, count));
      var extraInst = null;
      if (lane.id === "sunflower") extraInst = track(new THREE.InstancedMesh(sfDiscGeo, sfDiscMat, count));
      if (lane.id === "daisy") extraInst = track(new THREE.InstancedMesh(daisyCoreGeo, daisyCoreMat, count));

      var beds = lane.subBeds || [lane];
      var perBed = Math.floor(originalCount / beds.length);
      var rem = originalCount - perBed * beds.length;
      for (var i = 0; i < count; i++) {
        var bedIdx = 0;
        var running = perBed + (0 < rem ? 1 : 0);
        while (bedIdx < beds.length - 1 && i >= running) {
          bedIdx++;
          running += perBed + (bedIdx < rem ? 1 : 0);
        }
        var bed = beds[bedIdx];
        var w = bed.xMax - bed.xMin - 0.65;
        var d = bed.zMax - bed.zMin - 0.65;
        /* Layered natural organic drift clusters instead of flat rectangle grid */
        var x = bed.xMin + 0.32 + rng() * w;
        var z = bed.zMin + 0.32 + rng() * d;
        var sc = (lane.id === "sunflower" ? 0.85 : 0.78) + rng() * 0.56;
        var moundY = getFlowerBedMoundY(x, z, bed);
        if (i >= originalCount) {
          // Fill open lawn with flowers while keeping the existing walkways clear.
          var fb = LAYOUT.fence, placed = false;
          for (var attempt = 0; attempt < 60 && !placed; attempt++) {
            var xx = fb.xMin + 1 + rng() * (fb.xMax - fb.xMin - 2);
            var zz = fb.zMin + 1 + rng() * (fb.zMax - fb.zMin - 2);
            if (Math.hypot(xx - LAYOUT.pond.x, zz - LAYOUT.pond.z) < 14.2) continue;
            if (Math.abs(xx) < 2.5 && zz > -23 && zz < 37.5) continue;
            if (Math.abs(zz - 1) < 1.9 && Math.abs(xx) > 12 && Math.abs(xx) < 30.8) continue;
            if (Math.hypot(xx - LAYOUT.gazebo.x, zz - LAYOUT.gazebo.z) < LAYOUT.gazebo.radius + 1) continue;
            if (Math.abs(xx - LAYOUT.gazebo.x) < LAYOUT.gazebo.stepsHalfW + 0.7 && zz > LAYOUT.gazebo.stepsZEnd - 0.5 && zz < LAYOUT.gazebo.stepsZStart + 0.5) continue;
            var blocked = false;
            for (var li = 0; li < LAYOUT.lanes.length && !blocked; li++) {
              var ln = LAYOUT.lanes[li], bs = ln.subBeds || [ln];
              for (var bi = 0; bi < bs.length; bi++) {
                var bb = bs[bi];
                if (xx > bb.xMin - 0.6 && xx < bb.xMax + 0.6 && zz > bb.zMin - 0.6 && zz < bb.zMax + 0.6) { blocked = true; break; }
              }
            }
            if (blocked) continue;
            var trees = (LAYOUT.sakuraSpots || []).concat(LAYOUT.willowSpots || []);
            for (var ti = 0; ti < trees.length; ti++) if (Math.hypot(xx-trees[ti][0], zz-trees[ti][1]) < 1.25) blocked = true;
            var lamps = ctx.LANTERN_XZ || [];
            for (var li2 = 0; li2 < lamps.length; li2++) if (Math.hypot(xx-lamps[li2][0], zz-lamps[li2][1]) < 0.8) blocked = true;
            var benches = LAYOUT.benches || [];
            for (var bj = 0; bj < benches.length; bj++) if (Math.hypot(xx-benches[bj].x, zz-benches[bj].z) < 1.5) blocked = true;
            if (blocked) continue;
            x = xx; z = zz; moundY = S.getTerrainY(x, z, LAYOUT) + 0.015; placed = true;
          }
        }
        dummy.position.set(x, moundY, z);
        var rotY = lane.id === "sunflower" ? -Math.PI * 0.25 + (rng() - 0.5) * 0.45 : rng() * Math.PI * 2;
        dummy.rotation.set((rng() - 0.5) * 0.16, rotY, (rng() - 0.5) * 0.16);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        bInst.setMatrixAt(i, dummy.matrix);
        sInst.setMatrixAt(i, dummy.matrix);
        if (extraInst) extraInst.setMatrixAt(i, dummy.matrix);

        cTmp.setHex(lane.colors[Math.floor(rng() * lane.colors.length)]);
        cTmp.multiplyScalar(0.84 + rng() * 0.28);
        bInst.setColorAt(i, cTmp);

        cTmp.setRGB(0.20 + rng() * 0.08, 0.38 + rng() * 0.16, 0.18 + rng() * 0.08);
        sInst.setColorAt(i, cTmp);
      }
      bInst.instanceMatrix.needsUpdate = true;
      sInst.instanceMatrix.needsUpdate = true;
      if (bInst.instanceColor) bInst.instanceColor.needsUpdate = true;
      if (sInst.instanceColor) sInst.instanceColor.needsUpdate = true;
      scene.add(bInst, sInst);
      if (extraInst) { extraInst.instanceMatrix.needsUpdate = true; scene.add(extraInst); }
    });
  }

  /* ------------------------------------------------------------------------
     6. Missing Middle Layer: Curved Multi-Blade Grass Tuft Field + Shrubs + Ferns
     ------------------------------------------------------------------------ */
  function buildGrassAndMiddleLayer(ctx) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var LAYOUT = ctx.LAYOUT, track = ctx.track, isMobile = ctx.isMobile;
    var getY = function (x, z) { return S.getTerrainY(x, z, LAYOUT); };
    var rng = T.createRng(61509);

    /* 7 arched ribbon blades per instanced tuft -> 15k–32k real grass blades! */
    var blades = [];
    for (var b = 0; b < 7; b++) {
      var bg = new THREE.PlaneGeometry(0.055, 0.36 + rng() * 0.18, 1, 3);
      bg.translate(0, 0.18, 0);
      var bp = bg.attributes.position;
      var bend = 0.08 + rng() * 0.14;
      for (var v = 0; v < bp.count; v++) {
        var t = Math.max(0, bp.getY(v) / 0.44);
        bp.setX(v, bp.getX(v) * (1 - t * 0.88));
        bp.setZ(v, t * t * bend);
      }
      bg.rotateY((b / 7) * Math.PI * 2 + rng() * 0.4);
      bg.translate(Math.cos(b) * 0.08, 0, Math.sin(b) * 0.08);
      bg.computeVertexNormals();
      blades.push(bg);
    }
    var tuftGeo = track(mergeGeos(blades, true));
    var tuftMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.72, metalness: 0.0, side: THREE.DoubleSide
    }), shared, { swayAmp: 0.13, swayFreq: 1.72, sss: 0.46, heightNorm: 0.48 }));

    var fb = ctx.FENCE_BOUNDS || LAYOUT.fence || { xMin: -ctx.FENCE_POS, xMax: ctx.FENCE_POS, zMin: -ctx.FENCE_POS, zMax: ctx.FENCE_POS };
    var gSpanX = fb.xMax - fb.xMin - 1.9;
    var gSpanZ = fb.zMax - fb.zMin - 1.9;
    var pondR = Math.max(LAYOUT.pond.collideRadius, 13.7) + 0.25; // Pond + ringGravel outer r=13.7 + blade margin
    var lanternList = ctx.LANTERN_XZ || [];
    var sakuraList = LAYOUT.sakuraSpots || [];
    var willowList = LAYOUT.willowSpots || [];
    var benchList = LAYOUT.benches || [];
    var gzCfg = LAYOUT.gazebo;
    var archCfg = LAYOUT.arch;
    var spCfg = LAYOUT.signpost;
    var targetTufts = isMobile ? 2100 : 4400;
    var pts = [];
    var guard = 0;
    while (pts.length < targetTufts && guard < targetTufts * 10) {
      guard++;
      var gx = fb.xMin + 0.95 + rng() * gSpanX;
      var gz = fb.zMin + 0.95 + rng() * gSpanZ;
      /* Exclude pond, shoreline boulders, and full ringGravel promenade (outer r=13.7) */
      if (Math.hypot(gx - LAYOUT.pond.x, gz - LAYOUT.pond.z) < pondR) continue;
      /* Exclude main south/north gravel paths and cross lanes */
      if (Math.abs(gx) < 2.25 && gz > 9.4 && gz < 37.5) continue;
      if (Math.abs(gx) < 2.25 && gz < -9.4 && gz > -22.6) continue;
      if (Math.abs(gz - 1.0) < 1.62 && Math.abs(gx) > 12.2 && Math.abs(gx) < 30.8) continue;
      /* Exclude gazebo plinth and entrance steps + cheek walls */
      if (Math.hypot(gx - gzCfg.x, gz - gzCfg.z) < gzCfg.radius + 0.9) continue;
      if (Math.abs(gx - gzCfg.x) < gzCfg.stepsHalfW + 0.55 && gz >= gzCfg.stepsZEnd - 0.35 && gz <= gzCfg.stepsZStart + 0.55) continue;
      /* Exclude arch stone plinths */
      if (Math.hypot(gx - (archCfg.x - archCfg.postHalfSpan), gz - archCfg.z) < 0.92) continue;
      if (Math.hypot(gx - (archCfg.x + archCfg.postHalfSpan), gz - archCfg.z) < 0.92) continue;
      /* Exclude signpost base */
      if (spCfg && Math.hypot(gx - spCfg.x, gz - spCfg.z) < 0.72) continue;
      /* Exclude Victorian lantern stone bases */
      var blocked = false;
      for (var lni = 0; lni < lanternList.length; lni++) {
        if (Math.hypot(gx - lanternList[lni][0], gz - lanternList[lni][1]) < 0.68) { blocked = true; break; }
      }
      if (blocked) continue;
      /* Exclude sakura & weeping willow tree trunks */
      for (var ski = 0; ski < sakuraList.length; ski++) {
        var sk = sakuraList[ski];
        if (Math.hypot(gx - sk[0], gz - sk[1]) < Math.max(0.85, 0.95 * (sk[2] || 1))) { blocked = true; break; }
      }
      if (blocked) continue;
      for (var wli = 0; wli < willowList.length; wli++) {
        var wl = willowList[wli];
        if (Math.hypot(gx - wl[0], gz - wl[1]) < 1.15) { blocked = true; break; }
      }
      if (blocked) continue;
      /* Exclude rotated bench footprints */
      for (var bci = 0; bci < benchList.length; bci++) {
        var bn = benchList[bci];
        var bdx = gx - bn.x, bdz = gz - bn.z;
        var bCos = Math.cos(bn.rotY), bSin = Math.sin(bn.rotY);
        var blx = bdx * bCos - bdz * bSin;
        var blz = bdx * bSin + bdz * bCos;
        if (Math.abs(blx) < 1.18 && Math.abs(blz) < 0.68) { blocked = true; break; }
      }
      if (blocked) continue;
      /* Exclude flower beds AND cobblestone edging curbs (curbs reach ~0.54m beyond bed edge) */
      for (var li = 0; li < LAYOUT.lanes.length; li++) {
        var l = LAYOUT.lanes[li];
        var sub = l.subBeds || [l];
        for (var bi = 0; bi < sub.length; bi++) {
          var sb = sub[bi];
          if (gx > sb.xMin - 0.62 && gx < sb.xMax + 0.62 && gz > sb.zMin - 0.62 && gz < sb.zMax + 0.62) { blocked = true; break; }
        }
        if (blocked) break;
      }
      if (blocked) continue;
      pts.push({ x: gx, z: gz });
    }

    var tuftInst = track(new THREE.InstancedMesh(tuftGeo, tuftMat, pts.length));
    tuftInst.receiveShadow = true;
    var dummy = new THREE.Object3D(), cTmp = new THREE.Color();
    for (var gi = 0; gi < pts.length; gi++) {
      var pt = pts[gi];
      dummy.position.set(pt.x, getY(pt.x, pt.z) - 0.02, pt.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      var sc = 0.72 + rng() * 0.95;
      dummy.scale.set(sc, sc * (0.75 + rng() * 0.6), sc);
      dummy.updateMatrix();
      tuftInst.setMatrixAt(gi, dummy.matrix);
      cTmp.setRGB(0.24 + rng() * 0.12, 0.44 + rng() * 0.20, 0.18 + rng() * 0.10);
      tuftInst.setColorAt(gi, cTmp);
    }
    tuftInst.instanceMatrix.needsUpdate = true;
    if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
    /* Grass blades intentionally hidden: keep a low green ground cover. */

    /* Boxwood & Blooming Hydrangea Shrubs framing beds & corners */
    function makeShrubCardCluster(tex, nCards, radius, hScale) {
      var cards = [];
      for (var i = 0; i < nCards; i++) {
        var cg = new THREE.PlaneGeometry(radius * 1.45, radius * 1.25 * hScale);
        cg.rotateY((i / nCards) * Math.PI + rng() * 0.4);
        cg.rotateX((rng() - 0.5) * 0.42);
        cg.translate((rng() - 0.5) * radius * 0.45, radius * 0.46 * hScale, (rng() - 0.5) * radius * 0.45);
        cards.push(cg);
      }
      return track(mergeGeos(cards, true));
    }

    var boxGeo = makeShrubCardCluster(T.leafBoxwood, 5, 0.95, 0.95);
    var boxMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.leafBoxwood, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.72
    }), shared, { swayAmp: 0.055, swayFreq: 1.35, sss: 0.36, heightNorm: 1.1 }));

    var hydGeo = makeShrubCardCluster(T.leafHydrangea, 5, 0.85, 0.92);
    var hydMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.leafHydrangea, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.60
    }), shared, { swayAmp: 0.06, swayFreq: 1.4, sss: 0.52, glowBoost: 0.20, heightNorm: 1.0 }));

    var shrubPts = [
      [-6.5, 31.8], [7.0, 34.2], [-13.2, 32.0], [13.2, 32.0],
      [-24.2, 24.5], [24.2, 24.5], [-24.5, 16.5], [24.5, 16.5],
      [-29.8, 7.5], [29.8, 7.5], [-29.8, -5.5], [29.8, -5.5],
      [-26.2, -16.0], [26.2, -16.0], [-25.5, -25.2], [25.5, -25.2],
      [-7.4, -27.5], [7.4, -27.5], [-8.8, -22.2], [8.8, -22.2],
      [-15.2, 28.0], [15.2, 28.0], [-18.4, -30.5], [18.4, -30.5],
      [-6.2, 16.2], [6.2, 16.2], [-18.2, -8.2], [18.2, -8.2]
    ];
    var bInst = track(new THREE.InstancedMesh(boxGeo, boxMat, shrubPts.length));
    var hInst = track(new THREE.InstancedMesh(hydGeo, hydMat, shrubPts.length));
    bInst.castShadow = !isMobile; bInst.receiveShadow = true;
    for (var sbi = 0; sbi < shrubPts.length; sbi++) {
      var sx = shrubPts[sbi][0], sz = shrubPts[sbi][1];
      dummy.position.set(sx, getY(sx, sz), sz);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.85 + rng() * 0.55);
      dummy.updateMatrix();
      bInst.setMatrixAt(sbi, dummy.matrix);
      dummy.position.set(sx + (rng() - 0.5) * 0.7, getY(sx, sz) + 0.05, sz + (rng() - 0.5) * 0.7);
      dummy.scale.setScalar(0.62 + rng() * 0.42);
      dummy.updateMatrix();
      hInst.setMatrixAt(sbi, dummy.matrix);
    }
    bInst.instanceMatrix.needsUpdate = true; hInst.instanceMatrix.needsUpdate = true;
    scene.add(bInst, hInst);

    /* Arched Pondside Ferns */
    var fernCards = [];
    for (var f = 0; f < 6; f++) {
      var fg = new THREE.PlaneGeometry(0.46, 0.96, 1, 4);
      fg.translate(0, 0.48, 0);
      var fp = fg.attributes.position;
      for (var fv = 0; fv < fp.count; fv++) {
        var ft = Math.max(0, fp.getY(fv) / 0.96);
        fp.setZ(fv, ft * ft * 0.48);
        fp.setY(fv, fp.getY(fv) * (1 - ft * 0.24));
      }
      fg.rotateY((f / 6) * Math.PI * 2);
      fg.computeVertexNormals();
      fernCards.push(fg);
    }
    var fernGeo = track(mergeGeos(fernCards, true));
    var fernMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.fernFrond, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.62
    }), shared, { swayAmp: 0.09, swayFreq: 1.48, sss: 0.52, heightNorm: 0.85 }));

    var fernN = isMobile ? 24 : 38;
    var fernHalfN = Math.floor(fernN / 2);
    var fernGap = 0.36; // Keeps south entrance (+Z) and north gazebo (-Z) paths wide open
    var fernArcSpan = Math.PI - fernGap * 2;
    var fernInst = track(new THREE.InstancedMesh(fernGeo, fernMat, fernN));
    for (var fi = 0; fi < fernN; fi++) {
      var isWest = fi >= fernHalfN;
      var arcIdx = isWest ? (fi - fernHalfN) : fi;
      var arcCnt = isWest ? (fernN - fernHalfN) : fernHalfN;
      var arcStart = isWest ? (Math.PI * 0.5 + fernGap) : (-Math.PI * 0.5 + fernGap);
      var tArc = (arcIdx + 0.5) / arcCnt;
      var fa = arcStart + tArc * fernArcSpan + (rng() - 0.5) * 0.14;
      fa = Math.max(arcStart + 0.02, Math.min(arcStart + fernArcSpan - 0.02, fa));
      /* Tuck ferns along rocky shoreline inside gravel promenade (inner edge r=9.65) */
      var fr = LAYOUT.pond.waterRadius + 0.25 + rng() * 0.35;
      var fx = LAYOUT.pond.x + Math.cos(fa) * fr;
      var fz = LAYOUT.pond.z + Math.sin(fa) * fr;
      dummy.position.set(fx, getY(fx, fz) - 0.02, fz);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.58 + rng() * 0.34);
      dummy.updateMatrix();
      fernInst.setMatrixAt(fi, dummy.matrix);
    }
    fernInst.instanceMatrix.needsUpdate = true;
    scene.add(fernInst);
  }

  /* ------------------------------------------------------------------------
     7. Three Recursive Branching Tree Archetypes (ZERO Lollipop Icosahedrons!)
        - Sakura Blossom Accent Trees (curved pink-white alpha twig canopies)
        - Weeping Willows by the pond (leaning + drooping swaying vine drapes)
        - Lush Emerald Perimeter Oaks on the outer hills
     ------------------------------------------------------------------------ */
  function buildTrees(ctx) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var LAYOUT = ctx.LAYOUT, track = ctx.track, isMobile = ctx.isMobile;
    var getY = function (x, z) { return S.getTerrainY(x, z, LAYOUT); };
    var aoCache = getContactAOCache(ctx);
    var rng = T.createRng(77412);

    var barkMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.barkPBR.map, normalMap: T.barkPBR.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4), roughnessMap: T.barkPBR.roughnessMap, roughness: 0.92
    }), shared, 0.72));

    var oakLeafMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.leafEmerald, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.68
    }), shared, { swayAmp: 0.14, swayFreq: 1.05, sss: 0.45, heightNorm: 7.5 }));

    var darkOakLeafMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.leafDarkOak, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.70
    }), shared, { swayAmp: 0.14, swayFreq: 1.0, sss: 0.36, heightNorm: 8.5 }));

    var sakuraMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.leafSakura, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.54
    }), shared, { swayAmp: 0.16, swayFreq: 1.15, sss: 0.72, glowBoost: 0.22, heightNorm: 6.5 }));

    var willowDrapeMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.willowDrape, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.64
    }), shared, { swayAmp: 0.22, swayFreq: 1.12, sss: 0.48, droopMode: true, heightNorm: 4.0 }));

    function makeTreeStructure(opts) {
      var trunkH = opts.trunkH || 4.2;
      var trunkR = opts.trunkR || 0.34;
      var branches = opts.branches || 5;
      var lean = opts.lean || 0;
      var parts = [];
      var tipPts = [];

      var tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.35, 0),
        new THREE.Vector3(lean * 0.25 + (rng() - 0.5) * 0.25, trunkH * 0.45, (rng() - 0.5) * 0.25),
        new THREE.Vector3(lean, trunkH, 0)
      ]);
      var tGeo = new THREE.TubeGeometry(tCurve, 8, trunkR, 7, false);
      var tp = tGeo.attributes.position;
      for (var i = 0; i < tp.count; i++) {
        var ty = Math.max(0, Math.min(1, (tp.getY(i) + 0.35) / (trunkH + 0.35)));
        var mp = tCurve.getPoint(ty);
        var flare = ty < 0.18 ? 1.0 + (0.18 - ty) * 3.8 : 1.0 - ty * 0.56;
        tp.setX(i, mp.x + (tp.getX(i) - mp.x) * flare);
        tp.setZ(i, mp.z + (tp.getZ(i) - mp.z) * flare);
      }
      tGeo.computeVertexNormals();
      parts.push(tGeo);

      var crownTop = new THREE.Vector3(lean, trunkH * 0.92, 0);
      for (var b = 0; b < branches; b++) {
        var ang = (b / branches) * Math.PI * 2 + (rng() - 0.5) * 0.36;
        var bLen = opts.branchLen * (0.78 + rng() * 0.42);
        var bLift = opts.branchLift + rng() * 0.95;
        var pMid = new THREE.Vector3(
          crownTop.x + Math.cos(ang) * bLen * 0.55,
          crownTop.y + bLift * 0.65,
          crownTop.z + Math.sin(ang) * bLen * 0.55
        );
        var pEnd = new THREE.Vector3(
          crownTop.x + Math.cos(ang) * bLen,
          crownTop.y + bLift,
          crownTop.z + Math.sin(ang) * bLen
        );
        var bc = new THREE.CatmullRomCurve3([crownTop, pMid, pEnd]);
        var bg = new THREE.TubeGeometry(bc, 5, trunkR * 0.32, 5, false);
        parts.push(bg);
        tipPts.push(pMid, pEnd);
      }
      tipPts.push(new THREE.Vector3(lean, trunkH + opts.branchLift * 1.12, 0));
      return { trunkGeo: track(mergeGeos(parts, true)), tips: tipPts };
    }

    function makeCanopyCardCloud(tips, cardSize, cardsPerTip) {
      var cards = [];
      for (var i = 0; i < tips.length; i++) {
        var pt = tips[i];
        for (var k = 0; k < cardsPerTip; k++) {
          var g = new THREE.PlaneGeometry(cardSize, cardSize);
          g.rotateX((rng() - 0.5) * 1.1);
          g.rotateY(rng() * Math.PI * 2);
          g.rotateZ((rng() - 0.5) * 0.7);
          g.translate(
            pt.x + (rng() - 0.5) * cardSize * 0.55,
            pt.y + (rng() - 0.45) * cardSize * 0.45,
            pt.z + (rng() - 0.5) * cardSize * 0.55
          );
          /* Override vertex normals outward from canopy center for soft volumetric shading! */
          var pos = g.attributes.position, nrm = g.attributes.normal;
          for (var vi = 0; vi < pos.count; vi++) {
            var nx = pos.getX(vi) - pt.x, ny = pos.getY(vi) - (pt.y - 0.35), nz = pos.getZ(vi) - pt.z;
            var l = Math.hypot(nx, ny, nz) || 1;
            nrm.setXYZ(vi, nx / l, (ny / l) * 0.7 + 0.35, nz / l);
          }
          cards.push(g);
        }
      }
      return track(mergeGeos(cards, true));
    }

    /* 1. Six Sakura Blossom Accent Trees framing arch, vistas & gazebo */
    var sakuraSpots = LAYOUT.sakuraSpots || [
      [-9.6, 30.8, 1.0], [9.6, 30.8, 0.96],
      [-26.2, 20.5, 0.92], [26.2, 20.5, 0.94],
      [-11.8, -28.8, 1.06], [11.8, -28.8, 1.04]
    ];
    sakuraSpots.forEach(function (sp, idx) {
      var st = makeTreeStructure({ trunkH: 3.4, trunkR: 0.27, branches: 5, branchLen: 2.3, branchLift: 1.5, lean: (idx % 2 === 0 ? 0.35 : -0.35) });
      var cg = makeCanopyCardCloud(st.tips, 2.55, isMobile ? 3 : 4);
      var tMesh = new THREE.Mesh(st.trunkGeo, barkMat);
      var cMesh = new THREE.Mesh(cg, sakuraMat);
      tMesh.castShadow = true; cMesh.castShadow = !isMobile; cMesh.receiveShadow = true;
      var gy = getY(sp[0], sp[1]);
      var grp = new THREE.Group();
      grp.position.set(sp[0], gy, sp[1]);
      grp.scale.setScalar(sp[2]);
      grp.rotation.y = rng() * Math.PI * 2;
      grp.add(tMesh, cMesh);
      scene.add(grp);
      addContactAO(scene, sp[0], sp[1], gy, 2.6, 2.6, 0.44, T.contactAOTex, track, aoCache);
    });

    /* 2. Three Leaning Weeping Willows by the pond with hanging alpha curtains */
    var willowSpots = LAYOUT.willowSpots || [
      [-13.8, -6.6, 0.65], [14.2, -5.8, -2.55], [-13.5, 8.8, 0.35]
    ];
    var drapeGeo = track(new THREE.PlaneGeometry(1.55, 3.85));
    drapeGeo.translate(0, -1.925, 0);
    willowSpots.forEach(function (ws) {
      var st = makeTreeStructure({ trunkH: 4.1, trunkR: 0.36, branches: 6, branchLen: 3.1, branchLift: 1.65, lean: 1.15 });
      var topCards = makeCanopyCardCloud(st.tips, 2.6, isMobile ? 2 : 3);
      var grp = new THREE.Group();
      var gy = getY(ws[0], ws[1]);
      grp.position.set(ws[0], gy, ws[1]);
      grp.rotation.y = ws[2];
      var tm = new THREE.Mesh(st.trunkGeo, barkMat); tm.castShadow = true;
      var cm = new THREE.Mesh(topCards, oakLeafMat); cm.castShadow = !isMobile;
      grp.add(tm, cm);
      /* Hanging willow leaf curtains attached directly to branch tips */
      st.tips.forEach(function (tp) {
        for (var k = 0; k < 2; k++) {
          var dm = new THREE.Mesh(drapeGeo, willowDrapeMat);
          dm.position.set(tp.x + (rng() - 0.5) * 0.4, tp.y + 0.15, tp.z + (rng() - 0.5) * 0.4);
          dm.rotation.y = k * Math.PI * 0.5 + rng() * 0.6;
          dm.scale.setScalar(0.85 + rng() * 0.35);
          grp.add(dm);
        }
      });
      scene.add(grp);
      addContactAO(scene, ws[0], ws[1], gy, 3.2, 3.2, 0.48, T.contactAOTex, track, aoCache);
    });

    /* 3. Lush Emerald Perimeter Oak Forest Amphitheater on Outer Hills (Instanced!) */
    var oakStruct = makeTreeStructure({ trunkH: 4.8, trunkR: 0.42, branches: 6, branchLen: 3.0, branchLift: 2.0, lean: 0.2 });
    var oakCanopyGeo = makeCanopyCardCloud(oakStruct.tips, 3.35, isMobile ? 2 : 3);
    var fbOak = ctx.FENCE_BOUNDS || LAYOUT.fence || { xMin: -ctx.FENCE_POS, xMax: ctx.FENCE_POS, zMin: -ctx.FENCE_POS, zMax: ctx.FENCE_POS };
    var oakSpots = [];
    var totalOaks = isMobile ? 34 : 52;
    for (var oi = 0; oi < totalOaks; oi++) {
      var pad = 6.0 + rng() * 10.0;
      var rxMin = fbOak.xMin - pad, rxMax = fbOak.xMax + pad;
      var rzMin = fbOak.zMin - pad, rzMax = fbOak.zMax + pad;
      var rw = rxMax - rxMin, rd = rzMax - rzMin, rPerim = 2 * (rw + rd);
      var sPos = ((oi / totalOaks) * rPerim + (rng() - 0.5) * 2.2 + rPerim) % rPerim;
      var ox, oz;
      if (sPos < rw) { ox = rxMin + sPos; oz = rzMin; }
      else if (sPos < rw + rd) { ox = rxMax; oz = rzMin + (sPos - rw); }
      else if (sPos < 2 * rw + rd) { ox = rxMax - (sPos - rw - rd); oz = rzMax; }
      else { ox = rxMin; oz = rzMax - (sPos - 2 * rw - rd); }
      /* Keep entrance spawn sightline clear behind the south fence */
      if (oz > fbOak.zMax && Math.abs(ox) < 9.0) continue;
      oakSpots.push({ x: ox, z: oz, sc: 0.88 + rng() * 0.68, rot: rng() * Math.PI * 2, dark: rng() > 0.45 });
    }
    var trunkInst = track(new THREE.InstancedMesh(oakStruct.trunkGeo, barkMat, oakSpots.length));
    var oakL = oakSpots.filter(function (o) { return !o.dark; });
    var oakD = oakSpots.filter(function (o) { return o.dark; });
    var leafInstL = track(new THREE.InstancedMesh(oakCanopyGeo, oakLeafMat, Math.max(1, oakL.length)));
    var leafInstD = track(new THREE.InstancedMesh(oakCanopyGeo, darkOakLeafMat, Math.max(1, oakD.length)));
    trunkInst.castShadow = !isMobile;

    var dummy = new THREE.Object3D();
    var lIdx = 0, dIdx = 0;
    for (var i = 0; i < oakSpots.length; i++) {
      var o = oakSpots[i];
      dummy.position.set(o.x, getY(o.x, o.z) - 0.1, o.z);
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.setScalar(o.sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
      if (o.dark) leafInstD.setMatrixAt(dIdx++, dummy.matrix);
      else leafInstL.setMatrixAt(lIdx++, dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    leafInstL.instanceMatrix.needsUpdate = true;
    leafInstD.instanceMatrix.needsUpdate = true;
    scene.add(trunkInst, leafInstL, leafInstD);
  }

  /* ------------------------------------------------------------------------
     8. Vintage Scrolled Benches, 14 Victorian Lanterns, Fence & Signpost
     ------------------------------------------------------------------------ */
  function buildBenches(ctx) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var LAYOUT = ctx.LAYOUT, track = ctx.track;
    var aoCache = getContactAOCache(ctx);
    var ironMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.ironPBR.map, normalMap: T.ironPBR.normalMap, roughness: 0.42, metalness: 0.80
    }), shared, 0.85));
    var woodMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.woodPBR.map, normalMap: T.woodPBR.normalMap, roughness: 0.68, metalness: 0.04
    }), shared, 0.78));

    /* Extruded scrolled side-frame iron profile */
    var frameShape = new THREE.Shape();
    frameShape.moveTo(-0.34, 0); frameShape.lineTo(-0.24, 0);
    frameShape.quadraticCurveTo(-0.18, 0.42, 0.0, 0.44);
    frameShape.quadraticCurveTo(0.24, 0.42, 0.28, 0); frameShape.lineTo(0.36, 0);
    frameShape.quadraticCurveTo(0.34, 0.56, 0.30, 0.96);
    frameShape.lineTo(0.22, 0.98);
    frameShape.quadraticCurveTo(0.22, 0.60, 0.14, 0.50);
    frameShape.lineTo(-0.20, 0.50);
    frameShape.quadraticCurveTo(-0.26, 0.64, -0.34, 0.64);
    frameShape.lineTo(-0.34, 0);
    var legGeo = track(new THREE.ExtrudeGeometry(frameShape, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 }));
    legGeo.translate(0, 0, -0.0275);
    legGeo.rotateY(-Math.PI / 2);

    var slatGeo = track(new THREE.BoxGeometry(1.78, 0.036, 0.092));

    LAYOUT.benches.forEach(function (b) {
      var bg = new THREE.Group();
      var by = S.getTerrainY(b.x, b.z, LAYOUT);
      bg.position.set(b.x, by, b.z);
      bg.rotation.y = b.rotY;
      [-0.78, 0.78].forEach(function (lx) {
        var leg = new THREE.Mesh(legGeo, ironMat);
        leg.position.x = lx; leg.castShadow = true;
        bg.add(leg);
      });
      /* 3 Seat slats + 3 Backrest slats with real daylight gaps */
      for (var s = 0; s < 3; s++) {
        var seat = new THREE.Mesh(slatGeo, woodMat);
        seat.position.set(0, 0.48, -0.22 + s * 0.13);
        seat.castShadow = true; seat.receiveShadow = true;
        bg.add(seat);
        var back = new THREE.Mesh(slatGeo, woodMat);
        back.position.set(0, 0.68 + s * 0.13, 0.25 + s * 0.03);
        back.rotation.x = -0.24;
        back.castShadow = true; back.receiveShadow = true;
        bg.add(back);
      }
      scene.add(bg);
      addContactAO(scene, b.x, b.z, by, 1.25, 0.75, 0.56, T.contactAOTex, track, aoCache, b.rotY);
    });
  }

  function buildLanterns(ctx, lanternPts, coreMat, haloMat) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var LAYOUT = ctx.LAYOUT, track = ctx.track;
    var aoCache = getContactAOCache(ctx);
    var getY = function (x, z) { return S.getTerrainY(x, z, LAYOUT); };

    var ironMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.ironPBR.map, normalMap: T.ironPBR.normalMap, roughness: 0.40, metalness: 0.84
    }), shared, 0.88));
    var stoneBaseGeo = track(new THREE.CylinderGeometry(0.22, 0.28, 0.24, 6));
    var poleGeo = track(new THREE.CylinderGeometry(0.05, 0.085, 2.52, 8));
    var headBaseGeo = track(new THREE.CylinderGeometry(0.18, 0.11, 0.12, 6));
    var glassGeo = track(new THREE.CylinderGeometry(0.20, 0.14, 0.44, 6));
    var glassMat = track(new THREE.MeshStandardMaterial({ color: 0xffe8c2, transparent: true, opacity: 0.30, roughness: 0.08, side: THREE.DoubleSide }));
    var capGeo = track(new THREE.ConeGeometry(0.28, 0.28, 6));
    var bulbGeo = track(new THREE.SphereGeometry(0.088, 10, 8));

    var lanterns = [];
    var lights = [];
    // Balanced dynamic PointLights covering south arch, pond approaches, flanks & north gazebo steps
    var keyIndices = ctx.isMobile ? [1, 4, 8, 10, 11] : [1, 4, 7, 8, 10, 11];

    lanternPts.forEach(function (pt, i) {
      var lx = pt[0], lz = pt[2], ly = getY(lx, lz);
      var lg = new THREE.Group();
      lg.position.set(lx, ly, lz);

      var base = new THREE.Mesh(stoneBaseGeo, ironMat); base.position.y = 0.12; base.castShadow = true;
      var pole = new THREE.Mesh(poleGeo, ironMat); pole.position.y = 1.48; pole.castShadow = true;
      var hb = new THREE.Mesh(headBaseGeo, ironMat); hb.position.y = 2.76;
      var glass = new THREE.Mesh(glassGeo, glassMat); glass.position.y = 3.04;
      var cap = new THREE.Mesh(capGeo, ironMat); cap.position.y = 3.38; cap.castShadow = true;
      var bulb = new THREE.Mesh(bulbGeo, coreMat); bulb.position.y = 3.03;

      var halo = new THREE.Sprite(haloMat);
      halo.position.y = 3.04;
      halo.scale.set(1.65, 1.65, 1);

      lg.add(base, pole, hb, glass, cap, bulb, halo);
      scene.add(lg);
      addContactAO(scene, lx, lz, ly, 0.56, 0.56, 0.50, T.contactAOTex, track, aoCache);
      lanterns.push({ group: lg, bulb: bulb, halo: halo, phase: i * 1.37 });

      if (keyIndices.indexOf(i) !== -1) {
        var baseInt = i === 1 ? 1.32 : (i === 8 ? 1.28 : 1.08);
        var pl = new THREE.PointLight(0xffb866, baseInt, 19, 1.55);
        pl.position.set(lx, ly + 3.04, lz);
        scene.add(pl);
        lights.push({ light: pl, base: baseInt, phase: i * 1.9 });
      }
    });
    return { lanterns: lanterns, lights: lights };
  }

  function buildFenceAndSignpost(ctx) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var FENCE_POS = ctx.FENCE_POS, LAYOUT = ctx.LAYOUT, track = ctx.track;
    var fb = ctx.FENCE_BOUNDS || LAYOUT.fence || { xMin: -FENCE_POS, xMax: FENCE_POS, zMin: -FENCE_POS, zMax: FENCE_POS };
    var aoCache = getContactAOCache(ctx);
    var getY = function (x, z) { return S.getTerrainY(x, z, LAYOUT); };

    var stoneMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.stoneWallPBR.map, normalMap: T.stoneWallPBR.normalMap, roughness: 0.80
    }), shared, 0.80));
    var ironMat = track(S.patchWetSurfaceMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.ironPBR.map, roughness: 0.44, metalness: 0.80
    }), shared, 0.84));
    var hedgeMat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, map: T.leafDarkOak, alphaTest: 0.40, side: THREE.DoubleSide, roughness: 0.78
    }), shared, { swayAmp: 0.05, swayFreq: 1.0, sss: 0.25, heightNorm: 2.2 }));

    var pierGeo = track(new THREE.BoxGeometry(0.68, 2.25, 0.68));
    var capGeo = track(new THREE.BoxGeometry(0.82, 0.16, 0.82));
    /* Unit-length geometries scaled dynamically per side segment length */
    var hedgeGeo = track(new THREE.BoxGeometry(1.0, 2.42, 1.24));
    var hedgeCoreGeo = track(new THREE.BoxGeometry(1.0, 2.05, 0.72));
    var railGeo = track(new THREE.BoxGeometry(0.08, 0.08, 1.0));
    var hedgeCoreMat = track(new THREE.MeshStandardMaterial({ color: 0x182f1d, roughness: 0.96 }));

    var sides = [
      { x1: fb.xMin, z1: fb.zMin, x2: fb.xMax, z2: fb.zMin },
      { x1: fb.xMax, z1: fb.zMin, x2: fb.xMax, z2: fb.zMax },
      { x1: fb.xMax, z1: fb.zMax, x2: fb.xMin, z2: fb.zMax },
      { x1: fb.xMin, z1: fb.zMax, x2: fb.xMin, z2: fb.zMin }
    ];
    sides.forEach(function (sd) {
      var len = Math.hypot(sd.x2 - sd.x1, sd.z2 - sd.z1);
      var rot = Math.atan2(sd.x2 - sd.x1, sd.z2 - sd.z1);
      var steps = Math.max(1, Math.round(len / 8.0));
      var segLen = len / steps;
      for (var i = 0; i <= steps; i++) {
        var t = i / steps;
        var px = sd.x1 + (sd.x2 - sd.x1) * t;
        var pz = sd.z1 + (sd.z2 - sd.z1) * t;
        var gy = getY(px, pz);
        var pier = new THREE.Mesh(pierGeo, stoneMat);
        pier.position.set(px, gy + 1.0, pz);
        var cap = new THREE.Mesh(capGeo, stoneMat);
        cap.position.set(px, gy + 2.2, pz);
        scene.add(pier, cap);
        if (i < steps) {
          var mx = sd.x1 + (sd.x2 - sd.x1) * ((i + 0.5) / steps);
          var mz = sd.z1 + (sd.z2 - sd.z1) * ((i + 0.5) / steps);
          var mgy = getY(mx, mz);
          var rail1 = new THREE.Mesh(railGeo, ironMat);
          rail1.position.set(mx, mgy + 1.85, mz); rail1.rotation.y = rot; rail1.scale.z = segLen;
          var rail2 = rail1.clone(); rail2.position.y = mgy + 0.65;
          var hdgCore = new THREE.Mesh(hedgeCoreGeo, hedgeCoreMat);
          hdgCore.position.set(mx, mgy + 1.05, mz); hdgCore.rotation.y = rot + Math.PI / 2; hdgCore.scale.x = segLen;
          var hdg = new THREE.Mesh(hedgeGeo, hedgeMat);
          hdg.position.set(mx, mgy + 1.15, mz); hdg.rotation.y = rot + Math.PI / 2; hdg.scale.x = segLen + 0.24;
          scene.add(rail1, rail2, hdgCore, hdg);
        }
      }
    });

    /* Hanging Carved Wrought-Iron & Cedar Signpost ("A Garden Made of You / ফাতেমার জন্য") */
    var sp = LAYOUT.signpost || { x: 5.2, z: 30.0, rotY: -0.32 };
    var sg = new THREE.Group();
    sg.position.set(sp.x, getY(sp.x, sp.z), sp.z);
    sg.rotation.y = sp.rotY;
    var post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.10, 2.75, 8)), track(new THREE.MeshStandardMaterial({ map: T.woodPBR.map, roughness: 0.72 })));
    post.position.y = 1.375; post.castShadow = true;
    var arm = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.07, 0.07)), ironMat);
    arm.position.set(0.66, 2.52, 0);
    var board = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.36, 0.68, 0.065)),
      track(new THREE.MeshStandardMaterial({ map: T.signTex, roughness: 0.56, metalness: 0.06 }))
    );
    board.position.set(0.76, 2.02, 0); board.castShadow = true;
    var c1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 4)), ironMat);
    c1.position.set(0.35, 2.38, 0);
    var c2 = c1.clone(); c2.position.x = 1.17;
    sg.add(post, arm, board, c1, c2);
    scene.add(sg);
    addContactAO(scene, sp.x, sp.z, getY(sp.x, sp.z), 0.75, 0.75, 0.52, T.contactAOTex, track, aoCache);
  }

  /* ------------------------------------------------------------------------
     9. Wildlife & Atmospheric FX (Butterflies, Dragonflies, Birds, Fireflies,
        Golden Pollen, Falling Petals, Rain Streaks, Golden Hour God-Rays)
     ------------------------------------------------------------------------ */
  function buildWildlifeAndFX(ctx) {
    var scene = ctx.scene, T = ctx.T, S = ctx.S, shared = ctx.shared;
    var LAYOUT = ctx.LAYOUT;
    var fb = ctx.FENCE_BOUNDS || (LAYOUT && LAYOUT.fence) || { xMin: -ctx.FENCE_POS, xMax: ctx.FENCE_POS, zMin: -ctx.FENCE_POS, zMax: ctx.FENCE_POS };
    var wb = ctx.WORLD_BOUNDS || (LAYOUT && LAYOUT.worldBounds) || { xMin: fb.xMin + 2, xMax: fb.xMax - 2, zMin: fb.zMin + 2, zMax: fb.zMax - 2 };
    var getWalkY = function (x, z) { return S && S.getWalkableY ? S.getWalkableY(x, z, LAYOUT) : 0; };
    var track = ctx.track, isMobile = ctx.isMobile, moodCur = ctx.moodCur;
    var rng = T.createRng(91243);

    /* Veined shaped butterflies */
    var wingGeo = track(new THREE.PlaneGeometry(0.18, 0.16));
    wingGeo.translate(0.09, 0, 0);
    var bColors = [0xffbcd4, 0xfff2e8, 0xffd278, 0xcab0f5, 0xf896b8];
    var bMats = bColors.map(function (col) {
      return track(new THREE.MeshBasicMaterial({ map: T.butterflyWingTex, color: col, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }));
    });
    var butterflies = [];
    for (var i = 0; i < (isMobile ? 12 : 18); i++) {
      var bg = new THREE.Group();
      var bm = bMats[i % bMats.length];
      var lw = new THREE.Mesh(wingGeo, bm); lw.scale.x = -1;
      var rw = new THREE.Mesh(wingGeo, bm);
      bg.add(lw, rw);
      var bx = (wb.xMin + 2.0) + rng() * (wb.xMax - wb.xMin - 4.0);
      var bz = (wb.zMin + 2.0) + rng() * (wb.zMax - wb.zMin - 4.0);
      bg.position.set(bx, Math.max(getWalkY(bx, bz) + 0.85, 1.4 + rng() * 1.4), bz);
      scene.add(bg);
      butterflies.push({ group: bg, lw: lw, rw: rw, x: bx, z: bz, y: bg.position.y, ang: rng() * Math.PI * 2, spd: 0.9 + rng() * 0.8, ph: rng() * 10, scatterBoost: 0 });
    }

    /* Iridescent darting dragonflies cruising above pond */
    var dragonflies = [];
    var dBodyGeo = track(new THREE.CylinderGeometry(0.012, 0.008, 0.26, 4)); dBodyGeo.rotateX(Math.PI / 2);
    var dWingGeo = track(new THREE.PlaneGeometry(0.24, 0.04)); dWingGeo.translate(0.12, 0, 0);
    var dWingMat = track(new THREE.MeshBasicMaterial({ color: 0xbff6ff, transparent: true, opacity: 0.56, side: THREE.DoubleSide }));
    var dBodyMats = [
      track(new THREE.MeshStandardMaterial({ color: 0x22b5b8, metalness: 0.85, roughness: 0.22 })),
      track(new THREE.MeshStandardMaterial({ color: 0x3b86e6, metalness: 0.85, roughness: 0.22 }))
    ];
    for (var di = 0; di < (isMobile ? 4 : 6); di++) {
      var dg = new THREE.Group();
      var db = new THREE.Mesh(dBodyGeo, dBodyMats[di % 2]);
      var dlw = new THREE.Mesh(dWingGeo, dWingMat); dlw.scale.x = -1;
      var drw = new THREE.Mesh(dWingGeo, dWingMat);
      dg.add(db, dlw, drw);
      scene.add(dg);
      dragonflies.push({ group: dg, lw: dlw, rw: drw, ang: rng() * Math.PI * 2, r: 2.0 + rng() * 5.2, y: 0.65 + rng() * 0.65, spd: 0.72 + rng() * 0.55, ph: rng() * 8 });
    }

    /* Articulated V-curve flapping birds wheeling high across the sky */
    var birds = [];
    var bWingGeo = track(new THREE.PlaneGeometry(0.68, 0.16)); bWingGeo.translate(0.34, 0, 0);
    var bMat = track(new THREE.MeshBasicMaterial({ color: 0x2c242e, side: THREE.DoubleSide }));
    for (var bi = 0; bi < 7; bi++) {
      var brg = new THREE.Group();
      var blw = new THREE.Mesh(bWingGeo, bMat); blw.scale.x = -1;
      var brw = new THREE.Mesh(bWingGeo, bMat);
      brg.add(blw, brw); scene.add(brg);
      birds.push({ group: brg, lw: blw, rw: brw, r: 18 + rng() * 20, y: 15 + rng() * 9, ang: rng() * Math.PI * 2, spd: 0.12 + rng() * 0.08, ph: rng() * 6 });
    }

    /* Organic pulsing Fireflies + Golden Dust/Pollen Motes (ShaderMaterial Points) */
    var ffCount = isMobile ? 65 : 120;
    var ffPos = new Float32Array(ffCount * 3);
    var ffPhase = new Float32Array(ffCount);
    for (var fi = 0; fi < ffCount; fi++) {
      var ffx = (wb.xMin + 1.5) + rng() * (wb.xMax - wb.xMin - 3.0);
      var ffz = (wb.zMin + 1.5) + rng() * (wb.zMax - wb.zMin - 3.0);
      ffPos[fi * 3] = ffx;
      ffPos[fi * 3 + 1] = Math.max(0.0, getWalkY(ffx, ffz)) + 0.6 + rng() * 3.8;
      ffPos[fi * 3 + 2] = ffz;
      ffPhase[fi] = rng() * Math.PI * 2;
    }
    var ffGeo = track(new THREE.BufferGeometry());
    ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPos, 3));
    ffGeo.setAttribute("aPhase", new THREE.BufferAttribute(ffPhase, 1));
    var ffUniforms = { uTime: shared.uTime, uAlpha: { value: moodCur.fireflyAlpha }, uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) } };
    var ffMat = track(new THREE.ShaderMaterial({
      uniforms: ffUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        "uniform float uTime, uPixelRatio; attribute float aPhase; varying float vGlow;",
        "void main() {",
        "  vec3 p = position;",
        "  p.x += sin(uTime * 0.45 + aPhase * 2.1) * 0.85;",
        "  p.y += sin(uTime * 0.72 + aPhase * 1.5) * 0.42;",
        "  p.z += cos(uTime * 0.41 + aPhase * 1.9) * 0.85;",
        "  vGlow = pow(max(0.0, sin(uTime * 1.65 + aPhase * 6.0) * 0.5 + 0.5), 2.5);",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_PointSize = (28.0 + 38.0 * vGlow) * uPixelRatio / max(1.0, -mv.z);",
        "  gl_Position = projectionMatrix * mv;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uAlpha; varying float vGlow;",
        "void main() {",
        "  float d = length(gl_PointCoord - 0.5);",
        "  if (d > 0.5) discard;",
        "  float a = (1.0 - smoothstep(0.02, 0.5, d)) * vGlow * uAlpha;",
        "  gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.42), vec3(1.0, 0.98, 0.80), 1.0 - d), a * 1.25);",
        "}"
      ].join("\n")
    }));
    var fireflies = new THREE.Points(ffGeo, ffMat);
    scene.add(fireflies);

    /* Falling Spiralling Petals (hits pond -> spawns real ripples!) */
    var petalCount = isMobile ? 42 : 76;
    var petalGeo = track(new THREE.PlaneGeometry(0.14, 0.14));
    var petalMat = track(new THREE.MeshBasicMaterial({ map: T.petalTex, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide, depthWrite: false }));
    var petalInst = track(new THREE.InstancedMesh(petalGeo, petalMat, petalCount));
    var petalData = [];
    for (var pi = 0; pi < petalCount; pi++) {
      petalData.push({
        x: (wb.xMin + 1.0) + rng() * (wb.xMax - wb.xMin - 2.0),
        y: 0.6 + rng() * 9.5,
        z: (wb.zMin + 1.0) + rng() * (wb.zMax - wb.zMin - 2.0),
        vy: 0.42 + rng() * 0.45, ph: rng() * Math.PI * 2, spin: 0.8 + rng() * 1.4,
        col: pi % 3 === 0 ? 0xffc6db : pi % 3 === 1 ? 0xffe4ee : 0xf4a8c8
      });
    }
    var cTmp = new THREE.Color();
    for (var pk = 0; pk < petalCount; pk++) { cTmp.setHex(petalData[pk].col); petalInst.setColorAt(pk, cTmp); }
    if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
    scene.add(petalInst);

    /* Diagonal Rain Streaks */
    var rainN = isMobile ? 420 : 820;
    var rArr = new Float32Array(rainN * 6);
    for (var ri = 0; ri < rainN; ri++) {
      var rx = fb.xMin + rng() * (fb.xMax - fb.xMin);
      var ry = rng() * 18;
      var rz = fb.zMin + rng() * (fb.zMax - fb.zMin);
      rArr[ri * 6] = rx; rArr[ri * 6 + 1] = ry; rArr[ri * 6 + 2] = rz;
      rArr[ri * 6 + 3] = rx - 0.16; rArr[ri * 6 + 4] = ry - 0.82; rArr[ri * 6 + 5] = rz;
    }
    var rainGeo = track(new THREE.BufferGeometry());
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rArr, 3));
    var rainMat = track(new THREE.LineBasicMaterial({ color: 0xc8daf0, transparent: true, opacity: moodCur.rainAlpha * 0.42 }));
    var rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = moodCur.rainAlpha > 0.03;
    scene.add(rainLines);

    /* Diagonal Golden-Hour Volumetric God-Ray Shafts */
    var rays = [];
    var rayMat = track(new THREE.MeshBasicMaterial({
      color: 0xffe2a8, map: T.bokehTex, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    }));
    var rayGeo = track(new THREE.PlaneGeometry(4.2, 22));
    [[-10, 12], [6, 8], [-4, -14], [12, -10]].forEach(function (rp) {
      var rm = new THREE.Mesh(rayGeo, rayMat);
      rm.position.set(rp[0], 9.0, rp[1]);
      rm.rotation.set(0.28, -0.55, 0.42);
      rm.renderOrder = 3;
      scene.add(rm);
      rays.push(rm);
    });

    return {
      butterflies: butterflies,
      dragonflies: dragonflies,
      birds: birds,
      fireflyUniforms: ffUniforms,
      petalInst: petalInst,
      petalData: petalData,
      rainLines: rainLines,
      rainMat: rainMat,
      rayMat: rayMat
    };
  }

  window.GardenAssets = {
    buildTerrainAndPaths: buildTerrainAndPaths,
    buildPond: buildPond,
    buildGazebo: buildGazebo,
    buildArch: buildArch,
    buildFlowerBeds: buildFlowerBeds,
    buildGrassAndMiddleLayer: buildGrassAndMiddleLayer,
    buildTrees: buildTrees,
    buildBenches: buildBenches,
    buildLanterns: buildLanterns,
    buildFenceAndSignpost: buildFenceAndSignpost,
    buildWildlifeAndFX: buildWildlifeAndFX,
    makeCuppedPetalGeo: makeCuppedPetalGeo,
    mergeGeos: mergeGeos
  };
})();

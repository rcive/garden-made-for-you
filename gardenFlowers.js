/* Phase 7: dense botanical garden (instanced flower patches, THREE.LOD, no grass) */
(function () {
  "use strict";
  // form, base, tip, height, shape(0 round,1 pointed,2 notched), layers [count,length,width,elevation,curl]
  var R = [[5,.05,.045,1.35,-.3],[5,.075,.065,.95,-.2],[6,.1,.085,.55,-.35],[7,.12,.095,.2,-.5]];
  var SP = {
    pinkRose:["h","#c94f7c","#ffb3cd",.55,0,R], redRose:["h","#6e0b1f","#d9324e",.6,0,R], whiteRose:["h","#e8d9b8","#fffdf6",.52,0,R],
    peony:["h","#d96a96","#ffe0ea",.5,2,[[7,.07,.06,1.3,.2],[9,.1,.08,.85,0],[10,.13,.1,.45,-.3],[8,.15,.12,.1,-.3]]],
    tulip:["h","#f6c28b","#e8648f",.62,1,[[3,.17,.11,1.35,.15],[3,.18,.12,1.15,.2]]],
    lily:["h","#f7d36b","#fff6ee",.72,1,[[3,.2,.075,.95,-1.6],[3,.19,.095,1.1,-1.4]]],
    daisy:["h","#f3ead2","#ffffff",.34,0,[[16,.11,.026,.2,-.2],[12,.085,.022,.45,-.1]]],
    cosmos:["h","#b7357f","#f6a8d2",.58,2,[[8,.13,.08,.25,.1]]],
    mum:["h","#c9744a","#ffd3ae",.45,1,[[12,.06,.022,1.2,.7],[16,.09,.025,.7,.6],[18,.12,.027,.2,.5]]],
    cherry:["c","#e87fa6","#fff0f4",.48,2,[[5,.065,.055,.4,.1]]], peach:["c","#e5705c","#ffd9c4",.44,0,[[5,.07,.058,.55,.1]]],
    jasmine:["c","#f4e9c8","#ffffff",.38,1,[[5,.06,.026,.3,-.3]]], forget:["c","#4a6fd6","#b7d0ff",.24,0,[[5,.038,.034,.25,0]]],
    wild:["c","#e6a21f","#fff0a8",.22,0,[[6,.042,.028,.4,0]]], hydrangea:["b","#7b86d8","#dcd3ff",.48,1,[[4,.048,.042,.3,.1]]],
    lavender:["s","#5d3f9e","#c3a6ee",.66,0,[[4,.03,.022,.7,0]]], bluebell:["d","#3f55b8","#9fb2ff",.45,1,[[6,.07,.034,-1.15,.9]]],
    iris:["h","#3d237f","#a98cf0",.64,0,[[3,.14,.075,1.2,.5],[3,.15,.095,.35,-1.5]]],
    orchid:["h","#8f2f86","#f7d9f5",.55,1,[[3,.13,.05,.35,0],[2,.11,.09,.6,-.2],[1,.08,.06,-.6,1]]],
    lotus:["h","#e36f9f","#fff1e6",.14,1,[[8,.11,.05,1.15,.3],[10,.15,.065,.65,.3],[12,.18,.07,.2,.3]]],
    fantasy:["h","#6a5cff","#ffc4f1",.6,1,[[7,.08,.035,1,.8],[7,.15,.04,.25,1]]]
  };
  var MIX = [["pinkRose","lavender","daisy","jasmine","cherry","mum"],["peony","bluebell","forget","tulip","wild","whiteRose"],
    ["redRose","hydrangea","cosmos","orchid","daisy","forget"],["lily","iris","peach","pinkRose","fantasy","wild"],
    ["lotus","whiteRose","lavender","cherry","peony","jasmine"],["tulip","cosmos","hydrangea","mum","pinkRose","bluebell"]];

  function build(seed, mix, hi, rng) {
    var P = [], N = [], C = [];
    function add(geo, m, col) {
      var g = geo.index ? geo.toNonIndexed() : geo;
      if (m) g.applyMatrix4(m);
      var p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
      for (var i = 0; i < p.count; i++) {
        P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i));
        if (col) C.push(col.r, col.g, col.b); else C.push(c.getX(i), c.getY(i), c.getZ(i));
      }
    }
    function petal(len, wid, el, curl, a, b, shape) {
      var g = new THREE.PlaneGeometry(1, 1, 2, hi ? 3 : 1), p = g.attributes.position, col = [];
      for (var i = 0; i < p.count; i++) {
        var u = p.getX(i) * 2, t = p.getY(i) + .5;
        var w = wid * .5 * (shape === 1 ? Math.sin(Math.PI * (t * .9 + .05)) : Math.sin(Math.PI * (t * .76 + .08)) + t * .15);
        var l = len * t * (shape === 2 && t > .9 && Math.abs(u) < .2 ? .84 : 1), ang = el + curl * t * .6;
        p.setXYZ(i, u * w, l * Math.sin(ang) + u * u * w * .55, l * Math.cos(ang));
        var c = a.clone().lerp(b, Math.min(1, t * 1.15));
        c.multiplyScalar((Math.abs(u) === .5 ? .88 : 1) + (Math.abs(u) === 1 ? .07 : 0)); // veins, lit edges
        col.push(c.r, c.g, c.b);
      }
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      return g;
    }
    var M = function (x, y, z, rx, ry, s) {
      return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, "YXZ")), new THREE.Vector3(s, s, s));
    };
    var green = new THREE.Color("#4f7a48").convertSRGBToLinear(), leaf = new THREE.Color("#628f55").convertSRGBToLinear(), gold = new THREE.Color("#f2c14e").convertSRGBToLinear();
    function head(sp, at, open, s) {
      var a = new THREE.Color(sp[1]).convertSRGBToLinear(), b = new THREE.Color(sp[2]).convertSRGBToLinear();
      var layers = hi ? sp[5] : [sp[5][sp[5].length - 1]];
      layers.forEach(function (L, li) {
        var n = hi ? L[0] : Math.min(5, L[0]), wide = hi ? 1 : Math.max(1, L[0] / n * .8);
        for (var i = 0; i < n; i++) {
          var el = L[3] + (1.45 - L[3]) * (1 - open) + (rng() - .5) * .16;
          add(petal(L[1], L[2] * wide, el, L[4] * open, a, b, sp[4]),
            at.clone().multiply(M(0, li * .004, 0, 0, i / n * 6.283 + li * .7, s)));
        }
      });
      if (hi && open > .5 && sp[0] === "h") for (var k = 0; k < 5; k++) {
        var q = k * 1.256;
        add(new THREE.OctahedronGeometry(k ? .011 : .02),
          at.clone().multiply(M(Math.cos(q) * .018 * (k ? 1 : 0), k ? .045 : .025, Math.sin(q) * .018 * (k ? 1 : 0), 0, 0, s)), gold);
      }
    }
    function leafAt(x, y, z, s) {
      add(petal(.2, .085, .25 + rng() * .5, -.6, green, leaf, 1), M(x, y, z, 0, rng() * 6.283, s));
    }
    var count = hi ? 10 : 6;
    for (var f = 0; f < count; f++) {
      var sp = SP[MIX[mix][(f + (hi ? 0 : seed * 10 | 0)) % 6]], r = Math.sqrt((f + .5) / count) * .68, q = f * 2.4 + seed + rng() * .7;
      var x = Math.cos(q) * r, z = Math.sin(q) * r, h = sp[3] * (.7 + rng() * .45);
      var open = f > 7 ? (f > 8 ? .12 : .55) : .85 + rng() * .15, s = (hi ? 1.45 : 2.3) * (.8 + rng() * .4);
      var top = M(x, h, z, (rng() - .5) * .7, rng() * 6.283, 1);
      var stem = new THREE.CylinderGeometry(.006, .01, h, 3, 1, true); stem.translate(x, h / 2, z);
      add(stem, null, green);
      if (sp[0] === "c" || sp[0] === "b") {
        var m = sp[0] === "b" ? (hi ? 10 : 4) : (hi ? 4 : 2);
        for (var j = 0; j < m; j++) {
          var t = j * 2.4, d = Math.sqrt((j + .3) / m) * .11;
          head(sp, top.clone().multiply(M(Math.cos(t) * d, sp[0] === "b" ? .07 - d * d * 6 : rng() * .05, Math.sin(t) * d, Math.sin(t) * d * 4, -t, 1)), open, s);
        }
      } else if (sp[0] === "s" || sp[0] === "d") {
        for (var k = 0; k < (hi ? 6 : 3); k++) {
          var off = sp[0] === "d" ? .05 : .018, step = hi ? .036 : .07;
          head(sp, M(x + Math.cos(k * 2.4) * off, h - k * step, z + Math.sin(k * 2.4) * off, 0, k * 2, 1), open, s * (.8 + k * .06));
        }
      } else head(sp, top, open, s);
      if (hi) leafAt(x, h * .4, z, 1); leafAt(x, .02, z, hi ? 1.7 : 2.6);
    }
    for (var e = 0; e < (hi ? 7 : 3); e++) {
      var rr = Math.sqrt(rng()) * .7, aa = rng() * 6.283, px = Math.cos(aa) * rr, pz = Math.sin(aa) * rr;
      leafAt(px, .03 + rng() * .08, pz, hi ? 1.6 : 2.6);
      head(SP[e % 3 ? "forget" : "wild"], M(px, .1 + rng() * .1, pz, 0, aa, 1), 1, hi ? 1.5 : 2.8);
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    out.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    out.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
    return out;
  }

  // metres of free space around (x,z); <= 0 means path, pond or structure
  function clearance(x, z, L) {
    var r = Math.hypot(x, z), ax = Math.abs(x), g = L.gazebo;
    function box(x0, x1, z0, z1) { return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)); }
    return Math.min(r - 13.75,
      box(-1.85, 1.85, 9, 37), box(-1.85, 1.85, -22.5, -9),
      box(-29.6, -12.9, -.35, 2.35), box(12.9, 29.6, -.35, 2.35),
      Math.hypot(x - g.x, z - g.z) - g.radius - .5,
      Math.hypot(x - L.signpost.x, z - L.signpost.z) - .7,
      Math.hypot(ax - L.arch.postHalfSpan, z - L.arch.z) - .45);
  }

  function buildDenseGarden(ctx) {
    var S = ctx.S, L = ctx.LAYOUT, track = ctx.track, mob = ctx.isMobile, rng = ctx.T.createRng(70707);
    var mat = track(S.patchBotanicalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: .62, side: THREE.DoubleSide
    }), ctx.shared, { swayAmp: .045, swayFreq: 1.4, sss: .5, glowBoost: .06, heightNorm: .7 }));
    var CELL = 12, sphere = new THREE.Sphere(new THREE.Vector3(0, .6, 0), CELL * .9 + 1.5);
    var geos = [0, 1].map(function (lod) {
      return MIX.map(function (_, i) {
        var g = track(build(i * 1.7, i, lod === 0, ctx.T.createRng(900 + i)));
        g.boundingSphere = sphere; return g;
      });
    });
    var cells = {}, step = mob ? 1.3 : 1.15;
    for (var pass = 0; pass < 2; pass++) for (var gz = -40 + pass * step / 2; gz <= 47; gz += step) for (var gx = -37 + pass * step / 2; gx <= 37; gx += step) {
      var x = gx + (rng() - .5) * step * .8, z = gz + (rng() - .5) * step * .8;
      var free = clearance(x, z, L);
      if (free < .18) continue;
      if (pass && free > 4) continue; // second pass thickens the path borders
      var outer = x < -32 || x > 32 || z < -35 || z > 42;
      if (outer && rng() < .5) continue;
      var bed = L.lanes.some(function (l) {
        return (l.subBeds || [l]).some(function (b) { return x > b.xMin && x < b.xMax && z > b.zMin && z < b.zMax; });
      });
      var s = Math.min(.9 + rng() * .3, free / .82); // shrink at edges so blooms never cross the path
      if (outer) s *= 1.4;
      if (bed) s = Math.min(s, .65); // keep the original bed flowers dominant
      var cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), key = cx + "," + cz;
      var cell = cells[key] || (cells[key] = { x: (cx + .5) * CELL, z: (cz + .5) * CELL, v: {} });
      var vi = (Math.floor(rng() * 3) + Math.abs(cx * 2 + cz)) % MIX.length;
      (cell.v[vi] || (cell.v[vi] = [])).push([x - cell.x, S.getTerrainY(x, z, L) + (bed ? .08 : 0), z - cell.z, s, rng() * 6.283]);
    }
    var d = new THREE.Object3D(), tint = new THREE.Color();
    Object.keys(cells).forEach(function (key) {
      var cell = cells[key], lod = new THREE.LOD();
      lod.position.set(cell.x, 0, cell.z);
      [0, 1, 2].forEach(function (level) {
        var group = new THREE.Group();
        Object.keys(cell.v).forEach(function (vi) {
          var list = cell.v[vi].filter(function (_, i) { return level < 2 || i % 2 === 0; }), inst = track(new THREE.InstancedMesh(geos[level ? 1 : 0][vi], mat, list.length));
          inst.userData.keep = true; inst.receiveShadow = !mob && level === 0;
          list.forEach(function (p, i) {
            d.position.set(p[0], p[1], p[2]); d.rotation.set(0, p[4], 0); d.scale.setScalar(p[3] * (level === 2 && clearance(p[0] + cell.x, p[2] + cell.z, L) > 1.2 ? 1.4 : 1)); d.updateMatrix();
            inst.setMatrixAt(i, d.matrix);
            inst.setColorAt(i, tint.setScalar(.9 + (i * .137 % 1) * .2));
          });
          group.add(inst);
        });
        lod.addLevel(group, [0, mob ? 10 : 18, mob ? 26 : 40][level]);
      });
      ctx.scene.add(lod);
    });
  }
  window.GardenAssets.buildDenseGarden = buildDenseGarden;
})();

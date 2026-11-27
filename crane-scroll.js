/* Scroll-driven crane scene. A lattice-boom crane hoists a shipping container, turns it on the hook, and its doors
   open onto a light that fills the frame and hands over to the page. Everything is real 3D (physically based
   materials, soft shadows, corrugated steel built from geometry) composited over a real port photograph.
   Scroll position is the clock: progress p runs 0..1 across the section.
     0.00-0.26 container is hoisted into view     0.30-0.52 it turns on the hook, camera orbits
     0.60-0.66 locking rods turn                  0.66-0.80 doors swing open
     0.80-0.96 camera travels into the container  0.93-1.00 the light becomes the page background */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

var sec = document.querySelector('.crane');
if (sec) boot();

function boot() {
  var stick = sec.querySelector('.crane-stick'), cv = sec.querySelector('.crane-cv');
  var bg = sec.querySelector('.crane-bg'), veil = sec.querySelector('.crane-veil');
  var caps = [].slice.call(sec.querySelectorAll('.crane-cap')), steps = [].slice.call(sec.querySelectorAll('.crane-steps li'));
  var bar = sec.querySelector('.crane-bar i');
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { sec.remove(); return; }
  sec.classList.add('ready');
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  var scene = new THREE.Scene();
  var pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  var camera = new THREE.PerspectiveCamera(32, 1, 0.5, 400);

  /* ---------- helpers ---------- */
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var prog = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };
  var eio = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var eout = function (x) { return 1 - Math.pow(1 - x, 3); };
  var lerp = function (a, b, x) { return a + (b - a) * x; };
  function hash(x, y) { var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, o) { var s = 0, a = .5, f = 1; for (var i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= .5; } return s; }

  /* weathered paint: streaks, rust at the rails, scratches, optional stencil text */
  function paintTex(w, h, base, text) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d');
    var img = g.createImageData(w, h), d = img.data;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var n = fbm(x * .05, y * .004, 4), m = fbm(x * .008, y * .02, 3), v = y / h;
      var edge = Math.max(0, 1 - Math.min(v, 1 - v) / .07);
      var streak = Math.pow(fbm(x * .18, y * .0035 + 9, 3), 2.2);
      var k = .78 + .4 * n, dirt = clamp(.25 * streak + (v > .8 ? (v - .8) * .9 : 0) * m, 0, .6);
      var r = base[0] * k, gg = base[1] * k, b = base[2] * k;
      r = lerp(r, 70, dirt); gg = lerp(gg, 58, dirt); b = lerp(b, 50, dirt);
      var rust = clamp(edge * (.5 + m), 0, .85);
      r = lerp(r, 150, rust); gg = lerp(gg, 78, rust); b = lerp(b, 40, rust);
      var i = (y * w + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    if (text) text(g, w, h);
    g.globalCompositeOperation = 'destination-out';
    for (var s = 0; s < w * h / 900; s++) { g.fillStyle = 'rgba(0,0,0,' + (Math.random() * .25) + ')'; g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 3, Math.random() * 3); }
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  }
  function grunge(w, h, a, b) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var n = fbm(x * .04, y * .04, 5), k = clamp(.55 + n * .6, 0, 1), i = (y * w + x) * 4;
      d[i] = lerp(a[0], b[0], k); d[i + 1] = lerp(a[1], b[1], k); d[i + 2] = lerp(a[2], b[2], k); d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  }

  /* ---------- materials ---------- */
  var RED = [150, 48, 34];
  var sideTex = paintTex(1536, 384, RED, function (g, w, h) {
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '600 ' + Math.round(h * .24) + 'px Poppins, Arial, sans-serif';
    g.fillText('PORTEC LINK', w * .06, h * .42);
    g.font = '500 ' + Math.round(h * .07) + 'px Arial, sans-serif'; g.fillText('PTLU 402174 0    45G1', w * .06, h * .54);
    g.font = '500 ' + Math.round(h * .045) + 'px Arial, sans-serif';
    g.fillText('MAX GROSS 30480 KGS   TARE 3780 KGS   NET 26700 KGS', w * .62, h * .56);
    g.fillText('CU CAP 67.7 CU.M   2390 CU.FT', w * .62, h * .62);
  });
  var doorTex = paintTex(384, 768, RED, null);
  var mPaint = new THREE.MeshStandardMaterial({ map: sideTex, roughness: .52, metalness: .3, envMapIntensity: .75 });
  var mDoor = new THREE.MeshStandardMaterial({ map: doorTex, roughness: .52, metalness: .3, envMapIntensity: .75 });
  var mFrame = new THREE.MeshStandardMaterial({ color: 0x7f2b1e, roughness: .6, metalness: .35, envMapIntensity: .7 });
  var mDark = new THREE.MeshStandardMaterial({ color: 0x1e1c22, roughness: .55, metalness: .85, envMapIntensity: .8 });
  var mSteel = new THREE.MeshStandardMaterial({ color: 0x9a9ca6, roughness: .32, metalness: .95, envMapIntensity: 1 });
  var mRubber = new THREE.MeshStandardMaterial({ color: 0x131216, roughness: .9, metalness: 0 });
  var gTex = grunge(256, 256, [150, 108, 10], [226, 170, 22]);
  var mBoom = new THREE.MeshStandardMaterial({ map: gTex, roughness: .5, metalness: .4, envMapIntensity: .8 });
  var mRope = new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: .7, metalness: .4 });
  var mHook = new THREE.MeshStandardMaterial({ color: 0x2d2c31, roughness: .45, metalness: .9, envMapIntensity: .9 });
  var mYel = new THREE.MeshStandardMaterial({ map: gTex, roughness: .5, metalness: .35 });

  /* ---------- geometry ---------- */
  /* corrugated sheet: wave along x, extruded along y, crests toward +z, flat-shaded trapezoid ribs */
  function corrugated(len, hgt, P, depth) {
    var prof = [[0, 0], [.22, 0], [.32, 1], [.68, 1], [.78, 0], [1, 0]], n = Math.round(len / P), L = n * P;
    var pos = [], nor = [], uv = [];
    for (var i = 0; i < n; i++) for (var k = 0; k < prof.length - 1; k++) {
      var x0 = (i + prof[k][0]) * P, z0 = prof[k][1] * depth, x1 = (i + prof[k + 1][0]) * P, z1 = prof[k + 1][1] * depth;
      var ex = x1 - x0, ez = z1 - z0, nl = Math.hypot(ex, ez) || 1, nx = -ez / nl * -1, nz = ex / nl;
      var nrm = [ -ez / nl, 0, ex / nl ]; if (nrm[2] < 0) { nrm = [-nrm[0], 0, -nrm[2]]; }
      var q = [[x0, 0, z0], [x1, 0, z1], [x1, hgt, z1], [x0, 0, z0], [x1, hgt, z1], [x0, hgt, z0]];
      q.forEach(function (v) { pos.push(v[0], v[1], v[2]); nor.push(nrm[0], nrm[1], nrm[2]); uv.push(v[0] / L, v[1] / hgt); });
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.userData.len = L; return g;
  }
  function box(w, h, d, mat, x, y, z) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
  function cyl(r, h, seg, mat) { var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.castShadow = true; return m; }

  /* container, 40 ft: length along x, door end at +x */
  var L = 12.19, H = 2.59, W = 2.44, hw = H - .3;
  var ctr = new THREE.Group();
  var sg = corrugated(12.0, hw, .3, .036);
  var s1 = new THREE.Mesh(sg, mPaint); s1.position.set(-6, -hw / 2, W / 2 - .06); s1.castShadow = s1.receiveShadow = true; ctr.add(s1);
  var s2 = new THREE.Mesh(sg, mPaint); s2.rotation.y = Math.PI; s2.position.set(6, -hw / 2, -(W / 2 - .06)); s2.castShadow = s2.receiveShadow = true; ctr.add(s2);
  var rg = corrugated(12.0, W - .3, .3, .04), roof = new THREE.Mesh(rg, mFrame);
  roof.rotation.x = -Math.PI / 2; roof.position.set(-6, H / 2 - .13, (W - .3) / 2); roof.castShadow = roof.receiveShadow = true; ctr.add(roof);
  var eg = corrugated(2.1, hw, .3, .036), rear = new THREE.Mesh(eg, mFrame);
  rear.rotation.y = -Math.PI / 2; rear.position.set(-(L / 2 - .1), -hw / 2, -1.05); rear.castShadow = rear.receiveShadow = true; ctr.add(rear);
  [1, -1].forEach(function (sy) { [1, -1].forEach(function (sz) {
    ctr.add(box(L, .15, .16, mFrame, 0, sy * (H / 2 - .075), sz * (W / 2 - .08)));            /* long rails */
    ctr.add(box(.16, .15, W, mFrame, sy * (L / 2 - .08), H / 2 - .075, 0));                    /* end head */
    ctr.add(box(.16, .15, W, mFrame, sy * (L / 2 - .08), -(H / 2 - .075), 0));                 /* end sill */
    ctr.add(box(.16, H, .16, mFrame, sy * (L / 2 - .08), 0, sz * (W / 2 - .08)));              /* corner posts */
    [1, -1].forEach(function (yy) { ctr.add(box(.2, .14, .2, mDark, sy * (L / 2 - .1), yy * (H / 2 - .07), sz * (W / 2 - .1))); }); /* corner castings */
  }); });
  /* underside: steel floor plate and cross-members, so the container is solid when seen from below */
  var mUnder = new THREE.MeshStandardMaterial({ color: 0x4a4650, roughness: .75, metalness: .5, envMapIntensity: .9 });
  ctr.add(box(L - .3, .05, W - .3, mUnder, 0, -H / 2 + .04, 0));
  for (var ci = -5; ci <= 5; ci++) ctr.add(box(.12, .11, W - .3, mUnder, ci * 1.1, -H / 2 + .1, 0));
  /* interior: a tunnel that turns to light at the far end */
  var gc = document.createElement('canvas'); gc.width = 256; gc.height = 4; var gg = gc.getContext('2d'), gr = gg.createLinearGradient(256, 0, 0, 0);
  gr.addColorStop(0, '#14101c'); gr.addColorStop(.35, '#2a2236'); gr.addColorStop(.8, '#cfc6e6'); gr.addColorStop(1, '#f7f6fa'); gg.fillStyle = gr; gg.fillRect(0, 0, 256, 4);
  var gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
  var mTunnel = new THREE.MeshBasicMaterial({ map: gt, toneMapped: false, side: THREE.FrontSide });
  var tn = new THREE.Group(), iw = W - .26, ih = H - .3, il = L - .3;
  var fl = new THREE.Mesh(new THREE.PlaneGeometry(il, iw), mTunnel); fl.rotation.x = -Math.PI / 2; fl.position.y = -ih / 2; tn.add(fl);
  var ce = new THREE.Mesh(new THREE.PlaneGeometry(il, iw), mTunnel); ce.rotation.x = Math.PI / 2; ce.position.y = ih / 2; tn.add(ce);
  var wl = new THREE.Mesh(new THREE.PlaneGeometry(il, ih), mTunnel); wl.position.z = -iw / 2; tn.add(wl);
  var gtR = gt.clone(); gtR.needsUpdate = true; gtR.wrapS = THREE.RepeatWrapping; gtR.repeat.x = -1; gtR.offset.x = 1;
  var mTunnelR = new THREE.MeshBasicMaterial({ map: gtR, toneMapped: false });
  var wr = new THREE.Mesh(new THREE.PlaneGeometry(il, ih), mTunnelR); wr.rotation.y = Math.PI; wr.position.z = iw / 2; tn.add(wr);
  var bk = new THREE.Mesh(new THREE.PlaneGeometry(iw, ih), new THREE.MeshBasicMaterial({ color: new THREE.Color('#f7f6fa'), toneMapped: false })); bk.rotation.y = Math.PI / 2; bk.position.x = -il / 2; tn.add(bk);
  ctr.add(tn);
  /* doors with locking rods and hinges */
  var dg = corrugated(1.14, hw, .19, .03), dg2 = dg.clone(); dg2.translate(-dg.userData.len, 0, 0);
  function door(right) {
    var grp = new THREE.Group(), p = new THREE.Mesh(right ? dg : dg2, mDoor); p.rotation.y = Math.PI / 2; p.position.y = -hw / 2; p.castShadow = p.receiveShadow = true; grp.add(p);
    var sgn = right ? -1 : 1, rods = [];
    [.28, .86].forEach(function (zz) {
      var rg2 = new THREE.Group(); rg2.position.set(.06, 0, sgn * zz); var rd = cyl(.018, hw + .12, 10, mSteel); rg2.add(rd);
      var hd = box(.03, .05, .36, mSteel, .02, .0, 0); hd.position.set(.03, -.05, 0); rg2.add(hd);
      rg2.add(box(.05, .07, .1, mDark, .0, hw / 2, 0), box(.05, .07, .1, mDark, 0, -hw / 2, 0)); grp.add(rg2); rods.push(rg2);
    });
    grp.userData.rods = rods; return grp;
  }
  var dR = door(true), dL = door(false);
  dR.position.set(L / 2 - .06, 0, W / 2 - .09); dL.position.set(L / 2 - .06, 0, -(W / 2 - .09)); ctr.add(dR, dL);
  [.9, .3, -.3, -.9].forEach(function (yy) { [1, -1].forEach(function (s) { var h = cyl(.03, .2, 10, mDark); h.position.set(L / 2 - .03, yy, s * (W / 2 - .09)); ctr.add(h); }); });
  ctr.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  tn.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

  /* lattice boom: triangular section, chords, frames and zig-zag diagonals */
  function tube(a, b, r, seg) {
    var g = new THREE.CylinderGeometry(r, r, 1, seg || 6), d = new THREE.Vector3().subVectors(b, a), len = d.length();
    var m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, len, 1));
    g.applyMatrix4(m); return g;
  }
  function lattice(len, w0, w1, bays) {
    var parts = [], pt = function (x, k) { var w = lerp(w0, w1, x / len), R = w / Math.sqrt(3); return [new THREE.Vector3(x, R, 0), new THREE.Vector3(x, -R / 2, w / 2), new THREE.Vector3(x, -R / 2, -w / 2)][k]; };
    for (var i = 0; i < bays; i++) {
      var x0 = i * len / bays, x1 = (i + 1) * len / bays, r = lerp(.2, .1, i / bays);
      for (var k = 0; k < 3; k++) {
        parts.push(tube(pt(x0, k), pt(x1, k), r, 8));
        var k2 = (k + 1) % 3; parts.push(tube(pt(x1, k), pt(x1, k2), r * .55, 6));
        parts.push(i % 2 ? tube(pt(x0, k), pt(x1, k2), r * .5, 6) : tube(pt(x0, k2), pt(x1, k), r * .5, 6));
      }
    }
    return mergeGeometries(parts);
  }
  var PV = new THREE.Vector3(34, -9, -6), BL = 48;
  var boom = new THREE.Mesh(lattice(BL, 3.4, 1.5, 34), mBoom); boom.castShadow = boom.receiveShadow = true; scene.add(boom);
  var head = new THREE.Group(); head.add(box(1.4, 1.5, 1.7, mYel, .4, 0, 0)); var shL = cyl(.55, .25, 24, mHook); shL.rotation.x = Math.PI / 2; shL.position.set(.9, -.3, .5); head.add(shL);
  var shR = shL.clone(); shR.position.z = -.5; head.add(shR); boom.add(head); head.position.set(BL, 0, 0);

  /* the hanging assembly: pivots at the boom tip */
  var hang = new THREE.Group(); scene.add(hang);
  var ropeG = new THREE.CylinderGeometry(1, 1, 1, 6), ropes = [0, 1].map(function () { var m = new THREE.Mesh(ropeG, mRope); m.castShadow = true; hang.add(m); return m; });
  var block = new THREE.Group(); block.add(box(.9, 1.5, .5, mHook, 0, 0, 0), box(.95, 1.55, .08, mYel, 0, 0, .3), box(.95, 1.55, .08, mYel, 0, 0, -.3));
  var sw = cyl(.14, .4, 12, mSteel); sw.position.y = -.95; block.add(sw);
  var hk = new THREE.Mesh(new THREE.TorusGeometry(.34, .09, 12, 32, Math.PI * 1.35), mHook); hk.position.y = -1.35; hk.rotation.z = Math.PI * .83; hk.castShadow = true; block.add(hk);
  var ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .05, 10, 24), mSteel); ring.position.y = -1.75; block.add(ring);
  hang.add(block);
  var slingG = new THREE.CylinderGeometry(1, 1, 1, 6), slings = [0, 1, 2, 3].map(function () { var m = new THREE.Mesh(slingG, mSteel); m.castShadow = true; hang.add(m); return m; });
  var shackles = [0, 1, 2, 3].map(function () { var m = new THREE.Mesh(new THREE.TorusGeometry(.1, .035, 8, 16), mSteel); hang.add(m); return m; });
  hang.add(ctr);

  /* light */
  var hemi = new THREE.HemisphereLight(0xdfe6f2, 0x5a5560, .55); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff3e4, 2.5); sun.position.set(-12, 26, 18); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -16; sun.shadow.camera.right = 16; sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -10;
  sun.shadow.camera.near = 5; sun.shadow.camera.far = 80; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun); scene.add(sun.target);
  var fill = new THREE.DirectionalLight(0xdfe8ff, .5); fill.position.set(14, 6, 10); scene.add(fill);
  var inner = new THREE.PointLight(0xf1ecff, 0, 16, 1.4); ctr.add(inner); inner.position.set(-1, 0, 0);

  /* ---------- the sequence ---------- */
  var sway = 0, swayV = 0, lastP = 0, lastT = performance.now(), prevTipX = 0, fitR = 28;
  var tmp = new THREE.Vector3();
  function place(mesh, a, b, r) {
    var d = tmp.subVectors(b, a), len = d.length(); mesh.position.copy(a).add(b).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); mesh.scale.set(r, len, r);
  }
  var SL = 3.4;
  function frame(p, dt, speed) {
    /* hoist, turn, open */
    var up = eout(prog(p, 0, .26)), yaw = -Math.PI / 2 * eio(prog(p, .30, .52));
    var rodA = eio(prog(p, .60, .66)), open = eio(prog(p, .66, .80)), dolly = eio(prog(p, .80, .96));
    var cy = lerp(-5.2, 8.2, up);                                   /* container centre height */
    var a = (lerp(41, 47, eio(prog(p, .1, .55)))) * Math.PI / 180;  /* boom luffs, which moves the tip sideways */
    var T = new THREE.Vector3(PV.x - BL * Math.cos(a), PV.y + BL * Math.sin(a), PV.z);
    /* pendulum: lags the tip, then settles */
    var vx = dt > 0 ? (T.x - prevTipX) / dt : 0; prevTipX = T.x;
    var target = clamp(-vx * .05, -.14, .14) - speed * .012;
    var w0 = 1.7, zeta = .16;
    swayV += (-w0 * w0 * (sway - target) - 2 * zeta * w0 * swayV) * dt; sway += swayV * dt;
    var idle = .0035 * Math.sin(performance.now() * .0009);
    var th = sway + idle;
    var below = SL + H / 2 + 1.75 + .75;                            /* tip to container top = rope + block + slings */
    var hookTopY = cy + H / 2 + SL + 1.75 + .75, ropeLen = Math.max(1, (T.y - hookTopY) / Math.cos(th));
    /* boom */
    boom.position.copy(PV); boom.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(T.x - PV.x, T.y - PV.y, 0).normalize());
    hang.position.copy(T); hang.rotation.z = th;
    ropes[0].position.set(0, -ropeLen / 2, .35); ropes[0].scale.set(.04, ropeLen, .04); ropes[1].position.set(0, -ropeLen / 2, -.35); ropes[1].scale.set(.04, ropeLen, .04);
    block.position.set(0, -ropeLen - .75, 0); block.rotation.y = yaw;
    var ringY = -ropeLen - .75 - 1.75;
    ctr.position.set(0, ringY - SL - H / 2, 0); ctr.rotation.y = yaw; ctr.rotation.x = sway * .25;
    /* slings from the ring to the four top corner castings */
    var k = 0, ringP = new THREE.Vector3(0, ringY, 0);
    [1, -1].forEach(function (sx) { [1, -1].forEach(function (sz) {
      var X = sx * (L / 2 - .1), Z = sz * (W / 2 - .1), c = Math.cos(yaw), s = Math.sin(yaw);
      var corner = new THREE.Vector3(X * c + Z * s, ctr.position.y + H / 2 + .02, -X * s + Z * c);
      place(slings[k], ringP, corner, .022); shackles[k].position.copy(corner); k++;
    }); });
    /* locking rods, then doors */
    dR.userData.rods.concat(dL.userData.rods).forEach(function (r) { r.rotation.y = -Math.PI / 2 * rodA; });
    dR.rotation.y = -1.95 * open; dL.rotation.y = 1.95 * open;
    inner.intensity = 38 * open;
    /* camera: low and looking up, orbiting; then into the container */
    var ly = ctr.position.y, cx = T.x - ly * Math.sin(th), cyw = T.y + ly * Math.cos(th);   /* container centre in world */
    var cen = new THREE.Vector3(cx, cyw, 0);
    var az = lerp(-.34, .2, eio(prog(p, 0, .62)));
    var tgt = new THREE.Vector3(cx, lerp(5.5, cen.y + .4, eout(prog(p, 0, .3))), 0);
    var r = fitR - 3 * eio(prog(p, .2, .8));
    var pos = new THREE.Vector3(tgt.x + Math.sin(az) * r, 3.4 + (cen.y - 5) * .12, tgt.z + Math.cos(az) * r);
    if (dolly > 0) {
      var d0 = new THREE.Vector3(cen.x, cen.y, 4.6), d1 = new THREE.Vector3(cen.x, cen.y, -4.2);
      var inFront = pos.clone().lerp(d0, clamp(dolly * 2.2, 0, 1));
      pos = inFront.lerp(d1, clamp((dolly - .45) / .55, 0, 1)); pos.y = lerp(pos.y, cen.y, clamp(dolly * 2, 0, 1));
      tgt = new THREE.Vector3(cen.x, lerp(tgt.y, cen.y, clamp(dolly * 2, 0, 1)), lerp(0, -9, dolly));
    }
    camera.position.copy(pos); camera.lookAt(tgt);
    sun.target.position.set(cen.x, cen.y, 0);
    /* page layers */
    bg.style.transform = 'translate3d(0,' + (-p * 4).toFixed(2) + '%,0) scale(' + (1.12 + p * .03).toFixed(3) + ')';
    veil.style.opacity = prog(p, .93, 1).toFixed(3);
    caps.forEach(function (c) { var a0 = +c.dataset.a, a1 = +c.dataset.b; c.style.opacity = clamp(Math.min(prog(p, a0, a0 + .04), 1 - prog(p, a1 - .05, a1)), 0, 1).toFixed(3); c.style.transform = 'translateY(' + ((1 - clamp(Math.min(prog(p, a0, a0 + .04), 1 - prog(p, a1 - .05, a1)), 0, 1)) * 16).toFixed(1) + 'px)'; });
    steps.forEach(function (s, i) { var lo = [0, .3, .6][i], hi = [.3, .6, 1.01][i]; s.classList.toggle('on', p >= lo && p < hi); });
    if (bar) bar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
  }

  /* ---------- sizing and loop ---------- */
  function size() {
    var w = stick.clientWidth, h = stick.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h;
    var vf = camera.fov * Math.PI / 180, need = (L / 2 * 1.15) / (Math.tan(vf / 2) * camera.aspect);
    fitR = Math.max(28, need); camera.updateProjectionMatrix();
  }
  size(); addEventListener('resize', size);
  var shown = 0, target = 0, visible = true, forced = null;
  function progress() {
    var r = sec.getBoundingClientRect(), span = r.height - innerHeight; return clamp(-r.top / span, 0, 1);
  }
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { rootMargin: '20% 0px' }).observe(sec);
  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible) return;
    var dt = Math.min((now - lastT) / 1000, .05); lastT = now;
    target = forced !== null ? forced : progress(); var before = shown; shown += (target - shown) * (1 - Math.exp(-dt * 9));
    if (Math.abs(target - shown) < .0003) shown = target;
    var speed = dt > 0 ? (shown - before) / dt : 0;
    frame(shown, dt, speed); renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);
  window.__crane = { seek: function (p) { forced = p; shown = target = p; sway = swayV = 0; frame(p, 0, 0); renderer.render(scene, camera); return renderer.info.render.triangles; }, release: function () { forced = null; }, renderer: renderer, scene: scene };
}

/* Crane intro. One pure render(t) draws every frame from a time value, so any moment can be checked.
   Sequence (seconds): 0 to 1.2 hook lowers, 1.2 to 1.8 slings take the load, 1.7 to 2.6 container lifts,
   2.4 to 4.0 boom luffs and the container swings toward centre, 2.9 to 4.2 it turns on the cable to show its doors,
   4.5 to 5.5 doors open, 5.4 to 6.6 camera pushes into the opening, 6.3 to 6.9 the page shows through. */
(function () {
  var q = new URLSearchParams(location.search);
  var seen = false;
  try { seen = sessionStorage.getItem('ptl-intro') === '1'; } catch (e) {}
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var isHome = !!document.querySelector('.hero');
  var DUR = 6.9;
  var el = null, raf = 0, t0 = 0, running = false;

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function prog(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function eio(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function eout(x) { return 1 - Math.pow(1 - x, 3); }
  function ein(x) { return x * x * x; }
  function lerp(a, b, x) { return a + (b - a) * x; }

  // fixed scene geometry (stage is 1600 x 900)
  var P = { x: 1250, y: 606 };            // boom pivot
  var GROUND = 778;
  var CL = 480, CH = 170, CW = 170;       // container length, height, width
  var SL = 130;                           // sling drop from hook to container top
  var DEG = Math.PI / 180;

  // time-driven state
  function state(t) {
    var a = lerp(30, 52, eio(prog(t, 2.4, 4.0)));              // boom elevation, degrees
    var L = lerp(740, 700, eio(prog(t, 2.4, 4.0)));            // boom length
    var cl = t < 1.2 ? lerp(110, 238, eout(prog(t, 0, 1.2))) :
             lerp(238, 150, eio(prog(t, 1.7, 2.6)));           // cable length
    return { a: a, L: L, cl: cl };
  }
  function tipOf(s) {
    var th = (180 + s.a) * DEG;
    return { x: P.x + s.L * Math.cos(th), y: P.y + s.L * Math.sin(th), th: th };
  }

  var refs = {};
  function build() {
    el = document.createElement('div');
    el.className = 'ptl'; el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'A crane lifts a shipping container and its doors open onto the site');
    var side = function (cls) {
      return '<div class="face side ' + cls + '"><i class="cc a"></i><i class="cc b"></i><i class="cc c"></i><i class="cc d"></i><span class="lbl">PORTEC LINK</span><span class="code">PTLU 402174 0 &nbsp; 45G1</span></div>';
    };
    var corners = '<i class="cc a"></i><i class="cc b"></i><i class="cc c"></i><i class="cc d"></i>';
    var door = '<div class="door dl"><i class="r1"></i><i class="r2"></i><b></b></div><div class="door dr"><i class="r1"></i><i class="r2"></i><b></b></div>';
    var logo = (window.PTL_LOGO || 'media/img/logo.png');
    el.innerHTML =
      '<div id="ptl-fit"><div id="ptl-cam">' +
      '<svg id="ptl-svg" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="-3000" y="' + GROUND + '" width="7600" height="1400" fill="#ebe8f2"/>' +
      '<rect x="-3000" y="' + (GROUND - 1) + '" width="7600" height="2" fill="#d9d4e6"/>' +
      '<ellipse id="shC" cx="640" cy="' + (GROUND + 4) + '" rx="250" ry="12" fill="#1e1a2e" opacity=".22"/>' +
      '<ellipse cx="1262" cy="' + (GROUND + 4) + '" rx="330" ry="14" fill="#1e1a2e" opacity=".2"/>' +
      crane() +
      '<g id="boom"></g><line id="cyl" stroke="#8f8aa3" stroke-width="12" stroke-linecap="round"/><line id="cyl2" stroke="#d9d6e3" stroke-width="5" stroke-linecap="round"/>' +
      '<g id="slings" stroke="#2f2a3d" stroke-width="2.2" opacity="0"></g>' +
      '<line id="cable" stroke="#1d1a28" stroke-width="3"/>' +
      '<g id="hook"><rect x="-15" y="-22" width="30" height="44" rx="6" fill="#2f2a3d"/><circle cx="0" cy="-10" r="7" fill="#8f8aa3"/><path d="M-9 22 q-2 22 14 22 q12 -1 9 -14" fill="none" stroke="#2f2a3d" stroke-width="6" stroke-linecap="round"/></g>' +
      '</svg>' +
      '<div class="cper" id="cper"><div class="cwrap" id="cwrap"><div class="cbox" id="cbox">' +
      side('s-front') + side('s-back') + '<div class="face top"></div>' +
      '<div class="face end e-door">' + corners + '<div class="hole" id="hole"><div class="int" id="int"><img alt="" src="' + logo + '"></div></div>' + door + '</div>' +
      '<div class="face end e-back">' + corners + '</div>' +
      '</div></div></div>' +
      '</div></div>';
    document.body.appendChild(el);
    refs.fit = el.querySelector('#ptl-fit'); refs.cam = el.querySelector('#ptl-cam');
    refs.boom = el.querySelector('#boom'); refs.cyl = el.querySelector('#cyl'); refs.cyl2 = el.querySelector('#cyl2');
    refs.cable = el.querySelector('#cable'); refs.hook = el.querySelector('#hook'); refs.slings = el.querySelector('#slings');
    refs.cper = el.querySelector('#cper'); refs.cwrap = el.querySelector('#cwrap'); refs.cbox = el.querySelector('#cbox');
    refs.sh = el.querySelector('#shC'); refs.cbox.style.setProperty('--glow', 0);
    el.style.setProperty('--glow', 0);
    boomParts();
    fit(); addEventListener('resize', fit);
  }

  function crane() {
    var y = '#f1c232', yd = '#d4a017', k = '#2f2a3d';
    var wheel = function (x) {
      return '<circle cx="' + x + '" cy="742" r="36" fill="#1d1a28"/><circle cx="' + x + '" cy="742" r="19" fill="#8f8aa3"/><circle cx="' + x + '" cy="742" r="7" fill="#3a3548"/>';
    };
    return '' +
      // outriggers
      '<polygon points="1080,720 1040,' + GROUND + ' 1066,' + GROUND + ' 1112,720" fill="#3a3548"/><rect x="1020" y="' + (GROUND - 8) + '" width="64" height="8" rx="2" fill="#1d1a28"/>' +
      '<polygon points="1440,720 1480,' + GROUND + ' 1506,' + GROUND + ' 1470,720" fill="#3a3548"/><rect x="1462" y="' + (GROUND - 8) + '" width="64" height="8" rx="2" fill="#1d1a28"/>' +
      // chassis
      '<rect x="1000" y="692" width="520" height="46" rx="8" fill="' + k + '"/>' +
      '<rect x="1000" y="722" width="520" height="8" fill="#1d1a28"/>' +
      wheel(1090) + wheel(1180) + wheel(1400) + wheel(1480) +
      // superstructure and counterweight
      '<rect x="1104" y="598" width="336" height="98" rx="10" fill="' + y + '"/>' +
      '<rect x="1104" y="670" width="336" height="26" rx="6" fill="' + yd + '"/>' +
      '<rect x="1400" y="586" width="126" height="110" rx="10" fill="' + yd + '"/>' +
      '<g stroke="#b88a10" stroke-width="3"><line x1="1420" y1="610" x2="1506" y2="610"/><line x1="1420" y1="630" x2="1506" y2="630"/><line x1="1420" y1="650" x2="1506" y2="650"/></g>' +
      // cab
      '<path d="M996 692 L996 648 Q996 628 1016 628 L1108 628 L1108 692 Z" fill="' + y + '"/>' +
      '<path d="M1010 646 L1096 646 L1096 678 L1010 678 Z" fill="#d6d3df"/>' +
      '<path d="M1010 646 L1052 646 L1010 678 Z" fill="#ffffff" opacity=".35"/>' +
      '<rect x="996" y="684" width="112" height="8" fill="' + yd + '"/>' +
      '<rect x="1130" y="612" width="18" height="40" rx="4" fill="#3a3548"/>' +
      // pivot
      '<circle cx="' + P.x + '" cy="' + P.y + '" r="26" fill="#3a3548"/>';
  }

  function boomParts() {
    refs.base = mk('rect', { y: -30, width: 330, height: 60, rx: 4, fill: '#f1c232' });
    refs.baseD = mk('rect', { y: 16, width: 330, height: 14, fill: '#d4a017' });
    refs.mid = mk('rect', { y: -24, height: 48, width: 320, rx: 3, fill: '#e7b72a' });
    refs.midD = mk('rect', { y: 12, height: 12, width: 320, fill: '#c99a14' });
    refs.tip = mk('rect', { y: -18, height: 36, width: 300, rx: 3, fill: '#dbaa1e' });
    refs.j1 = mk('rect', { y: -32, width: 10, height: 64, fill: '#2f2a3d' });
    refs.j2 = mk('rect', { y: -26, width: 9, height: 52, fill: '#2f2a3d' });
    refs.sheave = mk('circle', { cy: 0, r: 15, fill: '#2f2a3d' });
    refs.sheave2 = mk('circle', { cy: 0, r: 6, fill: '#8f8aa3' });
    [refs.base, refs.baseD, refs.mid, refs.midD, refs.tip, refs.j1, refs.j2, refs.sheave, refs.sheave2].forEach(function (n) { refs.boom.appendChild(n); });
  }
  function mk(tag, attrs) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }
  function set(n, o) { Object.keys(o).forEach(function (k) { n.setAttribute(k, o[k]); }); }

  function fit() {
    var vw = innerWidth, vh = innerHeight;
    refs.fitScale = Math.max(vw / 1600, .42 * vh / 900);
    render(refs.t || 0);
  }

  function render(t) {
    refs.t = t;
    var s = state(t), tip = tipOf(s);
    var th = tip.th, deg = 180 + s.a;
    // boom
    refs.boom.setAttribute('transform', 'translate(' + P.x + ' ' + P.y + ') rotate(' + deg + ')');
    var e = (s.L - 680) / 190;
    var midX = 190 + 95 * e, tipX = 380 + 190 * e;
    set(refs.base, { x: 0 }); set(refs.baseD, { x: 0 });
    set(refs.mid, { x: midX }); set(refs.midD, { x: midX });
    set(refs.tip, { x: tipX, width: s.L - tipX });
    set(refs.j1, { x: midX - 4 }); set(refs.j2, { x: tipX - 4 });
    set(refs.sheave, { cx: s.L - 6 }); set(refs.sheave2, { cx: s.L - 6 });
    // luffing cylinder from the body to a point on the boom
    var cx1 = P.x - 30, cy1 = P.y + 38, d = 190;
    var cx2 = P.x + d * Math.cos(th), cy2 = P.y + d * Math.sin(th) + 14;
    set(refs.cyl, { x1: cx1, y1: cy1, x2: cx2, y2: cy2 }); set(refs.cyl2, { x1: cx1, y1: cy1, x2: cx2, y2: cy2 });
    // hook, cable, container hang from the boom tip
    var hx = tip.x, hy = tip.y + s.cl;
    // sway: pendulum lag from tip speed, plus damped swing after each move
    var dt = .02, vx = (tipOf(state(t + dt)).x - tipOf(state(t - dt)).x) / (2 * dt);
    var lag = clamp(-vx * .00055, -.12, .12) * (t > 2.3 ? 1 : 0);
    var liftSw = t > 1.7 ? .07 * Math.sin(6.2 * (t - 1.7)) * Math.exp(-(t - 1.7) * 1.3) * prog(t, 1.7, 1.95) : 0;
    var endSw = t > 4.0 ? .07 * Math.sin(5.2 * (t - 4.0)) * Math.exp(-(t - 4.0) * 1.5) : 0;
    var sw = (lag + liftSw + endSw) * (t < 5.4 ? 1 : Math.max(0, 1 - (t - 5.4) / .6));
    set(refs.cable, { x1: tip.x, y1: tip.y, x2: hx, y2: hy - 22 });
    refs.hook.setAttribute('transform', 'translate(' + hx + ' ' + hy + ')');
    // container box turn on the cable
    var ry = -90 * eio(prog(t, 2.5, 3.8)) + (t > 3.8 ? 3 * Math.sin(7 * (t - 3.8)) * Math.exp(-(t - 3.8) * 2.2) : 0);
    refs.cper.style.transform = 'translate(' + hx + 'px,' + hy + 'px)';
    refs.cwrap.style.transform = 'rotateZ(' + (sw / DEG) + 'deg)';
    refs.cbox.style.transform = 'translateY(' + (SL + CH / 2) + 'px) rotateY(' + ry + 'deg)';
    // slings to the four top corners
    var rr = ry * DEG, sg = [];
    var cxs = hx + Math.sin(sw) * 0, pts = [];
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
      var X = c[0] * CL / 2 * .92, Z = c[1] * CW / 2;
      var px = X * Math.cos(rr) + Z * Math.sin(rr), pz = -X * Math.sin(rr) + Z * Math.cos(rr);
      var lx = px, ly = SL;
      var wx = hx + lx * Math.cos(sw) - ly * Math.sin(sw), wy = hy + lx * Math.sin(sw) + ly * Math.cos(sw);
      pts.push([wx, wy, pz]);
    });
    refs.slings.innerHTML = pts.map(function (p) {
      return '<line x1="' + hx + '" y1="' + (hy + 14) + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" opacity="' + (p[2] < 0 ? .45 : 1) + '"/>';
    }).join('');
    refs.slings.setAttribute('opacity', clamp(prog(t, .9, 1.3), 0, 1));
    // contact shadow follows the load
    var lift = Math.max(0, (SL + CH + hy) * 0 + (GROUND - (hy + SL + CH)));
    var cxMid = hx + Math.sin(sw) * (SL + CH / 2);
    set(refs.sh, { cx: cxMid, rx: 250 * (1 - Math.min(lift / 700, .5)), opacity: .22 * (1 - Math.min(lift / 400, .8)) });
    // doors and light
    var open = eio(prog(t, 4.5, 5.5));
    refs.cbox.style.setProperty('--dl', (-112 * open) + 'deg');
    refs.cbox.style.setProperty('--dr', (112 * open) + 'deg');
    refs.cbox.style.setProperty('--glow', clamp(open * 1.15, 0, 1));
    // camera push-in toward the door centre
    var fa = 1 + (CL / 2 / (1700 - CL / 2)) * Math.abs(ry) / 90;
    var ccx = hx + Math.sin(sw) * (SL + CH / 2) * fa, ccy = hy + Math.cos(sw) * (SL + CH / 2) * fa;
    var p = eio(prog(t, 5.4, 6.6));
    refs.cbox.style.setProperty('--lg', (1 - prog(p, .3, .7)).toFixed(3));
    var S = 1 + 10 * Math.pow(p, 2.2);
    refs.cam.style.transformOrigin = ccx + 'px ' + ccy + 'px';
    refs.cam.style.transform = 'translate(' + ((800 - ccx) * p).toFixed(1) + 'px,' + ((450 - ccy) * p).toFixed(1) + 'px) scale(' + S.toFixed(3) + ')';
    var fs = refs.fitScale || 1;
    refs.fit.style.transform = 'scale(' + fs.toFixed(4) + ')';
    // fade in at the start, reveal the page at the end
    var fin = clamp(prog(t, 0, .35), 0, 1), fout = 1 - eio(prog(t, 6.2, 6.9));
    el.style.opacity = Math.min(fin, fout);
    var bright = prog(t, 6.0, 6.5);
    el.style.background = bright > 0 ? 'rgb(' + [246, 244, 250].map(function (v) { return Math.round(v); }).join(',') + ')' : '#f6f4fa';
  }

  function finish() {
    running = false; cancelAnimationFrame(raf);
    try { sessionStorage.setItem('ptl-intro', '1'); } catch (e) {}
    if (el) { el.remove(); el = null; }
    var sk = document.querySelector('.ptl-skip'); if (sk) sk.remove();
    var cp = document.querySelector('.ptl-cap'); if (cp) cp.remove();
    document.body.classList.remove('ptl-lock');
    removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish(); }

  function play() {
    if (el) finish();
    build();
    document.body.classList.add('ptl-lock');
    var sk = document.createElement('button');
    sk.className = 'ptl-skip'; sk.type = 'button'; sk.textContent = 'Skip intro'; sk.addEventListener('click', finish);
    document.body.appendChild(sk); addEventListener('keydown', onKey);
    running = true; t0 = performance.now(); render(0);
    (function loop(now) {
      if (!running) return;
      var t = (now - t0) / 1000; render(t);
      if (t >= DUR) { finish(); return; }
      raf = requestAnimationFrame(loop);
    })(t0);
  }

  window.PTL_INTRO = { play: play, seek: function (t) { if (!el) { build(); document.body.classList.add('ptl-lock'); } running = false; render(t); }, end: finish };

  function addReplay() {
    var base = document.querySelector('.p4-ft .base'); if (!base || base.querySelector('.ptl-replay')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ptl-replay'; b.textContent = 'Replay intro';
    b.addEventListener('click', function () { scrollTo(0, 0); play(); }); base.appendChild(b);
  }

  if (!isHome) return;
  addReplay();
  if (reduce || q.has('nointro')) return;
  if (!seen || q.has('intro')) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', play); else play();
  }
})();

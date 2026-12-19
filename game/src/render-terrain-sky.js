// TAILWIND THIEF — render-terrain-sky.js
// Chase-camera projection and the painted world: dawn sky, sun, drifting
// clouds, a living sea, six recognisable islands with beaches, hills, towns,
// trees, a volcano and a lighthouse, plus runways and glowing ring gates.
// Everything is drawn from the same projection so the world holds together.

var TT = window.TT || (window.TT = {});

// Camera sits behind and above the pilot, looking along the nose.
TT.makeCamera = function (p, width, height) {
  var fx = Math.sin(p.heading), fz = Math.cos(p.heading);
  return {
    x: p.x - fx * 42, y: p.y + 15, z: p.z - fz * 42,
    fx: fx, fz: fz, rx: fz, rz: -fx,
    cx: width / 2, cy: height * 0.46,
    focal: height * 1.05,
    bank: p.bank + (p.roll ? Math.sin(p.roll) * 0.35 : 0),
    pitch: p.pitch
  };
};

// Project a world point. Returns null behind the camera.
TT.project = function (cam, x, y, z) {
  var dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  var fwd = dx * cam.fx + dz * cam.fz;
  if (fwd < 6) return null;
  var right = dx * cam.rx + dz * cam.rz;
  var sx = cam.cx + (right / fwd) * cam.focal;
  var sy = cam.cy - (dy / fwd) * cam.focal + cam.pitch * cam.focal * 0.55;
  // The horizon tilts against the bank, as it should.
  var ox = sx - cam.cx, oy = sy - cam.cy;
  var cos = Math.cos(-cam.bank * 0.72), sin = Math.sin(-cam.bank * 0.72);
  return {
    x: cam.cx + ox * cos - oy * sin,
    y: cam.cy + ox * sin + oy * cos,
    depth: fwd, scale: cam.focal / fwd
  };
};

TT.drawSky = function (ctx, w, h, time) {
  var grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#2e6da8');
  grad.addColorStop(0.42, '#79b7d9');
  grad.addColorStop(0.62, '#cfe8ef');
  grad.addColorStop(0.72, '#f6d9a8');
  grad.addColorStop(1, '#e8b07d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Low sun with a halo, fixed to the east.
  var sunX = w * 0.78, sunY = h * 0.30;
  var halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,244,200,0.95)');
  halo.addColorStop(0.25, 'rgba(255,220,150,0.45)');
  halo.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
};

TT.clouds = [];
(function () {
  var rnd = TT.seeded(4242);
  for (var i = 0; i < 46; i++) {
    TT.clouds.push({
      x: (rnd() - 0.5) * 13000, y: 620 + rnd() * 480, z: (rnd() - 0.5) * 13000,
      s: 90 + rnd() * 190, drift: 2 + rnd() * 4
    });
  }
})();

TT.drawClouds = function (ctx, cam, time) {
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  for (var i = 0; i < TT.clouds.length; i++) {
    var c = TT.clouds[i];
    var q = TT.project(cam, c.x + Math.sin(time * 0.01 + i) * 60, c.y, c.z);
    if (!q || q.depth > 9000) continue;
    var s = c.s * q.scale;
    if (s < 4) continue;
    ctx.beginPath();
    ctx.ellipse(q.x, q.y, s, s * 0.30, 0, 0, Math.PI * 2);
    ctx.ellipse(q.x - s * 0.5, q.y + s * 0.08, s * 0.62, s * 0.22, 0, 0, Math.PI * 2);
    ctx.ellipse(q.x + s * 0.52, q.y + s * 0.06, s * 0.66, s * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
};

// The sea: a projected lattice of wave flecks that streams beneath you,
// plus a warm sun-path. Speed you can see is speed you can feel.
TT.drawSea = function (ctx, cam, w, h, pilot, time) {
  var grad = ctx.createLinearGradient(0, h * 0.45, 0, h);
  grad.addColorStop(0, '#3d7ea6');
  grad.addColorStop(1, '#17456b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, h * 0.44, w, h * 0.56);
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1.4;
  var step = 260;
  var baseX = Math.floor(pilot.x / step) * step;
  var baseZ = Math.floor(pilot.z / step) * step;
  for (var gx = -7; gx <= 7; gx++) {
    for (var gz = -2; gz <= 9; gz++) {
      var wx = baseX + gx * step + ((gx * 37 + gz * 91) % 90);
      var wz = baseZ + gz * step + ((gx * 53 + gz * 29) % 90);
      var q = TT.project(cam, wx, 0, wz);
      if (!q) continue;
      var len = Math.max(2, 26 * q.scale);
      ctx.beginPath();
      ctx.moveTo(q.x - len, q.y);
      ctx.lineTo(q.x + len, q.y - len * 0.12);
      ctx.stroke();
    }
  }
};

// One island as stacked contour polygons: beach, meadow, hill, peak.
TT.drawIsland = function (ctx, cam, isl, time) {
  var centre = TT.project(cam, isl.x, isl.peak * 0.4, isl.z);
  if (!centre || centre.depth > 11000) return;
  var layers = [
    { r: 1.0, y: 2, colour: '#e9d8a6' },
    { r: 0.86, y: isl.peak * 0.22, colour: 'hsl(' + isl.hue + ',42%,44%)' },
    { r: 0.60, y: isl.peak * 0.55, colour: 'hsl(' + isl.hue + ',46%,36%)' },
    { r: 0.34, y: isl.peak * 0.84, colour: 'hsl(' + isl.hue + ',38%,30%)' },
    { r: 0.15, y: isl.peak, colour: isl.volcano ? '#5b3a36' : 'hsl(' + isl.hue + ',30%,52%)' }
  ];
  for (var li = 0; li < layers.length; li++) {
    var layer = layers[li];
    ctx.fillStyle = layer.colour;
    ctx.beginPath();
    var started = false;
    for (var k = 0; k <= 14; k++) {
      var a = (k % 14) / 14 * Math.PI * 2;
      var rr = isl.radius * layer.r * isl.shape[k % 14];
      var q = TT.project(cam, isl.x + Math.cos(a) * rr, layer.y, isl.z + Math.sin(a) * rr);
      if (!q) { started = false; continue; }
      if (!started) { ctx.moveTo(q.x, q.y); started = true; } else ctx.lineTo(q.x, q.y);
    }
    ctx.closePath(); ctx.fill();
  }
  if (centre.depth < 5200) {
    // Trees and rooftops: the island is lived on, not a green blob.
    var i, q2;
    ctx.fillStyle = 'rgba(24,84,40,0.9)';
    for (i = 0; i < isl.treesAt.length; i++) {
      var t = isl.treesAt[i];
      q2 = TT.project(cam, t.x, TT.groundHeight(t.x, t.z) + 9 * t.s, t.z);
      if (!q2) continue;
      var ts = Math.max(1.5, 15 * t.s * q2.scale);
      ctx.beginPath();
      ctx.moveTo(q2.x, q2.y - ts);
      ctx.lineTo(q2.x - ts * 0.42, q2.y);
      ctx.lineTo(q2.x + ts * 0.42, q2.y);
      ctx.closePath(); ctx.fill();
    }
    var roofs = ['#b5523c', '#8c5a2b', '#41618c', '#c98a2d'];
    for (i = 0; i < isl.housesAt.length; i++) {
      var hs = isl.housesAt[i];
      q2 = TT.project(cam, hs.x, TT.groundHeight(hs.x, hs.z), hs.z);
      if (!q2) continue;
      var hw = Math.max(2, 26 * q2.scale), hh = hw * 0.62;
      ctx.fillStyle = '#f3ead8';
      ctx.fillRect(q2.x - hw / 2, q2.y - hh, hw, hh);
      ctx.fillStyle = roofs[hs.roof];
      ctx.beginPath();
      ctx.moveTo(q2.x - hw * 0.62, q2.y - hh);
      ctx.lineTo(q2.x, q2.y - hh * 1.65);
      ctx.lineTo(q2.x + hw * 0.62, q2.y - hh);
      ctx.closePath(); ctx.fill();
    }
  }
  if (isl.volcano && centre.depth < 8000) {
    var top = TT.project(cam, isl.x, isl.peak + 26, isl.z);
    if (top) {
      ctx.fillStyle = 'rgba(255,120,60,0.9)';
      ctx.beginPath(); ctx.ellipse(top.x, top.y, 30 * top.scale + 3, 9 * top.scale + 1.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(240,240,240,0.55)';
      for (var s2 = 0; s2 < 4; s2++) {
        var rise = ((time * 14 + s2 * 55) % 220);
        var sq = TT.project(cam, isl.x + rise * 0.35, isl.peak + 40 + rise, isl.z);
        if (sq) { ctx.beginPath(); ctx.arc(sq.x, sq.y, (16 + rise * 0.14) * sq.scale + 2, 0, Math.PI * 2); ctx.fill(); }
      }
    }
  }
  if (isl.lighthouse) {
    var lh = TT.project(cam, isl.x, isl.peak + 95, isl.z);
    var lb = TT.project(cam, isl.x, isl.peak, isl.z);
    if (lh && lb) {
      ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = Math.max(2, 13 * lh.scale);
      ctx.beginPath(); ctx.moveTo(lb.x, lb.y); ctx.lineTo(lh.x, lh.y); ctx.stroke();
      ctx.strokeStyle = '#c73e2e'; ctx.lineWidth = Math.max(2, 13 * lh.scale);
      ctx.beginPath();
      ctx.moveTo(lb.x + (lh.x - lb.x) * 0.38, lb.y + (lh.y - lb.y) * 0.38);
      ctx.lineTo(lb.x + (lh.x - lb.x) * 0.62, lb.y + (lh.y - lb.y) * 0.62);
      ctx.stroke();
      var beam = 0.5 + 0.5 * Math.sin(time * 1.4);
      ctx.fillStyle = 'rgba(255,240,170,' + (0.35 + beam * 0.6) + ')';
      ctx.beginPath(); ctx.arc(lh.x, lh.y, Math.max(3, 17 * lh.scale), 0, Math.PI * 2); ctx.fill();
    }
  }
};

// Runway: dark strip, threshold bars, centreline dashes, edge lights.
TT.drawRunway = function (ctx, cam, r) {
  var fx = Math.sin(r.heading), fz = Math.cos(r.heading);
  var rx = fz, rz = -fx;
  function corner(along, across) {
    return TT.project(cam, r.x + fx * along + rx * across, r.y, r.z + fz * along + rz * across);
  }
  var a = corner(-r.length / 2, -r.width), b = corner(-r.length / 2, r.width);
  var c = corner(r.length / 2, r.width), d = corner(r.length / 2, -r.width);
  if (!a || !b || !c || !d) return;
  ctx.fillStyle = '#33383f';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(1, 3 * a.scale);
  for (var i = -5; i <= 5; i++) {
    var p1 = corner(i * 52 - 16, 0), p2 = corner(i * 52 + 16, 0);
    if (p1 && p2) { ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  }
  ctx.fillStyle = '#ffd76a';
  for (var j = -6; j <= 6; j++) {
    [-r.width, r.width].forEach(function (side) {
      var q = corner(j * 48, side);
      if (q) { ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.4, 4.5 * q.scale), 0, Math.PI * 2); ctx.fill(); }
    });
  }
};

// Ring gates: the live hoop pulses gold; taken hoops fade to ghosts.
TT.drawRings = function (ctx, cam, rings, time) {
  var liveFound = false;
  for (var i = rings.length - 1; i >= 0; i--) {
    var ring = rings[i];
    var isLive = !ring.taken && !rings.some(function (o, j) { return j < i && !o.taken; });
    var pts = [];
    for (var k = 0; k <= 26; k++) {
      var a = k / 26 * Math.PI * 2;
      var q = TT.project(cam,
        ring.x + Math.cos(a) * ring.radius * 0.4,
        ring.y + Math.sin(a) * ring.radius,
        ring.z + Math.cos(a) * ring.radius * 0.92);
      if (q) pts.push(q);
    }
    if (pts.length < 8) continue;
    var pulse = isLive ? 0.75 + 0.25 * Math.sin(time * 5) : 1;
    ctx.strokeStyle = ring.taken ? 'rgba(180,220,200,0.28)'
      : (isLive ? 'rgba(255,205,64,' + pulse + ')' : 'rgba(120,220,255,0.75)');
    ctx.lineWidth = isLive ? 7 : 4;
    ctx.shadowColor = isLive ? '#ffcd40' : 'transparent';
    ctx.shadowBlur = isLive ? 18 : 0;
    ctx.beginPath();
    pts.forEach(function (q, n) { if (n === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (isLive && !liveFound) {
      liveFound = true;
      var c = TT.project(cam, ring.x, ring.y + ring.radius + 34, ring.z);
      if (c) {
        ctx.fillStyle = '#ffcd40';
        ctx.font = 'bold 26px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('\u25BC NEXT RING', c.x, c.y);
      }
    }
  }
};

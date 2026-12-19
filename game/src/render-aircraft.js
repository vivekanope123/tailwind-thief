// TAILWIND THIEF — render-aircraft.js
// The aeroplanes themselves: your red-tailed thief in chase view, banking and
// barrel-rolling in frame; the aces ahead with their glowing slipstream
// ribbons; speed lines when stolen wind is burning; stall shudder and smoke
// when the airframe has had enough.

var TT = window.TT || (window.TT = {});

// Slipstream ribbons: tapered glowing trails, brightest near the tail that
// made them. This is the thing you dive through, so it must read at a glance.
TT.drawRibbons = function (ctx, cam, rivals, time) {
  rivals.forEach(function (r) {
    if (r.ribbon.length < 3) return;
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < r.ribbon.length - 1; i++) {
        var a = TT.project(cam, r.ribbon[i].x, r.ribbon[i].y, r.ribbon[i].z);
        var b = TT.project(cam, r.ribbon[i + 1].x, r.ribbon[i + 1].y, r.ribbon[i + 1].z);
        if (!a || !b) continue;
        var fade = 1 - i / r.ribbon.length;
        var width = (pass === 0 ? 24 : 8.5) * fade * Math.min(2.6, a.scale * 1.6) + 1.2;
        ctx.strokeStyle = pass === 0
          ? 'rgba(64,224,255,' + (0.20 * fade) + ')'
          : 'rgba(210,250,255,' + (0.85 * fade) + ')';
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    // Sparkles ride the ribbon so its direction of travel is unmistakable.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (var s = 0; s < r.ribbon.length; s += 4) {
      var q = TT.project(cam, r.ribbon[s].x, r.ribbon[s].y, r.ribbon[s].z);
      if (!q) continue;
      var tw = 2 + 2.4 * Math.abs(Math.sin(time * 6 + s));
      ctx.beginPath(); ctx.arc(q.x, q.y, tw * Math.min(1.6, q.scale), 0, Math.PI * 2); ctx.fill();
    }
  });
};

// A rival aeroplane seen from behind-quarter: fuselage, wings, tail, prop disc.
TT.drawRivalPlane = function (ctx, cam, r, time) {
  var q = TT.project(cam, r.x, r.y, r.z);
  if (!q || q.depth > 4200) return;
  var s = TT.clamp(q.scale * 46, 5, 150);
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(-r.bank * 0.85 - (r.roll ? Math.sin(r.roll) * 0.9 : 0));
  // Wings
  ctx.fillStyle = r.ace.colour;
  ctx.beginPath();
  ctx.moveTo(-s * 1.9, s * 0.16); ctx.lineTo(-s * 0.24, -s * 0.14);
  ctx.lineTo(s * 0.24, -s * 0.14); ctx.lineTo(s * 1.9, s * 0.16);
  ctx.lineTo(s * 1.72, s * 0.34); ctx.lineTo(-s * 1.72, s * 0.34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-s * 1.9, s * 0.16, s * 0.34, s * 0.17);
  ctx.fillRect(s * 1.56, s * 0.16, s * 0.34, s * 0.17);
  // Fuselage and tail
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.30, s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = r.ace.colour;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.34); ctx.lineTo(-s * 0.62, s * 0.78); ctx.lineTo(s * 0.62, s * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-s * 0.07, s * 0.30, s * 0.14, s * 0.5);
  // Canopy
  ctx.fillStyle = '#20303e';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.14, s * 0.17, s * 0.26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (r.stalledFor > 0) {
    ctx.fillStyle = '#ffdf5e';
    ctx.font = 'bold ' + Math.max(19, s * 0.62) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(20,30,40,0.9)'; ctx.lineWidth = 5;
    ctx.strokeText('STOLEN!', q.x, q.y - s * 1.3);
    ctx.fillText('STOLEN!', q.x, q.y - s * 1.3);
    // Falling feathers of stolen wind around the victim.
    ctx.strokeStyle = 'rgba(140,240,255,0.8)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (var fi = 0; fi < 5; fi++) {
      var fx2 = q.x + Math.sin(time * 3 + fi * 1.9) * s * (0.8 + fi * 0.22);
      var fy2 = q.y + ((time * 90 + fi * 37) % (s * 2.2)) - s * 0.4;
      ctx.beginPath();
      ctx.moveTo(fx2 - 9, fy2); ctx.quadraticCurveTo(fx2, fy2 - 6, fx2 + 9, fy2);
      ctx.stroke();
    }
  } else if (q.depth < 1500) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '600 ' + Math.max(12, s * 0.34) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(20,30,40,0.7)'; ctx.lineWidth = 3;
    ctx.strokeText(r.ace.name, q.x, q.y - s * 1.05);
    ctx.fillText(r.ace.name, q.x, q.y - s * 1.05);
  }
};

// A taunt bubble over an ace who has just been robbed (or is warning you
// off their tail). Character you can read at a glance, tail pointing home.
TT.drawTaunt = function (ctx, cam, r) {
  if (!r.taunt || r.taunt.timer <= 0) return;
  var q = TT.project(cam, r.x, r.y, r.z);
  if (!q || q.depth > 2600) return;
  var text = r.taunt.text;
  ctx.font = 'bold 19px Georgia, serif';
  var tw = ctx.measureText(text).width;
  var bw = tw + 30, bh = 40;
  var bx = TT.clamp(q.x - bw / 2, 130, 1280 - 130 - bw);
  var by = q.y - Math.max(96, q.scale * 150);
  ctx.fillStyle = 'rgba(255,251,238,0.96)';
  ctx.strokeStyle = 'rgba(30,40,50,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 13); else ctx.rect(bx, by, bw, bh);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(q.x - 9, by + bh - 2); ctx.lineTo(q.x + 11, by + bh - 2);
  ctx.lineTo(q.x + 2, by + bh + 20);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#22303c';
  ctx.textAlign = 'center';
  ctx.fillText(text, bx + bw / 2, by + 27);
};

// Your aeroplane, large in frame: red tail, cream wings, spinning prop,
// scarf of stolen wind streaming when the boost is burning.
TT.drawPlayerPlane = function (ctx, w, h, p, time) {
  var cx = w / 2;
  var cy = h * 0.66 + Math.sin(time * 2.1) * 3 + (p.stalled ? Math.sin(time * 31) * 3.2 : 0);
  var s = 118;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-p.bank * 0.8 - (p.roll ? Math.sin(p.roll) * 1.15 : 0));
  // Stolen-wind streamers off the wingtips
  if (p.stolenBoost > 0.5 || p.speed > 78) {
    ctx.strokeStyle = 'rgba(140,240,255,0.75)';
    ctx.lineCap = 'round';
    [-1, 1].forEach(function (side) {
      for (var i = 0; i < 3; i++) {
        ctx.lineWidth = 5 - i;
        ctx.beginPath();
        ctx.moveTo(side * s * (1.55 - i * 0.35), s * 0.1 + i * 7);
        ctx.quadraticCurveTo(side * s * 1.1, s * (0.55 + i * 0.16), side * s * 0.35, s * (1.05 + i * 0.2));
        ctx.stroke();
      }
    });
  }
  // Main wing with red tips and roundels
  var wingGrad = ctx.createLinearGradient(-s * 2, 0, s * 2, 0);
  wingGrad.addColorStop(0, '#d94f30'); wingGrad.addColorStop(0.18, '#f6e8c8');
  wingGrad.addColorStop(0.82, '#f6e8c8'); wingGrad.addColorStop(1, '#d94f30');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-s * 2.05, s * 0.30); ctx.lineTo(-s * 0.30, -s * 0.10);
  ctx.lineTo(s * 0.30, -s * 0.10); ctx.lineTo(s * 2.05, s * 0.30);
  ctx.lineTo(s * 1.86, s * 0.55); ctx.lineTo(-s * 1.86, s * 0.55);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  [-1.28, 1.28].forEach(function (side) {
    ctx.fillStyle = '#2e6da8';
    ctx.beginPath(); ctx.arc(side * s, s * 0.30, s * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6e8c8';
    ctx.beginPath(); ctx.arc(side * s, s * 0.30, s * 0.09, 0, Math.PI * 2); ctx.fill();
  });
  // Fuselage
  var bodyGrad = ctx.createLinearGradient(-s * 0.4, 0, s * 0.4, 0);
  bodyGrad.addColorStop(0, '#c8b98f'); bodyGrad.addColorStop(0.5, '#f8f0d8'); bodyGrad.addColorStop(1, '#c8b98f');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.36, s * 0.78, 0, 0, Math.PI * 2); ctx.fill();
  // Tailplane and red fin with a white thief-mask stripe
  ctx.fillStyle = '#d94f30';
  ctx.beginPath();
  ctx.moveTo(0, s * 0.55); ctx.lineTo(-s * 0.78, s * 1.02); ctx.lineTo(s * 0.78, s * 1.02);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.09, s * 0.42); ctx.lineTo(s * 0.09, s * 0.42);
  ctx.lineTo(s * 0.13, s * 1.12); ctx.lineTo(-s * 0.13, s * 1.12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(-s * 0.115, s * 0.72, s * 0.23, s * 0.13);
  // Canopy and pilot
  ctx.fillStyle = '#1d2f3f';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.22, s * 0.21, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(170,220,245,0.75)';
  ctx.beginPath(); ctx.ellipse(-s * 0.06, -s * 0.34, s * 0.09, s * 0.17, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(0, -s * 0.16, s * 0.105, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4423';
  ctx.beginPath(); ctx.arc(0, -s * 0.21, s * 0.11, Math.PI, Math.PI * 2); ctx.fill();
  // Propeller disc ahead of the nose
  if (p.throttle > 0.03 || p.speed > 8) {
    ctx.strokeStyle = 'rgba(240,240,235,' + (0.16 + p.throttle * 0.2) + ')';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(0, -s * 0.72, s * 0.85, s * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  // Speed lines at the edges when the stolen wind is really burning
  if (p.speed > 72) {
    ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(0.55, (p.speed - 72) / 70) + ')';
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (var i = 0; i < 14; i++) {
      var a = i / 14 * Math.PI * 2 + time * 0.7;
      var r1 = 330 + (i % 3) * 60, r2 = r1 + 70 + p.speed;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1 * 0.62);
      ctx.lineTo(w / 2 + Math.cos(a) * r2, h / 2 + Math.sin(a) * r2 * 0.62);
      ctx.stroke();
    }
  }
  // Damage smoke
  if (p.damage > 35) {
    ctx.fillStyle = 'rgba(60,60,66,0.5)';
    for (var j = 0; j < 5; j++) {
      var rise = ((time * 60 + j * 34) % 150);
      ctx.beginPath();
      ctx.arc(cx + Math.sin(time * 3 + j) * 12, cy - 60 - rise, 9 + rise * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

// Burst particles for thefts, rings and hard arrivals.
TT.particles = [];
TT.burst = function (x, y, colour, count) {
  for (var i = 0; i < (count || 26); i++) {
    var a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 260;
    TT.particles.push({
      x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.9 + Math.random() * 0.7, colour: colour, size: 2.5 + Math.random() * 4
    });
  }
};
TT.stepParticles = function (ctx, dt) {
  TT.particles = TT.particles.filter(function (q) { return q.life > 0; });
  TT.particles.forEach(function (q) {
    q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 300 * dt;
    ctx.fillStyle = q.colour;
    ctx.globalAlpha = Math.max(0, Math.min(1, q.life));
    ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  });
};

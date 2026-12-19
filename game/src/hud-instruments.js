// TAILWIND THIEF — hud-instruments.js
// Instruments that look flown, not drawn: a compass tape across the top,
// speed and altitude tapes at the edges, an artificial horizon, throttle /
// fuel / damage gauges, the mission banner, steal popups and a chart inset.
// Altitude, speed and heading are always on screen, lit and legible.

var TT = window.TT || (window.TT = {});

TT.panel = function (ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(13,32,46,' + (alpha || 0.72) + ')';
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 12); else ctx.rect(x, y, w, h);
  ctx.fill(); ctx.stroke();
};

TT.drawCompassTape = function (ctx, w, p) {
  var headingDeg = ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
  TT.panel(ctx, w / 2 - 230, 14, 460, 52);
  ctx.save();
  ctx.beginPath(); ctx.rect(w / 2 - 222, 18, 444, 44); ctx.clip();
  ctx.textAlign = 'center';
  for (var d = -70; d <= 70; d += 10) {
    var deg = Math.round((headingDeg + d) / 10) * 10;
    var x = w / 2 + (deg - headingDeg) * 3.1;
    var label = ((deg % 360) + 360) % 360;
    var names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    ctx.fillStyle = names[label] ? '#ffd76a' : 'rgba(255,255,255,0.75)';
    ctx.font = names[label] ? 'bold 21px system-ui, sans-serif' : '600 15px system-ui, sans-serif';
    ctx.fillText(names[label] || String(label / 10), x, 48);
    ctx.fillRect(x - 1, 54, 2, 7);
  }
  ctx.restore();
  ctx.fillStyle = '#ffdf5e';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 9, 12); ctx.lineTo(w / 2 + 9, 12); ctx.lineTo(w / 2, 26);
  ctx.closePath(); ctx.fill();
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(headingDeg) + '\u00B0', w / 2, 84);
};

TT.drawTape = function (ctx, x, y, h, value, step, unit, colour, dangerBelow) {
  TT.panel(ctx, x, y, 92, h);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 3, y + 3, 86, h - 6); ctx.clip();
  ctx.textAlign = 'center';
  var centre = y + h / 2;
  var base = Math.round(value / step) * step;
  for (var d = -4; d <= 4; d++) {
    var v = base + d * step;
    if (v < 0) continue;
    var yy = centre - (v - value) * (h / (step * 7));
    if (yy < y + 34 || yy > y + h - 14) continue;
    ctx.fillStyle = (dangerBelow !== null && v <= dangerBelow) ? '#ff8a7a' : 'rgba(255,255,255,0.82)';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(String(v), x + 46, yy + 5);
    ctx.fillRect(x + 8, yy - 1, 12, 2);
    ctx.fillRect(x + 72, yy - 1, 12, 2);
  }
  ctx.restore();
  ctx.fillStyle = colour;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x + 6, centre - 19, 80, 38, 8); else ctx.rect(x + 6, centre - 19, 80, 38);
  ctx.fill();
  ctx.fillStyle = '#12222f';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(value)), x + 46, centre + 8);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(unit, x + 46, y + 24);
};

TT.drawHorizon = function (ctx, x, y, p) {
  var r = 52;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-p.bank);
  var pitchPx = p.pitch * 90;
  ctx.fillStyle = '#3d7ea6'; ctx.fillRect(-r - 20, -r - 40 + pitchPx, (r + 20) * 2, r + 40);
  ctx.fillStyle = '#8a6a42'; ctx.fillRect(-r - 20, pitchPx, (r + 20) * 2, r + 40);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-r, pitchPx); ctx.lineTo(r, pitchPx); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 34, y); ctx.lineTo(x - 10, y); ctx.lineTo(x, y + 7); ctx.lineTo(x + 10, y); ctx.lineTo(x + 34, y);
  ctx.stroke();
};

TT.gaugeBar = function (ctx, x, y, w, label, frac, colour) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, 15, 7); else ctx.rect(x, y, w, 15);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, Math.max(10, w * TT.clamp(frac, 0, 1)), 15, 7);
  else ctx.rect(x, y, w * TT.clamp(frac, 0, 1), 15);
  ctx.fill();
};

// Chart inset: islands, you, the aces, the next ring — north up.
TT.drawMinimap = function (ctx, x, y, size, p, rivals, rings) {
  TT.panel(ctx, x, y, size, size, 0.62);
  function mx(wx) { return x + size / 2 + wx / 13000 * size; }
  function mz(wz) { return y + size / 2 - wz / 13000 * size; }
  TT.WORLD.islands.forEach(function (isl) {
    ctx.fillStyle = 'hsl(' + isl.hue + ',45%,52%)';
    ctx.beginPath();
    ctx.arc(mx(isl.x), mz(isl.z), Math.max(4, isl.radius / 13000 * size), 0, Math.PI * 2);
    ctx.fill();
  });
  if (rings) {
    var next = rings.filter(function (r) { return !r.taken; })[0];
    if (next) {
      ctx.strokeStyle = '#ffcd40'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(mx(next.x), mz(next.z), 7, 0, Math.PI * 2); ctx.stroke();
    }
  }
  rivals.forEach(function (r) {
    ctx.fillStyle = r.ace.colour;
    ctx.beginPath(); ctx.arc(mx(r.x), mz(r.z), 4.4, 0, Math.PI * 2); ctx.fill();
  });
  ctx.save();
  ctx.translate(mx(p.x), mz(p.z));
  ctx.rotate(p.heading);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHART  N', x + 10, y + 18);
};

TT.drawHud = function (ctx, w, h, state) {
  var p = state.pilot;
  TT.drawCompassTape(ctx, w, p);
  TT.drawTape(ctx, 18, 120, 330, p.speed * 1.94, 20, 'KNOTS', '#ffd76a', 62);
  TT.drawTape(ctx, w - 110, 120, 330, Math.max(0, p.y * 3.28), 200, 'FEET', '#9be3ff', null);
  TT.drawHorizon(ctx, 150, h - 96, p);
  TT.panel(ctx, 222, h - 162, 250, 146);
  TT.gaugeBar(ctx, 242, h - 122, 210, 'THROTTLE  W / S', p.throttle, '#7ee08a');
  TT.gaugeBar(ctx, 242, h - 84, 210, 'FUEL', p.fuel / 100, p.fuel < 22 ? '#ff7a66' : '#f2b134');
  TT.gaugeBar(ctx, 242, h - 46, 210, 'AIRFRAME', 1 - p.damage / 100, p.damage > 55 ? '#ff7a66' : '#9be3ff');
  TT.drawMinimap(ctx, w - 196, h - 196, 178, p, state.rivals, state.rings);

  // Mission banner: what this sortie is for, and how far along it is.
  if (state.route) {
    TT.panel(ctx, w / 2 - 310, h - 76, 620, 58);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.route.name.toUpperCase() + '   ' + state.progressText, w / 2, h - 42);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(13,32,46,0.8)'; ctx.lineWidth = 4;
  var scoreLine = 'SCORE ' + p.score + (p.combo > 1 ? '   COMBO x' + p.combo : '');
  ctx.strokeText(scoreLine, 22, 44);
  ctx.fillText(scoreLine, 22, 44);
  ctx.font = '600 16px system-ui, sans-serif';
  var theftLine = 'wind stolen x' + p.thefts;
  ctx.strokeText(theftLine, 22, 70);
  ctx.fillText(theftLine, 22, 70);

  if (p.stalled) {
    ctx.fillStyle = '#ff5a47';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(40,8,4,0.85)'; ctx.lineWidth = 6;
    ctx.strokeText('STALL — NOSE DOWN, ADD POWER', w / 2, 150);
    ctx.fillText('STALL — NOSE DOWN, ADD POWER', w / 2, 150);
  }
  if (state.popup && state.popup.timer > 0) {
    var pop = state.popup;
    var scale = 1 + Math.max(0, pop.timer - 1.55) * 1.4;
    ctx.save();
    ctx.translate(w / 2, h * 0.255);
    ctx.scale(scale, scale);
    ctx.fillStyle = pop.colour;
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(13,32,46,0.9)'; ctx.lineWidth = 8;
    ctx.strokeText(pop.text, 0, 0);
    ctx.fillText(pop.text, 0, 0);
    if (pop.sub) {
      ctx.font = 'bold 23px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.strokeText(pop.sub, 0, 36);
      ctx.fillText(pop.sub, 0, 36);
    }
    ctx.restore();
  }
  if (state.hint) {
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(13,32,46,0.85)'; ctx.lineWidth = 5;
    ctx.strokeText(state.hint, w / 2, 118);
    ctx.fillText(state.hint, w / 2, 118);
  }
};

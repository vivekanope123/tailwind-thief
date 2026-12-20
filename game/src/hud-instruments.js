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

// Photo-finish replay card: the theft, frozen like a harbour photographer's
// print. It slides in after every steal — victim, knots taken, combo chain —
// so the robbery leaves evidence, not just a popup that fades.
TT.drawPhotoFinish = function (ctx, w, h, photo) {
  if (!photo || photo.timer <= 0) return;
  var slide = Math.min(1, (3.4 - photo.timer) * 3.2);
  var cw = 264, ch = 168;
  var x = w - 386 + (1 - slide) * 300, y = h - 372;
  ctx.save();
  ctx.translate(x + cw / 2, y + ch / 2);
  ctx.rotate(-0.045);
  ctx.shadowColor = 'rgba(6,20,32,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#fdf6e3';
  ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  var sky = ctx.createLinearGradient(0, -ch / 2 + 10, 0, ch / 2 - 44);
  sky.addColorStop(0, '#7ec8e8'); sky.addColorStop(0.62, '#cfeef7'); sky.addColorStop(1, '#2b6a92');
  ctx.fillStyle = sky;
  ctx.fillRect(-cw / 2 + 10, -ch / 2 + 10, cw - 20, ch - 54);
  // The ribbon, caught mid-sweep from victim to thief.
  ctx.strokeStyle = photo.colour; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(66, -34);
  ctx.quadraticCurveTo(6, 6, -58, 26);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 8]);
  ctx.beginPath(); ctx.moveTo(66, -34); ctx.quadraticCurveTo(6, 6, -58, 26); ctx.stroke();
  ctx.setLineDash([]);
  // Victim nose-down at top right, thief climbing away at bottom left.
  function miniPlane(px, py, ang, body, wing) {
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
    ctx.fillStyle = wing;
    ctx.beginPath(); ctx.moveTo(-4, -30); ctx.lineTo(7, -4); ctx.lineTo(7, 12); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, 30); ctx.lineTo(7, 4); ctx.lineTo(7, -12); ctx.lineTo(-4, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 0, 27, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#20303c';
    ctx.beginPath(); ctx.ellipse(9, 0, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  miniPlane(78, -40, 0.62, photo.colour, '#f4ead2');
  miniPlane(-72, 30, -0.3, '#d94f30', '#f7f3e8');
  ctx.fillStyle = '#c73e2e';
  ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.save(); ctx.translate(52, -6); ctx.rotate(-0.16);
  ctx.strokeStyle = '#c73e2e'; ctx.lineWidth = 2.2;
  ctx.strokeRect(-58, -17, 116, 28);
  ctx.fillText('STOLEN!', 0, 4);
  ctx.restore();
  ctx.fillStyle = '#26313a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('PHOTO FINISH — ' + photo.name, 0, ch / 2 - 24);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#5a6a72';
  ctx.fillText('+' + photo.knots + ' kt taken' +
    (photo.combo > 1 ? '  ·  combo x' + photo.combo : '') +
    '  ·  theft #' + photo.thefts, 0, ch / 2 - 5);
  ctx.restore();
};

// Landing-grade coach: while you are lined up on a strip it grades the
// approach live (sink + centreline), and after touchdown it keeps the
// verdict — S is a greaser, C is discussed at the harbour bar.
TT.drawLandingGrade = function (ctx, w, h, state) {
  var card = state.landingCard;
  var live = (!card || card.timer <= 0) ? TT.approachGrade(state.pilot) : null;
  var g = (card && card.timer > 0) ? card : live;
  if (!g) return;
  var x = w - 386, y = h - 372;
  if (state.photo && state.photo.timer > 0 && card && card.timer > 0) y = h - 556;
  TT.panel(ctx, x, y, 264, 104, 0.88);
  ctx.fillStyle = g.letter === 'S' ? '#7ee08a' : g.letter === 'A' ? '#ffd76a'
    : g.letter === 'B' ? '#9be3ff' : '#ff8a7a';
  ctx.font = 'bold 62px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(g.letter, x + 48, y + 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(g.live ? 'APPROACH GRADE' : 'LANDING GRADE', x + 92, y + 34);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText(g.island + ' · sink ' + g.sinkFpm + ' fpm', x + 92, y + 58);
  ctx.fillText('centreline ' + g.centreM + ' m · ' + g.label, x + 92, y + 80);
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
  // Sized to sit between the gauges and the chart inset, never over them.
  if (state.route) {
    TT.panel(ctx, w / 2 - 140, h - 72, 470, 54);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.route.name.toUpperCase() + '   ' + state.progressText, w / 2 + 95, h - 38);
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
    var scale = 1 + Math.max(0, pop.timer - 1.55) * 0.9;
    ctx.save();
    ctx.translate(w / 2, h * 0.205);
    ctx.scale(scale, scale);
    ctx.fillStyle = pop.colour;
    ctx.font = 'bold 35px system-ui, sans-serif';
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
  TT.drawPhotoFinish(ctx, w, h, state.photo);
  TT.drawLandingGrade(ctx, w, h, state);
  // Storm-front warning: the wall is close enough to matter.
  var fd = Math.abs(TT.frontDistance(p.x, p.z));
  if (p.airborne && fd < TT.FRONT.halfWidth + 700) {
    ctx.fillStyle = fd < TT.FRONT.halfWidth ? '#ffd76a' : 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(13,32,46,0.85)'; ctx.lineWidth = 4;
    var frontLine = fd < TT.FRONT.halfWidth
      ? 'IN THE FRONT — ride it with the wind behind you'
      : 'STORM FRONT AHEAD';
    ctx.strokeText(frontLine, w / 2, h - 92);
    ctx.fillText(frontLine, w / 2, h - 92);
  }
};

// Cockpit view (C): dashboard, struts, gunsight and prop blur. The world
// does the flying; the frame reminds you whose hands are on the stick.
TT.drawCockpit = function (ctx, w, h, p, time) {
  var shake = p.stalled ? Math.sin(time * 31) * 3 : Math.sin(time * 9) * (p.speed / 90);
  ctx.save();
  ctx.translate(shake, shake * 0.6);
  // Propeller blur arc ahead of the nose.
  ctx.strokeStyle = 'rgba(240,240,235,' + (0.13 + p.throttle * 0.17) + ')';
  ctx.lineWidth = 16;
  ctx.beginPath(); ctx.ellipse(w / 2, h * 0.52, 300, 300, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  // Nose cowling.
  var cowl = ctx.createLinearGradient(w / 2 - 150, 0, w / 2 + 150, 0);
  cowl.addColorStop(0, '#8c3b26'); cowl.addColorStop(0.5, '#d94f30'); cowl.addColorStop(1, '#8c3b26');
  ctx.fillStyle = cowl;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 118, h);
  ctx.quadraticCurveTo(w / 2 - 96, h * 0.60, w / 2, h * 0.585);
  ctx.quadraticCurveTo(w / 2 + 96, h * 0.60, w / 2 + 118, h);
  ctx.closePath(); ctx.fill();
  // Dashboard coaming with three brass-rimmed dials.
  ctx.fillStyle = '#2b2018';
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, h - 128);
  ctx.quadraticCurveTo(w / 2, h - 196, w, h - 128);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d2d20';
  ctx.beginPath();
  ctx.moveTo(0, h - 128);
  ctx.quadraticCurveTo(w / 2, h - 196, w, h - 128);
  ctx.lineTo(w, h - 112);
  ctx.quadraticCurveTo(w / 2, h - 178, 0, h - 112);
  ctx.closePath(); ctx.fill();
  [-235, 0, 235].forEach(function (off, i) {
    var dx = w / 2 + off, dy = h - 96 - (i === 1 ? 16 : 0);
    ctx.fillStyle = '#141a20';
    ctx.beginPath(); ctx.arc(dx, dy, 44, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 5; ctx.stroke();
    var frac = i === 0 ? p.throttle : i === 1 ? Math.min(1, p.speed / 112) : p.fuel / 100;
    var ang = Math.PI * 0.75 + frac * Math.PI * 1.5;
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.lineTo(dx + Math.cos(ang) * 34, dy + Math.sin(ang) * 34);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(['THROTTLE', 'SPEED', 'FUEL'][i], dx, dy + 62);
  });
  // Windscreen struts.
  ctx.strokeStyle = '#241a12'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  [[70, h - 120, 300, 66], [w - 70, h - 120, w - 300, 66]].forEach(function (s) {
    ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke();
  });
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(300, 66); ctx.quadraticCurveTo(w / 2, 26, w - 300, 66); ctx.stroke();
  // Gunsight ring: where the nose is pointing, where the ribbon should be.
  ctx.strokeStyle = 'rgba(255,215,106,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(w / 2, h * 0.44, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w / 2 - 66, h * 0.44); ctx.lineTo(w / 2 - 18, h * 0.44);
  ctx.moveTo(w / 2 + 18, h * 0.44); ctx.lineTo(w / 2 + 66, h * 0.44);
  ctx.moveTo(w / 2, h * 0.44 - 66); ctx.lineTo(w / 2, h * 0.44 - 18);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(w / 2, h * 0.44, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
};

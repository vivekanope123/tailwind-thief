// TAILWIND THIEF — chart-and-screens.js
// The island chart: a hand-drawn map of the six islands with the twelve
// routes, the ace who owns each sky, difficulty choice and your logbook.
// Also the title, route-complete and wrecked screens. The map is a real
// screen of the game — pick a route with the mouse or the number keys.

var TT = window.TT || (window.TT = {});

TT.drawChartMap = function (ctx, x, y, w, h, state, time) {
  var grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#2b6a92');
  grad.addColorStop(1, '#173f5e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 18); else ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  function mx(wx) { return x + w / 2 + wx / 14500 * w; }
  function mz(wz) { return y + h / 2 - wz / 14500 * h; }
  // Latitude graticule
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1;
  for (var g = 1; g < 6; g++) {
    ctx.beginPath(); ctx.moveTo(x + w * g / 6, y + 8); ctx.lineTo(x + w * g / 6, y + h - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 8, y + h * g / 6); ctx.lineTo(x + w - 8, y + h * g / 6); ctx.stroke();
  }
  // The storm front, where it stands right now: a bruised band on the chart.
  (function () {
    var f = TT.FRONT, tx = -f.nz, tz = f.nx;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 18); else ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = 'rgba(52,60,86,0.55)';
    ctx.lineWidth = Math.max(10, f.halfWidth * 2 / 14500 * w);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx(f.x - tx * 8200), mz(f.z - tz * 8200));
    ctx.lineTo(mx(f.x + tx * 8200), mz(f.z + tz * 8200));
    ctx.stroke();
    ctx.fillStyle = 'rgba(220,228,245,0.95)';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    var lx = mx(f.x), ly = mz(f.z);
    if (lx > x + 70 && lx < x + w - 70 && ly > y + 24 && ly < y + h - 12) {
      ctx.fillText('STORM FRONT', lx, ly - 6);
    }
    ctx.restore();
  })();
  // Route lines
  TT.ROUTES.forEach(function (route, i) {
    var a = TT.WORLD.islands[route.from], b = TT.WORLD.islands[route.to];
    var selected = state.routeIndex === i;
    ctx.strokeStyle = state.completed[i] ? 'rgba(126,224,138,0.75)'
      : (selected ? 'rgba(255,215,106,0.95)' : 'rgba(255,255,255,0.22)');
    ctx.lineWidth = selected ? 3.4 : 1.6;
    ctx.setLineDash(selected ? [] : [6, 7]);
    ctx.beginPath();
    ctx.moveTo(mx(a.x), mz(a.z));
    if (a === b) ctx.arc(mx(a.x), mz(a.z), 34 + i * 2, 0, Math.PI * 2);
    else ctx.quadraticCurveTo((mx(a.x) + mx(b.x)) / 2, (mz(a.z) + mz(b.z)) / 2 - 46, mx(b.x), mz(b.z));
    ctx.stroke();
    ctx.setLineDash([]);
  });
  // Islands with names, runways and ace markers
  TT.WORLD.islands.forEach(function (isl, i) {
    var cx = mx(isl.x), cy = mz(isl.z);
    var r = Math.max(17, isl.radius / 12500 * w);
    ctx.fillStyle = '#e9d8a6';
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'hsl(' + isl.hue + ',45%,46%)';
    ctx.beginPath();
    for (var k = 0; k <= 14; k++) {
      var ang = k / 14 * Math.PI * 2;
      var rr = r * isl.shape[k % 14];
      var px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr * 0.86;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    if (isl.volcano) {
      ctx.fillStyle = '#ff8a50';
      ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    }
    if (isl.runway) {
      ctx.strokeStyle = '#22262c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 17, cy + 9); ctx.lineTo(cx + 17, cy - 9); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(cx - 17, cy + 9); ctx.lineTo(cx + 17, cy - 9); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(10,30,45,0.85)'; ctx.lineWidth = 4;
    ctx.strokeText(isl.name, cx, cy + r + 24);
    ctx.fillText(isl.name, cx, cy + r + 24);
    var ace = TT.ACES.filter(function (a2) { return a2.island === i; })[0];
    if (ace) {
      // Portrait chip: the ace who owns this sky, named on the chart —
      // initial medallion in their colours, short name on a dark pill.
      var shortName = ace.name.replace(' the Weaver', '').replace(' of the Wind', '');
      ctx.font = 'bold 13px system-ui, sans-serif';
      var pillW = ctx.measureText(shortName).width + 34;
      var ax = cx - pillW / 2 + 12;
      var ay = cy - r - 20;
      if (i === 2) ay = cy + r + 52; // Palmshade: below, clear of Lantern Cay
      if (i === 5) { ax = cx - r - pillW + 56; ay = cy - r + 24; } // Widow: west
      ctx.fillStyle = 'rgba(10,30,45,0.82)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(ax - 12, ay - 13, pillW, 26, 13);
      else ctx.rect(ax - 12, ay - 13, pillW, 26);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = ace.colour;
      ctx.beginPath(); ctx.arc(ax + 1, ay, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(shortName.replace('The ', '').charAt(0), ax + 1, ay + 4);
      ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(shortName, ax + 16, ay + 4.5);
    }
  });
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE SIX ISLANDS — each chip is the ace who owns that sky', x + 18, y + 28);
};

TT.drawTitleScreen = function (ctx, w, h, state, time) {
  TT.drawSky(ctx, w, h, time);
  ctx.fillStyle = 'rgba(10,34,52,0.45)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.strokeStyle = 'rgba(10,30,45,0.9)'; ctx.lineWidth = 10;
  ctx.strokeText('TAILWIND THIEF', w / 2, 118);
  ctx.fillText('TAILWIND THIEF', w / 2, 118);
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 600 27px Georgia, serif';
  ctx.fillText('the wind only blows when you steal it', w / 2, 160);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('Dive through an ace\u2019s glowing slipstream to steal their speed — they stall, you soar.', w / 2, 196);
  TT.drawChartMap(ctx, 70, 222, 700, 428, state, time);
  // Route list
  TT.panel(ctx, 800, 222, 410, 428, 0.82);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TWELVE ROUTES', 826, 256);
  TT.ROUTES.forEach(function (route, i) {
    var yy = 286 + i * 29;
    if (state.routeIndex === i) {
      ctx.fillStyle = 'rgba(255,215,106,0.22)';
      ctx.fillRect(816, yy - 20, 378, 27);
    }
    ctx.fillStyle = state.completed[i] ? '#7ee08a' : (state.routeIndex === i ? '#ffd76a' : '#eaf4f8');
    ctx.font = (state.routeIndex === i ? 'bold ' : '600 ') + '17px system-ui, sans-serif';
    ctx.fillText((state.completed[i] ? '\u2713 ' : '') + (i + 1) + '. ' + route.name, 826, yy);
    ctx.textAlign = 'right';
    ctx.fillText(route.goal.toUpperCase() + ' x' + route.need, 1184, yy);
    ctx.textAlign = 'left';
  });
  var route = TT.ROUTES[state.routeIndex];
  var ace = TT.ACES[route.ace];
  ctx.fillStyle = '#fff';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(route.text, w / 2, 682);
  ctx.fillStyle = ace.colour === '#22223b' ? '#cfd4ff' : ace.colour;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(ace.name + ': ' + ace.blurb, w / 2, 708);
};

TT.drawEndScreen = function (ctx, w, h, state, won) {
  ctx.fillStyle = 'rgba(10,34,52,0.66)';
  ctx.fillRect(0, 0, w, h);
  TT.panel(ctx, w / 2 - 340, h / 2 - 190, 680, 380, 0.92);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7ee08a' : '#ff8a7a';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(won ? 'ROUTE FLOWN' : 'DOWN IN THE SEA', w / 2, h / 2 - 104);
  ctx.fillStyle = '#fff';
  ctx.font = '600 23px system-ui, sans-serif';
  var lines = [
    state.route ? state.route.name : 'Free flight',
    'Score ' + state.pilot.score + '   \u00B7   wind stolen x' + state.pilot.thefts +
      '   \u00B7   rings ' + state.pilot.ringsTaken,
    'Fuel left ' + Math.round(state.pilot.fuel) + '%   \u00B7   airframe ' +
      Math.round(100 - state.pilot.damage) + '%',
    '',
    won ? 'The aces are telling stories about you already.'
        : 'The gulls keep the wreck. The wind keeps your name.',
    '',
    'ENTER — back to the chart      R — fly it again'
  ];
  lines.forEach(function (line, i) {
    ctx.fillText(line, w / 2, h / 2 - 44 + i * 38);
  });
};

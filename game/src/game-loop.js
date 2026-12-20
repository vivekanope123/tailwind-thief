// TAILWIND THIEF — game-loop.js
// Input (keyboard and mouse), route setup, mission progress, the autopilot
// demo, staged screenshot scenes and the frame loop that ties the sky, the
// islands, the aces, the ribbons and the instruments together.
//
// Fly: W/S throttle, arrows or A/D bank, up/down pitch, Q/E barrel roll,
// B brake, M chart, P pause, 1-3 difficulty on the chart. Mouse steers too:
// hold and move to bank and pitch toward the pointer.

var TT = window.TT || (window.TT = {});

TT.state = {
  screen: 'chart', routeIndex: 0, route: null, difficulty: 1,
  pilot: TT.newPilot(), rivals: [], rings: [],
  completed: TT.ROUTES.map(function () { return false; }),
  popup: null, hint: '', progressText: '', time: 0, paused: false,
  routeThefts: 0, routeRings: 0, landedOnce: false, demo: false, shot: null,
  slowmo: 0, cockpit: false, inFront: false, photo: null, landingCard: null
};

TT.keys = {};
TT.mouse = { down: false, x: 0, y: 0 };

TT.startRoute = function (index) {
  var st = TT.state;
  st.routeIndex = index;
  st.route = TT.ROUTES[index];
  st.screen = 'flying';
  st.routeThefts = 0; st.routeRings = 0; st.landedOnce = false;
  var diff = TT.DIFFICULTIES[st.difficulty];
  st.pilot = TT.newPilot();
  var from = TT.WORLD.islands[st.route.from];
  var runway = TT.runways.filter(function (r) { return r.island === from.name; })[0];
  if (runway) {
    TT.placeOnRunway(st.pilot, runway);
    st.hint = 'W — full throttle. Arrow up to lift off.';
  } else {
    st.pilot.x = from.x; st.pilot.z = from.z - from.radius;
    st.pilot.y = 430; st.pilot.speed = 58; st.pilot.throttle = 0.72;
    st.pilot.heading = Math.atan2(TT.WORLD.islands[st.route.to].x - from.x,
                                  TT.WORLD.islands[st.route.to].z - from.z);
    st.pilot.airborne = true;
    st.hint = 'Airborne. The ribbon is the prize.';
  }
  // The route's ace, plus two neighbours so the sky is never empty.
  st.rivals = [TT.spawnAce(st.route.ace, diff)];
  [1, 3].forEach(function (off) {
    var idx = (st.route.ace + off) % TT.ACES.length;
    if (idx !== st.route.ace) st.rivals.push(TT.spawnAce(idx, diff));
  });
  st.rings = (st.route.goal === 'rings')
    ? TT.makeRings(from, TT.WORLD.islands[st.route.to], st.route.need, 380)
    : TT.makeRings(from, TT.WORLD.islands[st.route.to], 3, 400);
  if (st.route.goal !== 'rings') st.rings.forEach(function (r) { r.taken = false; });
  TT.updateProgress();
};

TT.updateProgress = function () {
  var st = TT.state, route = st.route;
  if (!route) { st.progressText = ''; return; }
  var done = route.goal === 'rings' ? st.routeRings
    : route.goal === 'land' ? (st.landedOnce ? 1 : 0)
    : st.routeThefts;
  st.progressText = '— ' + Math.min(done, route.need) + ' / ' + route.need + ' ' +
    (route.goal === 'rings' ? 'rings' : route.goal === 'land' ? 'landing' : 'thefts');
  if (done >= route.need && st.screen === 'flying') {
    st.completed[st.routeIndex] = true;
    st.screen = 'won';
    TT.sound.fanfare();
  }
};

TT.readKeys = function (canvas) {
  var k = TT.keys;
  var keys = {
    throttleUp: !!(k['w'] || k['shift']),
    throttleDown: !!(k['s'] || k['control']),
    pitchUp: !!(k['arrowup']),
    pitchDown: !!(k['arrowdown']),
    bankLeft: !!(k['arrowleft'] || k['a']),
    bankRight: !!(k['arrowright'] || k['d']),
    rollLeft: !!k['q'], rollRight: !!k['e'], brake: !!k['b']
  };
  if (TT.mouse.down && canvas) {
    var dx = (TT.mouse.x / canvas.width - 0.5) * 2;
    var dy = (TT.mouse.y / canvas.height - 0.5) * 2;
    if (dx < -0.18) keys.bankLeft = true;
    if (dx > 0.18) keys.bankRight = true;
    if (dy < -0.2) keys.pitchUp = true;
    if (dy > 0.2) keys.pitchDown = true;
  }
  return keys;
};

// Autopilot: flies the demo and the screenshot scenes — chases the nearest
// ribbon, threads the next ring, and generally shows off.
TT.autopilotKeys = function (st) {
  var p = st.pilot;
  var keys = { throttleUp: p.throttle < 0.92, throttleDown: false, pitchUp: false,
               pitchDown: false, bankLeft: false, bankRight: false,
               rollLeft: false, rollRight: false, brake: false };
  var target = null;
  var nextRing = st.rings.filter(function (r) { return !r.taken; })[0];
  var nearest = null, bestD = 1e18;
  st.rivals.forEach(function (r) {
    var d = TT.ribbonDistance(r, p);
    if (d < bestD) { bestD = d; nearest = r; }
  });
  if (nearest && bestD < 900 && nearest.ribbon.length > 6) {
    var q = nearest.ribbon[Math.min(10, nearest.ribbon.length - 1)];
    target = { x: q.x, y: q.y, z: q.z };
  } else if (nextRing) target = nextRing;
  if (target) {
    var desired = Math.atan2(target.x - p.x, target.z - p.z);
    var turn = TT.angleWrap(desired - p.heading);
    if (turn > 0.12) keys.bankRight = true;
    if (turn < -0.12) keys.bankLeft = true;
    if (target.y > p.y + 26) keys.pitchUp = true;
    if (target.y < p.y - 26) keys.pitchDown = true;
  }
  if (!p.airborne) { keys.throttleUp = true; if (p.speed > 40) keys.pitchUp = true; }
  // Terrain sense: never chase a ribbon into a hillside.
  var safeAlt = TT.groundHeight(p.x, p.z) + 210;
  if (p.airborne && p.y < safeAlt) { keys.pitchUp = true; keys.pitchDown = false; }
  if (p.airborne && p.speed < 42) { keys.pitchDown = true; keys.pitchUp = false; }
  return keys;
};

TT.stepGame = function (dt, canvas) {
  var st = TT.state;
  st.time += dt;
  if (st.popup) { st.popup.timer -= dt; if (st.popup.timer <= 0) st.popup = null; }
  if (st.photo) { st.photo.timer -= dt; if (st.photo.timer <= 0) st.photo = null; }
  if (st.landingCard) { st.landingCard.timer -= dt; if (st.landingCard.timer <= 0) st.landingCard = null; }
  if (st.screen !== 'flying' || st.paused) return;
  var diff = TT.DIFFICULTIES[st.difficulty];
  var keys = (st.demo || st.shot) ? TT.autopilotKeys(st) : TT.readKeys(canvas);
  if (st.shot) keys = { throttleUp: false, throttleDown: false, pitchUp: false, pitchDown: false,
                        bankLeft: false, bankRight: false, rollLeft: false, rollRight: false, brake: false };
  var events = TT.stepFlight(st.pilot, keys, dt, diff, st.time);
  st.rivals.forEach(function (r) { TT.stepAce(r, dt, st.time, st.pilot); });
  st.rivals.forEach(function (r) {
    if (r.taunt) { r.taunt.timer -= dt; if (r.taunt.timer <= 0) r.taunt = null; }
  });
  if (st.pilot.zoom) st.pilot.zoom = TT.lerp(st.pilot.zoom, 1, dt * 2.4);
  // The storm front drifts whether you watch it or not. Inside it: rivet-
  // shaking turbulence, and a hard throw forward if you ride it downwind.
  TT.stepFront(dt);
  var frontDist = Math.abs(TT.frontDistance(st.pilot.x, st.pilot.z));
  if (st.pilot.airborne && frontDist < TT.FRONT.halfWidth) {
    var align = Math.cos(TT.angleWrap(st.pilot.heading - TT.FRONT.windHeading));
    st.pilot.bank += Math.sin(st.time * 13.7) * dt * 0.55;
    st.pilot.pitch = TT.clamp(st.pilot.pitch + Math.sin(st.time * 11.3) * dt * 0.3, -0.72, 0.58);
    if (align > 0.45) {
      st.pilot.speed = Math.min(112, st.pilot.speed + dt * 10 * align);
      st.pilot.score += dt * 6;
    }
    if (!st.inFront) {
      st.inFront = true;
      st.popup = { text: 'IN THE FRONT', sub: 'Ride it downwind — the storm throws you forward.',
                   colour: '#ffd76a', timer: 2.0 };
    }
  } else if (frontDist > TT.FRONT.halfWidth + 300) st.inFront = false;

  var theft = TT.trySteal(st.rivals, st.pilot, dt);
  if (theft && theft.kind === 'stolen') {
    st.routeThefts += 1;
    st.popup = { text: 'WIND STOLEN  +' + theft.gainKnots + ' kt',
                 sub: theft.rival.ace.name + ' stalls!' +
                      (theft.combo > 1 ? '  Combo x' + theft.combo : ''),
                 colour: '#7df3ff', timer: 2.1 };
    TT.burst(canvas.width / 2, canvas.height * 0.52, '#7df3ff', 34);
    // Slow-motion steal cam: time thickens, the lens punches in on the
    // victim, then the stolen wind snaps you back to full speed.
    st.slowmo = 0.85;
    st.pilot.zoom = 1.2;
    // The harbour photographer was watching: photo-finish print of the theft.
    st.photo = { name: theft.rival.ace.name.replace(' the Weaver', ''),
                 colour: theft.rival.ace.colour, knots: theft.gainKnots,
                 combo: theft.combo, thefts: st.pilot.thefts, timer: 3.4 };
    TT.sound.steal(theft.combo);
    st.hint = '';
    TT.updateProgress();
  } else if (theft && theft.kind === 'stolen-back') {
    st.popup = { text: 'HE STOLE IT BACK', sub: 'The Landlord collects his rent.',
                 colour: '#ff8a7a', timer: 2.1 };
    TT.sound.stolenBack();
  }
  var ring = TT.checkRings(st.rings, st.pilot);
  if (ring) {
    if (st.route && st.route.goal === 'rings') st.routeRings += 1;
    st.popup = { text: 'RING THREADED', sub: st.routeRings + ' of ' + (st.route ? st.route.need : 0),
                 colour: '#ffd76a', timer: 1.6 };
    TT.burst(canvas.width / 2, canvas.height * 0.42, '#ffd76a', 30);
    TT.sound.ring();
    TT.updateProgress();
  }
  events.forEach(function (ev) {
    if (ev === 'takeoff') st.hint = 'Find a glowing ribbon. Dive through it.';
    if (ev === 'stall') TT.sound.stall();
    if (ev === 'landed') {
      TT.sound.thump();
      if (st.pilot.lastLanding) {
        st.landingCard = st.pilot.lastLanding;
        st.popup = { text: 'LANDING ' + st.landingCard.letter + ' — ' + st.landingCard.label,
                     sub: st.landingCard.island + ' · sink ' + st.landingCard.sinkFpm +
                          ' fpm · centreline ' + st.landingCard.centreM + ' m',
                     colour: '#ffd76a', timer: 2.2 };
        st.pilot.score += { S: 300, A: 180, B: 90, C: 25 }[st.landingCard.letter];
      }
      st.hint = 'Down. Roll to a stop to refuel and repair.';
      if (st.route && st.route.goal === 'land' && TT.nearRunway(st.pilot) &&
          TT.nearRunway(st.pilot).island === TT.WORLD.islands[st.route.to].name) {
        st.landedOnce = true; TT.updateProgress();
      }
    }
    if (ev === 'serviced') st.hint = 'Fuelled and patched. W to roll again.';
    if (ev === 'hard-landing' || ev === 'ditched') { TT.sound.thump(); st.hint = 'That arrival will be discussed.'; }
    if (ev === 'crashed') { TT.sound.thump(); st.screen = 'lost'; }
    if (ev === 'barrel-roll') st.popup = { text: 'BARREL ROLL', sub: '', colour: '#fff', timer: 1.1 };
  });
  if (st.pilot.fuel <= 0 && !st.pilot.airborne && st.pilot.speed < 4) st.screen = 'lost';
  TT.sound.update(st.pilot);
};

TT.renderGame = function (ctx, canvas, dt) {
  var st = TT.state, w = canvas.width, h = canvas.height;
  if (st.screen === 'chart') { TT.drawTitleScreen(ctx, w, h, st, st.time); return; }
  var p = st.pilot;
  var cam = TT.makeCamera(p, w, h);
  TT.drawSky(ctx, w, h, st.time);
  TT.drawClouds(ctx, cam, st.time);
  TT.drawSea(ctx, cam, w, h, p, st.time);
  var islands = TT.WORLD.islands.slice().sort(function (a, b) {
    var da = (a.x - p.x) * (a.x - p.x) + (a.z - p.z) * (a.z - p.z);
    var db = (b.x - p.x) * (b.x - p.x) + (b.z - p.z) * (b.z - p.z);
    return db - da;
  });
  islands.forEach(function (isl) { TT.drawIsland(ctx, cam, isl, st.time); });
  TT.runways.forEach(function (r) { TT.drawRunway(ctx, cam, r); });
  TT.drawStormFront(ctx, cam, st.time);
  TT.drawRings(ctx, cam, st.rings, st.time);
  TT.drawRibbons(ctx, cam, st.rivals, st.time);
  st.rivals.forEach(function (r) { TT.drawRivalPlane(ctx, cam, r, st.time); });
  st.rivals.forEach(function (r) { TT.drawTaunt(ctx, cam, r); });
  if (st.cockpit) TT.drawCockpit(ctx, w, h, p, st.time);
  else TT.drawPlayerPlane(ctx, w, h, p, st.time);
  if (st.slowmo > 0) {
    // Vignette while time is thick: the photo-finish moment.
    var vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.34, w / 2, h / 2, h * 0.78);
    vig.addColorStop(0, 'rgba(8,30,48,0)');
    vig.addColorStop(1, 'rgba(8,30,48,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
  TT.stepParticles(ctx, dt || 0.016);
  TT.drawHud(ctx, w, h, st);
  if (st.screen === 'won') TT.drawEndScreen(ctx, w, h, st, true);
  if (st.screen === 'lost') TT.drawEndScreen(ctx, w, h, st, false);
  if (st.paused) {
    ctx.fillStyle = 'rgba(10,34,52,0.55)'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P to fly', w / 2, h / 2);
  }
};

// Staged scenes for the maker's screenshots: real game state, real renders.
// Each one shows a different promise of the game; the cover shows the theft.
TT.stageShot = function (name) {
  var st = TT.state;
  st.shot = name;
  if (name === 'chart') { st.screen = 'chart'; st.routeIndex = 0; return; }
  TT.startRoute(name === 'ace' ? 9 : name === 'runway' ? 11 : 0);
  st.screen = 'flying';
  var p = st.pilot;
  if (name === 'steal') {
    // Mid-theft: you are inside Mira's ribbon, she is nose-down ahead, a ring
    // waits beyond her and Gullrest with its runway spreads below.
    p.x = 120; p.y = 470; p.z = -1500; p.heading = 0.12; p.pitch = -0.06; p.bank = -0.2;
    p.speed = 88; p.throttle = 0.85; p.airborne = true; p.stolenBoost = 22;
    p.combo = 3; p.thefts = 3; p.score = 600; p.zoom = 1.14;
    st.slowmo = 0.6; // the steal-cam vignette, frozen at the photo-finish
    TT.FRONT.x = -5200; TT.FRONT.z = 3600; // storm wall on the far horizon
    var mira = st.rivals[0];
    mira.x = p.x + 215; mira.y = p.y + 30; mira.z = p.z + 445;
    mira.heading = 0.12; mira.pitch = -0.5; mira.bank = 0.65; mira.speed = 23;
    mira.stalledFor = 2.6;
    mira.taunt = { text: 'MY WIND!', timer: 2.6 };
    mira.ribbon = [];
    for (var i = 0; i < 30; i++) {
      var t = i / 29;
      mira.ribbon.push({
        x: mira.x - Math.sin(0.12) * i * 26 + Math.sin(t * 4.2) * 70 * t - t * 275,
        y: mira.y - i * 3.4 - Math.sin(t * 3.1) * 26,
        z: mira.z - Math.cos(0.12) * i * 26,
        age: i * 0.12
      });
    }
    st.rivals[1].x = p.x - 900; st.rivals[1].y = 620; st.rivals[1].z = p.z + 1800;
    st.rivals[2].x = p.x + 1400; st.rivals[2].y = 540; st.rivals[2].z = p.z + 2400;
    st.rings = [{ x: p.x - 430, y: p.y - 60, z: p.z + 1250, radius: 82, taken: false },
                { x: p.x - 380, y: p.y + 110, z: p.z + 2600, radius: 66, taken: false }];
    st.popup = { text: 'WIND STOLEN  +46 kt', sub: 'Mira stalls!  Combo x3',
                 colour: '#7df3ff', timer: 1.15 };
    st.photo = { name: 'Mira', colour: '#e4572e', knots: 46, combo: 3,
                 thefts: 3, timer: 3.0 };
    st.hint = '';
    st.routeThefts = 1; TT.updateProgress();
    st.screen = 'flying'; // progress may have completed route 1; keep flying for the shot
  } else if (name === 'runway') {
    // Final approach to Gullrest: runway ahead and below, town and hills around.
    var rwy = TT.runways[0];
    p.x = rwy.x - Math.sin(rwy.heading) * 820 + Math.cos(rwy.heading) * 240;
    p.z = rwy.z - Math.cos(rwy.heading) * 820 - Math.sin(rwy.heading) * 240;
    p.y = 310; p.heading = Math.atan2(rwy.x - p.x, rwy.z - p.z); p.pitch = -0.16; p.bank = 0.16;
    p.speed = 52; p.throttle = 0.34; p.airborne = true; p.fuel = 38; p.vy = -1.6;
    st.rivals[0].x = p.x - 1500; st.rivals[0].y = 700; st.rivals[0].z = p.z + 2200;
    st.rings = [];
    st.cockpit = true; // the approach as the pilot sees it: gunsight on the strip
    TT.FRONT.x = 5200; TT.FRONT.z = 5200; // weather far away, sky kind
    st.hint = 'Final approach — Gullrest runway ahead. B to brake, flare gently.';
  } else if (name === 'ace') {
    // The Landlord's sky at Widow Rock: lighthouse, dusk island, fat ribbon.
    var isl = TT.WORLD.islands[5];
    p.x = isl.x - 800; p.y = 640; p.z = isl.z - 3500;
    p.heading = Math.atan2(isl.x - p.x, isl.z - p.z); p.pitch = 0.0; p.bank = 0.26;
    p.speed = 74; p.throttle = 0.9; p.airborne = true; p.combo = 2; p.thefts = 5; p.score = 1250;
    TT.FRONT.x = isl.x + 6200; TT.FRONT.z = isl.z + 6200; // weather elsewhere; this sky is his
    var lord = st.rivals[0];
    lord.x = p.x + 270; lord.y = p.y - 6; lord.z = p.z + 520;
    lord.heading = 0.06; lord.bank = -0.5; lord.pitch = 0.1;
    lord.taunt = { text: 'RENT IS DUE.', timer: 2.6 };
    lord.ribbon = [];
    for (var j = 0; j < 30; j++) {
      lord.ribbon.push({
        x: lord.x - j * 4 + Math.sin(j * 0.55) * 46,
        y: lord.y - j * 2.2,
        z: lord.z - j * 27,
        age: j * 0.12
      });
    }
    st.rings = [{ x: isl.x - 700, y: 620, z: isl.z - 1750, radius: 84, taken: false }];
    st.popup = { text: 'RENT DAY', sub: 'Steal four. Give none back.', colour: '#ffd76a', timer: 1.15 };
    st.hint = '';
  }
};

TT.boot = function () {
  var canvas = document.getElementById('sky');
  var ctx = canvas.getContext('2d');
  function fit() {
    var scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    canvas.style.width = Math.floor(1280 * scale) + 'px';
    canvas.style.height = Math.floor(720 * scale) + 'px';
  }
  window.addEventListener('resize', fit); fit();

  var params = new URLSearchParams(window.location.search);
  if (params.get('shot')) TT.stageShot(params.get('shot'));
  else if (params.has('demo')) { TT.state.demo = true; TT.startRoute(0); }

  window.addEventListener('keydown', function (ev) {
    var key = ev.key.toLowerCase();
    TT.keys[key] = true;
    TT.sound.start();
    var st = TT.state;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(key) >= 0) ev.preventDefault();
    if (st.screen === 'chart') {
      if (key === 'arrowdown') st.routeIndex = Math.min(TT.ROUTES.length - 1, st.routeIndex + 1);
      if (key === 'arrowup') st.routeIndex = Math.max(0, st.routeIndex - 1);
      if (key >= '1' && key <= '3' && ev.shiftKey) st.difficulty = Number(key) - 1;
      if (key === 'enter' || key === ' ') TT.startRoute(st.routeIndex);
    } else if (st.screen === 'won' || st.screen === 'lost') {
      if (key === 'enter') st.screen = 'chart';
      if (key === 'r') TT.startRoute(st.routeIndex);
    } else {
      if (key === 'm') st.screen = 'chart';
      if (key === 'p') st.paused = !st.paused;
      if (key === 'c') st.cockpit = !st.cockpit;
    }
  });
  window.addEventListener('keyup', function (ev) { TT.keys[ev.key.toLowerCase()] = false; });
  canvas.addEventListener('mousedown', function (ev) {
    TT.sound.start();
    var rect = canvas.getBoundingClientRect();
    TT.mouse.x = (ev.clientX - rect.left) / rect.width * 1280;
    TT.mouse.y = (ev.clientY - rect.top) / rect.height * 720;
    TT.mouse.down = true;
    var st = TT.state;
    if (st.screen === 'chart') {
      if (TT.mouse.x > 800 && TT.mouse.y > 262 && TT.mouse.y < 640) {
        var idx = Math.floor((TT.mouse.y - 266) / 29);
        if (idx >= 0 && idx < TT.ROUTES.length) {
          if (st.routeIndex === idx) TT.startRoute(idx); else st.routeIndex = idx;
        }
      } else if (TT.mouse.y > 640) TT.startRoute(st.routeIndex);
    }
  });
  canvas.addEventListener('mousemove', function (ev) {
    var rect = canvas.getBoundingClientRect();
    TT.mouse.x = (ev.clientX - rect.left) / rect.width * 1280;
    TT.mouse.y = (ev.clientY - rect.top) / rect.height * 720;
  });
  window.addEventListener('mouseup', function () { TT.mouse.down = false; });

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (TT.state.slowmo > 0) { TT.state.slowmo -= dt; dt *= 0.32; }
    if (!TT.state.shot) TT.stepGame(dt, canvas);
    else { TT.state.time += dt; TT.particles = TT.particles; }
    TT.renderGame(ctx, canvas, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // Counts for the maker's smoke test; also handy in the console.
  window.TAILWIND_COUNTS = {
    islands: TT.WORLD.islands.length, routes: TT.ROUTES.length,
    aces: TT.ACES.length, difficulties: TT.DIFFICULTIES.length,
    runways: TT.runways.length,
    taunts: TT.ACES.reduce(function (n, a) { return n + a.robbed.length + 1; }, 0),
    stormFront: TT.FRONT ? 1 : 0,
    photoFinish: TT.drawPhotoFinish ? 1 : 0,
    landingGrades: TT.approachGrade ? 4 : 0,
    aceChips: TT.ACES.length
  };
};

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', TT.boot);
  else TT.boot();
}

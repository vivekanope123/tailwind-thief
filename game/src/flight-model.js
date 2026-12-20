// TAILWIND THIEF — flight-model.js
// Arcade-but-honest flight: throttle and pitch trade speed for height, banking
// turns you, diving pays speed back, climbing on an empty throttle stalls you.
// Fuel and damage turn every sortie into decisions, and a runway landing
// refuels and repairs. Stealing slipstream is the third engine.

var TT = window.TT || (window.TT = {});

TT.newPilot = function () {
  return {
    x: 0, y: 27, z: -240, heading: 0.4, pitch: 0, bank: 0, roll: 0,
    speed: 0, throttle: 0, fuel: 100, damage: 0, airborne: false,
    stalled: false, stolenBoost: 0, combo: 0, comboTimer: 0,
    score: 0, thefts: 0, ringsTaken: 0, vy: 0
  };
};

TT.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
TT.lerp = function (a, b, t) { return a + (b - a) * t; };
TT.angleWrap = function (a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

// One physics step. keys: {pitchUp,pitchDown,bankLeft,bankRight,throttleUp,
// throttleDown,rollLeft,rollRight,brake}. diff: a DIFFICULTIES entry.
// Returns event strings the loop turns into sound and banners.
TT.stepFlight = function (p, keys, dt, diff, time) {
  var events = [];
  var pitchRate = 0.85, bankRate = 2.4;

  if (keys.throttleUp) p.throttle = TT.clamp(p.throttle + dt * 0.55, 0, 1);
  if (keys.throttleDown) p.throttle = TT.clamp(p.throttle - dt * 0.7, 0, 1);
  if (keys.brake) p.throttle = TT.clamp(p.throttle - dt * 1.4, 0, 1);

  // Barrel roll: a full corkscrew that sheds a pursuer and looks wonderful.
  if ((keys.rollLeft || keys.rollRight) && p.airborne && Math.abs(p.roll) < 0.01) {
    p.roll = keys.rollLeft ? -Math.PI * 2 : Math.PI * 2;
    p.speed = Math.max(diff.stallSpeed + 4, p.speed - 3);
    events.push('barrel-roll');
  }
  if (Math.abs(p.roll) > 0.01) {
    var step = Math.sign(p.roll) * Math.min(Math.abs(p.roll), dt * 5.2);
    p.roll -= step;
  }

  var targetBank = (keys.bankLeft ? -0.95 : 0) + (keys.bankRight ? 0.95 : 0);
  p.bank = TT.lerp(p.bank, targetBank, Math.min(1, dt * bankRate));
  if (p.airborne) p.heading += Math.sin(p.bank) * dt * (26 / Math.max(28, p.speed)) * 1.9;

  var pitchInput = (keys.pitchUp ? 1 : 0) - (keys.pitchDown ? 1 : 0);
  if (p.airborne) {
    p.pitch = TT.clamp(p.pitch + pitchInput * pitchRate * dt, -0.72, 0.58);
    if (!pitchInput) p.pitch = TT.lerp(p.pitch, 0, dt * 0.55); // nose settles level
  } else {
    p.pitch = TT.lerp(p.pitch, p.speed > 34 ? 0.16 : 0, dt * 2);
  }

  // Energy: engine pushes, drag resists, gravity keeps the books.
  var thrust = p.fuel > 0 ? p.throttle * 30 : 0;
  var drag = 0.0042 * p.speed * p.speed + Math.abs(p.bank) * 2.2;
  var gravityTrade = -Math.sin(p.pitch) * 21;
  p.speed = TT.clamp(p.speed + (thrust - drag + gravityTrade) * dt, 0, 112);
  if (p.stolenBoost > 0) p.stolenBoost = Math.max(0, p.stolenBoost - dt * 9);

  // Stall: too slow with the nose up, the wing gives up and the nose drops.
  var wasStalled = p.stalled;
  p.stalled = p.airborne && p.speed < diff.stallSpeed && p.pitch > -0.12;
  if (p.stalled) {
    p.pitch = TT.lerp(p.pitch, -0.5, dt * 2.6);
    if (!wasStalled) events.push('stall');
  }

  // Wind gusts shove the airframe sideways, worse on Ace.
  var gust = Math.sin(time * 0.7 + p.y * 0.01) * diff.wind * (p.airborne ? 1 : 0);
  var fx = Math.sin(p.heading), fz = Math.cos(p.heading);
  var climb = Math.sin(p.pitch) * p.speed * (p.stalled ? 0.25 : 1);
  p.vy = p.airborne ? climb : 0;
  p.x += (fx * Math.cos(p.pitch) * p.speed + Math.cos(p.heading) * gust) * dt;
  p.z += (fz * Math.cos(p.pitch) * p.speed - Math.sin(p.heading) * gust) * dt;
  p.y += p.vy * dt;
  if (p.y > TT.WORLD.ceiling) { p.y = TT.WORLD.ceiling; p.pitch = Math.min(p.pitch, 0); }

  if (p.fuel > 0 && p.throttle > 0.02) p.fuel = Math.max(0, p.fuel - dt * diff.fuelRate * (0.35 + p.throttle));
  if (p.comboTimer > 0) { p.comboTimer -= dt; if (p.comboTimer <= 0) p.combo = 0; }

  // Ground: runway shelf, island slope or sea — each reads differently.
  var ground = TT.groundHeight(p.x, p.z);
  var onRunway = TT.nearRunway(p);
  var floor = onRunway ? onRunway.y : Math.max(ground, 0);
  if (!p.airborne && p.speed > 36 && p.pitch > 0.08) {
    p.airborne = true;
    p.y = floor + 4.5;
    p.vy = Math.sin(p.pitch) * p.speed;
    events.push('takeoff');
  }
  if (p.y <= floor + 1.6 && p.vy <= 2) {
    var sink = -p.vy;
    if (p.airborne && onRunway) {
      p.lastLanding = TT.gradeFrom(onRunway.island, sink,
        TT.runwayOffset(p, onRunway).across, false);
    }
    if (p.airborne && (sink > 13 || Math.abs(p.bank) > 0.75 || p.speed > 78)) {
      p.damage = Math.min(100, p.damage + 34 + sink);
      events.push(p.damage >= 100 ? 'crashed' : 'hard-landing');
      p.speed *= 0.35; p.airborne = false; p.y = floor + 1.6; p.pitch = 0; p.bank = 0;
    } else {
      if (p.airborne && onRunway) events.push('landed');
      if (p.airborne && !onRunway && ground <= 0.5) { p.damage = Math.min(100, p.damage + 18); events.push('ditched'); }
      p.airborne = false; p.y = floor + 1.6;
      if (p.throttle < 0.1) p.speed = Math.max(0, p.speed - dt * 16);
    }
    if (onRunway && p.speed < 9 && (p.fuel < 99 || p.damage > 0)) {
      p.fuel = Math.min(100, p.fuel + dt * 26);
      p.damage = Math.max(0, p.damage - dt * 14);
      if (p.fuel >= 99.5 && p.damage <= 0.5) events.push('serviced');
    }
  }
  return events;
};

// Landing grades: sink rate and centreline offset at touchdown, lettered
// S/A/B/C. The approach coach grades the same numbers live while lined up,
// so a greaser is something you fly toward, not luck you discover after.
TT.gradeFrom = function (island, sink, centre, live) {
  var sinkFpm = Math.round(Math.max(0, sink) * 197);
  var centreM = Math.round(Math.abs(centre));
  var letter = (sinkFpm <= 260 && centreM <= 14) ? 'S'
    : (sinkFpm <= 480 && centreM <= 30) ? 'A'
    : (sinkFpm <= 820 && centreM <= 52) ? 'B' : 'C';
  var label = { S: 'greaser', A: 'tidy', B: 'firm', C: 'discussed' }[letter];
  return { island: island, sinkFpm: sinkFpm, centreM: centreM,
           letter: letter, label: label, live: !!live, timer: 4.2 };
};
TT.runwayOffset = function (p, r) {
  var dx = p.x - r.x, dz = p.z - r.z;
  return {
    along: dx * Math.sin(r.heading) + dz * Math.cos(r.heading),
    across: dx * Math.cos(r.heading) - dz * Math.sin(r.heading)
  };
};
TT.approachGrade = function (p) {
  if (!p.airborne || p.y > 520) return null;
  var best = null;
  for (var i = 0; i < TT.runways.length; i++) {
    var r = TT.runways[i], off = TT.runwayOffset(p, r);
    var dist = Math.sqrt(off.along * off.along + off.across * off.across);
    var headingErr = Math.abs(TT.angleWrap(p.heading - r.heading));
    if (dist < 1900 && Math.abs(off.across) < 340 && headingErr < 0.85) {
      if (!best || dist < best.dist) best = { r: r, off: off, dist: dist };
    }
  }
  if (!best) return null;
  // Project the centreline error at the threshold, not just where you are.
  var drift = Math.sin(TT.angleWrap(p.heading - best.r.heading)) * Math.max(0, -best.off.along);
  return TT.gradeFrom(best.r.island, -p.vy, best.off.across + drift, true);
};

TT.nearRunway = function (p) {
  for (var i = 0; i < TT.runways.length; i++) {
    var r = TT.runways[i];
    var dx = p.x - r.x, dz = p.z - r.z;
    var along = dx * Math.sin(r.heading) + dz * Math.cos(r.heading);
    var across = dx * Math.cos(r.heading) - dz * Math.sin(r.heading);
    if (Math.abs(along) < r.length / 2 && Math.abs(across) < r.width) return r;
  }
  return null;
};

// Place the pilot on a runway threshold, ready to roll.
TT.placeOnRunway = function (p, runway) {
  p.x = runway.x - Math.sin(runway.heading) * (runway.length / 2 - 60);
  p.z = runway.z - Math.cos(runway.heading) * (runway.length / 2 - 60);
  p.y = runway.y + 1.6;
  p.heading = runway.heading;
  p.pitch = 0; p.bank = 0; p.roll = 0; p.speed = 0; p.throttle = 0;
  p.airborne = false; p.stalled = false;
};

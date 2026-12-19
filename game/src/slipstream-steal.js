// TAILWIND THIEF — slipstream-steal.js
// The hook. Every ace drags a glowing ribbon of slipstream behind them.
// Draft inside it for a gentle pull; dive THROUGH it and you steal the wind
// outright: your speed jumps, their nose drops, they stall out of the sky.
// Chain thefts for combo score. The Landlord steals back if you linger.

var TT = window.TT || (window.TT = {});

TT.spawnAce = function (aceIndex, diff) {
  var ace = TT.ACES[aceIndex];
  var isl = TT.WORLD.islands[ace.island];
  var a = aceIndex * 1.7;
  return {
    ace: ace, index: aceIndex,
    x: isl.x + Math.cos(a) * isl.radius * 0.9,
    y: 320 + aceIndex * 55,
    z: isl.z + Math.sin(a) * isl.radius * 0.9,
    heading: a + Math.PI / 2, pitch: 0, bank: 0.4, roll: 0,
    speed: ace.speed * (diff ? diff.rivalBoost : 1),
    cruiseSpeed: ace.speed * (diff ? diff.rivalBoost : 1),
    ribbon: [], ribbonTimer: 0, stalledFor: 0, stealCooldown: 0,
    draftTime: 0, phase: aceIndex * 2.3, stolenCount: 0
  };
};

// Each ace flies their own pattern around their island.
TT.stepAce = function (r, dt, time, pilot) {
  var isl = TT.WORLD.islands[r.ace.island];
  var dx = isl.x - r.x, dz = isl.z - r.z;
  var distHome = Math.sqrt(dx * dx + dz * dz);
  var desired = Math.atan2(dx, dz) + Math.PI / 2; // tangent: circle the island
  if (distHome > isl.radius * 1.7) desired = Math.atan2(dx, dz);
  if (distHome < isl.radius * 0.55) desired = Math.atan2(-dx, -dz) + Math.PI / 2;

  var behaviour = r.ace.behaviour;
  var targetAlt = 330 + r.index * 50;
  if (behaviour === 'weave') desired += Math.sin(time * 0.9 + r.phase) * 0.85;
  if (behaviour === 'dive') targetAlt = 380 + Math.sin(time * 0.45 + r.phase) * 240;
  if (behaviour === 'guard') targetAlt = 300 + Math.sin(time * 0.8 + r.phase) * 70;
  if (behaviour === 'trick') {
    targetAlt = 420 + Math.sin(time * 0.6 + r.phase) * 150;
    if (Math.abs(r.roll) < 0.01 && Math.sin(time * 0.5 + r.phase) > 0.985) r.roll = Math.PI * 2;
  }
  if (behaviour === 'landlord' && pilot && pilot.airborne) {
    // He turns toward a thief who has robbed him twice, to collect.
    if (r.stolenCount >= 2) desired = Math.atan2(pilot.x - r.x, pilot.z - r.z);
    targetAlt = pilot.y + 40;
  }

  if (r.stalledFor > 0) {
    // Robbed: nose down, speed bleeding, falling until the wing bites again.
    r.stalledFor -= dt;
    r.pitch = TT.lerp(r.pitch, -0.55, dt * 3);
    r.speed = TT.lerp(r.speed, 21, dt * 1.6);
    r.bank = TT.lerp(r.bank, 0.7, dt * 2);
    if (r.stalledFor <= 0) r.speed = r.cruiseSpeed * 0.7;
  } else {
    var turn = TT.angleWrap(desired - r.heading);
    r.heading += TT.clamp(turn, -0.55 * dt, 0.55 * dt);
    r.bank = TT.lerp(r.bank, TT.clamp(turn * 1.4, -0.9, 0.9), dt * 2.2);
    r.pitch = TT.lerp(r.pitch, TT.clamp((targetAlt - r.y) * 0.004, -0.45, 0.4), dt * 1.6);
    r.speed = TT.lerp(r.speed, r.cruiseSpeed, dt * 0.35);
  }
  if (Math.abs(r.roll) > 0.01) r.roll -= Math.sign(r.roll) * Math.min(Math.abs(r.roll), dt * 4.6);
  if (r.stealCooldown > 0) r.stealCooldown -= dt;

  r.x += Math.sin(r.heading) * Math.cos(r.pitch) * r.speed * dt;
  r.z += Math.cos(r.heading) * Math.cos(r.pitch) * r.speed * dt;
  r.y += Math.sin(r.pitch) * r.speed * dt;
  var floor = TT.groundHeight(r.x, r.z) + 70;
  if (r.y < floor) { r.y = floor; r.pitch = Math.abs(r.pitch) * 0.5; r.stalledFor = 0; }
  if (r.y > 1150) r.y = 1150;

  // Lay the ribbon: a point every eighth of a second, kept for four seconds.
  r.ribbonTimer -= dt;
  if (r.ribbonTimer <= 0) {
    r.ribbonTimer = 0.12;
    r.ribbon.unshift({ x: r.x, y: r.y, z: r.z, age: 0 });
    if (r.ribbon.length > 34) r.ribbon.pop();
  }
  for (var i = 0; i < r.ribbon.length; i++) r.ribbon[i].age += dt;
};

// Distance from the pilot to the nearest mature ribbon point of one ace.
TT.ribbonDistance = function (r, p) {
  var best = 1e9;
  for (var i = 3; i < r.ribbon.length; i++) {
    var q = r.ribbon[i];
    var dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z;
    var d = dx * dx + dy * dy + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
};

// The theft itself. Returns a result object when wind changes hands.
TT.trySteal = function (rivals, p, dt) {
  if (!p.airborne) return null;
  for (var i = 0; i < rivals.length; i++) {
    var r = rivals[i];
    var d = TT.ribbonDistance(r, p);
    if (d < 30) {
      // Drafting: a gentle pull while you ride the ribbon.
      p.speed = Math.min(112, p.speed + dt * 7);
      r.draftTime += dt;
      if (r.draftTime > 1.1 && (!r.taunt || r.taunt.timer <= 0)) {
        r.taunt = { text: r.ace.draft, timer: 2.0 };
      }
      if (r.ace.behaviour === 'landlord' && r.draftTime > 2.6 && r.stealCooldown <= 0) {
        // He collects: your stolen wind snaps back to him.
        r.draftTime = 0; r.stealCooldown = 7;
        r.taunt = { text: 'Rent collected. With interest.', timer: 2.6 };
        p.speed = Math.max(24, p.speed - 26);
        p.combo = 0;
        return { kind: 'stolen-back', rival: r };
      }
      if (r.stealCooldown <= 0 && r.stalledFor <= 0) {
        // Dive through the ribbon: the wind is yours, the stall is theirs.
        var gain = 17 + Math.min(14, r.speed * 0.22);
        p.speed = Math.min(112, p.speed + gain);
        p.stolenBoost = gain;
        p.combo += 1; p.comboTimer = 9;
        p.thefts += 1;
        p.score += 100 * p.combo;
        r.stalledFor = 3.2;
        r.stealCooldown = 7;
        r.stolenCount += 1;
        r.draftTime = 0;
        r.taunt = { text: r.ace.robbed[(r.stolenCount - 1) % r.ace.robbed.length], timer: 2.6 };
        return { kind: 'stolen', rival: r, gainKnots: Math.round(gain * 1.94), combo: p.combo };
      }
    } else if (r.draftTime > 0) {
      r.draftTime = Math.max(0, r.draftTime - dt * 2);
    }
  }
  return null;
};

// Ring gates: fly through the hoop, not merely near it.
TT.checkRings = function (rings, p) {
  for (var i = 0; i < rings.length; i++) {
    var ring = rings[i];
    if (ring.taken) continue;
    var dx = p.x - ring.x, dy = p.y - ring.y, dz = p.z - ring.z;
    if (dx * dx + dy * dy + dz * dz < ring.radius * ring.radius) {
      ring.taken = true;
      p.ringsTaken += 1;
      p.score += 150;
      p.speed = Math.min(112, p.speed + 4);
      return ring;
    }
    break; // rings are taken in order; only the next hoop is live
  }
  return null;
};

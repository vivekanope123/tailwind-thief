// TAILWIND THIEF — world-islands.js
// The archipelago: six islands, their runways, ring gates, the twelve routes
// between them and the six ace pilots who own the wind over each one.
// The wind only blows when you steal it: every rival leaves a glowing
// slipstream ribbon behind it, and diving through that ribbon steals its speed.

var TT = window.TT || (window.TT = {});

TT.WORLD = {
  seaLevel: 0,
  ceiling: 1400,
  islands: [
    { name: 'Gullrest',    x: 0,     z: 0,     radius: 950,  peak: 210, hue: 96,  runway: true,  town: 26, trees: 90 },
    { name: 'Emberpeak',   x: 3400,  z: -2600, radius: 1050, peak: 520, hue: 18,  volcano: true, town: 8, trees: 40 },
    { name: 'Palmshade',   x: -3600, z: -1800, radius: 820,  peak: 150, hue: 130, runway: true,  town: 18, trees: 130 },
    { name: 'The Teeth',   x: 2600,  z: 3200,  radius: 760,  peak: 430, hue: 70,  rocks: true,   town: 0,  trees: 22 },
    { name: 'Lantern Cay', x: -2800, z: 3000,  radius: 700,  peak: 120, hue: 160, runway: true,  town: 22, trees: 70 },
    { name: 'Widow Rock',  x: 200,   z: -5200, radius: 880,  peak: 380, hue: 265, lighthouse: true, town: 6, trees: 34 }
  ]
};

// Deterministic scatter so every pilot sees the same islands.
TT.seeded = function (seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

TT.buildIslandDetail = function (island, index) {
  var rnd = TT.seeded(1234 + index * 777);
  island.treesAt = [];
  for (var i = 0; i < island.trees; i++) {
    var a = rnd() * Math.PI * 2, r = island.radius * (0.25 + rnd() * 0.62);
    island.treesAt.push({ x: island.x + Math.cos(a) * r, z: island.z + Math.sin(a) * r, s: 0.7 + rnd() * 0.9 });
  }
  island.housesAt = [];
  for (var j = 0; j < island.town; j++) {
    var b = rnd() * Math.PI * 2, d = island.radius * (0.55 + rnd() * 0.3);
    island.housesAt.push({ x: island.x + Math.cos(b) * d, z: island.z + Math.sin(b) * d, roof: Math.floor(rnd() * 4) });
  }
  island.shape = [];
  for (var k = 0; k < 14; k++) island.shape.push(0.82 + rnd() * 0.34);
  return island;
};
TT.WORLD.islands.forEach(TT.buildIslandDetail);

// Height of the ground under a point: a smooth cone per island, sea elsewhere.
TT.groundHeight = function (x, z) {
  var best = 0;
  for (var i = 0; i < TT.WORLD.islands.length; i++) {
    var isl = TT.WORLD.islands[i];
    var dx = x - isl.x, dz = z - isl.z;
    var d = Math.sqrt(dx * dx + dz * dz);
    if (d < isl.radius) {
      var t = 1 - d / isl.radius;
      var h = isl.peak * t * t * (3 - 2 * t);
      if (isl.runway && d < isl.radius * 0.42) h = Math.min(h, 26); // flattened airfield shelf
      if (h > best) best = h;
    }
  }
  return best;
};

// Runways sit on the airfield shelf of the three inhabited islands.
TT.runways = TT.WORLD.islands.filter(function (i) { return i.runway; }).map(function (isl, n) {
  return {
    island: isl.name, x: isl.x, z: isl.z, y: 27,
    heading: [0.4, 2.2, 4.4][n], length: 700, width: 60
  };
});

// Ring gates: a slalom of glowing hoops strung between the islands.
TT.makeRings = function (fromIsland, toIsland, count, baseAlt) {
  var rings = [];
  for (var i = 0; i < count; i++) {
    var t = (i + 1) / (count + 1);
    var sway = Math.sin(t * Math.PI * 2.2) * 420;
    var dx = toIsland.x - fromIsland.x, dz = toIsland.z - fromIsland.z;
    var len = Math.sqrt(dx * dx + dz * dz) || 1;
    rings.push({
      x: fromIsland.x + dx * t + (-dz / len) * sway,
      z: fromIsland.z + dz * t + (dx / len) * sway,
      y: baseAlt + Math.sin(t * Math.PI * 3) * 130,
      radius: 62, taken: false
    });
  }
  return rings;
};

// The six aces. Each owns the wind differently; each can be robbed the same way.
TT.ACES = [
  { name: 'Mira the Weaver',    island: 0, colour: '#e4572e', behaviour: 'weave',   speed: 52, blurb: 'Her ribbon snakes. Cut across the S, not along it.' },
  { name: 'Old Cobalt',         island: 2, colour: '#2e6fe4', behaviour: 'cruise',  speed: 47, blurb: 'Steady as a timetable. The kindest wind to steal.' },
  { name: 'The Diver',          island: 3, colour: '#17a398', behaviour: 'dive',    speed: 58, blurb: 'Climbs, then falls out of the sky. Steal on his way down.' },
  { name: 'Sister Lantern',     island: 4, colour: '#f2b134', behaviour: 'guard',   speed: 54, blurb: 'Circles the rings and guards her tail jealously.' },
  { name: 'Pirouette',          island: 1, colour: '#9b5de5', behaviour: 'trick',   speed: 60, blurb: 'Barrel-rolls for joy. Her ribbon corkscrews.' },
  { name: 'The Landlord of the Wind', island: 5, colour: '#22223b', behaviour: 'landlord', speed: 64, blurb: 'Draft him too long and he steals it back, with interest.' }
];

// Twelve routes. Goals mix rings, thefts, landings and ace duels so no two
// sorties ask the same question of your throttle hand.
TT.ROUTES = [
  { name: 'First Theft',        from: 0, to: 0, goal: 'steal',  need: 1, ace: 0, text: 'Dive through Mira\u2019s slipstream and steal her speed.' },
  { name: 'Gullrest Circuit',   from: 0, to: 2, goal: 'rings',  need: 5, ace: 1, text: 'Thread five rings to Palmshade. Land to refuel.' },
  { name: 'Cobalt\u2019s Rent', from: 2, to: 2, goal: 'steal',  need: 3, ace: 1, text: 'Rob Old Cobalt three times before your fuel runs dry.' },
  { name: 'Emberpeak Climb',    from: 0, to: 1, goal: 'rings',  need: 6, ace: 4, text: 'Climb the volcano rings. Thin air, fat ribbon.' },
  { name: 'Teeth of the Diver', from: 0, to: 3, goal: 'duel',   need: 3, ace: 2, text: 'Steal from The Diver three times among the rocks.' },
  { name: 'Lantern Run',        from: 2, to: 4, goal: 'rings',  need: 6, ace: 3, text: 'Six rings to Lantern Cay, Sister Lantern watching.' },
  { name: 'Guarded Hoops',      from: 4, to: 4, goal: 'rings',  need: 4, ace: 3, text: 'Take her rings while she circles them.' },
  { name: 'Pirouette Waltz',    from: 1, to: 1, goal: 'steal',  need: 4, ace: 4, text: 'Four thefts from a corkscrew ribbon.' },
  { name: 'Widow\u2019s Light', from: 4, to: 5, goal: 'rings',  need: 7, ace: 5, text: 'Seven rings into the dusk at Widow Rock.' },
  { name: 'Rent Day',           from: 5, to: 5, goal: 'duel',   need: 4, ace: 5, text: 'The Landlord collects. Steal four, give none back.' },
  { name: 'The Long Robbery',   from: 0, to: 5, goal: 'steal',  need: 8, ace: 5, text: 'Eight thefts, any ace, one tank of fuel.' },
  { name: 'Home on Stolen Wind', from: 5, to: 0, goal: 'land', need: 1, ace: 0, text: 'Bring her home to Gullrest and land her gently.' }
];

TT.DIFFICULTIES = [
  { name: 'Cadet', wind: 0.3, fuelRate: 0.55, rivalBoost: 0.88, stallSpeed: 24, label: 'Kind air, patient aces' },
  { name: 'Pilot', wind: 0.8, fuelRate: 0.85, rivalBoost: 1.0,  stallSpeed: 28, label: 'The honest sky' },
  { name: 'Ace',   wind: 1.6, fuelRate: 1.2,  rivalBoost: 1.14, stallSpeed: 33, label: 'Gusts, thirst and thieves' }
];

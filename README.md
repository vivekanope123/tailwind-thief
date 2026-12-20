# TAILWIND THIEF

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/vivekanope123/tailwind-thief/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/vivekanope123/tailwind-thief/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**The wind only blows when you steal it.**

Every ace pilot drags a glowing ribbon of slipstream behind them. Dive through
that ribbon and the wind changes hands: your speed jumps by forty knots, their
nose drops, and they stall out of the sky in front of you. Chain thefts for
combo score, thread the ring gates between six islands, and bring her home to
a runway before the fuel — or the airframe — runs out.

**12 routes, 6 islands, 6 ace pilots, 3 difficulties, 3 runways.**

A complete flight game in static files: no build step, no network, no assets.
Open `game/index.html` in desktop Chrome, or run `node serve.ts` and visit the
local address it prints. Every island, aeroplane and instrument is painted on
canvas; every sound is synthesised with WebAudio.

## The hook: steal the slipstream

- **Draft** inside a ribbon for a gentle pull that builds your speed.
- **Dive through it** to steal outright: +40 kt or more, combo multiplier up,
  and the victim stalls nose-down with STOLEN! over their tail.
- **Chain it** — each theft inside nine seconds raises the combo. The fastest
  way across the archipelago is from one ace's ribbon to the next.
- **They talk back.** Every ace has something to say about being robbed —
  Mira shrieks, Old Cobalt minds the timetable, the Landlord writes it in
  his ledger. The steal itself plays in slow motion, lens punched in on
  the victim, before the stolen wind snaps you back to full speed.
- **Beware the Landlord of the Wind**: draft him too long and he steals it
  back, with interest.
- **Ride the storm front.** A wall of weather drifts across the
  archipelago — rain curtain, lightning, bruised cloud. It is drawn on the
  chart, it shakes the rivets loose, and ridden downwind it throws you
  forward faster than any ribbon.
- **Every theft leaves a photograph.** The harbour photographer's
  photo-finish print slides in after each steal — victim nose-down, ribbon
  caught mid-sweep, knots taken and combo chain captioned underneath,
  STOLEN! stamped across it in red.

## Flying

- **W / S** throttle, **arrow keys** pitch and bank (A/D bank too), **Q / E**
  barrel roll, **B** brake, **C** cockpit view (dashboard, struts,
  gunsight), **M** chart, **P** pause. Hold the mouse and move
  to steer toward the pointer.
- Throttle and pitch trade speed for height. Dive to gain speed, climb on an
  empty throttle and the wing stalls — nose down, add power, or steal wind.
- Fuel burns with throttle; hard arrivals bend the airframe. Land on a runway
  and roll to a stop to refuel and repair. Every approach is graded live —
  sink rate and centreline, lettered S to C by the coach on your HUD — and
  the touchdown verdict is scored: an S greaser pays 300, a C is discussed
  at the harbour bar.
- The HUD never leaves: compass tape with heading, speed tape in knots,
  altitude tape in feet, artificial horizon, throttle/fuel/airframe gauges
  and a chart inset showing islands, aces and the next ring.

## The archipelago

Six islands — Gullrest, Emberpeak the volcano, Palmshade, The Teeth, Lantern
Cay and Widow Rock, whose lighthouse beam sweeps the dusk sea — each with its
own ace: Mira the Weaver, Old Cobalt, The Diver, Sister Lantern, Pirouette
and the Landlord of the Wind, named on portrait chips on the chart so you
know whose sky you are entering. Twelve routes mix thefts, ring runs, ace
duels and a final landing home, on Cadet, Pilot or Ace difficulty (gusts,
fuel burn, rival speed and stall margin all change). The chart screen is the
map: pick a route with the mouse or arrow keys, Enter to fly.

## Layout

- `game/index.html` — the page; loads the modules below, nothing else.
- `game/src/world-islands.js` — islands, runways, rings, routes, aces.
- `game/src/flight-model.js` — throttle/pitch/bank physics, stall, fuel, landing.
- `game/src/slipstream-steal.js` — ace behaviour, ribbons, the theft itself.
- `game/src/render-terrain-sky.js` — chase projection, sky, sea, islands, runways, rings.
- `game/src/render-aircraft.js` — your aeroplane, the aces, ribbons, particles.
- `game/src/hud-instruments.js` — compass, tapes, horizon, gauges, chart inset.
- `game/src/chart-and-screens.js` — island chart, title, end screens.
- `game/src/sound-engine.js` — procedural engine, wind and chimes.
- `game/src/game-loop.js` — input, routes, autopilot demo, screenshot scenes.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` out and
  writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `screenshots/` — four real renders: the theft, a cockpit runway
  approach with the storm wall on the horizon, the chart with its storm
  front, and Rent Day over Widow Rock.

Try `?demo` for the autopilot, or `?shot=steal` for the cover scene.

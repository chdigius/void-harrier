# Void Harrier - Game Spec

A retro-neon **tunnel shooter** in the spirit of **Tempest** and **N2O**,
built with Vue 3, Vite, and Three.js. One-day MVP. Ship it polished.

## Pitch

You ride the rim of a glowing neon tunnel. Enemies crawl up from the
vanishing point along the tunnel's lanes, sprinting toward your end of
the tube. Rotate around the rim, line up a lane, blast them before they
reach you. Repeat until you get overrun.

Think: **Tempest on a synthwave album cover, with N2O's hallucinatory
tunnel depth.**

## Core Loop

1. Title screen (`Enter`, `Space`, or click to start).
2. Game starts - camera locks at the player's end of the tunnel with a
   slight follow-roll as the player orbits.
3. Enemies spawn at the far end of the tunnel, each on a specific lane.
4. Enemies advance along their lane toward the player's end.
5. Player orbits around the rim to line up a lane, then fires.
6. Bullet screams down that lane. Hits enemy in same lane = kill + score.
7. Enemy reaches the player's end on the same lane = lose 1 life + brief
   invuln flash. Enemies that reach other lanes slip past the rim and
   despawn.
8. 0 lives = game over screen with final score and retry prompt
   (`Enter`, `Space`, or click).

## Controls

| Input             | Action                      |
|-------------------|-----------------------------|
| `A` / `Left`      | Step counter-clockwise      |
| `D` / `Right`     | Step clockwise              |
| `Space` / `Mouse` | Fire (tap or hold)          |

Gameplay is lane-discrete: input changes the player's `laneIndex`, and
the visible player model eases toward that lane's angle for smooth
motion. Holding left/right repeats lane steps at a fixed cadence. On the
title and game over screens, `Enter`, `Space`, or click starts/retries.
Pause is intentionally out of scope for the one-day MVP.

## World - The Tunnel

- **Shape**: circular tunnel, radius ~5 units, length ~80 units along -Z.
- **Lanes**: 16 discrete lanes evenly distributed around the rim.
  Each lane is an edge running from `z = 0` (player end) to `z = -LEN`
  (vanishing point).
- **Rendering**: neon wireframe.
  - Lane lines: magenta segments along the tunnel length.
  - Rings: cyan circles at regular Z intervals (every ~6 units) for
    that "depth cage" feel.
  - Far-end ring: slightly brighter, marks the spawn horizon.
- **Camera**: fixed just outside the rim at `z = +4`, looking down the
  tunnel along -Z. Slight follow-roll when the player orbits (camera
  rotates a fraction of the player's angle to sell the motion without
  making the player disoriented).
- **Fog**: exponential fog for that classic Tempest/N2O dissolve into
  blackness at the far end.
- **Stars**: sparse starfield behind the far ring for extra synthwave
  depth.

## Aesthetic

- **Palette**:
  - Magenta / hot pink: `#ff2bd6` (lane lines, player glow)
  - Cyan: `#00f0ff` (rings, bullets, friendly UI)
  - Red-orange: `#ff3860` (enemies)
  - Yellow: `#ffe93d` (explosion flash)
  - Deep purple: `#1a0033` (sky bottom)
  - Near-black: `#05000a` (sky top, fog)
- **Post-processing**: UnrealBloomPass cranked for heavy glow on all
  emissive materials. Possibly FilmPass / scanlines for extra CRT vibe
  (stretch).
- **Materials**: `MeshBasicMaterial` / `LineBasicMaterial` with bright
  saturated colors. No PBR. Flat, arcade, glowing.

## Entities

### Player
- Small claw/crab shape sitting on the rim (two short magenta prongs
  pointing down the tunnel - a Tempest-style "Blaster").
- Authoritative gameplay position is `laneIndex` (integer).
- Visual rotation uses `displayAngle`, which eases toward
  `angleForLane(laneIndex)` each frame.
- Input increments/decrements `laneIndex` with wraparound; holding repeats
  at a fixed cadence.
- World position derived each frame from `displayAngle`:
  - `x = cos(displayAngle) * TUNNEL_RADIUS`
  - `y = sin(displayAngle) * TUNNEL_RADIUS`
  - `z = 0`
- Firing always uses the current `laneIndex`, not the interpolated visual
  angle.
- Orientation: faces center of the tunnel with "up" = outward radial.
- Fire rate: ~6 shots/sec when held.
- 3 lives.
- ~1s invulnerability flash after taking a hit.

### Projectile (player)
- Small glowing cyan bar, emissive.
- Spawned on the player's current `laneIndex`, then travels along -Z.
- Stays on that lane for its full lifetime (constant x/y for that lane,
  decreasing z).
- Speed: fast.
- Lifespan: until `z < -TUNNEL_LENGTH` or it hits something.
- Pooled (reuse objects, don't allocate per shot).

### Enemy - "Flipper" (MVP single enemy type)
- Small glowing red-orange diamond (octahedron) on the rim.
- Spawns at `z = -TUNNEL_LENGTH` on a random lane.
- Advances along that lane toward `z = 0`.
- Slight pulse scale for menace.
- 1 HP.
- Score: 100 points.
- On death: expanding yellow ring + fade (stretch: particle burst).
- (Future types - spikers, pulsars, tankers - are stretch, NOT in MVP.)

### Waves
- Continuous trickle spawn. Starts at `SPAWN_RATE_START` enemies/sec
  and ramps linearly up to `SPAWN_RATE_MAX` by `SCORE_RAMP_CAP` score.
- Each spawn picks a random lane.
- Enemy speed scales mildly with score too.

## Collision

- 1D Z-overlap per lane: for each enemy, check all bullets whose
  `laneIndex === enemy.laneIndex` and whose `z` is within a small
  `HIT_EPSILON` of the enemy's `z`.
- Player hit: if any enemy reaches `z >= PLAYER_Z_HIT_LINE` AND is on
  the same lane as the player, it's a player hit (original Tempest was
  collision-agnostic to lane; we'll go same-lane for a cleaner, more
  readable game).
- Enemy miss-through: if an enemy reaches the player's end on any other
  lane, it slips past the rim and despawns with no life loss.
- No spatial partitioning needed - lane index gives us O(1)-ish bucketing
  already.

### Edge-case rules
- Lane wrap is bidirectional: moving left from lane `0` goes to lane
  `15`, and moving right from lane `15` goes to lane `0`.
- Firing is lane-locked: a shot keeps the lane it was fired on even if
  the player keeps rotating.
- Start and retry use the same overlay inputs: `Enter`, `Space`, or
  click.

## Architecture

```
src/
├── main.js                 # Vue app mount
├── App.vue                 # Root: mounts GameCanvas + HUD
├── components/
│   ├── GameCanvas.vue      # Owns the Three.js canvas + engine lifecycle
│   └── Hud.vue             # Title, score, lives, game over (Vue/CSS)
├── game/
│   ├── Engine.js           # Scene, camera, renderer, composer, main loop
│   ├── Tunnel.js           # Tunnel geometry: lanes, rings, lane utils
│   ├── Player.js           # Player entity + input + firing
│   ├── Enemy.js            # Enemy entity + spawn manager
│   ├── Projectile.js       # Projectile entity + pool
│   ├── Collisions.js       # Lane-bucketed checks
│   ├── Effects.js          # Explosions / hit flashes
│   ├── Input.js            # Keyboard/mouse state
│   ├── GameState.js        # Reactive store: score, lives, phase
│   └── constants.js        # Colors, tunables, lane count
└── style.css               # Minimal global CSS (reset, HUD font)
```

### Lane math (the one tricky bit)

Everything revolves around a few tiny helpers in `Tunnel.js`:

```
laneStep               -> (Math.PI * 2) / LANE_COUNT
wrapLane(i)            -> (i % LANE_COUNT + LANE_COUNT) % LANE_COUNT
angleForLane(i)        -> wrapLane(i) * laneStep
normalizeAngle(angle)  -> angle wrapped into [0, Math.PI * 2)
laneForAngle(angle)    -> wrapLane(round(normalizeAngle(angle) / laneStep))
positionOnLane(i, z)   -> {
  x: cos(angleForLane(i)) * R,
  y: sin(angleForLane(i)) * R,
  z
}
```

Gameplay should stay lane-discrete (`laneIndex` everywhere). Floating
angles exist only for rendering and camera polish. Player, bullets, and
enemies all use `positionOnLane(laneIndex, z)` to place themselves. That
keeps every entity visually aligned with the tunnel rim.

### Data flow
- `GameState` is a reactive object shared between the Engine and the Vue
  HUD. Engine mutates it each frame; HUD reads reactively.
- Phases: `'title' | 'playing' | 'gameover'`.
- Engine freezes world updates and ignores gameplay input outside
  `'playing'`. Overlay input outside `'playing'` is only for
  start/retry.

## Tech Stack

- **Build**: Vite 5
- **Framework**: Vue 3 (`<script setup>`)
- **3D**: `three` (raw, not TresJS)
- **Post-FX**: `three/examples/jsm/postprocessing/*`
  (`EffectComposer`, `RenderPass`, `UnrealBloomPass`)
- **No TypeScript** for speed - pure JS with JSDoc where helpful.
- **No router, no pinia** - a single reactive state object suffices.

## MVP Scope - Boundaries

### In scope
- Title → play → game over → retry loop
- Rotating player on rim, firing down lanes
- One enemy type (Flipper), continuous spawns with difficulty ramp
- Score + lives HUD
- Tunnel world: lanes, rings, fog, stars, bloom
- Basic explosion feedback (ring pulse on kill, screen-edge flash on hit)
- Sound-free MVP is acceptable (simple WebAudio beeps if time allows)

### Explicitly OUT of scope today
- Multiple enemy types
- Boss fight
- Power-ups / pickups
- Multiple tunnel shapes (square, hexagon, twisty path)
- Local leaderboard / persistence
- Music
- Pause menu
- Mobile touch controls
- Texture-based assets (everything is lines + flat meshes)

## Tunables (starting values, expect to tweak)

| Constant             | Value  | Notes                                |
|----------------------|--------|--------------------------------------|
| `TUNNEL_RADIUS`      | 5      | units                                |
| `TUNNEL_LENGTH`      | 80     | units along -Z                       |
| `LANE_COUNT`         | 16     | player + enemies are locked to these |
| `RING_COUNT`         | 14     | depth rings along the tunnel         |
| `PLAYER_ROT_SPEED`   | 6.0    | rad/sec visual snap toward target    |
| `PLAYER_STEP_REPEAT` | 0.09   | seconds between repeated lane steps  |
| `PLAYER_FIRE_RATE`   | 6      | shots/sec                            |
| `BULLET_SPEED`       | 70     | units/sec along -Z                   |
| `ENEMY_SPEED_MIN`    | 6      | starting enemy speed                 |
| `ENEMY_SPEED_MAX`    | 16     | late-game enemy speed                |
| `ENEMY_SPAWN_Z`      | -80    | matches `TUNNEL_LENGTH`              |
| `PLAYER_Z_HIT_LINE`  | -1.0   | threshold for enemy-hits-player      |
| `SPAWN_RATE_START`   | 0.8    | enemies/sec                          |
| `SPAWN_RATE_MAX`     | 3.0    | enemies/sec at peak difficulty       |
| `SCORE_RAMP_CAP`     | 5000   | score at which spawn/speed peak      |
| `PLAYER_LIVES`       | 3      |                                      |
| `PLAYER_IFRAMES`     | 1.0    | seconds of invuln after hit          |
| `HIT_EPSILON`        | 0.6    | bullet-vs-enemy Z overlap threshold  |

## Definition of Done (today)

- `npm install && npm run dev` boots the game in < 2 seconds.
- Title screen, core loop, and game over all work.
- Looks unmistakably Tempest-meets-synthwave - glowing tunnel, bloom,
  magenta + cyan.
- Feels tight - rotation is snappy, bullets hit where they should,
  no input lag.
- Lane wrap, same-lane hits, off-lane despawns, and start/retry inputs
  behave exactly as specified above.
- Runs at 60fps on a modern laptop with a clean console.
- README explains how to run it.

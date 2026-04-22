# void-harrier

Spec-driven development experiment # 1

A retro-neon **tunnel shooter** in the spirit of **Tempest** and **N2O**,
built with Vue 3, Vite, and Three.js.



See [`GAME_SPEC.md`](./GAME_SPEC.md) for the full design spec.

## Run

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Controls

| Input                   | Action                 |
|-------------------------|------------------------|
| `A` / `Left`            | Step counter-clockwise |
| `D` / `Right`           | Step clockwise         |
| `Space` / Mouse click   | Fire                   |
| `Enter` / `Space` / click | Start & retry        |

## Project layout

```
src/
├── main.js                 # Vue app mount
├── App.vue                 # Root component
├── components/
│   ├── GameCanvas.vue      # Three.js canvas + engine lifecycle
│   └── Hud.vue             # Title / score / lives / game over
└── game/                   # Pure-JS game engine (Three.js)
    ├── Engine.js
    ├── Tunnel.js
    ├── Player.js
    ├── Enemy.js
    ├── Projectile.js
    ├── Collisions.js
    ├── Effects.js
    ├── Input.js
    ├── GameState.js
    └── constants.js
```

## Build

```bash
npm run build
npm run preview
```

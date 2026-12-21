# 🌌 Solar System Emulator

> Interactive 3D solar-system visualization built with Next.js, React Three Fiber, Three.js, NASA data, and JPL orbital mechanics.

<p align="center">
  <a href="https://solar-system-emulator.ajayprakash.dev/">🚀 Live Demo</a> ·
  <a href="https://github.com/Ajayprakashk7/solar-system-emulator/issues">🐛 Report Bug</a> ·
  <a href="https://github.com/Ajayprakashk7/solar-system-emulator/issues">✨ Request Feature</a>
</p>

## Highlights

- Interactive Sun, eight planets, and selected major moons.
- JPL-derived Keplerian planet positions, eccentric/inclined orbit paths, and a shared Julian-date simulation clock.
- Planet rotations and displayed major-moon orbital periods preserve real relative timing, including retrograde motion.
- Smooth camera navigation, planet selection, zoom, and simulation speed controls.
- Responsive mouse, touch, and keyboard interaction across desktop, tablet, and mobile.
- Shareable deep links for celestial bodies.
- NASA-backed server routes for imagery and astronomical data without exposing API keys to the browser.
- Adaptive rendering for lower-end devices, reduced-motion preferences, data-saver environments, and active camera motion.
- Rendering optimizations including memoization, lazy moon systems, streamed texture boundaries, instancing/culling, reduced per-frame allocations, and device-aware quality settings.
- Accessible controls, focus states, modal keyboard isolation, and screen-reader-friendly labels.
- Portable standalone production output with a non-root Docker image and health endpoint.

## Scientific Model

Planet positions use the approximate Keplerian elements and rates published by **JPL Solar System Dynamics**, with the modern fit for 1800–2049 and the longer-range fit for other dates. See [accuracy and source notes](docs/astronomy.md). The approximation is intended for interactive astronomical visualization; applications that need mission-grade ephemerides should use JPL Horizons.

The simulation intentionally separates **physical relationships** from **display scale**:

- Orbital eccentricity, inclination, orientation, direction, and relative period are physically grounded.
- Planet axial rotation uses the reference sidereal rotation periods used by the facts panel.
- Selected major moons use real sidereal orbital periods; Triton's orbit is represented as retrograde.
- The asteroid belt follows a representative main-belt orbital period rather than an arbitrary frame-time animation.
- Planet radii, moon radii, and interplanetary distances remain visually compressed so all major bodies can be explored in one usable scene. A literally 1:1 size-and-distance model would make the planets effectively invisible at Solar System scale.

Reference values shown in the detail panel remain in real-world units.

## Architecture

```text
Next.js App Router
    ↓
Responsive UI + interaction state
    ↓
React Three Fiber
    ↓
Three.js / WebGL
    ↓
JPL-derived simulation model
    ↓
Server-side NASA data routes
```

## Tech Stack

| Category | Technology |
|---|---|
| Framework | Next.js 16, React 19 |
| Language | TypeScript + JavaScript |
| 3D | Three.js, React Three Fiber, Drei |
| Styling | Tailwind CSS |
| Animation | Framer Motion |
| Science/Data | JPL Solar System Dynamics, NASA Open APIs, NASA Image and Video Library |
| Quality | ESLint, TypeScript, Playwright, GitHub Actions |

## Getting Started

### Requirements

- Node.js 22+
- npm
- A modern WebGL-capable browser
- NASA API key (optional)

### Installation

```bash
git clone https://github.com/Ajayprakashk7/solar-system-emulator.git
cd solar-system-emulator
npm ci
cp .env.local.example .env.local
npm run dev
```

Open `http://localhost:3000`.

A NASA API key is optional. Add one to `.env.local` as `NASA_API_KEY`; otherwise the app falls back to NASA's limited `DEMO_KEY`. Never expose the key through a `NEXT_PUBLIC_*` variable.

## Production Deployment

The Next.js build uses standalone output, so the application can run on Vercel or any ordinary Node/container platform.

### Node

```bash
npm ci
npm run build
npm start
```

### Docker

```bash
docker build -t solar-system-emulator .
docker run --rm -p 3000:3000 \
  -e NASA_API_KEY="$NASA_API_KEY" \
  solar-system-emulator
```

The container runs as a non-root user. Kubernetes, Nomad, ECS, Fly.io, Railway, Render, a VPS, or any other OCI-compatible runtime can use the same image. A lightweight liveness/readiness endpoint is available at `/api/health` and intentionally does not depend on NASA being reachable.

## Quality Checks

Before opening a pull request, run:

```bash
npm run audit:prod
npm run lint
npm run typecheck
npm run test:science
npm run build
npm run test:smoke
npm run test:e2e
```

CI performs the same validation on Node.js 22 and also verifies that the production Docker image builds successfully.

## Viewing modes

The opening portrait shows Saturn. Pick any thumbnail to fly to that body, then use Explore to see measurements, highlighted satellites and NASA imagery. System opens the orbital map. Planet returns to your last selection. Shared links such as `/?body=Earth` open the details directly.

The date control uses UTC. Playback starts at one simulated hour per second. Choose Real time or accelerate up to 30 days per second. The double arrows move one day in either direction. Use the settings menu for orbit paths, names and moons.
In System, **Inner planets** brings Mercury through Mars closer. **Top view** looks down on the orbital plane. **Auto orbit** moves the camera independently of simulation time. Reset camera returns to the starting angle and stops camera rotation.

Select **System → Immersive** to switch to a perspective view. Tap a world or its name to fly there. Open the title with the chevron to choose any destination directly. Drag to orbit, pinch to zoom, or pan with two fingers. **Auto orbit** circles the selected world. Touching the scene or using the camera controls takes over from a tour. Turn on **View settings → Bright star names** to identify stars. Use the arrows to visit another world, **Take tour** to change destinations every ten seconds, or the eye icon to hide and restore the controls. **Exit immersive** or Escape returns to the map. Reduced motion disables automatic camera rotation and flight interpolation. Distances and orbital speeds are computed for the simulation time, independently of the scale of the scene. The optional **Light from the Sun** setting shows the illuminated side of each planet.

**System → Earth flybys** lists predicted asteroid approaches from NASA NeoWs for seven UTC dates starting today. Select a date, sort by **Soonest** or **Nearest**, and open any approach to compare its distance with the Moon’s orbit, see the estimated size when available, or visit JPL. This feed follows the calendar even if the simulation is paused or set to another year. NASA data can be rate-limited. An unavailable feed offers a retry and a direct link to JPL. Run `node scripts/check-nasa.mjs http://127.0.0.1:3000` against a running server to check live encounter, image and APOD responses.

The speaker starts muted. Tap once to play the current track and follow your selection. System blends Voyager 1 plasma measurements with a musical drone. Mars features wind captured by the Perseverance microphone. The other tracks make mission measurements audible. Settings identifies each instrument and links to [audio sources, edits and licenses](public/audio/credits.html).

The immersive sky uses a NASA Milky Way map and 1,605 stars from HYG v4.2. Earth’s clouds use a static NASA mosaic. The inspection lighting and shadows are illustrative. See the [imagery credits and catalogue license](public/sky/stars.txt).

The thumbnail strip and distant worlds share small maps bundled with the scene. Larger textures load independently as a world approaches the camera. Run `node scripts/build-overview.mjs` after replacing an image in `public/images/bodies` to regenerate the small maps.

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Select body | Click | Tap |
| Rotate view | Click + drag | Swipe |
| Zoom | Scroll | Pinch |
| Pan in System or Immersive | Shift + drag | Two-finger drag |
| Immersive camera | W A S D orbit, + and − zoom | Drag and pinch |
| Simulation speed | Speed control | Speed control |
| Keyboard shortcuts | 0–8 select, ←/→ browse, H overview, R reset view, Space play/pause, ↑/↓ speed | — |

Global shortcuts are suspended while modal interfaces are open so background navigation cannot fire accidentally.

## Project Structure

```text
app/          Next.js application and NASA API routes
components/   3D scene, physics, interaction, and UI components
config/       Configuration
lib/          Shared utilities, validation, logging, and API helpers
public/       Static assets
scripts/      Utility scripts
```

## Repository Workflow

`main` is the only long-lived branch. Use one short-lived branch per task, one pull request per task, require green CI, and delete the branch immediately after merge or abandonment. See [`docs/BRANCHING.md`](docs/BRANCHING.md).

Repository administrators should apply the settings described by `npm run repo:harden` / `npm run repo:harden:apply` so `main` requires an up-to-date green `Validate (Node 22)` check, blocks force pushes/deletion, and keeps squash merging as the only merge strategy.

## Engineering Notes

The project prioritizes a focused exploration experience rather than feature quantity. Changes should improve scientific clarity, interaction quality, performance, accessibility, or maintainability without turning the interface into a collection of unrelated panels and experiments.

## License

MIT

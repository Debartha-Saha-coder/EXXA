# Engineering Decisions

## ADR 001: Replace Three.js / Custom Sphere with React Bits `CrystalizedBall` (`ogl`)
- **Context**: The initial EXXA Core orb used custom `three` WebGL shaders. This inflated the client bundle size (`three` runtime overhead), required maintaining custom raymarching/particle geometry math, and risked React 19 peer dependency friction.
- **Decision**: Adopted React Bits `CrystalizedBall` built directly on `ogl` (MIT-licensed, <100KB minified runtime) and moved it into `src/client/features/core-orb/CrystalizedBall.tsx`.
- **Customizations**:
  - Updated `CrystalizedBall.tsx` to read live props through `settingsRef` and wake its loop cleanly without recreating the WebGL2 context or restarting its intro when moods or pipeline sliders update.
  - Replaced `parseColor`'s per-frame offscreen `<canvas>` allocation with a pure-JS `#RRGGBB` hex parser so 60fps `useEasedMood` interpolation allocates zero DOM elements.
  - Capped devicePixelRatio at `1.75` (`1.0` on software WebGL) and added software-WebGL pacing + particle caps so headless and integrated GPUs stay responsive.
- **Consequences**: Removed `three` and `@types/three` cleanly from `package.json`, reduced WebGL chunk weight dramatically, and kept the entire `useCoreStore`, `CoreOrbHost`, `CoreOrbSlot`, `CoreOrbFallback`, and SSE event mapping intact.

## ADR 002: Single Persistent `CoreOrbHost` with `CoreOrbSlot` Registry
- **Decision**: Mount `CoreOrbHost` once in `AppShell` above route animations rather than mounting separate canvases on `/`, `/desk`, and `/orb-lab`.
- **Rationale**: Prevents WebGL context churn, preserves particle curl/swirl continuity across route changes, lets the ball glide smoothly between `hero` -> `side` -> `mini` placeholders, and respects `pointer-events: none` everywhere outside the orb sphere.

# EXXA Architecture

## Overview
EXXA is an educational AI equity-research desk and paper-trading simulator for Indian NSE/NIFTY-50 stocks (`RELIANCE.NS`, `TCS.NS`, `HDFCBANK.NS`, `INFY.NS`, and peers). It separates deterministic risk math, prompt-injection defense, and server-side citation auditing from conversational LLM synthesis.

## Pipeline Stages
1. **Feed & Market Ingest (`src/server/domain/feeds.ts`, `market.ts`)**: Wraps NSE/BSE filing excerpts, Yahoo Finance delayed market data, and news feeds inside strict `<untrusted_data>` delimiters. Falls back cleanly to deterministic replay fixtures if live upstream requests fail.
2. **Manipulation Shield (`src/server/domain/shield.ts`)**: Runs a deterministic pre-pass before any LLM invocation: strips zero-width Unicode smuggling, scans English/Hindi/Bengali prompt-injection signatures, identifies coordinated shingle spam, and quarantines hostile items.
3. **Quant & Multi-Agent Debate (`src/server/domain/stats.ts`, `src/server/agents/pipeline.ts`)**: Computes server-side 1W/4W/12W returns, volatility, max drawdown, adjusted beta, 1D 95% VaR, and empirical base rate. Bull, Bear, and Quant-Skeptic debate across two rounds with server-side SSE event streaming (`/api/analyze/stream`).
4. **Verbatim Citation Audit & Calibration (`src/server/domain/audit.ts`, `guardrails.ts`)**: Verifies every quoted claim verbatim against stored document bodies, strips directive advice language, anchors verdict probabilities within empirical bounds, and logs out-of-sample Brier calibration scores.
5. **Paper Portfolio Risk Engine (`src/server/domain/risk.ts`)**: Evaluates Quarter-Kelly sizing, concentration caps, and 5 historical/macro stress tests on a paper-only ₹10,00,000 ledger.

## Persistent EXXA Core Orb (`src/client/features/core-orb/`)
- **Single-Mount Host (`CoreOrbHost.tsx`)**: Mounted once inside `AppShell` outside route transitions so the WebGL2 `CrystalizedBall` (`ogl`) canvas never unmounts or recreates its WebGL context across navigation.
- **Declarative Placeholders (`CoreOrbSlot.tsx` & `coreSlotStore.ts`)**: Pages render `<CoreOrbSlot size="hero | side | mini" />`. Each slot registers its bounding box; `CoreOrbHost` glides to the highest-priority active slot using Framer Motion (`motion/react`), keeping pointer events strictly limited to the orb sphere itself.
- **Moods & Easing (`moods.ts`, `useEasedMood.ts`)**: All 12 `CoreStatus` states map declaratively (`satisfies Record<CoreStatus, Mood>`) to `CrystalizedBall` uniforms. `useEasedMood` runs one `requestAnimationFrame` damper (~740ms time constant) with linear-RGB color interpolation, updating uniforms in place without shader recompiles.
- **Performance & Accessibility (`CoreOrbFallback.tsx`)**: Lazy-loaded via `React.lazy` with an immediate CSS radial-gradient poster under the slot (`posterOnly`), paused automatically off-screen (`IntersectionObserver`) or when the tab is hidden, capped at DPR <= 1.75, scaled down to `6500` particles on mobile/low-end devices or `4000` particles (`speed <= 0.4`, no intro) for `prefers-reduced-motion`, and paired with an `aria-live="polite"` status chip.

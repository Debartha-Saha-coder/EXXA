# AI & Third-Party Disclosure

## Generative AI Usage
- **Gemini Synthesis**: Server-side reasoning routes (`src/server/agents/pipeline.ts`) invoke the `@google/genai` SDK using server-configured `GEMINI_API_KEY`. API keys are never exposed to client bundles.
- **Deterministic Replay Fallback**: If no `GEMINI_API_KEY` is configured or upstream APIs are unavailable, EXXA seamlessly switches to deterministic local synthesis and replay market fixtures while enforcing identical Shield, Citation Audit, and Probability Guardrail checks.
- **Safety & Guardrails**: EXXA is strictly an educational research and paper-trading tool. All outputs undergo deterministic regex/citation verification and directive-advice filtering before reaching the UI.

## Third-Party Visual Component Credit
- **CrystalizedBall**: Based on the `CrystalizedBall` component from **React Bits** by **David Haz**, licensed under the **MIT License**. Customized locally in `src/client/features/core-orb/CrystalizedBall.tsx` for EXXA Core mood reactivity, in-place uniform updates, DPR caps, visibility/off-screen pausing, and touch tap-to-pulse interaction.

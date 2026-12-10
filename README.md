# EXXA Research Desk

EXXA is an educational research and paper-trading app for Indian equities. It combines market data, cited research, probability forecasts, manipulation defenses, and risk-limited paper portfolios. It is not investment advice.

## Requirements

- Node.js 22 or newer
- npm

## Run locally

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env`.
3. Optionally add a Gemini API key to `GEMINI_API_KEY` in `.env`. Without a key, the app uses deterministic local responses and replay data when live providers are unavailable.
4. Start the development server with `npm run dev` and open `http://localhost:3000`.

The application requires its Node.js/Express API and SQLite database for authentication, market data, research runs and paper-portfolio features. A static frontend by itself is not a complete deployment.

On Windows PowerShell, copy the environment template with:

```powershell
Copy-Item .env.example .env
```

Keep `.env` private; it is excluded from version control. Never put API keys in source files or commit them.

## Common commands

- `npm run lint` — TypeScript check
- `npm test -- --test-concurrency=1` — run tests sequentially
- `npm run build` — create the production client in `dist`
- `npm start` — start the server in production mode after building
- `npm run clean` — remove the generated `dist` directory

For third-party component and service credits, see [AI & Third-Party Disclosure](docs/AI_DISCLOSURE.md). For system design, see [Architecture](docs/ARCHITECTURE.md) and [Deployment](docs/DEPLOYMENT.md).

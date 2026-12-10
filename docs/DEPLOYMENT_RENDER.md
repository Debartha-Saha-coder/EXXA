# Deploy EXXA to Render

## Important: SQLite on Render Free is temporary

EXXA uses Node's built-in `node:sqlite` and stores its database at `storage/exxa.sqlite` by default. Render Free web services have an ephemeral filesystem. The database can be erased when the service spins down, restarts, or redeploys. This setup is suitable for a demo or evaluation, not for keeping real user accounts or data.

To keep SQLite data across restarts, use a paid Render web service with a persistent disk mounted at `/var/data`, then set:

```env
SQLITE_PATH=/var/data/exxa.sqlite
```

The app creates the parent directory automatically. Do not attach a persistent disk to a Free instance; Render does not support it.

## Deploy using the Render Blueprint

1. Push the contents of this project folder to a GitHub repository. Include `render.yaml`.
2. Open https://dashboard.render.com/blueprints and select **New Blueprint Instance**.
3. Connect the GitHub repository and select the branch containing `render.yaml` (normally `main`).
4. Review the service. The Blueprint creates one Node web service using the Free plan.
5. When prompted, provide `GEMINI_API_KEY` as a secret. You can leave it blank to use EXXA's deterministic fallback behavior.
6. Deploy. Render installs packages and builds the React frontend with `npm ci && npm run build`, then starts Express with `npm start`.
7. Open the generated `https://<service-name>.onrender.com` URL.

The service serves both the React frontend and `/api` from the same origin. Do not set `VITE_API_BASE_URL` or `WEB_ORIGIN` for this single-service deployment; leave them blank/unset.

## Manual Render configuration

If creating a Web Service manually instead of using the Blueprint:

| Setting | Value |
|---|---|
| Runtime | Node |
| Branch | `main` (or your actual deploy branch) |
| Build command | `npm ci && npm run build` |
| Start command | `npm start` |
| Health check path | `/healthz` |
| Plan | Free |

Set these environment variables in Render:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATA_SOURCE` | `yahoo` |
| `GEMINI_MODEL` | `gemini-3.8-flash` |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.5-flash-lite` |
| `SESSION_SECRET` | Generate a long random secret; never commit it |
| `GEMINI_API_KEY` | Your Google AI Studio API key; optional |
| `SQLITE_PATH` | Leave unset for Free demo mode |

Do not set `PORT`; Render supplies it automatically.

## Before pushing to GitHub

- Keep `.env` out of Git. Commit `.env.example`, not your real `.env`.
- Confirm `storage/*.sqlite*` is ignored by `.gitignore`.
- Do not upload `node_modules/` or `dist/`; Render installs and builds them.
- Use Node 22.14.0 or newer. The repository includes `.node-version`.
- Never put `GEMINI_API_KEY` in a `VITE_` variable or frontend code.

## Verify after deployment

1. Visit `https://<service-name>.onrender.com/healthz`. It should return JSON with `ok: true`.
2. Visit the root URL and confirm the React app loads.
3. Sign up with a test account and sign in again.
4. Check the browser developer console and Render logs if API requests fail.
5. Remember: on the Free plan, a service may sleep after 15 minutes without inbound traffic and can take about a minute to wake up. SQLite data can disappear when it sleeps.

## Updating the app

Push changes to the connected branch. Render automatically rebuilds and deploys the service.

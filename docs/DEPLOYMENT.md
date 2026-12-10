# Deployment

## Run the complete application

The complete application needs a Node.js runtime (Node 22.5+), Express, and a writable persistent filesystem for `storage/exxa.sqlite`. Build the frontend with `npm run build`, then start the server with `NODE_ENV=production npm start`. Keep `GEMINI_API_KEY` and `SESSION_SECRET` on the server only. Set `SESSION_SECRET` to a long random value before deployment.

## InfinityFree free tier

InfinityFree free hosting supports PHP and MySQL, but does not run Node.js/Express applications or persistent Node server processes. Therefore, this project cannot run in full on InfinityFree as-is. Uploading `dist/` alone will display the client shell, but API-backed features such as login, market data, research runs and portfolios will not work unless the API is hosted separately.

If you host only the frontend on InfinityFree and the API on a separate Node.js host:

1. Deploy the Node backend on a host that supports Node.js 22+ and persistent writable storage.
2. Set `WEB_ORIGIN` on the API host to the exact HTTPS origin of the InfinityFree website (no trailing slash).
3. Set `VITE_API_BASE_URL` to the API's HTTPS base URL before building the frontend.
4. Run `npm run build` and upload the contents of `dist/` into the InfinityFree account's `htdocs/` directory.
5. Ensure the API host permits credentialed requests from the configured frontend origin. Browser third-party-cookie restrictions can still affect login if the two hosts are on different sites.

For a single-host deployment with all features working reliably, use a Node.js host for both frontend and API. Do not upload `.env`, `node_modules`, local SQLite database files, or development source maps to public hosting.

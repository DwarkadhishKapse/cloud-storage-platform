# ClouD frontend

The ClouD frontend is a React and Vite application for browsing, uploading, and sharing files. Follow the [backend setup](../README.md#2-set-up-the-backend) to start the API before testing those workflows locally.

## Local development

From the repository root, run:

```sh
cd client
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite forwards `/api` requests to the backend at `http://localhost:5000`. For local development with a different backend, set `VITE_API_URL` in `client/.env` to its API base URL, including the `/api` path.

## Checks and production build

Run these commands from `client`:

| Command | Purpose |
| --- | --- |
| `npm run lint` | Run ESLint on the frontend. |
| `npm run build` | Build production assets into `dist/`. |
| `npm run preview` | Preview the most recent production build locally. |

The production build makes same-origin `/api` requests. On Vercel, [`vercel.json`](vercel.json) routes those requests to the deployed backend and serves the React app for direct page links. See the [deployment guide](../README.md#deployment) for service settings.

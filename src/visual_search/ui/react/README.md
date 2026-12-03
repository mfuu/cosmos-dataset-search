# Visual Search React Web UI

A high-fidelity reimplementation of the v1.0.0 Cosmos Dataset Search UI,
wired to the v1.2.0 REST API. The original source was never published and its
prebuilt NGC image requires an NVIDIA AI Enterprise subscription, so this app
reproduces the original look and behaviour from the v1.0.0 screenshots kept in
git history.

## Commands

```bash
npm install          # install dependencies (Node 20+)
npm run dev          # dev server on :5173, proxies /api to the backend
npm run build        # typecheck + production bundle into dist/
npm run check        # typecheck + ESLint + Prettier check
npm run format       # auto-format with Prettier
```

The Docker build lives at `docker/services/visual-search-ui/Dockerfile` and is exposed
as `make build-visual-search-ui` from the repository root.

### Pointing the dev server at a backend

`npm run dev` uses a **same-origin Vite proxy**: the browser calls
`http://localhost:5173/api/...` and Vite forwards it server-side to the backend,
rewriting `/api` to `/v1`. No browser CORS is involved. Set the target with an
environment variable — never by editing `config.ts`:

```bash
# local Compose stack (default): http://localhost:8888
npm run dev

# a remote backend:
VITE_API_TARGET=http://localhost:8888 npm run dev
```

In the container, `CDS_API_URL` is optional and injected into `index.html` at
start-up when set; **do not hard-code a server address in `src/config.ts`** —
that bypasses deployment config and causes cross-origin requests that fail
CORS preflight. If you must connect the browser directly to a backend, add the
browser's origin to that backend's `cors_allowed_domains` (note: with
`allow_credentials=True`, Starlette ignores the `"*"` wildcard, so the origin
must be listed explicitly).

## Runtime configuration

With no environment variables set, the browser calls the UI's own origin
(`/api/...`) and the container's nginx forwards server-side to
`http://visual-search:8888/v1/`. This is the default for a single-server
Compose deployment: no browser-reachable backend URL, no CORS, no `.env`
entries needed. Media URLs come from backend presigned URLs; `CDS_CDN_URL` is
currently unused by the UI (kept for compatibility) and can be left empty.

Override the defaults only for a separate backend or a host-level reverse
proxy. The entrypoint injects these globals into `index.html` at start-up:

```html
<script>
  window.CDS_API_URL = 'http://<host>:8888/v1'; // include the /v1 suffix
  window.CDS_CDN_URL = 'http://<host>:4566/cosmos-test-bucket'; // currently unused
</script>
```

Both values are consumed by JavaScript in the browser, so use an address
reachable from the browser — never Docker DNS names such as `visual-search`.
`config.ts` is the only module that reads them. Changing hosts needs no image
rebuild — just set the environment variables in `.env` and restart.

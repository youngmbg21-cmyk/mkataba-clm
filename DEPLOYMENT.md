# Deploying HaTi CLM

HaTi is a single Node process (`server/server.js`, Express + `node:sqlite`) that
serves both the API and the static frontend. It is designed to run **behind a
TLS-terminating reverse proxy** (Caddy or nginx). This document covers a
production deployment and workspace backup/restore.

## Requirements

- Node.js ≥ 22.5 (uses the built-in `node:sqlite` and `zlib`; FTS5 full-text
  search is used when the SQLite build supports it, with a LIKE fallback).
- No native npm modules, no build step.

## Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | Port to listen on (default `3000`). |
| `NODE_ENV` | **Set to `production` on a live server.** Tells Express it is running live, so none of its development behaviour reaches an answer, and makes `npm install` skip the test-only packages (the server needs `express` alone). render.yaml sets it. |
| `HATI_DATA` | Directory for the SQLite database (default `server/data`). |
| `APP_URL` | **Set this in production.** The public address of this deployment, e.g. `https://hati.example.com` (no trailing slash). Mail that HaTi composes on a *schedule* — obligation reminders, the daily/weekly brief, intake decisions and the nudge to a counterparty who has not opened a shared contract — has no incoming request to read the host from, so without `APP_URL` every link in it points at `http://localhost` and is dead for whoever receives it. The server prints a warning at start-up if it is missing. |
| `HATI_SECRET_KEY` | **Required on a live server** (`NODE_ENV=production`, or `HTTPS`/`TRUST_PROXY` set): HaTi refuses to start without it and says why. At least 32 characters, e.g. 64 hex (make one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). It seals the stored secrets and files; keep it in the host's secret store AND a password manager — lose it and the sealed secrets and files cannot be opened, from the database or any backup. Moving an existing server that relied on the key file: SECURITY.md, "The master key". To change it, give the new key here and the old one as `HATI_SECRET_KEY_PREVIOUS` for one start. Locally, without it, HaTi keeps a key file in a folder of its own beside the data folder (`<HATI_DATA>-key/`) and warns. |
| `HTTPS` / `TRUST_PROXY` | Set either to `true` when running behind a TLS proxy. Turns on the `Secure` cookie flag and HSTS. |
| `ANTHROPIC_API_KEY` | Optional — enables the AI features (metadata extraction, playbook review, obligations, semantic search, graph). Without it every AI feature falls back gracefully. |
| `RESEND_API_KEY` | Optional — enables real transactional email via Resend. Without it, mail is queued to the outbox for testing. |
| `EMAIL_FROM` | Optional From address for Resend. |

## Security posture (E8)

- **Security headers** are set on every response: `X-Content-Type-Options`,
  `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, and
  (when `HTTPS=true`) `Strict-Transport-Security`.
- **Cookies** are `HttpOnly; SameSite=Lax`, and `Secure` is added when
  `HTTPS`/`TRUST_PROXY` is set.
- **Rate limiting** (in-memory, per IP) guards auth (10 / 15 min), OTP
  (8 / 15 min), and share responses (30 / 15 min); excess requests get `429`.
- **Sessions** expire after 30 days, are rotated on each login, and can be
  listed and revoked from Team & Settings → Active sessions.

## Run behind Caddy (recommended — automatic HTTPS)

```
# /etc/caddy/Caddyfile
clm.example.co.ke {
    reverse_proxy 127.0.0.1:3000
}
```

```
NODE_ENV=production HATI_DATA=/var/lib/hati HTTPS=true PORT=3000 APP_URL=https://hati.example.com HATI_SECRET_KEY=<from your secret store> node server/server.js
```

Caddy provisions and renews the TLS certificate automatically. Because the app
is served over HTTPS and `HTTPS=true`, the session cookie is issued `Secure`.

## Run behind nginx

```
# /etc/nginx/sites-available/hati
server {
    listen 443 ssl;
    server_name clm.example.co.ke;
    ssl_certificate     /etc/letsencrypt/live/clm.example.co.ke/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/clm.example.co.ke/privkey.pem;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Host $host;
    }
}
```

Run the app with `TRUST_PROXY=true` so `req.ip` reflects the real client and the
`Secure` cookie flag is set.

## Process management

Use a supervisor so the app restarts on crash/reboot — e.g. a systemd unit:

```
# /etc/systemd/system/hati.service
[Service]
Environment=NODE_ENV=production
Environment=HATI_DATA=/var/lib/hati
Environment=HTTPS=true
Environment=PORT=3000
Environment=APP_URL=https://hati.example.com
# the master key from a root-only file, never written into this unit: HATI_SECRET_KEY=<64 hex>
EnvironmentFile=/etc/hati/secret.env
ExecStart=/usr/bin/node /opt/hati/server/server.js
Restart=always
User=hati
[Install]
WantedBy=multi-user.target
```

## Backup & restore

**Backup.** Two options:

1. **Full workspace export (zip)** — Team & Settings → Data & backup →
   *Export full workspace (.zip)* (admin only), or
   `GET /api/export/workspace.zip`. The archive contains:
   - `workspace.json` — org, settings, counts, export timestamp
   - `contracts.json` — every contract with its versions, audit trail, redlines
   - `users.json` — users **without** password salts/hashes
   - `files/…` — uploaded document bytes
2. **Database file** — stop the process and copy `$HATI_DATA/hati.db` (plus
   `-wal`/`-shm` if present). This is the authoritative, restorable artifact.

**Restore.** For a full restore, put the copied `hati.db` back in `$HATI_DATA`
and start the process — everything (accounts, contracts, seals, sessions) comes
back exactly. The zip export is a portable, human-readable record and a source
for selective re-import; a one-shot importer that re-seeds a fresh workspace
from `contracts.json` is the natural next step (the setup endpoint already
accepts a `data.contracts` array).

## Health check

`GET /api/status` returns `{ mode, setup, orgName, authed }` and needs no auth —
use it for liveness/readiness probes.

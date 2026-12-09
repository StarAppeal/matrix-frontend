# Matrix Frontend

The app for the 64×64 LED matrix: sign in, pick what the matrix shows, watch a live preview, pair devices and manage API keys. The web app is the main target; the same code builds for Android and iOS with Expo.

Part of [`ledmatrix-deployment`](../), which runs it together with the backend, the preview sidecar and MongoDB.

## Features

- **Modes:** text, image, music (Last.fm), clock with weather, Game of Life, Tamagotchi, pixel editor
- **Live preview** of the matrix, rendered by the same Rust code as the hardware and streamed through the preview sidecar
- **Devices:** pair ESP32 matrices, create virtual ones, open a virtual matrix full screen on `/live` (e.g. on a wall tablet)
- **Developer page** (`/developers`) with API keys and `curl` examples for the backend's developer API
- **Landing page** on the web with an animated demo matrix, optional **guest access** ("Try it live")
- German and English, light and dark theme, imprint and privacy policy

## Stack

Expo 58, React Native 0.88, React 19, [expo-router](https://docs.expo.dev/router/introduction/) (file-based routing), NativeWind (Tailwind), react-native-paper, Zustand, axios, i18next. In production a small Express server (`server.ts`) serves the exported web build and sets the security headers.

## Getting started

### Recommended: the full stack

The parent repo's compose setup starts the app with hot reload together with the backend and the preview:

```bash
cd ..
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

The app is then at <http://localhost:8080> (via nginx). See the parent README for the setup.

### Standalone

Needs Node 24 and a reachable backend and sidecar.

```bash
npm ci
EXPO_PUBLIC_API_URL=http://localhost:8080/api \
EXPO_PUBLIC_PREVIEW_WS_URL=ws://localhost:8765 \
npm start   # Expo web on http://localhost:9090
```

The backend only accepts logins from origins in its `FRONTEND_URL` / `EXTRA_ALLOWED_ORIGINS`, so add `http://localhost:9090` there when you don't go through nginx.

### Environment variables

All are inlined at build time; change them, then restart the dev server or rebuild the image.

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_API_URL` | Backend base URL including `/api`. May be relative on the web (`/api`) |
| `EXPO_PUBLIC_PREVIEW_WS_URL` | WebSocket URL of the preview sidecar |
| `EXPO_PUBLIC_GUEST_ACCESS` | `true` shows the "Try it live" button; the backend needs `GUEST_ACCESS_ENABLED=true` as well. Stays off while the imprint still has placeholders (see below) |
| `EXPO_PUBLIC_MEDIA_URL` | Public R2 address with `landing-en.mp4` and `landing-de.mp4`. Without it, the landing page shows no video |
| `EXPO_PUBLIC_SITE_URL` | Public address of the site, e.g. `https://starappeal.tech`. Link previews need it for their absolute URL and image; without it they show text only |

## Scripts

| Command | Description |
|---|---|
| `npm start` | Expo web dev server on port 9090 (LAN, clears the cache) |
| `npm run android` / `npm run ios` | Start for a device or emulator |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (`expo lint`) |
| `npm test` | Jest unit and component tests; `npm run test:watch` for watch mode, `npm test -- <pattern>` for single files |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run build` | Export the web build to `serve/` and compile `server.ts` to `dist/` |
| `npm run start:prod` | Serve the production build (`PORT`, default 9090) |

## Tests

- **Unit and component tests** (Jest, `jest-expo`) sit next to the code as `*.test.ts(x)`.
- **End-to-end tests** (Playwright) live in `e2e/`. They build and start the production server and mock the API per test with `page.route`, so no backend is needed. Install the browser once with `npx playwright install chromium`.

## Project structure

```
app/                      # Routes (expo-router)
├── (tabs)/               # Signed-in area: index (home), devices, modes/*, settings
├── welcome.tsx           # Landing page (web), the app goes straight to login
├── login.tsx, live.tsx, developers.tsx, imprint.tsx, privacy.tsx
src/
├── components/           # Shared UI; themed/ holds the themed primitives, landing/ and devices/ their screens' parts
├── core/                 # Colors, theme, mode list
├── hooks/                # Preview frames (sidecar), pixel editor, virtual device, ...
├── i18n/locales/         # en.json, de.json
├── legal/                # Imprint and privacy texts, operator details
├── model/                # User and matrix state types
├── services/RestService.ts   # axios client for the backend
├── stores/               # Zustand stores: auth, matrix, theme
└── utils/
e2e/                      # Playwright tests
server.ts                 # Production server
```

## Conventions

- Import with the `@/` alias (project root), e.g. `@/src/model/User`.
- Use the components in `src/components/themed/` instead of raw React Native ones, colors from `src/core/colors.js` instead of hex values.
- Every user-facing string goes into both `en.json` and `de.json`.
- The mode settings in `src/model/User.ts` mirror the backend's user model; change both together.

## Build and deployment

The `Dockerfile` has three stages: `development` (used by the dev compose), a builder that runs typecheck, lint and tests before exporting the web build, and a slim runtime image with only the server dependencies, running as `node`.

CI (Gitea Actions on the self-hosted runner):

- **Pull requests** (`pr-checks.yml`): typecheck, lint, Jest and Playwright.
- **Push to `main`** (`deploy.yml`): builds `ledmatrix/frontend` with the `EXPO_PUBLIC_*` values from the repo's secrets and variables and redeploys the `frontend` service on the prod host.

Before a public deployment, fill in the operator details for the imprint in `src/legal/operator.ts`. Until its placeholders are replaced, guest access stays disabled.

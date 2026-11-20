# TenerifeLocal

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

### Run Unit Tests with [Vitest](https://vitest.dev/)

```sh
npm run test:unit
```

### Run End-to-End Tests with [Playwright](https://playwright.dev/)

```sh
# Run tests headlessly
npm run test:e2e

# Open a visible browser while tests run
npm run test:e2e:headed

# Open Playwright's interactive test runner
npm run test:e2e:ui
```

### Places page and API

The `/lugares` page requests `GET /api/lugares` and renders the places returned by the backend. During local development, Vite forwards `/api` requests to the address in `VITE_BACKEND_URL` (default: `http://localhost:3001`), so the browser uses the frontend's origin rather than connecting directly to the backend port.

Keep the backend running with `npm start` from `TenerifeLocal-backend` after configuring `DATABASE_URI` in its `.env` file, and run this frontend with `npm run dev`. Configure `VITE_BACKEND_URL` and `VITE_API_BASE_URL` in a frontend `.env` file. Copy `.env.example` to `.env.development` or `.env.production` and change the values for your environment. For a deployed frontend, set `VITE_API_BASE_URL` to the backend's base URL.

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```

# Mockify Web

> A Chrome extension (Manifest V3) for intercepting HTTP requests, building mock responses, and
> shaping frontend experiences without touching the backend.

Mockify Web lets you define **rules** that match outgoing requests (by URL pattern and method) and
either return a fake response or rewrite the request on the fly. A live feed shows what's being
intercepted, and interception is scoped per origin so it only runs where you turn it on.

## Features

- **Rule-based interception** of `fetch` and `XMLHttpRequest` (MAIN-world patch).
- **Mock responses** — status code, headers, body, artificial latency, and always-on CORS handling.
- **Request rewriting** — replace or deep-merge the outgoing body and headers.
- **URL matching** — exact, wildcard, starts-with, and ends-with, with first-match-wins priority.
- **Live Network feed** — real-time view of intercepted traffic (method, URL, status, latency,
  source), with search, mocked-only filter, and an origin filter.
- **Per-origin scoping** — interception runs only on origins you explicitly enable; nothing is
  intercepted by default after install.
- **Popup** — quick toggles, mini-stats, and "enable on this site" without opening the full UI.
- **Settings** — global interception toggle, network logging, badge counter, feed persistence and
  cap, plus rule import/export.

## Tech stack

- **Runtime:** Chrome Extension Manifest V3
- **UI:** React 18 + TypeScript
- **Build:** Vite + [@crxjs/vite-plugin](https://crxjs.dev/)
- **Styling:** Tailwind CSS v4 + [shadcn/ui](https://ui.shadcn.com/) primitives (Radix)
- **Testing:** Vitest + React Testing Library
- **Storage:** `chrome.storage.local`

## Getting started

### Prerequisites

- Node.js 18+ and npm
- Google Chrome (or a Chromium-based browser)

### Install & run (development)

```bash
npm install
npm run dev
```

Then load the extension:

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the `dist/` folder
4. Edit source files — extension pages update automatically via HMR

### Reload behavior

| Part                              | What triggers a reload             |
|-----------------------------------|------------------------------------|
| Extension pages (settings, popup) | Automatic — HMR                    |
| Content script                    | Reload the tab (F5)                |
| Background service worker         | Click reload on the extension card |
| `manifest.json`                   | Click reload on the extension card |

### Production build

```bash
npm run build
```

Then load the generated `dist/` folder as an unpacked extension.

## Scripts

| Script                  | What it does                                  |
|-------------------------|-----------------------------------------------|
| `npm run dev`           | Start Vite in dev mode with HMR               |
| `npm run build`         | Type-check and build for production           |
| `npm run test`          | Run the Vitest suite                          |
| `npm run test:coverage` | Run tests with coverage                       |
| `npm run lint`          | Lint `src` with ESLint                        |
| `npm run format`        | Format `src` with Prettier                    |
| `npm run generate-icons`| Regenerate extension icons                    |

## Project structure

```
src/
├── app/         App entry (index.html, main.tsx, App.tsx)
├── background/  Service worker (hit counting, badge, relay)
├── components/  Shared components (ui/ holds shadcn primitives)
├── content/     Content scripts — MAIN-world patch + isolated bridge
├── hooks/       React hooks (use-rules, use-settings, use-network-feed)
├── lib/         Domain logic (types, match, intercept-core, storage, io)
├── pages/       Top-level views (rules, live, settings)
├── popup/       Toolbar popup
└── test/        Test setup and chrome API mocks
```

## Testing

The project follows a test-driven approach: every authored component, hook, and lib module has a
test (shadcn primitives under `src/components/ui/` are exempt). Run the suite before pushing:

```bash
npm run test
```

## AI-assisted development

Mockify Web is built with **AI assistance** ([Claude Code](https://claude.com/claude-code), by
Anthropic). AI has been used to help write and review production code, tests, and documentation,
always under human review — a person owns every change that lands.

We mention this for transparency. It does not change how the project is reviewed or what we expect
from contributions: all code, AI-assisted or not, goes through the same conventions, tests, and
review described in [CONTRIBUTING.md](CONTRIBUTING.md). Contributions made with AI tools are
welcome — you are responsible for understanding and standing behind anything you submit.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow, commit
conventions, and coding standards.

## License

[MIT](LICENSE)

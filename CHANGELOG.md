# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Duplicate action in the rule list — clones a rule (fresh id, `"… (copy)"` name, **disabled by
  default**) right below the source.
- JSON body validation in the rule editor — inline error and a blocked Save when a mock-response or
  request-rewrite body is malformed JSON (`application/json` only; empty bodies stay valid).
- Dismissible hero banner on the Rules screen — a close button hides it, and the dismissal persists
  across reloads via a new `Settings.heroDismissed` flag.
- `README.md`, `CONTRIBUTING.md`, `LICENSE` (MIT), this changelog, and GitHub PR/issue templates.

### Changed
- Live Network "Go to rule" hint now uses the shared shadcn tooltip primitive, with per-screen
  placement (right on Live Network, left on Rules).
- Added a Husky pre-commit hook that runs ESLint and the Vitest suite, and cleared all pre-existing
  lint errors so commits stay green.

### Fixed
- Tooltips rendered with a light background on the dark theme; they now use the dark popover surface.
- URL matching: a rule whose pattern was a **full URL** (e.g. `http://127.0.0.1:5500/api/v2/users`)
  failed to intercept requests the page issued as a relative path (`fetch('/api/v2/users')`).
  `matchesUrl` now matches the request against both its relative (`pathname+search`) and absolute
  (resolved against the page origin) forms, so path and full-URL patterns both work.

## [0.1.0]

### Added
- Rule-based interception of `fetch` and `XMLHttpRequest` via a MAIN-world patch.
- Mock responses with status, headers, body, artificial latency, and always-on CORS handling.
- Request rewriting (replace / deep-merge of body and headers).
- URL matching modes: exact, wildcard, starts-with, ends-with, with first-match-wins priority.
- Rules screen: list with filter, add/toggle/select, drag-and-drop reorder, and a full editor
  (Response/Request tabs, header rows, JSON body editor).
- Live Network feed with method/URL/status/latency/source columns, search, mocked-only filter,
  origin filter, configurable buffer cap, and optional persistence.
- Per-origin scoping: interception runs only on explicitly enabled origins (nothing by default).
- Toolbar popup with quick toggles, mini-stats, and "enable on this site".
- Settings screen with global interception toggle, network logging, badge counter, and
  rule import/export.
- Hit counter with debounced storage writes and a toolbar badge.

[Unreleased]: https://github.com/matheuszwf/mockify-web/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/matheuszwf/mockify-web/releases/tag/v0.1.0

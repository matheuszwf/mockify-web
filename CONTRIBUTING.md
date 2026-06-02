# Contributing to Mockify Web

Thanks for your interest in contributing! This guide covers the workflow, conventions, and
standards we follow. Please read it before opening a pull request.

## Getting set up

```bash
npm install
npm run dev   # then load dist/ as an unpacked extension (see README)
```

See [README.md](README.md) for full setup and reload behavior.

## Development workflow

1. **Open an issue first** for non-trivial changes, so we can agree on the approach.
2. **Create a branch** off `master` — never commit directly to `master`.
   - Suggested naming: `feat/<short-name>`, `fix/<short-name>`, `chore/<short-name>`.
3. **Write tests first** (TDD), then make them pass.
4. **Keep commits focused** — one logical change per commit.
5. **Run the full test suite green before every commit** (see below).
6. **Open a pull request** and fill in the template.

## Tests

We use Vitest + React Testing Library. **Never commit with failing or unrun tests.**

```bash
npm run test
```

- **Every component, hook, and lib module we author must have a test.** The only exception is UI
  primitives under `src/components/ui/` (imported from shadcn/ui).
- Test files are named `<name>.test.ts` / `<name>.test.tsx`.
- Location follows the domain — each folder keeps tests in a `__tests__/` subfolder, **except
  `src/lib/`**, where tests live alongside the source:

  | Domain            | Convention          | Example                                        |
  |-------------------|---------------------|------------------------------------------------|
  | `src/lib/`        | alongside           | `src/lib/match.test.ts`                         |
  | `src/hooks/`      | `__tests__/` subdir | `src/hooks/__tests__/use-network-feed.test.ts`  |
  | `src/components/` | `__tests__/` subdir | `src/components/__tests__/live-network.test.tsx`|
  | `src/pages/`      | `__tests__/` subdir | `src/pages/live/__tests__/live-page.test.tsx`   |
  | `src/background/` | `__tests__/` subdir | `src/background/__tests__/background.test.ts`    |
  | `src/content/`    | `__tests__/` subdir | `src/content/__tests__/bridge.test.ts`          |
  | `src/app/`        | `__tests__/` subdir | `src/app/__tests__/app.test.tsx`                |

- Mock Chrome APIs through `src/test/mocks/chrome.ts`.

## Coding standards

- **TypeScript everywhere — no `any`.**
- **One component per file**; the file name matches the component in **kebab-case**.
- Components in `src/components/`, views in `src/pages/`, hooks in `src/hooks/`, domain logic in
  `src/lib/`.
- **All `chrome.storage.local` access goes through `src/lib/storage.ts`** — the single access point.
- **`src/lib/types.ts` is the single source of truth** for domain types — don't redeclare them.
- Use existing **shadcn/ui primitives** from `src/components/ui/` — don't recreate components the
  library already provides.
- All interface text (labels, titles, placeholders, messages, buttons) is in **English**.
- Code comments are in English, and only where the behavior isn't obvious from the code.
- Run `npm run lint` and `npm run format` before pushing.

## Commit messages

We follow [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): description`.

| Type       | When to use                          |
|------------|--------------------------------------|
| `feat`     | new feature                          |
| `fix`      | bug fix                              |
| `chore`    | config, tooling, non-code files      |
| `docs`     | documentation changes                |
| `refactor` | code change without behavior change  |
| `test`     | adding or updating tests             |

Example: `feat(rules): add clone action to the rule list`

## Pull requests

- Keep PRs focused and reasonably small.
- Make sure `npm run test`, `npm run lint`, and `npm run build` all pass.
- Fill in the PR template and link any related issue.
- A maintainer will review; please be responsive to feedback.

## Using AI tools

This project is built with AI assistance, and AI-assisted contributions are welcome. If you use AI
tools, you are responsible for understanding, testing, and standing behind the code you submit —
the same standards and review apply regardless of how a change was written.

## License

By contributing, you agree that your contributions are licensed under the project's
[MIT License](LICENSE).

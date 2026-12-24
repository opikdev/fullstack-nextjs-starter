# Agent guide

A production-ready Next.js app: accounts, Postgres, and email, with one command to run it all. `notes` is the sample feature, so copy its shape for new ones.

| Path | Purpose |
|---|---|
| [docs/architecture.md](docs/architecture.md) | How requests flow and which file does what |
| [docs/customize.md](docs/customize.md) | How to add a feature, a page, or social sign-in, and how to remove notes |
| [docs/deploy.md](docs/deploy.md) | The go-live checklist: settings, migrations, proxies, and email |
| [docs/decisions/](docs/decisions/) | Why it's built this way |
| `.agents/skills/` | Step-by-step guides for recurring tasks |
| `.mcp.json` | MCP servers for this project |

## Commands

| Task | Command |
|---|---|
| Run the app, with its own Postgres and email inbox | `pnpm dev`, which prints the address |
| Run all gates | `pnpm verify` |
| Test in a browser | `pnpm build && pnpm test:e2e`. Stop `pnpm dev` first |
| Create a migration | `pnpm db:generate --name <what_it_does>` |
| Add a UI component | `yes n \| pnpm exec shadcn add <name> --yes` |

## Rules

- Run `pnpm verify` before committing or calling work done. For changes to pages, forms, or startup, run `pnpm build && pnpm test:e2e` too.
- If the check blocks you, fix the cause. Never edit `.agents/check.sh`, `.githooks/`, or the harness workflow to get past it, and never use `--no-verify`. If the request can't be done without that, stop and ask.
- After cloning, run `git config core.hooksPath .githooks` once to turn on the hook. It runs `.agents/check.sh` only, so still run `pnpm verify`.
- Read and write each feature's data in its `data.ts`. Every function there calls `requireUser()` itself and filters by that user's ID. A test checks for the call, but not for the filter, so test each feature with a second user.
- Treat a Server Action as a public endpoint: check its input with a Zod schema, and never trust an ID or a user from its arguments.
- Put signed-in pages in `src/app/(app)/`, and add each folder to the matcher in `src/proxy.ts`. A test enforces this.
- Read `cookies()`, `headers()`, `params`, `searchParams`, and the user inside a component wrapped in `<Suspense>`. The build fails otherwise.
- Never use `use cache` on data that belongs to a user.
- Read settings with `getEnv()`, inside a function, because the build runs without settings. Add new ones to `src/lib/env.ts` and `.env.example`.
- Change the database by editing `src/db/schema.ts`, then running `pnpm db:generate`. Migrations are append-only, so never edit one that's committed.
- Features don't import each other, except for `features/auth/user.ts`. Tests enforce this.
- Don't edit files listed in `.baseline.sha256`. They come from [opikdev/starters](https://github.com/opikdev/starters).
- Fix any doc your change makes wrong, in the same change.
- Record significant decisions with the `record-decision` skill.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

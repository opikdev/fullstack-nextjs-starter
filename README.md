# Full-stack Next.js starter

A production-ready Next.js app with the UI and server together: pages render on the server, then become interactive in the browser. Accounts, Postgres, and email already work, and one command runs all of it.

[![CI](https://github.com/opikdev/fullstack-nextjs-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/opikdev/fullstack-nextjs-starter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## Features

- **One command to run:** `pnpm dev` starts the app, its own Postgres, demo data, and an email inbox. No Docker, accounts, or settings file.
- **Accounts that are finished:** sign-up by email link, password reset, password changes, sign-in limits, and account deletion, with [Better Auth](https://www.better-auth.com).
- **Current Next.js:** version 16 with Server Components, Server Actions, and pages that show at once while personal data loads.
- **Private by default:** every query finds the signed-in user itself, so one user can't reach another's data. Tests try it with a second user.
- **UI you own:** Tailwind CSS 4 and shadcn/ui components, with light and dark colors and accessibility tests.
- **Safe database changes:** Drizzle migrations, and an app user that can't change the schema.
- **Any email provider:** SMTP, so you can use the one you have.
- **Ready to deploy:** a non-root Docker image, health checks, and security headers. It stops at startup if a setting is missing.
- **Agent-ready:** `AGENTS.md`, skills, and checks that keep coding agents on track.

## Quick start

You need Node 26 or later and pnpm:

```sh
git clone https://github.com/opikdev/fullstack-nextjs-starter
cd fullstack-nextjs-starter
pnpm install
pnpm dev
```

Open <http://localhost:3000>, and sign in as `demo@example.com` with the password `demo-password-123`. If port 3000 is taken, `pnpm dev` uses the next free one and prints the address.

To try your own account, sign up with any address. The email with your link arrives at <http://localhost:3000/dev/emails>, not in a real inbox.

To run the production image instead, with only Docker installed, run `docker compose up --build --wait web`. Emails then arrive at <http://localhost:8025>.

## Start your own project

Create a renamed copy with [pik](https://github.com/opikdev/pik). It downloads this starter's latest release, then sets your project name and GitHub owner:

```sh
pik new fullstack-nextjs-starter my-app
```

Or select **Use this template** on GitHub. That copy keeps the name `fullstack-nextjs-starter` and the owner `opikdev`, so follow `pik.yaml` by hand: swap the `replace` text, delete the `exclude` paths, and run the `setup` commands.

## Usage

`pnpm dev` needs no settings. To change one, copy `.env.example` to `.env`. To start over with an empty database, stop `pnpm dev` and delete `.data`.

| Task | Command |
|---|---|
| Run lint, types, tests, the build, and repo checks | `pnpm verify` |
| Test the production build in a browser | `pnpm build && pnpm test:e2e` |
| Create a migration after editing `src/db/schema.ts` | `pnpm db:generate --name <what_it_does>` |
| Add a shadcn/ui component | `yes n \| pnpm exec shadcn add <name> --yes` |

The browser tests need Chromium. Install it once with `pnpm exec playwright install chromium`, and stop `pnpm dev` before you run them.

To add a feature, change the look, or remove the notes, see [Customize the starter](docs/customize.md). Before you deploy, read [Go live](docs/deploy.md).

## Project structure

| Path | Purpose |
|---|---|
| `src/app/` | Pages and endpoints |
| `src/features/` | The code behind each feature. `notes` is the sample |
| `src/components/` | Shared UI components |
| `src/db/`, `migrations/` | Database schema, connection, and migrations |
| `src/lib/` | Settings, email, and small helpers |
| `test/`, `e2e/` | Unit and integration tests, and browser tests |
| `docs/` | [Architecture](docs/architecture.md), guides, and [decisions](docs/decisions/) |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request, and follow the [code of conduct](CODE_OF_CONDUCT.md).

## Security

Report vulnerabilities privately, as described in [SECURITY.md](SECURITY.md).

## License

Released under the [MIT License](LICENSE).

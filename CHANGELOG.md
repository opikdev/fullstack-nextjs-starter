# Changelog

All notable changes to this project are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.2.1] - 2026-12-25

### Fixed

- **Sign out** works before the page's scripts load. Until now, an early press did nothing, and the person stayed signed in.

## [0.2.0] - 2026-12-25

### Added

- People can delete their account and all their data from the settings page, after typing their password. Wrong passwords count toward the sign-in limit. See [Decision 005](docs/decisions/005-delete-accounts-at-once.md).
- A test that fails when a foreign key to `users` would stop someone from deleting their account.

## [0.1.2] - 2026-12-24

### Fixed

- Running the tests no longer clears the development inbox at `/dev/emails`, or fills it with test emails.

## [0.1.1] - 2026-12-24

### Fixed

- A browser test that sometimes failed because it checked a page while Next.js was replacing its title.

## [0.1.0] - 2026-12-24

### Added

- Next.js app with a sample notes feature, built with Server Components and Server Actions.
- Accounts with sign-up by email link, password reset, password changes, and sign-in limits.
- `pnpm dev`, which starts the app with its own Postgres, demo data, and an email inbox, without Docker.
- Postgres with Drizzle migrations, and separate owner and app users.
- Docker image, Compose stack, and dev container.
- Unit, integration, and browser tests with CI, security scans, and image releases.

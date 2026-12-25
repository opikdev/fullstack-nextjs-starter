# Architecture

One Next.js app serves the pages, the Server Actions, and the auth endpoints. Postgres is the only other service it needs. Email goes out over SMTP.

## Where things live

| Path | Holds |
|---|---|
| `src/app/(auth)/` | Sign-in, sign-up, and password reset pages |
| `src/app/(app)/` | Pages that need a signed-in user |
| `src/app/api/auth/` | Better Auth's endpoints |
| `src/app/sign-out/` | Where the **Sign out** button posts. It's a plain form, so it works before the page's scripts load |
| `src/app/healthz/`, `src/app/readyz/` | Health checks. `readyz` also checks the database |
| `src/app/dev/` | The email inbox for development. `*.dev.tsx` files aren't in production builds |
| `src/features/auth/` | Auth settings, forms, and `requireUser()` |
| `src/features/account/` | Deleting an account |
| `src/features/notes/` | The sample feature |
| `src/components/` | Shared components. `ui/` comes from shadcn/ui |
| `src/db/` | Schema, connection, migration runner, and demo data |
| `src/lib/` | Settings, email, and small helpers |
| `src/proxy.ts` | Redirects signed-out visitors before a page loads |

## How a page loads

1. Next.js sends the parts of the page that are the same for everyone right away. It prepared them at build time.
2. `src/proxy.ts` redirects to `/sign-in` if a page in `(app)` is opened with no session cookie. This only saves a page load. It doesn't check that the cookie is real.
3. Components inside `<Suspense>` run on the server for each request. They call a function in the feature's `data.ts`.
4. That function calls `requireUser()`, which checks the session in the database, once per request. Without a valid session, it redirects to `/sign-in`.

## How a change is saved

1. A form calls a Server Action in the feature's `actions.ts`.
2. The action checks the input with the Zod schema in `schema.ts`. If it's wrong, it returns the messages and what was typed.
3. The function in `data.ts` finds the user and writes only that user's rows.
4. `refresh()` updates the page.

Next.js rejects Server Actions called from another site.

## How sign-in works

[Better Auth](https://www.better-auth.com) handles accounts, with its tables in `src/db/schema.ts`. Forms call its endpoints under `/api/auth/`, so its rate limits and origin checks apply. Signing out has its own route, which checks the origin itself.

- Sign-up asks for a name and an email address. The person chooses a password from the link in the email, which also confirms the address.
- Sessions last 7 days from the last day of use. `KeepSignedIn` in the `(app)` layout renews them. Scripts can't read the cookie.
- A password reset ends every session. Changing a password ends the other ones. Both turn off any reset links sent before.
- Sign-up and password reset answer the same way whether or not an account exists.
- Each network can try to sign in 3 times in 10 seconds. Each account allows 10 wrong guesses in 15 minutes from anywhere, and a password reset lifts that limit.
- Deleting an account asks for the password, and wrong ones count toward the same limit. It deletes the user's row at once, and the database removes everything that points to it. See [Decision 005](decisions/005-delete-accounts-at-once.md).

## Database users

`app_owner` owns the tables and runs migrations. The app connects as `app_user`, which can read and write rows but can't change the schema.

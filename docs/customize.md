# Customize the starter

## Name your app

Change `appName` in `src/lib/app.ts`, the description in `src/app/layout.tsx`, and the icon in `src/app/icon.svg`. Projects made with `pik new` already have their own package name.

## Change the look

Edit the colors, corner radius, and font in `src/app/globals.css`. The app follows the visitor's light or dark setting. Add more components with `yes n | pnpm exec shadcn add <name> --yes`. The `yes n` part keeps the components you already have.

## Add a feature

Follow `src/features/notes/`:

1. Add a table to `src/db/schema.ts` with `userId: userId()`, which deletes its rows together with their user, and an index that starts with it. Then create the migration:

   ```sh
   pnpm db:generate --name add_projects
   ```

2. Describe valid input in `src/features/projects/schema.ts`.
3. Write the queries in `src/features/projects/data.ts`. Start the file with `import 'server-only'`. Call `requireUser()` in every function, and filter by that user's ID.
4. Write the Server Actions in `src/features/projects/actions.ts`.
5. Add pages in `src/app/(app)/projects/`, and add `/projects/:path*` to the matcher in `src/proxy.ts`.
6. Copy `test/integration/notes.test.ts`, and keep its tests for signed-out visitors and other users.
7. Restart `pnpm dev`, which applies the migration.

## Add social sign-in

Add the provider to `src/features/auth/server.ts`, and its keys to `src/lib/env.ts` and `.env.example`:

```ts
socialProviders: {
  github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET },
},
```

Then call `authClient.signIn.social({ provider: 'github', callbackURL: '/notes' })` from a button. See [Better Auth's providers](https://www.better-auth.com/docs/authentication/github).

People who only sign in this way have no password, and deleting an account asks for one. They can set one with **Forgot password?**, or you can change `checkPassword()` in `src/features/auth/user.ts` to ask for a recent sign-in instead.

## Send another email

Call `sendEmailLater()` from `src/lib/email.ts`. It sends after the response, and logs a failure instead of showing it to the visitor. Use `await sendEmail()` if the visitor must know that it failed.

## Remove the notes feature

1. Delete `src/features/notes/`, `src/app/(app)/notes/`, `test/integration/notes.test.ts`, and `e2e/notes.spec.ts`.
2. Remove `notes` from `src/db/schema.ts` and `src/db/seed.ts`, then run `pnpm db:generate --name remove_notes`.
3. Remove `/notes/:path*` from `src/proxy.ts`, and update `test/unit/proxy.test.ts`.
4. Point the links to `/notes` at your own page. They're in `src/app/page.tsx`, `src/app/(app)/layout.tsx`, and `src/features/auth/return-path.ts`.
5. Change `/notes` in `test/unit/return-path.test.ts` to the same page.
6. Update the browser tests in `e2e/` that look for "Your notes" or "Open your notes", then run `pnpm verify` and `pnpm test:e2e`.

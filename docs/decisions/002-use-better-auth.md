# 002. Use Better Auth with sessions in Postgres

- **Status**: accepted
- **Context**: Accounts need sign-up, email confirmation, password reset, and rate limits. Writing these by hand is easy to get wrong, and a hosted service adds a cost and an account to set up before the app runs.
- **Decision**: Use Better Auth, with its tables in our own schema. Confirming an email address doesn't sign the person in, because someone else may have started the sign-up with their own password.
- **Consequences**:
  - The app runs with no outside service, and the user data stays in our database.
  - Social sign-in, passkeys, and organizations are plugins or settings.
  - Better Auth limits attempts per network only, so `sign-in-limit.ts` adds a limit per account. Someone can use it to block an account's sign-in for 15 minutes. A password reset lifts the block.

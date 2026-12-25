# 005. Delete accounts at once, with the password

- **Status**: accepted
- **Context**: Privacy laws such as the GDPR give people the right to have their data deleted, and app stores require it for apps with accounts. A stolen session must not be enough to destroy an account. Better Auth can delete users too, but it doesn't count wrong passwords per account.
- **Decision**: A Server Action checks the password against the same limit as signing in, then deletes the user's row at once. Every foreign key to `users` deletes its rows too, or sets the column to null.
- **Consequences**:
  - Nothing is left to clean up later, but a deletion can't be undone, except from a backup.
  - A new table with a foreign key to `users` must say what happens on deletion, which a test checks.
  - Accounts without a password, such as ones from social sign-in, need another way to confirm.

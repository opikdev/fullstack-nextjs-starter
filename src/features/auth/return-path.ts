// Allows only paths in this app, so a crafted link can't send people to another site after sign-in.
export function safeReturnPath(path: string | null | undefined, fallback = '/notes'): string {
  if (!path?.startsWith('/')) return fallback;
  const base = 'http://app.invalid';
  const url = URL.parse(path, base);
  return url?.origin === base ? `${url.pathname}${url.search}` : fallback;
}

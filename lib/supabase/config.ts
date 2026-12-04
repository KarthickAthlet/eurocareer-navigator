export function authConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const appUrl = process.env.EUROCAREER_APP_URL;
  if (!url || !key || !appUrl) return null;

  return { url, key, origin: new URL(appUrl).origin };
}

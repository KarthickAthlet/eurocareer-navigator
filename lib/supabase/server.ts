import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { authConfig } from './config';

export async function serverAuth({ writable = false } = {}) {
  const config = authConfig();
  if (!config) return null;

  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(updates) {
        if (!writable) return;
        for (const { name, value, options } of updates) cookieStore.set(name, value, options);
      },
    },
  });
}

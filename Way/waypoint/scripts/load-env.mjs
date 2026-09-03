// Vite loads .env.local automatically; plain node does not. Read the env files
// ourselves so the project URL never has to be passed by hand.
// The real environment always wins, and the service role key is never read from a
// tracked file -- it must come from the environment at call time.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

export function loadEnv() {
  for (const file of ['.env.local', '.env.development.local', '.env']) {
    const path = join(REPO_ROOT, file);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/i);
      if (!m) continue;
      if (process.env[m[1]] !== undefined) continue;
      process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
    }
  }
}

/** Resolve credentials, exiting with a message that names exactly what is missing. */
export function requireSupabase({ needServiceRole = true } = {}) {
  loadEnv();
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = needServiceRole ? process.env.SUPABASE_SERVICE_ROLE_KEY : null;

  if (!url || (needServiceRole && !key)) {
    const missing = [
      !url && 'SUPABASE_URL (or VITE_SUPABASE_URL)',
      needServiceRole && !key && 'SUPABASE_SERVICE_ROLE_KEY',
    ]
      .filter(Boolean)
      .join(' and ');
    console.error(`Missing ${missing}.`);
    if (needServiceRole && !key) {
      console.error(
        '\nThe service role key is not in any env file by design. Pass it inline:\n' +
          "  SUPABASE_SERVICE_ROLE_KEY='<key>' npm run <script>\n" +
          'Find it at: Supabase dashboard > Project Settings > API > service_role',
      );
    }
    process.exit(1);
  }
  return { url, key };
}

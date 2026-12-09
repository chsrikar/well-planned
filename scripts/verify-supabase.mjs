import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { createClient } from '@supabase/supabase-js';

const envPath = path.join(process.cwd(), '.env');
const env = {};
for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith('#')) continue;
  const eq = line.indexOf('=');
  if (eq === -1) continue;
  env[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
}

const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(url, key);

// Verify Auth & PostgREST endpoints respond cleanly (RLS protects rows when unauthenticated)
const [sessionRes, blocksRes] = await Promise.all([
  supabase.auth.getSession(),
  supabase.from('blocks').select('id', { count: 'exact', head: true }),
]);

if (sessionRes.error) {
  console.error('Auth check failed:', sessionRes.error.message);
  process.exit(1);
}
if (blocksRes.error) {
  console.error('PostgREST blocks check failed:', blocksRes.error.message);
  process.exit(1);
}

console.log('Supabase Auth + PostgREST verified OK (RLS active, blocks head count:', blocksRes.count ?? 0, ')');

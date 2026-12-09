import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import pg from 'pg';

function loadDotEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  const root = process.cwd();
  loadDotEnv(path.join(root, '.env'));

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('Missing DATABASE_URL in .env');
    process.exit(1);
  }

  const sqlPath = path.join(root, 'supabase', 'migrations', '001_burrow_schema.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    await client.query(sql);

    const res = await client.query(
      `select table_name,
              string_agg(column_name || ':' || data_type, ', ' order by ordinal_position) as columns
       from information_schema.columns
       where table_schema = 'public'
         and table_name in (
           'profiles',
           'blocks',
           'tasks',
           'week_intentions',
           'daily_priorities',
           'rituals',
           'ritual_logs',
           'notes'
         )
       group by table_name
       order by table_name;`,
    );
    console.log('Migration applied successfully.');
    for (const row of res.rows) {
      console.log(`- ${row.table_name}: ${row.columns}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});

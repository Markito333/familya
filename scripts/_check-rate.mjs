import { Client } from 'pg';

const client = new Client({
  connectionString: process.env.SUPABASE_DB_URL,
  ssl: { rejectUnauthorized: false },
});

await client.connect();

const col = await client.query(
  "select column_name from information_schema.columns where table_schema='public' and table_name='families' and column_name='usd_rate'"
);
const fn = await client.query("select proname from pg_proc where proname='set_usd_rate'");
const grants = await client.query(
  "select grantee, privilege_type from information_schema.routine_privileges where routine_name='set_usd_rate'"
);

console.log('usd_rate column:', col.rowCount > 0);
console.log('set_usd_rate fn:', fn.rowCount > 0);
console.log('grants:', grants.rows);

const fam = await client.query('select id, usd_rate from public.families limit 3');
console.log('families:', fam.rows);

await client.end();

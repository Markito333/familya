import { Client } from 'pg';

const connectionString = process.env.SUPABASE_DB_URL;

if (!connectionString) {
  console.error('Falta SUPABASE_DB_URL en .env.local.');
  process.exit(1);
}

const db = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
await db.connect();

const tables = [
  'expenses',
  'incomes',
  'fixed_expenses',
  'accounts',
  'tasks',
  'expense_categories',
];

try {
  for (const table of tables) {
    const result = await db.query(`delete from public.${table}`);
    console.log(`  · ${table}: ${result.rowCount ?? 0} filas borradas`);
  }

  console.log('\nDatos vaciados. Usuarios, perfiles y familia se conservan.');
} catch (error) {
  console.error('Error vaciando datos:', error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}

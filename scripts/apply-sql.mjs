import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Client } from 'pg';

const connectionString = process.env.SUPABASE_DB_URL;

if (!connectionString) {
  console.error('Falta SUPABASE_DB_URL. Ejecuta con: node --env-file=.env.local scripts/apply-sql.mjs <archivo.sql>');
  process.exit(1);
}

const files = process.argv.slice(2);

if (files.length === 0) {
  console.error('Uso: node --env-file=.env.local scripts/apply-sql.mjs <archivo.sql> [...más]');
  process.exit(1);
}

const client = new Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

await client.connect();

try {
  for (const file of files) {
    const absolutePath = path.resolve(process.cwd(), file);
    const sql = await readFile(absolutePath, 'utf8');

    console.log(`Aplicando ${file}...`);
    await client.query(sql);
    console.log(`OK ${file}`);
  }
} catch (error) {
  console.error('Error aplicando SQL:', error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}

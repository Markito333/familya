import { createClient } from '@supabase/supabase-js';
import { Client } from 'pg';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const connectionString = process.env.SUPABASE_DB_URL;

if (!url || !secretKey || !connectionString) {
  console.error('Faltan variables. Revisa EXPO_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY y SUPABASE_DB_URL en .env.local.');
  process.exit(1);
}

const admin = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const USERS = [
  { username: 'marcos', password: '123456', role: 'admin' },
  { username: 'lya', password: '123456', role: 'member' },
];

async function ensureUser({ username, password, role }) {
  const email = `${username}@familya.local`;

  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: username },
  });

  if (error && !/already|registered|exists/i.test(error.message)) {
    throw new Error(`No se pudo crear ${username}: ${error.message}`);
  }

  return { email, username, role };
}

const db = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
await db.connect();

try {
  console.log('Creando usuarios de autenticación...');
  const accounts = [];
  for (const user of USERS) {
    accounts.push(await ensureUser(user));
    console.log(`  · ${user.username} listo`);
  }

  const ids = {};
  for (const account of accounts) {
    const { rows } = await db.query('select id from auth.users where email = $1', [account.email]);
    if (rows.length === 0) {
      throw new Error(`No se encontró el usuario ${account.email} tras crearlo`);
    }
    ids[account.username] = rows[0].id;
  }

  // Asegura que exista el perfil (el trigger lo crea, pero por si acaso).
  for (const account of accounts) {
    await db.query(
      `insert into public.profiles (id, display_name)
       values ($1, $2)
       on conflict (id) do update set display_name = excluded.display_name`,
      [ids[account.username], account.username]
    );
  }

  console.log('Asegurando familia...');
  let { rows: familyRows } = await db.query(
    'select id, invite_code from public.families where created_by = $1 order by created_at asc limit 1',
    [ids.marcos]
  );

  let familyId;
  let inviteCode;

  if (familyRows.length === 0) {
    const inserted = await db.query(
      `insert into public.families (name, created_by)
       values ('Familia', $1)
       returning id, invite_code`,
      [ids.marcos]
    );
    familyId = inserted.rows[0].id;
    inviteCode = inserted.rows[0].invite_code;
    console.log(`  · familia creada (código ${inviteCode})`);
  } else {
    familyId = familyRows[0].id;
    inviteCode = familyRows[0].invite_code;
    console.log(`  · familia existente (código ${inviteCode})`);
  }

  for (const account of accounts) {
    await db.query('update public.profiles set family_id = $1, role = $2 where id = $3', [
      familyId,
      account.role,
      ids[account.username],
    ]);
  }

  console.log('\nSeed completado (sin datos financieros de ejemplo).');
  console.log(`  marcos / 123456 (admin)`);
  console.log(`  lya / 123456 (member)`);
  console.log(`  código de invitación: ${inviteCode}`);
} catch (error) {
  console.error('Error en el seed:', error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}

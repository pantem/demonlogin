const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TABLES = (process.env.KEEPALIVE_TABLES || 'users')
  .split(',')
  .map((t) => t.trim())
  .filter(Boolean);

const headers = {
  apikey: SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json',
};

async function mantenerActivo() {
  try {
    // 1. Consultar cada tabla configurada para el proyecto
    for (const tabla of TABLES) {
      const url = `${SUPABASE_URL}/rest/v1/${encodeURIComponent(tabla)}?select=*&limit=1`;
      const dbRes = await fetch(url, { headers });
      if (!dbRes.ok) {
        throw new Error(`Error DB en "${tabla}": ${dbRes.status} - ${await dbRes.text()}`);
      }
      console.log(`1. Consulta DB exitosa en "${tabla}".`);
    }

    // 2. Crear usuario temporal en Auth
    const emailTemp = `keepalive_${Date.now()}@test.local`;
    const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: emailTemp,
        password: 'TempPassword123!',
      }),
    });
    const userData = await createRes.json();
    if (!createRes.ok) {
      throw new Error(`Error creando usuario: ${JSON.stringify(userData)}`);
    }
    console.log('2. Usuario temporal creado:', userData.id);

    // 3. Eliminar el usuario temporal inmediatamente
    const delRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userData.id}`, {
      method: 'DELETE',
      headers,
    });
    if (!delRes.ok) {
      throw new Error(`Error eliminando usuario: ${delRes.status}`);
    }
    console.log('3. Usuario temporal eliminado correctamente.');
  } catch (err) {
    console.error('Fallo en keepalive:', err.message);
    process.exit(1);
  }
}

mantenerActivo();

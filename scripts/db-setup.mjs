import { readFile } from 'node:fs/promises'
import { randomBytes, scrypt as scryptCallback } from 'node:crypto'
import { promisify } from 'node:util'
import pg from 'pg'

const { Client } = pg
const scrypt = promisify(scryptCallback)
const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('Configura DATABASE_URL antes de ejecutar db:setup')
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const derivedKey = await scrypt(password, salt, 64)
  return `scrypt:${salt}:${Buffer.from(derivedKey).toString('hex')}`
}

const client = new Client({ connectionString })
await client.connect()

try {
  const schema = await readFile(
    new URL('../src/infrastructure/database/schema.sql', import.meta.url),
    'utf8',
  )
  await client.query(schema)

  const businessName = process.env.SEED_BUSINESS_NAME || 'Sales Admin Demo'
  const businessSlug = process.env.SEED_BUSINESS_SLUG || 'sales-admin-demo'
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'admin123'
  const cashierPassword = process.env.SEED_CASHIER_PASSWORD || 'cajero123'
  const allPermissions = [
    'dashboard',
    'pos',
    'pedidos',
    'productos',
    'inventario',
    'clientes',
    'reportes',
    'configuracion',
    'adminUsuarios',
  ]

  await client.query('BEGIN')

  const businessResult = await client.query(
    `INSERT INTO businesses (name, slug, currency, timezone)
     VALUES ($1, $2, 'MXN', 'America/Hermosillo')
     ON CONFLICT (slug) DO UPDATE SET
       name = EXCLUDED.name,
       active = true,
       updated_at = now()
     RETURNING id`,
    [businessName, businessSlug],
  )
  const businessId = businessResult.rows[0].id

  await client.query(
    `INSERT INTO business_settings (
       business_id, business_name, currency, timezone, default_tax_rate, enabled_payment_methods
     ) VALUES ($1, $2, 'MXN', 'America/Hermosillo', 0, ARRAY['efectivo', 'tarjeta', 'transferencia'])
     ON CONFLICT (business_id) DO UPDATE SET
       business_name = EXCLUDED.business_name,
       updated_at = now()`,
    [businessId, businessName],
  )

  const users = [
    {
      nombre: 'Administrador',
      username: 'admin',
      password: adminPassword,
      role: 'admin',
      permissions: allPermissions,
    },
    {
      nombre: 'Cajero',
      username: 'cajero',
      password: cashierPassword,
      role: 'cajero',
      permissions: ['dashboard', 'pos', 'clientes'],
    },
  ]

  for (const user of users) {
    const passwordHash = await hashPassword(user.password)
    const result = await client.query(
      `INSERT INTO app_users (nombre, username, password_hash, activo)
       VALUES ($1, $2, $3, true)
       ON CONFLICT (username) DO UPDATE SET
         nombre = EXCLUDED.nombre,
         password_hash = EXCLUDED.password_hash,
         activo = true,
         updated_at = now()
       RETURNING id`,
      [user.nombre, user.username, passwordHash],
    )
    const userId = result.rows[0].id

    await client.query(
      `INSERT INTO business_memberships (business_id, user_id, role, activo)
       VALUES ($1, $2, $3, true)
       ON CONFLICT (business_id, user_id) DO UPDATE SET
         role = EXCLUDED.role,
         activo = true`,
      [businessId, userId, user.role],
    )

    await client.query('DELETE FROM user_permissions WHERE business_id = $1 AND user_id = $2', [businessId, userId])
    for (const permission of user.permissions) {
      await client.query(
        'INSERT INTO user_permissions (business_id, user_id, permission) VALUES ($1, $2, $3)',
        [businessId, userId, permission],
      )
    }
  }

  await client.query(
    `INSERT INTO pos_terminals (business_id, nombre)
     VALUES ($1, 'Caja principal')
     ON CONFLICT (business_id, nombre) DO NOTHING`,
    [businessId],
  )

  await client.query('COMMIT')

  console.log('Base de datos PostgreSQL multiusuario preparada correctamente.')
  console.log(`Empresa inicial: ${businessName}`)
  console.log('Usuario inicial: admin')
  if (!process.env.SEED_ADMIN_PASSWORD) {
    console.log('Contrasena temporal: admin123 (cambiala antes de produccion)')
  }
} catch (error) {
  await client.query('ROLLBACK').catch(() => {})
  throw error
} finally {
  await client.end()
}

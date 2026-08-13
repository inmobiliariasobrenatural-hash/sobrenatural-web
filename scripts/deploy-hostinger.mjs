// ════════════════════════════════════════════════════════════════
//  Subida automática a Hostinger por FTP
//  1) Copia el build fresco de /dist dentro de /sobrenatural-hostinger
//  2) Sube /sobrenatural-hostinger a tu carpeta public_html
//  Configuración: archivo  hostinger-ftp.json  (en la raíz del proyecto)
// ════════════════════════════════════════════════════════════════
import { Client } from 'basic-ftp'
import { readFileSync, existsSync, rmSync, cpSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT   = join(__dirname, '..')
const BUILD  = join(ROOT, 'dist')                    // salida real de Vite (npm run build)
const DIST   = join(ROOT, 'sobrenatural-hostinger')  // carpeta que se sube a Hostinger
const CONFIG = join(ROOT, 'hostinger-ftp.json')

function fail(msg) {
  console.error('\n❌  ' + msg + '\n')
  process.exit(1)
}

// ── 1. Validaciones ────────────────────────────────────────────
if (!existsSync(BUILD)) {
  fail('No existe la carpeta "dist". Compila primero con: npm run build')
}
if (!existsSync(CONFIG)) {
  fail(
    'Falta el archivo de configuración "hostinger-ftp.json".\n' +
    '   Copia "hostinger-ftp.example.json", renómbralo a "hostinger-ftp.json"\n' +
    '   y pon tus datos de FTP de Hostinger (Hostinger → Archivos → Cuentas FTP).'
  )
}

let cfg
try {
  cfg = JSON.parse(readFileSync(CONFIG, 'utf8'))
} catch {
  fail('El archivo "hostinger-ftp.json" tiene un error de formato (JSON inválido).')
}

const { host, user, password } = cfg
const port      = cfg.port      || 21
const secure    = cfg.secure    ?? false        // true = FTPS
const remoteDir = cfg.remoteDir || '/public_html'

if (!host || !user || !password) {
  fail('En "hostinger-ftp.json" faltan datos: host, user y password son obligatorios.')
}

// ── 2. Sincronizar el build fresco → sobrenatural-hostinger ─────
// Así siempre se sube la versión actual del sitio (no una copia vieja).
console.log('→ Copiando el build actual (dist) a sobrenatural-hostinger...')
try {
  rmSync(DIST, { recursive: true, force: true })
  mkdirSync(DIST, { recursive: true })
  cpSync(BUILD, DIST, { recursive: true })   // incluye archivos ocultos como .htaccess
} catch (e) {
  fail('No se pudo preparar la carpeta de subida: ' + e.message)
}

// ── 3. Subida por FTP ──────────────────────────────────────────
const client = new Client(30_000)   // timeout 30s
client.ftp.verbose = false

console.log('\n══════════════════════════════════════════════')
console.log('  SUBIENDO A HOSTINGER — Grupo Sobrenatural')
console.log('══════════════════════════════════════════════\n')
console.log(`→ Servidor : ${host}:${port}${secure ? ' (FTPS)' : ''}`)
console.log(`→ Usuario  : ${user}`)
console.log(`→ Destino  : ${remoteDir}\n`)

client.trackProgress(info => {
  if (info.name) process.stdout.write(`   subiendo: ${info.name}\r`)
})

try {
  await client.access({ host, user, password, port, secure, secureOptions: { rejectUnauthorized: false } })
  await client.ensureDir(remoteDir)

  // Limpia SOLO la carpeta assets (chunks viejos de Vite) para no acumular basura.
  try {
    await client.removeDir(remoteDir.replace(/\/$/, '') + '/assets')
    console.log('   (assets antiguos eliminados)')
  } catch { /* no existía aún, ok */ }

  // Sube todo sobrenatural-hostinger/ → remoteDir
  await client.uploadFromDir(DIST, remoteDir)

  console.log('\n\n✅  LISTO. El sitio quedó actualizado en Hostinger.')
  console.log('    Abre tu URL de Hostinger y recarga con Ctrl + Shift + R.\n')
} catch (err) {
  console.log('')
  fail('Error subiendo al FTP: ' + err.message +
       '\n   Revisa host, usuario, contraseña y puerto en hostinger-ftp.json.')
} finally {
  client.close()
}

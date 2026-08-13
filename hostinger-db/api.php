<?php
// ═══════════════════════════════════════════════════════════════
// GRUPO SOBRENATURAL — API REST simple para Hostinger
// Subir a: public_html/api/index.php  (o /api.php)
// ═══════════════════════════════════════════════════════════════

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *'); // En producción: reemplazar * con tu dominio
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// ── Configuración BD (ajustar en Hostinger) ──
define('DB_HOST', 'localhost');
define('DB_NAME', 'u837563097_sobrenaturaldb');
define('DB_USER', 'u837563097_Sobrenatural');
define('DB_PASS', '7!rGypbME');

function getDB() {
  $pdo = new PDO('mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4', DB_USER, DB_PASS, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
  return $pdo;
}

function json_out($data, $code = 200) {
  http_response_code($code);
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$path   = trim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
$parts  = explode('/', $path);
$resource = $parts[1] ?? ''; // api/{resource}
$id       = $parts[2] ?? null;
$body     = json_decode(file_get_contents('php://input'), true) ?? [];

try {
  $db = getDB();

  // ── GET /api/inmuebles ───────────────────────────────────────
  if ($resource === 'inmuebles' && $method === 'GET' && !$id) {
    $estado = $_GET['estado'] ?? 'aprobado';
    $stmt = $db->prepare('SELECT i.*, GROUP_CONCAT(f.url ORDER BY f.orden) as fotos FROM inmuebles i LEFT JOIN fotos_inmuebles f ON f.inmueble_id = i.id WHERE i.estado = ? GROUP BY i.id ORDER BY i.destacado_vip DESC, i.destacado DESC, i.creado_en DESC');
    $stmt->execute([$estado]);
    json_out($stmt->fetchAll());
  }

  // ── GET /api/inmuebles/{id} ──────────────────────────────────
  if ($resource === 'inmuebles' && $method === 'GET' && $id) {
    $stmt = $db->prepare('SELECT * FROM inmuebles WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) json_out(['error' => 'No encontrado'], 404);
    $fotos = $db->prepare('SELECT url FROM fotos_inmuebles WHERE inmueble_id = ? ORDER BY orden');
    $fotos->execute([$id]);
    $row['fotos'] = array_column($fotos->fetchAll(), 'url');
    json_out($row);
  }

  // ── POST /api/inmuebles ──────────────────────────────────────
  if ($resource === 'inmuebles' && $method === 'POST') {
    $stmt = $db->prepare('INSERT INTO inmuebles (usuario_id,negocio,tipo,titulo,precio,habitaciones,banos,garaje,area,estrato,estado_inmueble,zona,ciudad,descripcion,lat,lng,codigo_interno) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    $counter = $db->query('SELECT COUNT(*)+1 FROM inmuebles')->fetchColumn();
    $codigo  = 'GS-' . str_pad($counter, 4, '0', STR_PAD_LEFT);
    $stmt->execute([$body['usuario_id']??null,$body['negocio']??'venta',$body['tipo']??'',$body['titulo']??'',$body['precio']??'',$body['habitaciones']??0,$body['banos']??0,$body['garaje']??0,$body['area']??'',$body['estrato']??'',$body['estado_inmueble']??'',$body['zona']??'',$body['ciudad']??'Santa Marta',$body['descripcion']??'',$body['lat']??null,$body['lng']??null,$codigo]);
    $newId = $db->lastInsertId();
    if (!empty($body['fotos'])) {
      $fStmt = $db->prepare('INSERT INTO fotos_inmuebles (inmueble_id, url, orden) VALUES (?,?,?)');
      foreach ($body['fotos'] as $i => $url) { $fStmt->execute([$newId, $url, $i]); }
    }
    json_out(['id' => $newId, 'codigo_interno' => $codigo], 201);
  }

  // ── POST /api/leads ──────────────────────────────────────────
  if ($resource === 'leads' && $method === 'POST') {
    $stmt = $db->prepare('INSERT INTO leads (inmueble_id,titulo_inmueble,nombre,email,telefono,mensaje) VALUES (?,?,?,?,?,?)');
    $stmt->execute([$body['propertyId']??null,$body['propertyTitle']??'',$body['name']??'',$body['email']??'',$body['phone']??'',$body['msg']??'']);
    json_out(['ok' => true, 'id' => $db->lastInsertId()], 201);
  }

  // ── GET /api/leads ───────────────────────────────────────────
  if ($resource === 'leads' && $method === 'GET') {
    $rows = $db->query('SELECT * FROM leads ORDER BY creado_en DESC')->fetchAll();
    json_out($rows);
  }

  // ── GET /api/blog ─────────────────────────────────────────────
  if ($resource === 'blog' && $method === 'GET') {
    $rows = $db->query('SELECT * FROM blog_posts ORDER BY pinned DESC, creado_en DESC')->fetchAll();
    json_out($rows);
  }

  // ── POST /api/blog ────────────────────────────────────────────
  if ($resource === 'blog' && $method === 'POST') {
    $stmt = $db->prepare('INSERT INTO blog_posts (titulo,resumen,contenido,imagen,categoria,autor,seo_title,seo_desc,palabras_clave,pinned,anuncio) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    $stmt->execute([$body['titulo']??'',$body['resumen']??'',$body['contenido']??'',$body['imagen']??'',$body['categoria']??'Mercado',$body['autor']??'Grupo Sobrenatural',$body['seo_title']??'',$body['seo_desc']??'',json_encode($body['palabrasClave']??[]),$body['pinned']?1:0,$body['anuncio']?1:0]);
    json_out(['ok' => true, 'id' => $db->lastInsertId()], 201);
  }

  json_out(['error' => 'Endpoint no encontrado'], 404);

} catch (Exception $e) {
  json_out(['error' => $e->getMessage()], 500);
}

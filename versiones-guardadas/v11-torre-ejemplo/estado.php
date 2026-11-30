<?php
// ─────────────────────────────────────────────────────────────────────────────
//  Disponibilidad de la Torre Sierra Mar
//  GET  → devuelve {"vendidos":[…],"reservados":[…],"actualizado":"…"}
//  POST → guarda el estado (lo usa admin.html). Requiere la clave de abajo.
// ─────────────────────────────────────────────────────────────────────────────

// 1) Cambia esta clave antes de subir el archivo a Hostinger.
const CLAVE = 'CAMBIA-ESTA-CLAVE';
const MAX_PISO = 18;

$archivo = __DIR__ . '/estado.json';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $in = json_decode(file_get_contents('php://input'), true);
    if (CLAVE === 'CAMBIA-ESTA-CLAVE') {
        http_response_code(403);
        echo json_encode(['error' => 'El panel aún no tiene clave propia. Cámbiala dentro de estado.php y vuelve a guardar.']);
        exit;
    }
    if (!is_array($in) || !hash_equals(CLAVE, (string)($in['clave'] ?? ''))) {
        http_response_code(401);
        echo json_encode(['error' => 'La clave no coincide. Escríbela de nuevo o pídela al administrador.']);
        exit;
    }
    $limpiar = function ($lista) {
        $out = [];
        foreach ((array)$lista as $n) {
            $n = (int)$n;
            if ($n >= 1 && $n <= MAX_PISO) $out[$n] = $n;
        }
        sort($out);
        return array_values($out);
    };
    $vendidos = $limpiar($in['vendidos'] ?? []);
    $reservados = array_values(array_diff($limpiar($in['reservados'] ?? []), $vendidos));
    $datos = ['vendidos' => $vendidos, 'reservados' => $reservados, 'actualizado' => date('c')];
    if (file_put_contents($archivo, json_encode($datos), LOCK_EX) === false) {
        http_response_code(500);
        echo json_encode(['error' => 'Los cambios no se guardaron porque el servidor no permite escribir en la carpeta. Pide a Hostinger permisos de escritura para torre-3d.']);
        exit;
    }
    echo json_encode($datos);
    exit;
}

echo file_exists($archivo) ? file_get_contents($archivo) : json_encode(null);

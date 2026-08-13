<?php
// Proxy server-side para la API de Wasi.
// Hostinger llama a Wasi directamente → sin bloqueos CORS.
// URL: https://sobrenaturalinmobiliaria.com/wasi-proxy.php?code=10226275

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=3600');

$code = preg_replace('/[^0-9]/', '', $_GET['code'] ?? '');
if (!$code) {
    http_response_code(400);
    echo json_encode(['error' => 'Falta el código del inmueble']);
    exit;
}

$token   = 'gSnU_kFf1_GlNi_SU2o';
$apiUrl  = "https://api.wasi.co/v1/property/get?wasi_token={$token}&id_property={$code}&lang=es";

$ctx = stream_context_create([
    'http' => [
        'timeout'        => 10,
        'ignore_errors'  => true,
    ],
    'ssl'  => ['verify_peer' => false],
]);

$body = @file_get_contents($apiUrl, false, $ctx);
if ($body === false || empty($body)) {
    http_response_code(502);
    echo json_encode(['error' => 'No se pudo contactar la API de Wasi']);
    exit;
}

echo $body;

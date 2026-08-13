<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$raw = file_get_contents("php://input");
$j   = $raw ? json_decode($raw, true) : [];
$id  = preg_replace("/[^0-9]/", "", $j["v"] ?? "");
if (!$id) {
    http_response_code(400);
    echo json_encode(["error" => "Falta el id"]);
    exit;
}

$company = "16026514";
$token   = "gSnU_kFf1_GlNi_SU2o";
$url     = "https://api.wasi.co/v1/property/search?id_company={$company}&wasi_token={$token}&id_property={$id}";

$ch = curl_init($url);
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT        => 10,
  CURLOPT_SSL_VERIFYPEER => false,
  CURLOPT_FOLLOWLOCATION => true,
  CURLOPT_HTTPHEADER     => [
    'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
    'Accept: application/json',
  ]
]);
$body = curl_exec($ch);
$err  = curl_error($ch);
curl_close($ch);

if ($body === false || empty($body)) {
    http_response_code(502);
    echo json_encode(["error" => "cURL: " . $err]);
    exit;
}

echo json_encode(["d" => base64_encode($body)]);

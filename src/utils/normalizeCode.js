/**
 * Normaliza un código de inmueble para mostrar en pantalla / URL.
 * - Códigos nuevos (≥ 1 000 000): se devuelven como texto sin padding.
 * - Códigos legados cortos: se rellenan a 9 dígitos.
 * - null / undefined / vacío: '000000000'
 */
export function normalizeCode(code) {
  if (code == null) return '000000000'
  const nums = String(code).replace(/\D/g, '')
  if (!nums) return '000000000'
  // Códigos del nuevo sistema (7 dígitos, empieza por 1)
  if (nums.length >= 7 && nums[0] === '1') return nums
  // Códigos legados → padding de 9
  return nums.padStart(9, '0')
}

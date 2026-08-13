// ─────────────────────────────────────────────────────────────────────────────
// Iconos SVG para las características de un inmueble (alcobas, baños, garaje,
// área, estrato). Se usan en las tarjetas de inmueble de todo el sitio.
// Devuelve un <svg> de línea (Lucide-style) o null si la spec no tiene icono.
// ─────────────────────────────────────────────────────────────────────────────

function Svg({ children }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export function specIcon(spec) {
  const text = `${spec?.label || ''} ${spec?.value || ''}`.toLowerCase()

  if (/alc|hab|cuarto|dorm/.test(text)) {
    return (
      <Svg><path d="M3 7v11" /><path d="M3 12h15a3 3 0 0 1 3 3v3" /><path d="M3 16h18" />
        <path d="M7 12V9.5A1.5 1.5 0 0 1 8.5 8h4A1.5 1.5 0 0 1 14 9.5V12" /></Svg>
    )
  }
  if (/ba[ñn]o|bath/.test(text)) {
    return (
      <Svg><path d="M5 12V6a2 2 0 0 1 4 0" /><rect x="2" y="12" width="20" height="6" rx="2" />
        <path d="M6 18v2M18 18v2" /></Svg>
    )
  }
  if (/garaj|garage|parq|estac|veh/.test(text)) {
    return (
      <Svg><path d="M7 17h10" />
        <path d="M5 17H4a1 1 0 0 1-1-1v-3a2 2 0 0 1 .4-1.2L5.5 9A2 2 0 0 1 7.1 8.2h9.8a2 2 0 0 1 1.6.8l2.1 2.8A2 2 0 0 1 21 13v3a1 1 0 0 1-1 1h-1" />
        <circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></Svg>
    )
  }
  if (/m²|mt²|área|area|metro/.test(text)) {
    return (
      <Svg><polyline points="15 3 21 3 21 9" /><polyline points="9 21 3 21 3 15" />
        <line x1="21" y1="3" x2="14" y2="10" /><line x1="3" y1="21" x2="10" y2="14" /></Svg>
    )
  }
  if (/estrato/.test(text)) {
    return (
      <Svg><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" /></Svg>
    )
  }
  return null
}

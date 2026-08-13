import { useMemo } from 'react'
import { browseCategories } from '../data/properties.js'

const VISIBLE = l => l.estado === 'aprobado' || l._source === 'wasi'

function matchType(l, ...terms) {
  const t = (l.tipo || l.type || '').toLowerCase()
  return terms.some(term => t.includes(term))
}

function categoryCount(listings, title) {
  const visible = listings.filter(VISIBLE)
  switch (title) {
    case 'Apartamentos':
      return visible.filter(l => matchType(l, 'apartamento') && !matchType(l, 'estudio', 'penthouse', 'loft')).length
    case 'Casas':
      return visible.filter(l => matchType(l, 'casa')).length
    case 'En Arriendo':
      return visible.filter(l => l.negocio === 'arriendo' || l.operation === 'arriendo').length
    case 'Penthouses & Lujo':
      return visible.filter(l => matchType(l, 'penthouse', 'lujo', 'loft')).length
    case 'Apartaestudios':
      return visible.filter(l => matchType(l, 'apartaestudio', 'estudio')).length
    case 'Fincas y Cabañas':
      return visible.filter(l => matchType(l, 'finca', 'caba')).length
    case 'Lotes y Terrenos':
      return visible.filter(l => matchType(l, 'lote', 'terreno')).length
    case 'Locales y Oficinas':
      return visible.filter(l => matchType(l, 'local', 'oficina', 'bodega')).length
    default:
      return 0
  }
}

function fmtCount(n) {
  if (n === 0) return 'Próximamente'
  if (n >= 100) return `+${Math.floor(n / 10) * 10} propiedades`
  if (n >= 20)  return `+${n} disponibles`
  return `${n} disponibles`
}

const CATEGORY_FILTER = {
  'Apartamentos':     { type: 'Apartamento' },
  'Casas':            { type: 'Casa' },
  'Penthouses & Lujo':{ type: 'Pent-house' },
  'Apartaestudios':   { type: 'Apartaestudio' },
  'Fincas y Cabañas': { type: 'Finca' },
  'Lotes y Terrenos': { type: 'Lote' },
  'Locales y Oficinas':{ type: 'Local' },
}

export default function BrowseCategories({ setPage, userListings = [] }) {
  const go = (e, cat) => {
    e.preventDefault()
    const filter = CATEGORY_FILTER[cat.title]
    if (filter) sessionStorage.setItem('sn_bc_filter', JSON.stringify(filter))
    if (setPage) setPage(cat.page || 'buy')
  }

  const totalVisible = useMemo(
    () => userListings.filter(VISIBLE).length,
    [userListings]
  )

  const counts = useMemo(
    () => Object.fromEntries(browseCategories.map(c => [c.title, categoryCount(userListings, c.title)])),
    [userListings]
  )

  return (
    <section id="browse">
      <div className="container">
        <div className="section-head">
          <div>
            <h2>Explora propiedades en Santa Marta, Magdalena</h2>
            <p>Inventario real · +{totalVisible} inmuebles disponibles en venta y arriendo.</p>
          </div>
          <a href="#" className="link-arrow" onClick={e => go(e, 'buy')}>Ver todo el inventario →</a>
        </div>
        <div className="browse-grid">
          {browseCategories.map((c, i) => (
            <a
              key={i}
              href="#"
              className="tile"
              style={{ backgroundImage: `url('${c.image}')` }}
              onClick={e => go(e, c)}
            >
              <div className="cap">
                <h3>{c.title}</h3>
                <small>{fmtCount(counts[c.title] ?? 0)}</small>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

import PropertyDetail from "./PropertyDetail.jsx"
import { useState, useRef, useEffect, useCallback } from 'react'
import { normalizeCode } from '../utils/normalizeCode.js'
import { propertyUrl } from '../utils/slugify.js'
import { specIcon } from '../utils/specIcons.jsx'
import { subscribeFavorites, toggleFavorite } from '../services/favoritesService.js'

const PAGE_SIZE = 24

const SORT_OPTIONS = [
  { label: 'Más relevantes', value: 'relevance' },
  { label: 'Menor precio', value: 'price_asc' },
  { label: 'Mayor precio', value: 'price_desc' },
  { label: 'Mayor área', value: 'area_desc' },
]

const HOME_TYPES = [
  'Cualquiera','Apartaestudio','Apartamento','Bodega','Bungalow','Cabaña',
  'Casa','Casa de Playa','Chalet','Condominio','Consultorio','Dúplex',
  'Edificio','Finca','Galpón','Local','Lote','Oficina','Pent-house','Terreno',
]

const AMENITIES = [
  { key: 'piscina',       label: 'Piscina',            pattern: /piscina/i },
  { key: 'ascensor',      label: 'Ascensor',           pattern: /ascensor/i },
  { key: 'gimnasio',      label: 'Gimnasio',           pattern: /gimnasio/i },
  { key: 'amoblado',      label: 'Amoblado',           pattern: /amoblad[oa]/i },
  { key: 'jacuzzi',       label: 'Jacuzzi',            pattern: /jacuzzi/i },
  { key: 'balcon',        label: 'Balcón',             pattern: /balc[oó]n/i },
  { key: 'planta',        label: 'Planta eléctrica',   pattern: /planta el[eé]ctrica/i },
  { key: 'vigilancia',    label: 'Vigilancia',         pattern: /vigilancia/i },
  { key: 'bbq',           label: 'BBQ / Parrilla',     pattern: /parrilla|barbacoa|quincho|bbq/i },
  { key: 'terraza',       label: 'Terraza',            pattern: /terraza/i },
  { key: 'deposito',      label: 'Depósito',           pattern: /dep[oó]sito/i },
  { key: 'salon',         label: 'Salón comunal',      pattern: /sal[oó]n comunal|area social|área social/i },
  { key: 'turismo',       label: 'Permiso turístico',  pattern: /tur[ií]stic[oa]|renta corta/i },
  { key: 'vista_mar',     label: 'Vista al mar',       pattern: /vista al mar|frente al mar|vista.*mar/i },
  { key: 'aire',          label: 'Aire acondicionado', pattern: /aire acondicionado/i },
  { key: 'urbanizacion',  label: 'Urb. cerrada',       pattern: /urbanizaci[oó]n cerrada|conjunto cerrado/i },
]

function stripHtml(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&ntilde;/g, 'ñ').replace(/&aacute;/g, 'á').replace(/&eacute;/g, 'é')
    .replace(/&iacute;/g, 'í').replace(/&oacute;/g, 'ó').replace(/&uacute;/g, 'ú')
    .replace(/&amp;/g, '&').replace(/&nbsp;/gi, ' ').replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ').trim()
}

function useOutsideClick(ref, handler) {
  useEffect(() => {
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) handler()
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [ref, handler])
}

export default function BuyPage({ userListings = [], hiddenIds = [], user = null, onNeedLogin }) {
  const userVenta = userListings
    .filter(l => (l.negocio === 'venta' || l.operation === 'venta') && (l.estado === 'aprobado' || l._source === 'wasi'))
    .map(l => ({ ...l, title: l.title || l.titulo, zone: l.zone || l.zona, isUserListing: l._source !== 'wasi' && l._source !== 'sobrenatural' }))
  const allProps = userVenta.filter(p => !hiddenIds.includes(p.id))
  const [search, setSearch] = useState(() => {
    const saved = sessionStorage.getItem('sn_search_q') || ''
    if (saved) sessionStorage.removeItem('sn_search_q')
    return saved
  })
  const [selectedProp, setSelectedProp] = useState(null)
  const scrollPosRef = useRef(0)
  const [openFilter, setOpenFilter] = useState(null)
  const [beds, setBeds] = useState('any')
  const [baths, setBaths] = useState('any')
  const [priceMin, setPriceMin] = useState('')
  const [priceMax, setPriceMax] = useState('')
  const [homeType, setHomeType] = useState('Cualquiera')
  const [sort, setSort] = useState('relevance')
  const [view, setView] = useState('list')
  const [favorites, setFavorites]   = useState([])
  const [favToast,  setFavToast]    = useState('') // mensaje de confirmación
  const [sortOpen, setSortOpen]     = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 })
  const [estrato, setEstrato] = useState([])
  const [areaMin, setAreaMin] = useState('')
  const [areaMax, setAreaMax] = useState('')
  const [garages, setGarages] = useState('any')
  const [amenities, setAmenities] = useState([])
  const sortRef      = useRef(null)
  const priceRef     = useRef(null)
  const roomsRef     = useRef(null)
  const typeRef      = useRef(null)
  const estratoRef   = useRef(null)
  const areaRef      = useRef(null)
  const amenRef      = useRef(null)
  const filtrosRef   = useRef(null)
  useOutsideClick(sortRef, () => setSortOpen(false))

  // Suscripción a favoritos en Firestore cuando hay sesión
  useEffect(() => {
    if (!user?.id) { setFavorites([]); return }
    return subscribeFavorites(user.id, setFavorites)
  }, [user?.id])

  const openDropdown = (name, ref) => {
    if (openFilter === name) { setOpenFilter(null); return }
    if (ref?.current) {
      const rect = ref.current.getBoundingClientRect()
      setDropdownPos({ top: rect.bottom + 8, left: Math.min(rect.left, window.innerWidth - 300) })
    }
    setOpenFilter(name)
  }
  // (overlay maneja el cierre — ver JSX)

  const toggleFav = useCallback(async (property, e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user?.id) {
      // Sin sesión: avisar y redirigir a login
      setFavToast('⚠️ Inicia sesión para guardar favoritos')
      setTimeout(() => setFavToast(''), 3000)
      setTimeout(() => onNeedLogin?.(), 1200)
      return
    }
    const added = await toggleFavorite(user.id, property, favorites)
    setFavToast(added ? '❤️ Guardado en favoritos' : 'Eliminado de favoritos')
    setTimeout(() => setFavToast(''), 2500)
  }, [user, favorites, onNeedLogin])

  const parsePrice = (str) => parseInt(String(str).replace(/\D/g, '')) || 0

  const baseFiltered = allProps.filter(p => {
    const q = search.trim().toLowerCase()
    if (q && q !== 'santa marta') {
      const haystack = [
        p.titulo, p.title, p.zone, p.zona,
        p.type, p.tipo, p.barrio, p.address, p.direccion,
        p.codigo_interno, p.codigo_importacion,
        p.codigo, String(p.codigo || ''), p.id
      ].filter(Boolean).join(' ').toLowerCase()
      if (!haystack.includes(q)) return false
    }
    const pNum = parsePrice(p.price)
    const pMin = priceMin ? parsePrice(priceMin) : 0
    const pMax = priceMax ? parsePrice(priceMax) : Infinity
    if (pNum < pMin || pNum > pMax) return false
    if (beds !== 'any') {
      // Buscar por label; el primer spec numérico sin 'baño' ni 'm²' es habitaciones
      const bedSpec = (p.specs || []).find(s => /alc|hab|cuarto/i.test(s.label))
        || (p.specs || []).find(s => !/baño|m²|mt|estac|garaj/i.test(s.label))
      const bedCount = p.habitaciones || (bedSpec ? parseInt(bedSpec.value) : 0)
      if (!bedCount || bedCount < parseInt(beds)) return false
    }
    if (baths !== 'any') {
      const bathSpec = (p.specs || []).find(s => /baño/i.test(s.label))
      const bathCount = p.banos || (bathSpec ? parseInt(bathSpec.value) : 0)
      if (!bathCount || bathCount < parseInt(baths)) return false
    }
    if (homeType !== 'Cualquiera' && p.type && p.type !== homeType) return false
    if (estrato.length > 0 && !estrato.includes(String(p.estrato))) return false
    if (garages !== 'any') {
      const garCount = p.garajes
        || ((p.specs || []).find(s => /garaj|estac/i.test(s.label))?.value | 0)
      if (!garCount || parseInt(garCount) < parseInt(garages)) return false
    }
    if (areaMin || areaMax) {
      const aVal = p.area
        || parseInt((p.specs || []).find(s => /m²|mt/i.test(s.label))?.value) || 0
      if (areaMin && aVal < parseInt(areaMin)) return false
      if (areaMax && aVal > parseInt(areaMax)) return false
    }
    if (amenities.length > 0) {
      const structuredAmenidades = p.amenidades || []
      const desc = (p.descripcionPlana || stripHtml(p.descripcion || p.description || '')).toLowerCase()
      for (const key of amenities) {
        if (structuredAmenidades.includes(key)) continue
        const am = AMENITIES.find(a => a.key === key)
        if (am && !am.pattern.test(desc)) return false
      }
    }
    return true
  })
  const filtered = baseFiltered

  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'price_asc') return parsePrice(a.price) - parsePrice(b.price)
    if (sort === 'price_desc') return parsePrice(b.price) - parsePrice(a.price)
    if (sort === 'area_desc') {
      const aSpec = (a.specs || []).find(s => s.label === 'm²')
      const bSpec = (b.specs || []).find(s => s.label === 'm²')
      return (parseInt(bSpec?.value) || 0) - (parseInt(aSpec?.value) || 0)
    }
    // relevance: VIP first, destacado second, stable by id for the rest
    const aVip  = a.destacado_vip  ? 0 : 1
    const bVip  = b.destacado_vip  ? 0 : 1
    if (aVip !== bVip) return aVip - bVip
    const aDest = a.destacado ? 0 : 1
    const bDest = b.destacado ? 0 : 1
    if (aDest !== bDest) return aDest - bDest
    return String(a.id).localeCompare(String(b.id))
  })

  const bedsLabel = beds === 'any' ? 'Habitaciones' : beds + '+ hab.'
  const priceLabel = (priceMin || priceMax) ? (priceMin || 'Min') + ' – ' + (priceMax || 'Max') : 'Precio'
  const typeLabel = homeType === 'Cualquiera' ? 'Tipo' : homeType
  const hasFilters = beds !== 'any' || baths !== 'any' || priceMin || priceMax || homeType !== 'Cualquiera'
    || estrato.length > 0 || areaMin || areaMax || garages !== 'any' || amenities.length > 0

  const toggleEstrato = (v) => setEstrato(prev => prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v])
  const toggleAmenity = (key) => setAmenities(prev => prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key])

  const clearAll = () => {
    setBeds('any'); setBaths('any')
    setPriceMin(''); setPriceMax('')
    setHomeType('Cualquiera')
    setEstrato([]); setAreaMin(''); setAreaMax(''); setGarages('any'); setAmenities([])
    setVisibleCount(PAGE_SIZE)
  }

  const visibleProps = sorted.slice(0, visibleCount)
  const hasMore = visibleCount < sorted.length

  const openProp  = (prop) => { scrollPosRef.current = window.scrollY; setSelectedProp(prop) }
  const closeProp = (filter = {}) => {
    const hasFilter = filter.type || filter.zone
    if (hasFilter) sessionStorage.setItem('sn_bc_filter', JSON.stringify(filter))
    setSelectedProp(null)
    requestAnimationFrame(() => window.scrollTo({ top: hasFilter ? 0 : scrollPosRef.current, behavior: 'instant' }))
  }

  // Lee el filtro al montar (desde BrowseCategories) y cuando vuelve de PropertyDetail
  useEffect(() => {
    const raw = sessionStorage.getItem('sn_bc_filter')
    if (raw) {
      sessionStorage.removeItem('sn_bc_filter')
      try {
        const f = JSON.parse(raw)
        if (f.type) setHomeType(f.type)
        if (f.zone) setSearch(f.zone)
        setVisibleCount(PAGE_SIZE)
      } catch {}
    }
  }, [selectedProp])
  if (selectedProp) return <PropertyDetail property={selectedProp} onBack={closeProp} onSelectProperty={openProp} userListings={userListings} />

  return (
    <div className="buy-page">

      {/* Toast de favoritos */}
      {favToast && (
        <div className="fav-toast">{favToast}</div>
      )}

      {/* -—--—- Barra de búsqueda + toolbar sticky -—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—--—- */}
      <div className="buy-sticky-wrap">
      <div className="rl-search-block" onClick={() => setOpenFilter(null)}>
        <div className="container">

          {/* Fila 1: input grande + botón guardar */}
          <div className="rl-search-row" onClick={e => e.stopPropagation()}>
            <div className="rl-input-wrap">
              <input
                type="text"
                className="rl-input"
                placeholder='Prueba con "Apartamento con vista al mar en El Rodadero"'
                value={search}
                onChange={e => { setSearch(e.target.value); setVisibleCount(PAGE_SIZE) }}
              />
              {search
                ? <button className="rl-input-clear" onClick={() => { setSearch(''); setVisibleCount(PAGE_SIZE) }} aria-label="Limpiar">✕</button>
                : <svg className="rl-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
              }
            </div>
          </div>

          {/* Fila 2: pills de filtros */}
          <div className="rl-pills-scroll">
            <div className="rl-pills-row">

              {/* Botón "Filtros" */}
              <button
                ref={filtrosRef}
                className={'rl-pill rl-pill-main' + (openFilter === 'all' ? ' active' : '')}
                onClick={e => { e.stopPropagation(); openDropdown('all', filtrosRef) }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/></svg>
                Filtros
                {hasFilters && <span className="rl-pill-dot"/>}
              </button>

              {/* Precio */}
              <button
                ref={priceRef}
                className={'rl-pill' + ((priceMin || priceMax) ? ' active' : '') + (openFilter === 'price' ? ' open' : '')}
                onClick={e => { e.stopPropagation(); openDropdown('price', priceRef) }}
              >
                {priceLabel}
                <svg className="rl-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
              </button>

              {/* Habitaciones */}
              <button
                ref={roomsRef}
                className={'rl-pill' + (beds !== 'any' ? ' active' : '') + (openFilter === 'rooms' ? ' open' : '')}
                onClick={e => { e.stopPropagation(); openDropdown('rooms', roomsRef) }}
              >
                {bedsLabel}
                <svg className="rl-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
              </button>

              {/* Tipo */}
              <button
                ref={typeRef}
                className={'rl-pill' + (homeType !== 'Cualquiera' ? ' active' : '') + (openFilter === 'type' ? ' open' : '')}
                onClick={e => { e.stopPropagation(); openDropdown('type', typeRef) }}
              >
                {typeLabel}
                <svg className="rl-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
              </button>

              {/* Estrato */}
              <button
                ref={estratoRef}
                className={'rl-pill' + (estrato.length > 0 ? ' active' : '') + (openFilter === 'estrato' ? ' open' : '')}
                onClick={e => { e.stopPropagation(); openDropdown('estrato', estratoRef) }}
              >
                {estrato.length > 0 ? 'Estrato ' + estrato.join(', ') : 'Estrato'}
                <svg className="rl-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
              </button>

              {/* Área */}
              <button
                ref={areaRef}
                className={'rl-pill' + ((areaMin || areaMax) ? ' active' : '') + (openFilter === 'area' ? ' open' : '')}
                onClick={e => { e.stopPropagation(); openDropdown('area', areaRef) }}
              >
                {(areaMin || areaMax) ? (areaMin || '0') + ' – ' + (areaMax || '+') + ' m²' : 'Área m²'}
                <svg className="rl-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
              </button>

              {/* Características */}
              <button
                ref={amenRef}
                className={'rl-pill' + (amenities.length > 0 ? ' active' : '') + (openFilter === 'amen' ? ' open' : '')}
                onClick={e => { e.stopPropagation(); openDropdown('amen', amenRef) }}
              >
                {amenities.length > 0 ? amenities.length + ' característica' + (amenities.length > 1 ? 's' : '') : 'Características'}
                <svg className="rl-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
              </button>

              {/* Dropdowns position:fixed — cierran con Aplicar o el mismo pill */}


              {openFilter === 'all' && (
                <div className="buy-dropdown buy-dropdown-all" style={{ position:'fixed', top: dropdownPos.top, left: dropdownPos.left, zIndex: 9999 }} onClick={e => e.stopPropagation()}>
                  <div className="buy-dd-title">Rango de precio</div>
                  <div className="buy-price-row">
                    <div className="buy-price-field">
                      <label>Mínimo</label>
                      <input type="text" placeholder="Sin mínimo" value={priceMin} onChange={e => setPriceMin(e.target.value)} />
                    </div>
                    <span className="buy-price-sep">—</span>
                    <div className="buy-price-field">
                      <label>Máximo</label>
                      <input type="text" placeholder="Sin máximo" value={priceMax} onChange={e => setPriceMax(e.target.value)} />
                    </div>
                  </div>
                  <div className="buy-dd-title" style={{ marginTop: 16 }}>Habitaciones</div>
                  <div className="buy-chips-group">
                    {['any','1','2','3','4','5+'].map(v => (
                      <button key={v} className={'buy-chip-btn' + (beds === v ? ' selected' : '')} onClick={() => setBeds(v)}>{v === 'any' ? 'Cualquiera' : v + '+'}</button>
                    ))}
                  </div>
                  <div className="buy-dd-title" style={{ marginTop: 16 }}>Baños</div>
                  <div className="buy-chips-group">
                    {['any','1','2','3','4+'].map(v => (
                      <button key={v} className={'buy-chip-btn' + (baths === v ? ' selected' : '')} onClick={() => setBaths(v)}>{v === 'any' ? 'Cualquiera' : v + '+'}</button>
                    ))}
                  </div>
                  <div className="buy-dd-title" style={{ marginTop: 16 }}>Tipo de inmueble</div>
                  <div className="buy-type-grid">
                    {HOME_TYPES.map(t => (
                      <button key={t} className={'buy-type-btn' + (homeType === t ? ' selected' : '')} onClick={() => setHomeType(t)}>{t}</button>
                    ))}
                  </div>
                  <div className="buy-dd-title" style={{ marginTop: 16 }}>Estrato</div>
                  <div className="buy-chips-group">
                    {['1','2','3','4','5','6'].map(v => (
                      <button key={v} className={'buy-chip-btn' + (estrato.includes(v) ? ' selected' : '')} onClick={() => toggleEstrato(v)}>{v}</button>
                    ))}
                  </div>
                  <div className="buy-dd-title" style={{ marginTop: 16 }}>Garajes</div>
                  <div className="buy-chips-group">
                    {['any','1','2','3+'].map(v => (
                      <button key={v} className={'buy-chip-btn' + (garages === v ? ' selected' : '')} onClick={() => setGarages(v)}>{v === 'any' ? 'Cualquiera' : v + '+'}</button>
                    ))}
                  </div>
                  <div className="buy-dd-title" style={{ marginTop: 16 }}>Área (m²)</div>
                  <div className="buy-price-row">
                    <div className="buy-price-field">
                      <label>Mínimo</label>
                      <input type="number" placeholder="0 m²" value={areaMin} onChange={e => setAreaMin(e.target.value)} />
                    </div>
                    <span className="buy-price-sep">—</span>
                    <div className="buy-price-field">
                      <label>Máximo</label>
                      <input type="number" placeholder="Sin límite" value={areaMax} onChange={e => setAreaMax(e.target.value)} />
                    </div>
                  </div>
                  <div className="buy-dd-title" style={{ marginTop: 16 }}>Características</div>
                  <div className="buy-amen-grid">
                    {AMENITIES.map(a => (
                      <label key={a.key} className={'buy-amen-item' + (amenities.includes(a.key) ? ' selected' : '')}>
                        <input type="checkbox" checked={amenities.includes(a.key)} onChange={() => toggleAmenity(a.key)} />
                        {a.label}
                      </label>
                    ))}
                  </div>
                  <div className="buy-dd-actions">
                    {hasFilters && <button className="buy-dd-clear" onClick={clearAll}>Limpiar</button>}
                    <button className="buy-dd-apply" style={{ flex: 1 }} onClick={() => setOpenFilter(null)}>Ver {sorted.length} resultados</button>
                  </div>
                </div>
              )}
              {openFilter === 'price' && (
                <div className="buy-dropdown buy-dropdown-price" style={{ position:'fixed', top: dropdownPos.top, left: dropdownPos.left, zIndex: 9999 }} onClick={e => e.stopPropagation()}>
                  <div className="buy-dd-title">Rango de precio</div>
                  <div className="buy-price-row">
                    <div className="buy-price-field">
                      <label>Mínimo</label>
                      <input type="text" placeholder="Sin mínimo" value={priceMin} onChange={e => setPriceMin(e.target.value)} />
                    </div>
                    <span className="buy-price-sep">—</span>
                    <div className="buy-price-field">
                      <label>Máximo</label>
                      <input type="text" placeholder="Sin máximo" value={priceMax} onChange={e => setPriceMax(e.target.value)} />
                    </div>
                  </div>
                  <button className="buy-dd-apply" onClick={() => setOpenFilter(null)}>Aplicar</button>
                </div>
              )}
              {openFilter === 'rooms' && (
                <div className="buy-dropdown" style={{ position:'fixed', top: dropdownPos.top, left: dropdownPos.left, zIndex: 9999 }} onClick={e => e.stopPropagation()}>
                  <div className="buy-dd-title">Habitaciones</div>
                  <div className="buy-chips-group">
                    {['any','1','2','3','4','5+'].map(v => (
                      <button key={v} className={'buy-chip-btn' + (beds === v ? ' selected' : '')} onClick={() => setBeds(v)}>
                        {v === 'any' ? 'Cualquiera' : v + '+'}
                      </button>
                    ))}
                  </div>
                  <div className="buy-dd-title" style={{marginTop:'16px'}}>Baños</div>
                  <div className="buy-chips-group">
                    {['any','1','2','3','4+'].map(v => (
                      <button key={v} className={'buy-chip-btn' + (baths === v ? ' selected' : '')} onClick={() => setBaths(v)}>
                        {v === 'any' ? 'Cualquiera' : v + '+'}
                      </button>
                    ))}
                  </div>
                  <button className="buy-dd-apply" onClick={() => setOpenFilter(null)}>Aplicar</button>
                </div>
              )}
              {openFilter === 'type' && (
                <div className="buy-dropdown" style={{ position:'fixed', top: dropdownPos.top, left: dropdownPos.left, zIndex: 9999 }} onClick={e => e.stopPropagation()}>
                  <div className="buy-dd-title">Tipo de inmueble</div>
                  <div className="buy-type-grid">
                    {HOME_TYPES.map(t => (
                      <button key={t} className={'buy-type-btn' + (homeType === t ? ' selected' : '')}
                        onClick={() => { setHomeType(t); setOpenFilter(null) }}>{t}</button>
                    ))}
                  </div>
                </div>
              )}
              {openFilter === 'estrato' && (
                <div className="buy-dropdown" style={{ position:'fixed', top: dropdownPos.top, left: dropdownPos.left, zIndex: 9999 }} onClick={e => e.stopPropagation()}>
                  <div className="buy-dd-title">Estrato</div>
                  <div className="buy-chips-group">
                    {['1','2','3','4','5','6'].map(v => (
                      <button key={v} className={'buy-chip-btn' + (estrato.includes(v) ? ' selected' : '')} onClick={() => toggleEstrato(v)}>{v}</button>
                    ))}
                  </div>
                  <button className="buy-dd-apply" onClick={() => setOpenFilter(null)}>Aplicar</button>
                </div>
              )}
              {openFilter === 'area' && (
                <div className="buy-dropdown buy-dropdown-price" style={{ position:'fixed', top: dropdownPos.top, left: dropdownPos.left, zIndex: 9999 }} onClick={e => e.stopPropagation()}>
                  <div className="buy-dd-title">Área (m²)</div>
                  <div className="buy-price-row">
                    <div className="buy-price-field">
                      <label>Mínimo</label>
                      <input type="number" placeholder="0 m²" value={areaMin} onChange={e => setAreaMin(e.target.value)} />
                    </div>
                    <span className="buy-price-sep">—</span>
                    <div className="buy-price-field">
                      <label>Máximo</label>
                      <input type="number" placeholder="Sin límite" value={areaMax} onChange={e => setAreaMax(e.target.value)} />
                    </div>
                  </div>
                  <button className="buy-dd-apply" onClick={() => setOpenFilter(null)}>Aplicar</button>
                </div>
              )}
              {openFilter === 'amen' && (
                <div className="buy-dropdown buy-dropdown-amen" style={{ position:'fixed', top: dropdownPos.top, left: Math.min(dropdownPos.left, window.innerWidth - 340), zIndex: 9999 }} onClick={e => e.stopPropagation()}>
                  <div className="buy-dd-title">Características</div>
                  <div className="buy-amen-grid">
                    {AMENITIES.map(a => (
                      <label key={a.key} className={'buy-amen-item' + (amenities.includes(a.key) ? ' selected' : '')}>
                        <input type="checkbox" checked={amenities.includes(a.key)} onChange={() => toggleAmenity(a.key)} />
                        {a.label}
                      </label>
                    ))}
                  </div>
                  <button className="buy-dd-apply" onClick={() => setOpenFilter(null)}>Aplicar</button>
                </div>
              )}

              {/* Limpiar — solo si hay filtros activos */}
              {hasFilters && (
                <button className="rl-pill rl-pill-clear" onClick={e => { e.stopPropagation(); clearAll() }}>
                  ✕ Limpiar
                </button>
              )}

            </div>
          </div>

        </div>
      </div>
      </div>{/* /buy-sticky-wrap */}

      <div className="buy-toolbar">
        <div className="container">
          {/* Fila 1: título + contador */}
          <div className="buy-toolbar-head">
            <div>
              <h1 className="buy-results-title">
                {homeType && homeType !== 'Cualquiera' ? `${homeType}s en Venta` : 'Venta'}{search ? ` en ${search}` : ' en Santa Marta'}
              </h1>
              <p className="buy-results-sub">
                Mostrando <b>1 - {Math.min(visibleCount, sorted.length)}</b> de <b>{sorted.length}</b> resultados
              </p>
            </div>
            <div className="buy-view-toggle">
              <button className={'buy-view-btn' + (view === 'list' ? ' active' : '')} onClick={() => setView('list')} title="Lista">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
              </button>
              <button className={'buy-view-btn' + (view === 'map' ? ' active' : '')} onClick={() => setView('map')} title="Mapa">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>
              </button>
            </div>
          </div>
          {/* Fila 2: ordenar */}
          <div className="buy-toolbar-sort-row">
            <span className="buy-sort-label">Ordenar por:</span>
            <div className="buy-sort-wrap" ref={sortRef}>
              <button className="buy-sort-btn" onClick={() => setSortOpen(v => !v)}>
                <b>{SORT_OPTIONS.find(o => o.value === sort)?.label}</b>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              {sortOpen && (
                <div className="buy-sort-dropdown">
                  {SORT_OPTIONS.map(o => (
                    <button
                      key={o.value}
                      className={'buy-sort-option' + (sort === o.value ? ' active' : '')}
                      onClick={() => { setSort(o.value); setSortOpen(false) }}
                    >{o.label}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>{/* /buy-toolbar */}

      <div className="buy-content">
        <div className="container">
          {sorted.length === 0 ? (
            <div className="buy-empty">No hay propiedades con estos filtros.</div>
          ) : view === 'map' ? (
            <div className="buy-map-layout">
              <div className="buy-map-cards">
                {visibleProps.map(p => (
                  <BuyCard key={p.id} p={p} fav={favorites.includes(String(p.id))} onFav={toggleFav} compact />
                ))}
              </div>
              <div style={{ flex: 1 }}>
                <ListingsMap listings={sorted} />
              </div>
            </div>
          ) : (
            <>
              <div className="buy-grid">
                {visibleProps.map(p => (
                  <BuyCard key={p.id} p={p} fav={favorites.includes(String(p.id))} onFav={toggleFav} />
                ))}
              </div>
              {hasMore && (
                <div className="buy-load-more">
                  <button className="btn btn-outline buy-load-btn" onClick={() => setVisibleCount(v => v + PAGE_SIZE)}>
                    Mostrar más propiedades ({sorted.length - visibleCount} restantes)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

    </div>
  )
}

function ListingsMap({ listings }) {
  const mapRef = useRef(null)
  const mapObj = useRef(null)

  useEffect(() => {
    if (!window.L || !mapRef.current) return
    if (mapObj.current) { mapObj.current.remove(); mapObj.current = null }

    const map = window.L.map(mapRef.current, {
      scrollWheelZoom: false,
      zoomControl: true,
    }).setView([11.2408, -74.2110], 12)

    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map)

    // Add markers for listings with coordinates
    let hasCoords = false
    listings.forEach(p => {
      const lat = parseFloat(p.lat)
      const lng = parseFloat(p.lng)
      if (lat && lng && !isNaN(lat) && !isNaN(lng)) {
        hasCoords = true
        const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
        // Precio compacto y correcto (antes se cortaba con split('.') → "$1")
        const n = parseInt(String(p.priceValue || p.price || '').replace(/\D/g,'')) || 0
        let priceLabel = 'Consultar'
        if (n >= 1e6)      priceLabel = '$' + (n/1e6 >= 100 ? Math.round(n/1e6).toLocaleString('es-CO') : (n/1e6).toFixed(1).replace('.0','').replace('.',',')) + ' M'
        else if (n >= 1e3) priceLabel = '$' + Math.round(n/1e3) + ' mil'
        else if (n > 0)    priceLabel = '$' + n
        const icon = window.L.divIcon({
          className: 'sn-pin',
          html: `<div class="sn-map-pin">${esc(priceLabel)}</div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        })
        const url = propertyUrl(p)
        window.L.marker([lat, lng], { icon })
          .addTo(map)
          .bindPopup(
            `<a href="${esc(url)}" class="sn-pin-popup">` +
              `<strong>${esc(p.title || p.titulo)}</strong>` +
              `<span class="sn-pin-popup-price">${esc(p.price)} ${esc(p.currency)}</span>` +
              `<small>${esc(p.zone)}</small>` +
              `<span class="sn-pin-popup-cta">Ver publicación →</span>` +
            `</a>`
          )
      }
    })

    mapObj.current = map
    return () => { if (mapObj.current) { mapObj.current.remove(); mapObj.current = null } }
  }, [listings])

  return (
    <div style={{ position: 'relative', height: '600px', borderRadius: '12px', overflow: 'hidden', border: '1px solid #e0e0e0' }}>
      <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
    </div>
  )
}

const WA_NUMBER = '573004994252'
const PhoneIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.27h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.82a16 16 0 0 0 6 6l1.27-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
const WaIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>

function CardCarousel({ photos, tag, tagClass, isUserListing, destacado_vip, destacado, negociable }) {
  const [idx, setIdx] = useState(0)
  const imgs = (photos && photos.length > 0) ? photos : []
  const total = imgs.length

  const prev = (e) => { e.preventDefault(); e.stopPropagation(); setIdx(i => (i - 1 + total) % total) }
  const next = (e) => { e.preventDefault(); e.stopPropagation(); setIdx(i => (i + 1) % total) }

  return (
    <div className="cc-wrap">
      {/* Imagen actual */}
      <div className="buy-card-img" style={{ backgroundImage: `url('${imgs[idx] || ''}')` }} />

      {/* Arriba-izquierda: VIP o Destacado */}
      <div className="cc-badges-tl">
        {destacado_vip && <span className="cc-badge-vip">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
          VIP
        </span>}
        {destacado && !destacado_vip && <span className="cc-badge-dest">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
          Destacado
        </span>}
      </div>
      {/* Arriba-derecha: Propietario (junto al corazón) */}
      {isUserListing && <span className="cc-badge-prop">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/></svg>
        Propietario
      </span>}
      {/* Abajo-izquierda: tipo de operación */}
      {tag && <span className="cc-badge-tag">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 10h-2v4h2v-4zm4 0h-2v4h2v-4zm4 0h-2v4h2v-4zM20 3H4v2h16V3zm3 7H1v12h22V10z"/></svg>
        {tag}
      </span>}
      {/* Abajo-derecha: negociable */}
      {negociable && <span className="cc-badge-bottom">Negociable</span>}

      {/* Flechas */}
      {total > 1 && <>
        <button className="cc-arrow cc-arrow-prev" onClick={prev} aria-label="Foto anterior">‹</button>
        <button className="cc-arrow cc-arrow-next" onClick={next} aria-label="Foto siguiente">›</button>
        {/* Dots */}
        <div className="cc-dots">
          {imgs.slice(0, 5).map((_, i) => (
            <span key={i} className={'cc-dot' + (i === idx ? ' active' : '')}
              onClick={e => { e.preventDefault(); e.stopPropagation(); setIdx(i) }} />
          ))}
        </div>
      </>}
    </div>
  )
}

function CardCTA({ url, waMsg }) {
  return (
    <div className="buy-card-cta">
      <a href={url} className="buy-cta-btn buy-cta-contactar">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
        Contactar
      </a>
      <a href="tel:+573004994252" className="buy-cta-btn buy-cta-llamar" onClick={e => e.stopPropagation()}>
        <PhoneIcon /> Llamar
      </a>
      <a href={`https://wa.me/${WA_NUMBER}?text=${waMsg}`} target="_blank" rel="noreferrer"
        className="buy-cta-btn buy-cta-whatsapp" onClick={e => e.stopPropagation()}>
        <WaIcon /> Whatsapp
      </a>
    </div>
  )
}

function BuyCard({ p, fav, onFav, compact }) {
  const waMsg = encodeURIComponent(`Hola, estoy interesado en el inmueble: ${p.title || p.titulo || p.type || 'Inmueble'} — Código ${normalizeCode(p.codigo_interno || p.codigo || p.id)}`)
  const title = p.title || p.titulo || `${p.type || 'Inmueble'} en ${p.zone || 'Santa Marta'}`
  const zone = [p.type || p.propertyType, ...(p.zone || p.ubicacion || '').split(',').map(s => s.trim())].filter(Boolean).join(' / ')
  const photos = p.photos && p.photos.length > 0 ? p.photos : (p.image ? [p.image] : [])

  return (
    <div className={'buy-card' + (compact ? ' compact' : '') + (p.isUserListing ? ' user-listing' : '')}>
      {/* Imagen con carousel */}
      <div className="buy-card-img-wrap">
        <CardCarousel photos={photos} tag={p.tag} tagClass={p.tagClass}
          isUserListing={p.isUserListing} destacado_vip={p.destacado_vip}
          destacado={p.destacado} negociable={p.negociable} />
        <button className={'buy-heart' + (fav ? ' liked' : '')}
          aria-label={fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          onClick={e => { e.preventDefault(); e.stopPropagation(); onFav(p, e) }}
        >{fav ? '♥' : '♡'}</button>
      </div>

      {/* Contenido */}
      <div className="buy-card-content">
        <a href={propertyUrl(p)} className="buy-card-info">
          <div className="buy-card-price">{p.price} <small>{p.currency}</small></div>
          <div className="buy-card-zone-line">{zone}</div>
          <div className="buy-card-specs">
            {(p.specs || []).map((s, i) => (
              <span key={i}>{specIcon(s)}<b>{s.value}</b> {s.label}</span>
            ))}
          </div>
          <div className="buy-card-title">{title}</div>
          {(p.descripcion || p.description) && (
            <p className="buy-card-desc">{(p.descripcion || p.description).slice(0, 120)}…</p>
          )}
        </a>
        <CardCTA url={propertyUrl(p)} waMsg={waMsg} />
      </div>
    </div>
  )
}


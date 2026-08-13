import { useState, useMemo, useEffect } from 'react'
import { blogArticles } from '../data/blog.js'
import { getBlogPostsFirestore } from '../services/blogService.js'
import { renderContent } from '../utils/renderMarkdown.jsx'

const CATEGORIAS = ['Todas', 'Inversión', 'Airbnb', 'Mercado', 'Compra-Venta', 'Arrendamiento', 'Legal', 'Guías', 'Turismo', 'Historia', 'Estilo de vida', 'Anuncio']

const safeImgUrl = (src) =>
  src && /^(https?:\/\/|\/|data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,)/.test(src) ? src : ''

function setBlogMeta(article) {
  if (!article) return
  const title = `${article.titulo} | Blog Grupo Sobrenatural`
  const desc  = article.resumen || ''
  const img   = article.imagen  || ''
  const url   = `${window.location.origin}/blog/${article.slug}`
  document.title = title
  document.querySelector('meta[name="description"]')?.setAttribute('content', desc)
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', desc)
  document.querySelector('meta[property="og:image"]')?.setAttribute('content', img)
  document.querySelector('meta[property="og:url"]')?.setAttribute('content', url)
  document.querySelector('meta[property="og:type"]')?.setAttribute('content', 'article')
  let canon = document.querySelector('link[rel="canonical"]')
  if (!canon) { canon = document.createElement('link'); canon.rel = 'canonical'; document.head.appendChild(canon) }
  canon.href = url
}

function resetBlogMeta() {
  document.title = 'Blog Inmobiliario Santa Marta | Grupo Sobrenatural'
  document.querySelector('meta[name="description"]')?.setAttribute('content', 'Guías, tendencias y consejos inmobiliarios para Santa Marta y el Caribe colombiano.')
  let canon = document.querySelector('link[rel="canonical"]')
  if (!canon) { canon = document.createElement('link'); canon.rel = 'canonical'; document.head.appendChild(canon) }
  canon.href = `${window.location.origin}/blog`
}

export default function BlogPage({ setPage, initialSlug }) {
  const [cat, setCat]           = useState('Todas')
  const [search, setSearch]     = useState('')
  const [selected, setSelected] = useState(null)
  const [adminPosts, setAdminPosts] = useState([])

  // Cargar posts del admin desde Firestore
  useEffect(() => {
    getBlogPostsFirestore().then(setAdminPosts).catch(() => setAdminPosts([]))
  }, [])

  // Abrir artículo desde URL /blog/slug (deep link) o sessionStorage (InfoTiles/PopularLinks)
  useEffect(() => {
    // 1. Prioridad: slug que viene en la URL (prop de App.jsx)
    if (initialSlug) {
      const found = blogArticles.find(a => a.slug === initialSlug)
      if (found) { openArticle(found, false); return }
    }
    // 2. ID desde sessionStorage (InfoTiles / PopularLinks)
    const targetId = sessionStorage.getItem('sn_blog_article_id')
    if (targetId) {
      sessionStorage.removeItem('sn_blog_article_id')
      const found = blogArticles.find(a => String(a.id) === targetId)
      if (found) openArticle(found, true)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Abrir artículo: actualiza estado, URL e meta tags
  const openArticle = (article, pushHistory = true) => {
    setSelected(article)
    setBlogMeta(article)
    if (pushHistory && article?.slug) {
      try { history.pushState({ blogSlug: article.slug }, article.titulo || '', `/blog/${article.slug}`) } catch {}
    }
  }

  // Cerrar artículo: volver a /blog
  const closeArticle = () => {
    setSelected(null)
    resetBlogMeta()
    try { history.pushState({}, 'Blog', '/blog') } catch {}
  }

  // Merge y ordenar: admin posts primero (más recientes primero), luego estáticos
  const allArticles = useMemo(() => {
    // Admin posts con formato normalizado
    const adminNorm = adminPosts.map(p => ({
      ...p,
      titulo:     p.titulo || p.title || '',
      resumen:    p.resumen || p.summary || '',
      imagen:     p.imagen || p.image || '',
      categoria:  p.categoria || 'General',
      fecha:      p.createdAt || p.fecha || new Date().toISOString(),
      lectura:    p.lectura || '3 min',
      autor:      p.autor || 'Grupo Sobrenatural',
      palabrasClave: p.palabrasClave || [],
      _adminPost: true,
      // Destacados fijados arriba
      _pinned:    !!p.pinned,
    }))
    // Unir con estáticos, evitando duplicados por id
    const staticNorm = blogArticles.filter(a => !adminPosts.find(p => p.id === a.id))
    const all = [...adminNorm, ...staticNorm]
    // Pinned primero, luego por fecha
    return all.sort((a, b) => {
      if (a._pinned && !b._pinned) return -1
      if (!a._pinned && b._pinned) return 1
      return new Date(b.fecha) - new Date(a.fecha)
    })
  }, [adminPosts])

  const filtered = useMemo(() => {
    let list = allArticles
    if (cat !== 'Todas') list = list.filter(a => a.categoria === cat)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(a =>
        (a.titulo || '').toLowerCase().includes(q) ||
        (a.resumen || '').toLowerCase().includes(q) ||
        (a.palabrasClave || []).some(k => k.toLowerCase().includes(q))
      )
    }
    return list
  }, [allArticles, cat, search])

  // ── Vista artículo individual ─────────────────────────────────────────────
  if (selected) {
    return (
      <div className="blog-article-page">
        <div className="blog-article-hero" style={{ backgroundImage: `url('${safeImgUrl(selected.imagen)}')` }}>
          <div className="blog-article-hero-overlay">
            <div className="container">
              <button className="blog-back-btn" onClick={closeArticle}>← Volver al blog</button>
              <div className="blog-article-cat">{selected.categoria}</div>
              <h1 className="blog-article-title">{selected.titulo}</h1>
              <div className="blog-article-meta">
                <span>✍️ {selected.autor}</span>
                <span>·</span>
                <span>📅 {new Date(selected.fecha).toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                <span>·</span>
                <span>⏱️ {selected.lectura} de lectura</span>
                {selected._pinned && <span className="blog-pinned-badge">📌 Destacado</span>}
              </div>
            </div>
          </div>
        </div>
        <div className="container blog-article-content">
          <div className="blog-article-body">
            {renderContent(selected.contenido)}
            <div className="blog-article-cta">
              <h3>¿Interesado en invertir en Santa Marta?</h3>
              <p>Nuestro equipo de asesores está listo para ayudarte a encontrar la propiedad ideal.</p>
              <a
                href="https://wa.me/573004994252?text=Hola%2C%20me%20gustar%C3%ADa%20asesor%C3%ADa%20inmobiliaria"
                target="_blank"
                rel="noopener"
                className="btn btn-primary"
              >
                Contáctanos ahora
              </a>
            </div>
            {/* Tags SEO */}
            {(selected.palabrasClave || []).length > 0 && (
              <div className="blog-keywords-footer">
                {selected.palabrasClave.map((k, i) => (
                  <span key={i} className="blog-keyword-tag">{k}</span>
                ))}
              </div>
            )}
          </div>
          <aside className="blog-article-sidebar">
            <div className="blog-sidebar-card">
              <h4>Artículos relacionados</h4>
              {allArticles.filter(a => a.id !== selected.id && a.categoria === selected.categoria).slice(0, 4).map(a => (
                <div key={a.id} className="blog-related-item" role="button" tabIndex={0} onClick={() => openArticle(a)} onKeyDown={(e) => e.key === 'Enter' && openArticle(a)}>
                  {a.imagen
                    ? <img src={safeImgUrl(a.imagen)} alt={a.titulo} onError={e => { e.currentTarget.style.display = 'none' }} loading="lazy" />
                    : <div className="blog-related-placeholder">📰</div>
                  }
                  <span>{a.titulo}</span>
                </div>
              ))}
            </div>
            {(selected.palabrasClave || []).length > 0 && (
              <div className="blog-sidebar-card" style={{ marginTop: 16 }}>
                <h4>Temas</h4>
                <div className="blog-keywords">
                  {selected.palabrasClave.map((k, i) => (
                    <span key={i} className="blog-keyword-tag" role="button" tabIndex={0} onClick={() => { closeArticle(); setSearch(k) }} onKeyDown={(e) => e.key === 'Enter' && (closeArticle(), setSearch(k))}>
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    )
  }

  // ── Vista lista ───────────────────────────────────────────────────────────
  return (
    <div className="blog-page">
      <div className="blog-hero">
        <div className="container">
          <h1>Blog Inmobiliario</h1>
          <p>Inversión, mercado y oportunidades en Santa Marta y el Caribe colombiano</p>
        </div>
      </div>
      <div className="container blog-body">
        <div className="blog-toolbar">
          <div className="blog-search-wrap">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              className="blog-search-input"
              placeholder="Buscar artículos..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="blog-cats">
            {CATEGORIAS.map(c => (
              <button key={c} className={'blog-cat-btn' + (cat === c ? ' active' : '')} onClick={() => setCat(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <p className="blog-count">{filtered.length} artículo{filtered.length !== 1 ? 's' : ''}</p>

        {filtered.length > 0 && (
          <div className="blog-featured-card" role="button" tabIndex={0} onClick={() => openArticle(filtered[0])} onKeyDown={(e) => e.key === 'Enter' && openArticle(filtered[0])}>
            <div
            className="blog-featured-img"
            style={{ backgroundImage: filtered[0].imagen ? `url('${safeImgUrl(filtered[0].imagen)}')` : 'none', background: filtered[0].imagen ? undefined : 'linear-gradient(135deg,#1a1a2e,#D92228)' }}
          />
            <div className="blog-featured-body">
              <div className="blog-featured-top">
                <span className="blog-cat-badge">{filtered[0].categoria}</span>
                {filtered[0]._pinned && <span className="blog-pinned-badge">📌 Destacado</span>}
              </div>
              <h2>{filtered[0].titulo}</h2>
              <p>{filtered[0].resumen}</p>
              <div className="blog-meta">
                <span>✍️ {filtered[0].autor}</span>
                <span>·</span>
                <span>⏱️ {filtered[0].lectura}</span>
              </div>
              <button className="btn btn-primary blog-read-btn" onClick={(e) => { e.stopPropagation(); openArticle(filtered[0]) }}>Leer artículo →</button>
            </div>
          </div>
        )}

        <div className="blog-grid">
          {filtered.slice(1).map(a => (
            <div key={a.id} className="blog-card" role="button" tabIndex={0} onClick={() => openArticle(a)} onKeyDown={(e) => e.key === 'Enter' && openArticle(a)}>
              <div className="blog-card-img" style={{ backgroundImage: `url('${safeImgUrl(a.imagen)}')` }}>
                <span className="blog-cat-badge">{a.categoria}</span>
                {a._pinned && <span className="blog-pinned-badge sm">📌</span>}
              </div>
              <div className="blog-card-body">
                <h3>{a.titulo}</h3>
                <p>{a.resumen}</p>
                <div className="blog-meta">
                  <span>📅 {new Date(a.fecha).toLocaleDateString('es-CO')}</span>
                  <span>·</span>
                  <span>⏱️ {a.lectura}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="blog-empty">
            <p>No se encontraron artículos con ese filtro.</p>
            <button className="btn btn-outline" onClick={() => { setCat('Todas'); setSearch('') }}>
              Ver todos los artículos
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

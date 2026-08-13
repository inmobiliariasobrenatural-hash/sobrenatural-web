import { lazy, Suspense, useEffect, useState, useCallback, useMemo } from 'react'
import TopBar    from './components/TopBar.jsx'
import Header    from './components/Header.jsx'
import Footer    from './components/Footer.jsx'
import WhatsAppBtn from './components/WhatsAppBtn.jsx'

import { listenAuth, loginWithEmail, registerWithEmail, logoutFirebase, resetPassword, loginWithGoogle } from './services/authService.js'
import { subscribeListings, getNextListingCode, addListingFirestore, updateListingFirestore, deleteListingFirestore } from './services/listingsService.js'
import { wasiListings as WASI_CACHE } from './data/wasiListings.js'
import { subscribeUsers, updateUserRoleFirestore, deleteUserFirestore } from './services/usersService.js'
import { uploadListingPhotos, uploadListingDocuments } from './services/cloudinaryService.js'

// ── Lazy: páginas ─────────────────────────────────────────────────────────────
const BuyPage           = lazy(() => import('./components/BuyPage.jsx'))
const RentPage          = lazy(() => import('./components/RentPage.jsx'))
const SellPage          = lazy(() => import('./components/SellPage.jsx'))
const AdminPage         = lazy(() => import('./components/AdminPage.jsx'))
const AvaluoPage        = lazy(() => import('./components/AvaluoPage.jsx'))
const BlogPage          = lazy(() => import('./components/BlogPage.jsx'))
const VenderConNosotros = lazy(() => import('./components/VenderConNosotros.jsx'))
const ProyectosPage     = lazy(() => import('./components/ProyectosPage.jsx'))
const InmueblePage      = lazy(() => import('./components/InmueblePage.jsx'))
const ProfilePage       = lazy(() => import('./components/ProfilePage.jsx'))
const NotFoundPage      = lazy(() => import('./components/NotFoundPage.jsx'))

// ── Lazy: secciones del home (importan datos pesados) ─────────────────────────
const Hero              = lazy(() => import('./components/Hero.jsx'))
const BrowseCategories  = lazy(() => import('./components/BrowseCategories.jsx'))
const PortalShowcase    = lazy(() => import('./components/PortalShowcase.jsx'))
const DestacadosVIP     = lazy(() => import('./components/DestacadosVIP.jsx'))
const FeaturedListings  = lazy(() => import('./components/FeaturedListings.jsx'))
const SellBanner        = lazy(() => import('./components/SellBanner.jsx'))
const Nosotros          = lazy(() => import('./components/Nosotros.jsx'))
const TrustBackers      = lazy(() => import('./components/TrustBackers.jsx'))
const GoogleReviews     = lazy(() => import('./components/GoogleReviews.jsx'))
const InfoTiles         = lazy(() => import('./components/InfoTiles.jsx'))
const PopularLinks      = lazy(() => import('./components/PopularLinks.jsx'))
const AppSection        = lazy(() => import('./components/AppSection.jsx'))

// ── Constants ────────────────────────────────────────────────────────────────
const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'inmobiliariasobrenatural@gmail.com'
const HIDDEN_KEY  = 'sn_hidden'

function ls(key, fallback = null) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
function lsSet(key, val) { localStorage.setItem(key, JSON.stringify(val)) }

// ── SEO ──────────────────────────────────────────────────────────────────────
const SEO_BY_PAGE = {
  home: {
    title:       'Grupo Sobrenatural | Inmobiliaria en Santa Marta — Comprar, Vender y Arrendar',
    description: 'Inmobiliaria líder en Santa Marta, Colombia. +6 años de experiencia. Propiedades verificadas para venta y arriendo. Asesoría experta en el Caribe colombiano.',
  },
  buy: {
    title:       'Comprar Propiedad en Santa Marta | Grupo Sobrenatural Inmobiliaria',
    description: 'Casas, apartamentos, lotes y fincas en venta en Santa Marta. Acompañamiento experto desde la búsqueda hasta el cierre del negocio.',
  },
  rent: {
    title:       'Arriendos en Santa Marta | Grupo Sobrenatural Inmobiliaria',
    description: 'Encuentra inmuebles en arriendo en Santa Marta. Apartamentos, casas y locales con filtros por zona, tipo y presupuesto.',
  },
  sell: {
    title:       'Vender o Publicar Inmueble en Santa Marta | Grupo Sobrenatural',
    description: 'Publica tu propiedad gratis y recibe asesoría comercial para vender más rápido. Publicamos en +20 portales inmobiliarios.',
  },
  avaluo: {
    title:       'Avalúos Inmobiliarios en Santa Marta | Grupo Sobrenatural',
    description: 'Solicita un avalúo profesional de tu propiedad en Santa Marta. Conoce el valor real de tu inmueble.',
  },
  blog: {
    title:       'Blog Inmobiliario Santa Marta | Grupo Sobrenatural',
    description: 'Guías, tendencias y consejos inmobiliarios para Santa Marta y el Caribe colombiano. Inversión, arriendo y compraventa.',
  },
  vender: {
    title:       'Vende con Nosotros | Grupo Sobrenatural Inmobiliaria',
    description: 'Descubre los beneficios de publicar tu inmueble con Grupo Sobrenatural. Máxima exposición, asesoría experta y resultados.',
  },
  proyectos: {
    title:       'Proyectos de Obra Nueva en Santa Marta | Grupo Sobrenatural',
    description: 'Descubre los mejores proyectos residenciales de obra nueva en Santa Marta. Invierte desde planos con asesoría experta.',
  },
}

// ── Helpers de detección de ruta ────────────────────────────────────────────
const isInmuebleUrl = () =>
  /^\/inmueble\//.test(window.location.pathname) ||
  /^#\/inmueble\//.test(window.location.hash)

const getBlogSlugFromPath = () => {
  const m = window.location.pathname.match(/^\/blog\/(.+)\/?$/)
  return m ? m[1] : null
}

// Rutas conocidas — todo lo demás es 404
const KNOWN_PATHS = ['/', '/inicio', '/buy', '/rent', '/sell', '/vender', '/proyectos', '/admin', '/avaluo', '/blog', '/profile', '/comprar', '/arrendar', '/para-vender', '/nosotros', '/proyectos-nuevos']
const PATH_TO_PAGE = { '/inicio': 'home', '/comprar': 'buy', '/arrendar': 'rent', '/para-vender': 'sell', '/nosotros': 'nosotros', '/proyectos-nuevos': 'proyectos', '/vender': 'vender', '/proyectos': 'proyectos', '/avaluo': 'avaluo', '/blog': 'blog' }
const getInitialPage = () => {
  const p = window.location.pathname.replace(/\/$/, '') || '/'
  return PATH_TO_PAGE[p] || 'home'
}
const isUnknownPath = () => {
  const p = window.location.pathname.replace(/\/$/, '') || '/'
  if (p === '/') return false
  if (/^\/inmueble\//.test(p)) return false
  if (/^\/blog(\/|$)/.test(p)) return false
  return !KNOWN_PATHS.includes(p)
}

// ════════════════════════════════════════════════════════════════════════════
export default function App() {
  // ── Routing: pathname /inmueble/* y /blog/[slug] y 404 ────────────────────
  const [isInmueblePage, setIsInmueblePage] = useState(isInmuebleUrl)
  const [blogDeepSlug,   setBlogDeepSlug]   = useState(getBlogSlugFromPath)
  const [is404,          setIs404]          = useState(isUnknownPath)

  useEffect(() => {
    // Escuchar cambios de hash (compat legado)
    const onHash = () => setIsInmueblePage(isInmuebleUrl())
    window.addEventListener('hashchange', onHash)
    // Escuchar popstate (navegación con historial del browser)
    const onPop = () => {
      setIsInmueblePage(isInmuebleUrl())
      setBlogDeepSlug(getBlogSlugFromPath())
      setIs404(isUnknownPath())
      setPage(getInitialPage())
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('popstate', onPop)
    }
  }, [])

  // ── Auth ──────────────────────────────────────────────────────────────────
  const [user, setUser]           = useState(null)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    return listenAuth((profile) => {
      setUser(profile)
      setAuthReady(true)
    })
  }, [])

  // isAdmin is only reliable once auth has resolved
  const isAdmin = authReady && (user?.email === ADMIN_EMAIL || user?.rol === 'admin')

  const handleLogin = useCallback(async ({ email, password }) => {
    return loginWithEmail(email, password)
  }, [])

  const handleRegister = useCallback(async ({ name, email, password, phone }) => {
    return registerWithEmail({ name, email, password, phone })
  }, [])

  const handleLogout = useCallback(async () => {
    await logoutFirebase()
    setUser(null)
  }, [])

  const handleGoogleLogin = useCallback(async () => {
    return loginWithGoogle()
  }, [])

  // ── Listings ───────────────────────────────────────────────────────────────
  // Kick off a one-time fetch immediately (so listings show as fast as possible).
  // Once auth resolves and if the user is admin, upgrade to a real-time
  // subscription so the admin panel sees live changes.
  const [userListings, setUserListings] = useState([])

  // Suscripción en tiempo real para todos los visitantes.
  // Cuando el admin aprueba un inmueble, la lista se actualiza automáticamente
  // en todos los navegadores conectados sin necesidad de refrescar.
  useEffect(() => {
    return subscribeListings(setUserListings)
  }, [])

  // Combina los inmuebles de Firestore con el caché local de Wasi.
  // Los IDs de Wasi ya en Firestore se descartan para evitar duplicados.
  const allListings = useMemo(() => {
    const firestoreWasiIds = new Set(
      userListings.filter(l => l._source === 'wasi').map(l => String(l.codigo || l.id))
    )
    const deduped = WASI_CACHE.filter(l => !firestoreWasiIds.has(String(l.codigo)))
    return [...userListings, ...deduped]
  }, [userListings])

  const handleAddListing = useCallback(async (listing) => {
    const folderId   = Date.now().toString()

    // Upload photos and documents to Storage in parallel.
    // Documents degrade gracefully if Storage is unavailable (free plan restriction).
    const [photoUrls, docRefs] = await Promise.all([
      uploadListingPhotos(listing.photos || [], folderId),
      uploadListingDocuments(listing.documentos_adjuntos || [], folderId).catch(() => []),
    ])

    const codigo = await getNextListingCode()

    // Si viene con código de plataforma externa (Wasi, etc.) lo conservamos como codigo_importacion
    const codigoImportacion = listing.wasiCode || listing.codigo_importacion || null

    const { wasiCode, ...listingRest } = listing   // wasiCode no se guarda suelto

    const newListing = {
      ...listingRest,
      photos:               photoUrls,
      image:                photoUrls[0] || listing.image || '',
      // Replace base64 blobs with lightweight Storage references
      documentos_adjuntos:  docRefs,
      codigo_interno:       codigo,
      ...(codigoImportacion ? { codigo_importacion: String(codigoImportacion) } : {}),
      // Wasi/aliado listings are from a trusted source → auto-approve
      estado: (listingRest._source === 'wasi' || listingRest.isAliado) ? 'aprobado' : 'pendiente',
      destacado:            false,
      destacado_vip:        false,
      userId:               user?.id   || '',
      userName:             user?.name || user?.email?.split('@')[0] || '',
    }

    const id = await addListingFirestore(newListing)

    // Optimistic update: show the new listing immediately in "Mis publicaciones"
    // without waiting for the next Firestore fetch or subscription event.
    // Admin gets live updates from subscribeListings, so only needed for regular users.
    if (!isAdmin) {
      setUserListings(prev => [{ ...newListing, id, createdAt: new Date().toISOString() }, ...prev])
    }

    return { ...newListing, id }
  }, [user, isAdmin])

  const handleUpdateListing = useCallback(async (id, changes) => {
    // Upload any new base64 photos
    if (changes.photos?.length) {
      const photoUrls = await uploadListingPhotos(changes.photos, id + '_edit_' + Date.now())
      changes = { ...changes, photos: photoUrls, image: photoUrls[0] || changes.image }
    }
    await updateListingFirestore(id, changes)
  }, [])

  const handleDeleteListing = useCallback(async (id) => {
    await deleteListingFirestore(id)
  }, [])

  const handleApproveListing = useCallback((id) =>
    updateListingFirestore(id, { estado: 'aprobado' }), [])

  const handleRejectListing = useCallback((id) =>
    updateListingFirestore(id, { estado: 'rechazado' }), [])

  const handleSetDestacado = useCallback((id, field, value) =>
    updateListingFirestore(id, { [field]: value }), [])

  // ── Users (Firestore — admin only) ─────────────────────────────────────────
  const [allUsers, setAllUsers] = useState([])

  useEffect(() => {
    if (!isAdmin) return
    return subscribeUsers(setAllUsers)
  }, [isAdmin])

  const handleUpdateUserRole = useCallback(async (userId, rol) => {
    await updateUserRoleFirestore(userId, rol)
  }, [])

  const handleDeleteUser = useCallback(async (userId) => {
    await deleteUserFirestore(userId)
  }, [])

  // ── Hidden IDs (localStorage — admin preference, device-specific) ──────────
  const [hiddenIds, setHiddenIds] = useState(() => ls(HIDDEN_KEY, []))

  const handleToggleHide = useCallback((id) => {
    setHiddenIds(prev => {
      const updated = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
      lsSet(HIDDEN_KEY, updated)
      return updated
    })
  }, [])

  // ── Page navigation ────────────────────────────────────────────────────────
  const [page, setPage] = useState(getInitialPage)
  const seo = SEO_BY_PAGE[page] || SEO_BY_PAGE.home

  const PAGE_TO_PATH = { buy: '/comprar', rent: '/arrendar', sell: '/para-vender', home: '/inicio', vender: '/vender', proyectos: '/proyectos', admin: '/inicio', avaluo: '/avaluo', blog: '/blog', profile: '/inicio' }
  const nav = useCallback((target) => {
    document.body.style.overflow = ''
    setPage(target)
    try { history.pushState({}, '', PAGE_TO_PATH[target] || '/inicio') } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  // ── SEO dinámico ──────────────────────────────────────────────────────────
  useEffect(() => {
    document.title = seo.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', seo.description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', seo.title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', seo.description)
  }, [seo])

  // ── Shared auth props ──────────────────────────────────────────────────────
  const handleResetPassword = useCallback((email) => resetPassword(email), [])

  const authProps = {
    user,
    onLogin:         handleLogin,
    onGoogleLogin:   handleGoogleLogin,
    onRegister:      handleRegister,
    onLogout:        handleLogout,
    onResetPassword: handleResetPassword,
    onAddListing:    handleAddListing,
    onDeleteListing: handleDeleteListing,
    userListings:    allListings,
  }

  const skeleton = (
    <div className="page-skeleton" aria-busy="true" aria-label="Cargando página">
      <div className="page-skeleton-bar" />
      <div className="page-skeleton-bar short" />
      <div className="page-skeleton-cards">
        {[0, 1, 2].map(i => <div key={i} className="page-skeleton-card" />)}
      </div>
    </div>
  )

  // ── Property deep-link: /inmueble/slug/codigo ─────────────────────────────
  if (isInmueblePage) {
    const navFromInmueble = (target) => {
      document.body.style.overflow = ''
      // Limpiar hash legado si existe
      if (window.location.hash) window.location.hash = ''
      // Volver al inicio limpio (la ficha de inmueble usa URL canónica)
      try { history.pushState({}, '', '/inicio') } catch {}
      // Salir de la vista de inmueble para que la app renderice la sección elegida
      setIsInmueblePage(false)
      setBlogDeepSlug(null)
      setIs404(false)
      nav(target)
    }
    return (
      <>
        <TopBar />
        <Header page="" setPage={navFromInmueble} isAdmin={isAdmin} user={user} />
        <Suspense fallback={skeleton}>
          <InmueblePage userListings={allListings} user={user} onNeedLogin={() => navFromInmueble('sell')} />
        </Suspense>
        <Footer setPage={navFromInmueble} />
        <WhatsAppBtn />
      </>
    )
  }

  // ── 404: ruta desconocida ──────────────────────────────────────────────────
  if (is404) {
    return (
      <>
        <TopBar />
        <Header page="" setPage={pg => { setIs404(false); nav(pg) }} isAdmin={isAdmin} user={user} />
        <Suspense fallback={skeleton}>
          <NotFoundPage setPage={pg => { setIs404(false); nav(pg) }} />
        </Suspense>
        <Footer setPage={pg => { setIs404(false); nav(pg) }} />
        <WhatsAppBtn />
      </>
    )
  }

  // ── Blog deep-link: /blog/slug ─────────────────────────────────────────────
  if (blogDeepSlug) {
    const navFromBlog = (target) => {
      document.body.style.overflow = ''
      try { history.pushState({}, '', '/inicio') } catch {}
      setBlogDeepSlug(null)
      nav(target)
    }
    return (
      <>
        <TopBar />
        <Header page="blog" setPage={navFromBlog} isAdmin={isAdmin} user={user} />
        <Suspense fallback={skeleton}>
          <BlogPage setPage={navFromBlog} initialSlug={blogDeepSlug} />
        </Suspense>
        <Footer setPage={navFromBlog} />
        <WhatsAppBtn />
      </>
    )
  }

  // ── Main app ───────────────────────────────────────────────────────────────
  return (
    <>
      <TopBar />
      <Header page={page} setPage={nav} isAdmin={isAdmin} user={user} />

      <Suspense fallback={skeleton}>
        {page === 'buy' ? (
          <>
            <BuyPage userListings={allListings} hiddenIds={hiddenIds} user={user} onNeedLogin={() => nav('sell')} />
            <Footer setPage={nav} />
            <WhatsAppBtn />
          </>
        ) : page === 'rent' ? (
          <>
            <RentPage userListings={allListings} hiddenIds={hiddenIds} user={user} onNeedLogin={() => nav('sell')} />
            <Footer setPage={nav} />
            <WhatsAppBtn />
          </>
        ) : page === 'sell' ? (
          <>
            <SellPage setPage={nav} {...authProps} />
            <Footer setPage={nav} />
            <WhatsAppBtn />
          </>
        ) : page === 'vender' ? (
          <>
            <VenderConNosotros setPage={nav} />
            <Footer setPage={nav} />
            <WhatsAppBtn />
          </>
        ) : page === 'proyectos' ? (
          <>
            <ProyectosPage setPage={nav} />
            <Footer setPage={nav} />
            <WhatsAppBtn />
          </>
        ) : page === 'admin' && isAdmin ? (
          <AdminPage
            user={user}
            allUsers={allUsers}
            onLogout={() => { handleLogout(); nav('home') }}
            userListings={userListings}
            onUpdateListing={handleUpdateListing}
            onDeleteListing={handleDeleteListing}
            onApproveListing={handleApproveListing}
            onRejectListing={handleRejectListing}
            onSetDestacado={handleSetDestacado}
            hiddenIds={hiddenIds}
            onToggleHide={handleToggleHide}
            onUpdateUserRole={handleUpdateUserRole}
            onDeleteUser={handleDeleteUser}
          />
        ) : page === 'avaluo' ? (
          <>
            <AvaluoPage setPage={nav} />
            <Footer setPage={nav} />
            <WhatsAppBtn />
          </>
        ) : page === 'blog' ? (
          <>
            <BlogPage setPage={nav} />
            <Footer setPage={nav} />
            <WhatsAppBtn />
          </>
        ) : page === 'profile' && user ? (
          <>
            <ProfilePage
              user={user}
              onLogout={() => { handleLogout(); nav('home') }}
              onResetPassword={handleResetPassword}
              userListings={userListings}
              setPage={nav}
              onUserUpdate={(updated) => setUser(u => ({ ...u, ...updated }))}
            />
            <Footer setPage={nav} />
            <WhatsAppBtn />
          </>
        ) : (
          <>
            <Hero setPage={nav} userListings={allListings} />
            <BrowseCategories setPage={nav} userListings={allListings} />
            <PortalShowcase />
            <DestacadosVIP userListings={allListings} setPage={nav} user={user} onNeedLogin={() => nav('sell')} />
            <FeaturedListings userListings={allListings} setPage={nav} user={user} onNeedLogin={() => nav('sell')} />
            <SellBanner setPage={nav} />
            <Nosotros setPage={nav} />
            <TrustBackers />
            <GoogleReviews />
            <InfoTiles setPage={nav} />
            <PopularLinks setPage={nav} />
            <AppSection />
            <Footer setPage={nav} />
            <WhatsAppBtn />
          </>
        )}
      </Suspense>
    </>
  )
}

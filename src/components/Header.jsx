import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Logo from './Logo.jsx'

export default function Header({ page, setPage, isAdmin, user }) {
  const [open, setOpen]       = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const nav = (target) => {
    setPage(target)
    setOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goHomeSection = (sectionId) => {
    setPage('home')
    setOpen(false)
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 130)
  }

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <>
    <header className={'header' + (scrolled ? ' scrolled' : '')}>
      <div className="header-inner container">
        {/* Logo */}
        <button type="button" className="header-logo-btn" onClick={() => nav('home')} aria-label="Inicio">
          <Logo />
        </button>

        {/* Desktop Nav */}
        <nav className="nav-desktop" aria-label="Principal">
          <button
            type="button"
            className={'nav-link' + (page === 'buy' ? ' active' : '')}
            onClick={() => nav('buy')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
            Comprar
          </button>

          <button
            type="button"
            className={'nav-link' + (page === 'rent' ? ' active' : '')}
            onClick={() => nav('rent')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
              <circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
            </svg>
            Arrendar
          </button>

          <button
            type="button"
            className={'nav-link' + (page === 'vender' ? ' active' : '')}
            onClick={() => nav('vender')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="16"/>
              <line x1="8" y1="12" x2="16" y2="12"/>
            </svg>
            Para vender
          </button>

          <button
            type="button"
            className={'nav-link' + (page === 'proyectos' ? ' active' : '')}
            onClick={() => nav('proyectos')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="7" width="20" height="14" rx="2"/>
              <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>
              <line x1="12" y1="12" x2="12" y2="16"/><line x1="10" y1="14" x2="14" y2="14"/>
            </svg>
            Proyectos
          </button>

          <button
            type="button"
            className={'nav-link' + (page === 'avaluo' ? ' active' : '')}
            onClick={() => nav('avaluo')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
              <line x1="6" y1="20" x2="6" y2="14"/>
            </svg>
            Avalúos
          </button>

          <button
            type="button"
            className={'nav-link' + (page === 'blog' ? ' active' : '')}
            onClick={() => nav('blog')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
            </svg>
            Blog
          </button>

          <button
            type="button"
            className="nav-link"
            onClick={() => goHomeSection('nosotros')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            Nosotros
          </button>
        </nav>

        {/* Header Actions */}
        <div className="header-actions">
          {user ? (
            <button
              className="btn btn-ghost header-login-btn header-profile-btn"
              onClick={() => nav('profile')}
              title="Mi perfil"
            >
              <span className="header-avatar">
                {(user.name || user.email || 'U').charAt(0).toUpperCase()}
              </span>
              {(user.name || user.email?.split('@')[0] || 'Mi cuenta').split(' ')[0]}
            </button>
          ) : (
            <button
              className="btn btn-ghost header-login-btn"
              onClick={() => nav('sell')}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              Ingresar
            </button>
          )}
          <button
            className="btn btn-primary header-publish-btn"
            onClick={() => { sessionStorage.setItem('sn_auth_tab', 'register'); nav('sell') }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Publicar
          </button>

          {/* Hamburger */}
          <button
            className={'header-burger' + (open ? ' open' : '')}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen(v => !v)}
          >
            <span /><span /><span />
          </button>
        </div>
      </div>

    </header>

    {/* Backdrop y panel renderizados en document.body para escapar del stacking context del header */}
    {createPortal(
      <>
        <div className={'mobile-backdrop' + (open ? ' show' : '')} onClick={() => setOpen(false)} />
        <div className={'mobile-panel' + (open ? ' open' : '')}>
          <div className="mobile-panel-head">
            <Logo />
            <button className="mobile-close-btn" onClick={() => setOpen(false)} aria-label="Cerrar">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>

          <div className="mobile-panel-nav">
            <button className={'mobile-nav-item' + (page === 'buy' ? ' active' : '')} onClick={() => nav('buy')}>
              <span className="mobile-nav-icon">🏠</span> Comprar
            </button>
            <button className={'mobile-nav-item' + (page === 'rent' ? ' active' : '')} onClick={() => nav('rent')}>
              <span className="mobile-nav-icon">🔑</span> Arrendar
            </button>
            <button className={'mobile-nav-item' + (page === 'vender' ? ' active' : '')} onClick={() => nav('vender')}>
              <span className="mobile-nav-icon">💰</span> Para vender
            </button>
            <button className={'mobile-nav-item' + (page === 'proyectos' ? ' active' : '')} onClick={() => nav('proyectos')}>
              <span className="mobile-nav-icon">🏗️</span> Proyectos
            </button>
            <button className={'mobile-nav-item' + (page === 'avaluo' ? ' active' : '')} onClick={() => nav('avaluo')}>
              <span className="mobile-nav-icon">📊</span> Avalúos
            </button>
            <button className={'mobile-nav-item' + (page === 'blog' ? ' active' : '')} onClick={() => nav('blog')}>
              <span className="mobile-nav-icon">📝</span> Blog
            </button>
            <button className="mobile-nav-item" onClick={() => goHomeSection('nosotros')}>
              <span className="mobile-nav-icon">👥</span> Nosotros
            </button>
          </div>

          <div className="mobile-panel-footer">
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => { sessionStorage.setItem('sn_auth_tab', 'register'); nav('sell') }}>
              + Publicar inmueble
            </button>
            {user ? (
              <button className="btn btn-outline" style={{ width: '100%', marginTop: '8px' }} onClick={() => nav('profile')}>
                👤 Mi perfil — {(user.name || user.email?.split('@')[0] || '').split(' ')[0]}
              </button>
            ) : (
              <button className="btn btn-outline" style={{ width: '100%', marginTop: '8px' }} onClick={() => nav('sell')}>
                Ingresar / Registrarse
              </button>
            )}
          </div>
        </div>
      </>,
      document.body
    )}
    </>
  )
}

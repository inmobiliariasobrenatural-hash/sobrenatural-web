import { useState } from 'react'
import { saveLead, triggerNotification } from '../utils/notify.js'

const TIPOS = [
  {
    key: 'comercial',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
    title: 'Avalúo Comercial',
    desc: 'Determina el valor real de mercado para venta o compra.',
    color: '#1565c0',
    bg: '#e3f2fd',
    factorBase: 3500000,  // COP/m²
  },
  {
    key: 'credito',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
        <path d="M1 10h22"/>
      </svg>
    ),
    title: 'Avalúo para Crédito',
    desc: 'Requerido por entidades bancarias para financiación.',
    color: '#2e7d32',
    bg: '#e8f5e9',
    factorBase: 3200000,
  },
  {
    key: 'rentabilidad',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 3v18h18"/>
        <path d="M7 14l4-4 4 4 5-5"/>
      </svg>
    ),
    title: 'Avalúo de Rentabilidad',
    desc: 'Calcula el retorno esperado en arriendo o inversión.',
    color: '#e65100',
    bg: '#fff3e0',
    factorBase: 3800000,
  },
  {
    key: 'turistico',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/>
        <polyline points="13 2 13 9 20 9"/>
      </svg>
    ),
    title: 'Avalúo Turístico',
    desc: 'Especializado para inmuebles en zonas turísticas de Santa Marta.',
    color: '#6a1b9a',
    bg: '#f3e5f5',
    factorBase: 4200000,
  },
]

const ZONAS = [
  'El Rodadero', 'Pozos Colorados', 'Playa Salguero', 'Bello Horizonte',
  'El Prado', 'Bavaria', 'Mamatoco', 'Centro histórico', 'Taganga',
  'Ciudad Jardín', 'Los Trupillos', 'Otra zona',
]

function formatCOP(n) {
  return '$' + Number(n).toLocaleString('es-CO')
}

export default function AvaluoPage({ setPage }) {
  const [tipoKey, setTipoKey]   = useState(null)
  const [form, setForm]         = useState({ nombre:'', telefono:'', email:'', zona:'El Rodadero', tipo:'Apartamento', area:'', piso:'', ano:'', estado:'Bueno', descripcion:'' })
  const [sent, setSent]         = useState(false)
  const [estima, setEstima]     = useState(null)
  const [formError, setFormError] = useState('')

  const tipo = TIPOS.find(t => t.key === tipoKey)

  const set = f => e => setForm(v => ({...v, [f]: e.target.value}))

  const calcEstimado = () => {
    const area = parseInt(form.area) || 0
    if (!area || !tipo) return
    const zFactor = ['El Rodadero','Pozos Colorados','Playa Salguero','Bello Horizonte'].includes(form.zona) ? 1.3 : 1
    const sFactor = form.estado === 'Excelente' ? 1.15 : form.estado === 'Malo' ? 0.8 : 1
    const base    = tipo.factorBase * area * zFactor * sFactor
    const renta   = Math.round(base * 0.007)
    setEstima({ base: Math.round(base), renta, area })
  }

  const handleSubmit = e => {
    e.preventDefault()
    setFormError('')
    if (!form.nombre.trim()) { setFormError('El nombre es obligatorio.'); return }
    if (!form.telefono.trim()) { setFormError('El teléfono es obligatorio.'); return }
    const phoneDigits = form.telefono.replace(/\D/g, '')
    if (phoneDigits.length < 7) { setFormError('Ingresa un teléfono válido (mínimo 7 dígitos).'); return }
    const lead = {
      ...form,
      tipo_avaluo: tipo?.title || tipoKey,
      propertyTitle: `Solicitud de avalúo — ${tipo?.title || ''}`,
      name: form.nombre,
      phone: form.telefono,
      email: form.email,
      msg: `Avalúo ${tipo?.title} · ${form.area}m² · ${form.zona} · ${form.tipo}`,
    }
    try {
      saveLead(lead)
      triggerNotification('lead', lead)
      setSent(true)
    } catch (err) {
      setFormError('Error al enviar la solicitud. Intenta de nuevo.')
      console.error('[AvaluoPage] saveLead error:', err)
    }
  }

  return (
    <div className="avaluo-page">
      <div className="avaluo-hero">
        <div className="container">
          <div className="avaluo-hero-content">
            <span className="avaluo-hero-badge">Servicio profesional</span>
            <h1>Avalúo Inmobiliario en Santa Marta</h1>
            <p>Conoce el valor real de tu propiedad con nuestro equipo de tasadores certificados. Resultados precisos, respaldados por análisis de mercado local.</p>
          </div>
        </div>
      </div>

      <div className="container avaluo-body">

        {/* Selector de tipo */}
        <h2 className="avaluo-section-title">¿Qué tipo de avalúo necesitas?</h2>
        <div className="avaluo-tipos-grid">
          {TIPOS.map(t => (
            <button
              key={t.key}
              className={'avaluo-tipo-card' + (tipoKey === t.key ? ' active' : '')}
              style={{ '--tipo-color': t.color, '--tipo-bg': t.bg }}
              onClick={() => { setTipoKey(t.key); setSent(false); setEstima(null) }}
            >
              <div className="avaluo-tipo-icon" style={{ background: t.bg }}>{t.icon}</div>
              <div className="avaluo-tipo-title" style={{ color: t.color }}>{t.title}</div>
              <div className="avaluo-tipo-desc">{t.desc}</div>
            </button>
          ))}
        </div>

        {/* Formulario + calculadora */}
        {tipoKey && (
          <div className="avaluo-form-wrap">
            <div className="avaluo-form-card">
              <div className="avaluo-form-header" style={{ background: tipo.bg, borderColor: tipo.color + '33' }}>
                <span style={{ fontSize: 28 }}>{tipo.icon}</span>
                <div>
                  <h3 style={{ color: tipo.color }}>{tipo.title}</h3>
                  <p>{tipo.desc}</p>
                </div>
              </div>

              {sent ? (
                <div className="avaluo-success">
                  <div className="avaluo-success-icon">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </div>
                  <h3>¡Solicitud recibida!</h3>
                  <p>Un asesor especializado te contactará en menos de 24 horas al número <b>{form.telefono}</b>.</p>
                  <button className="btn btn-primary" onClick={() => { setSent(false); setForm({...form, nombre:'', telefono:'', email:''}) }}>Nueva solicitud</button>
                </div>
              ) : (
                <form className="avaluo-form" onSubmit={handleSubmit}>
                  <div className="avaluo-form-grid">
                    <div className="sell-field">
                      <label>Nombre completo *</label>
                      <input value={form.nombre} onChange={set('nombre')} placeholder="Tu nombre" required />
                    </div>
                    <div className="sell-field">
                      <label>Teléfono / WhatsApp *</label>
                      <input value={form.telefono} onChange={set('telefono')} placeholder="+57 300 000 0000" required />
                    </div>
                    <div className="sell-field">
                      <label>Correo electrónico</label>
                      <input type="email" value={form.email} onChange={set('email')} placeholder="tu@email.com" />
                    </div>
                    <div className="sell-field">
                      <label>Zona / Barrio</label>
                      <select value={form.zona} onChange={set('zona')}>
                        {ZONAS.map(z => <option key={z}>{z}</option>)}
                      </select>
                    </div>
                    <div className="sell-field">
                      <label>Tipo de inmueble</label>
                      <select value={form.tipo} onChange={set('tipo')}>
                        {['Apartamento','Casa','Local comercial','Lote','Finca','Bodega'].map(t => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="sell-field">
                      <label>Área construida (m²)</label>
                      <input type="number" value={form.area} onChange={set('area')} placeholder="Ej: 80" min="10" max="5000" />
                    </div>
                    <div className="sell-field">
                      <label>Año de construcción</label>
                      <input type="number" value={form.ano} onChange={set('ano')} placeholder="Ej: 2015" min="1950" max="2026" />
                    </div>
                    <div className="sell-field">
                      <label>Estado del inmueble</label>
                      <select value={form.estado} onChange={set('estado')}>
                        {['Excelente','Bueno','Regular','Malo'].map(s => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="sell-field" style={{ marginTop: 12 }}>
                    <label>Descripción adicional (opcional)</label>
                    <textarea value={form.descripcion} onChange={set('descripcion')} rows={3} placeholder="Características especiales, vista, acabados, etc." className="sell-textarea" />
                  </div>

                  {/* Calculadora estimada */}
                  <div className="avaluo-calc-section">
                    <button type="button" className="avaluo-calc-btn" onClick={calcEstimado} disabled={!form.area}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginRight:'6px',verticalAlign:'middle'}}>
                        <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
                        <rect x="5" y="8" width="4" height="4"/>
                        <rect x="15" y="8" width="4" height="4"/>
                        <rect x="5" y="16" width="4" height="2"/>
                        <rect x="15" y="16" width="4" height="2"/>
                        <path d="M10 10h4"/>
                      </svg>
                      Calcular estimado aproximado
                    </button>
                    {estima && (
                      <div className="avaluo-estima-card" style={{ borderColor: tipo.color + '55' }}>
                        <div className="avaluo-estima-title" style={{ color: tipo.color }}>Estimado aproximado</div>
                        <div className="avaluo-estima-row">
                          <span>Valor comercial estimado:</span>
                          <b style={{ color: tipo.color }}>{formatCOP(estima.base)} COP</b>
                        </div>
                        <div className="avaluo-estima-row">
                          <span>Arriendo mensual estimado:</span>
                          <b>{formatCOP(estima.renta)} COP/mes</b>
                        </div>
                        <div className="avaluo-estima-row">
                          <span>Precio por m²:</span>
                          <b>{formatCOP(Math.round(estima.base / estima.area))} COP</b>
                        </div>
                        <p className="avaluo-estima-note">Nota: Este es un estimado referencial. El valor oficial requiere visita técnica.</p>
                      </div>
                    )}
                  </div>

                  {formError && <p className="sell-error-msg" style={{ marginBottom: 12 }}>{formError}</p>}
                  <button type="submit" className="btn btn-primary avaluo-submit-btn">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginRight:'6px',verticalAlign:'middle'}}>
                      <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/>
                      <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
                      <path d="M9 14h6M9 10h6"/>
                    </svg>
                    Solicitar avalúo profesional gratuito
                  </button>
                </form>
              )}
            </div>

            {/* Info lateral */}
            <div className="avaluo-info-col">
              <div className="avaluo-info-card">
                <h4>¿Por qué elegirnos?</h4>
                <ul className="avaluo-benefits">
                  <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{marginRight:'8px',verticalAlign:'middle',display:'inline-block'}}><polyline points="20 6 9 17 4 12"/></svg>Tasadores certificados LONJA</li>
                  <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{marginRight:'8px',verticalAlign:'middle',display:'inline-block'}}><polyline points="20 6 9 17 4 12"/></svg>+12 años en el mercado de Santa Marta</li>
                  <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{marginRight:'8px',verticalAlign:'middle',display:'inline-block'}}><polyline points="20 6 9 17 4 12"/></svg>Respaldo en 24 horas</li>
                  <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{marginRight:'8px',verticalAlign:'middle',display:'inline-block'}}><polyline points="20 6 9 17 4 12"/></svg>Informe técnico detallado</li>
                  <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{marginRight:'8px',verticalAlign:'middle',display:'inline-block'}}><polyline points="20 6 9 17 4 12"/></svg>Análisis de mercado comparativo</li>
                </ul>
              </div>
              <div className="avaluo-info-card" style={{ marginTop: 16 }}>
                <h4>Tipos incluidos</h4>
                <div className="avaluo-info-tipos">
                  {TIPOS.map(t => (
                    <div key={t.key} className="avaluo-info-tipo-item" onClick={() => setTipoKey(t.key)} style={{ cursor: 'pointer' }}>
                      <span>{t.icon}</span>
                      <span style={{ color: tipoKey === t.key ? t.color : 'var(--ink)', fontWeight: tipoKey === t.key ? 700 : 400 }}>{t.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Selecciona un tipo primero */}
        {!tipoKey && (
          <div className="avaluo-hint">
            <div className="avaluo-hint-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12l7-7 7 7"/>
              </svg>
            </div>
            <p>Selecciona el tipo de avalúo que necesitas para ver el formulario y calcular el estimado.</p>
          </div>
        )}
      </div>
    </div>
  )
}

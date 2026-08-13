import { useState, useRef, useEffect } from 'react'

// ── Signature canvas ──────────────────────────────────────────────────────────
function SignatureCanvas({ canvasRef, label, required }) {
  const [hasSig, setHasSig] = useState(false)
  const drawing   = useRef(false)
  const scrollRef = useRef(null) // scrollable parent to lock while signing

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Find the nearest scrollable parent (modal body) to lock during signing
    let el = canvas.parentElement
    while (el) {
      const { overflowY } = getComputedStyle(el)
      if (overflowY === 'auto' || overflowY === 'scroll') { scrollRef.current = el; break }
      el = el.parentElement
    }

    const ctx = canvas.getContext('2d')
    ctx.strokeStyle = '#1a1a1a'
    ctx.lineWidth   = 2.5
    ctx.lineCap     = 'round'
    ctx.lineJoin    = 'round'

    const getPos = (e) => {
      const rect   = canvas.getBoundingClientRect()
      const scaleX = canvas.width  / rect.width
      const scaleY = canvas.height / rect.height
      const src    = e.touches ? e.touches[0] : e
      return {
        x: (src.clientX - rect.left) * scaleX,
        y: (src.clientY - rect.top)  * scaleY,
      }
    }

    const lockScroll = () => {
      if (scrollRef.current) scrollRef.current.style.overflowY = 'hidden'
    }
    const unlockScroll = () => {
      if (scrollRef.current) scrollRef.current.style.overflowY = ''
    }

    const onStart = (e) => {
      e.preventDefault()
      e.stopPropagation()
      lockScroll()
      const { x, y } = getPos(e)
      ctx.beginPath()
      ctx.moveTo(x, y)
      drawing.current = true
    }
    const onMove = (e) => {
      if (!drawing.current) return
      e.preventDefault()
      e.stopPropagation()
      const { x, y } = getPos(e)
      ctx.lineTo(x, y)
      ctx.stroke()
      setHasSig(true)
    }
    const onEnd = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation() }
      drawing.current = false
      unlockScroll()
    }

    // Non-passive so preventDefault() actually stops page/modal scroll
    const opts = { passive: false, capture: false }
    canvas.addEventListener('touchstart',  onStart, opts)
    canvas.addEventListener('touchmove',   onMove,  opts)
    canvas.addEventListener('touchend',    onEnd,   opts)
    canvas.addEventListener('touchcancel', onEnd,   opts)
    canvas.addEventListener('mousedown',   onStart)
    canvas.addEventListener('mousemove',   onMove)
    canvas.addEventListener('mouseup',     onEnd)
    canvas.addEventListener('mouseleave',  onEnd)

    return () => {
      unlockScroll()
      canvas.removeEventListener('touchstart',  onStart, opts)
      canvas.removeEventListener('touchmove',   onMove,  opts)
      canvas.removeEventListener('touchend',    onEnd,   opts)
      canvas.removeEventListener('touchcancel', onEnd,   opts)
      canvas.removeEventListener('mousedown',   onStart)
      canvas.removeEventListener('mousemove',   onMove)
      canvas.removeEventListener('mouseup',     onEnd)
      canvas.removeEventListener('mouseleave',  onEnd)
    }
  }, [canvasRef])

  const clear = () => {
    const canvas = canvasRef.current
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
    setHasSig(false)
  }

  return (
    <div className="auth-sig-box">
      <div className="auth-sig-label">
        {label} {required && <span style={{ color: '#D92228' }}>*</span>}
      </div>
      <canvas
        ref={canvasRef}
        width={520} height={180}
        className="auth-sig-canvas"
        style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
      />
      {hasSig && (
        <button type="button" className="auth-sig-clear" onClick={clear}>Limpiar</button>
      )}
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function hasCanvasContent(canvasRef) {
  if (!canvasRef.current) return false
  const data = canvasRef.current
    .getContext('2d')
    .getImageData(0, 0, canvasRef.current.width, canvasRef.current.height).data
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 10) return true
  }
  return false
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function AuthorizationModal({ user, onAccept, onClose }) {
  const sigRef         = useRef(null)
  const huellaRef      = useRef(null)
  const selfieVideoRef = useRef(null)
  const selfieCanvasRef = useRef(null)
  const selfieStreamRef = useRef(null)

  const today = new Date()
  const meses = ['enero','febrero','marzo','abril','mayo','junio','julio',
                  'agosto','septiembre','octubre','noviembre','diciembre']

  // ── Form state ───────────────────────────────────────────────────────────────
  const [form, setForm] = useState({
    ciudad:          'Santa Marta',
    dia:             String(today.getDate()),
    mes:             meses[today.getMonth()],
    anio:            String(today.getFullYear()),
    nombre:          user?.name  || '',
    cc:              '',
    ccCiudad:        'Santa Marta',
    direccion:       '',
    matricula:       '',
    catastral:       '',
    valorLetras:     '',
    valorNumeros:    '',
    negocioVenta:    false,
    negocioArriendo: false,
    negocioRenta:    false,
    exclusividad:    'sin',
    telefono:        user?.phone || '',
    correo:          user?.email || '',
    domicilio:       '',
  })
  const [accepted,        setAccepted]        = useState(false)
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [selfie,          setSelfie]          = useState(null)
  const [cameraOn,        setCameraOn]        = useState(false)
  const [cameraError,     setCameraError]     = useState('')

  // ── Submit state ─────────────────────────────────────────────────────────────
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [submitting,      setSubmitting]      = useState(false)
  const [submitSuccess,   setSubmitSuccess]   = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  // ── Validation ───────────────────────────────────────────────────────────────
  const phoneDigits = form.telefono.replace(/\D/g, '')
  const ccDigits    = form.cc.replace(/\D/g, '')

  const errors = {
    nombre:    !form.nombre.trim()    ? 'El nombre completo es obligatorio.' : '',
    cc:        !ccDigits || ccDigits.length < 6
                                      ? 'Ingresa un número de cédula válido (mín. 6 dígitos).' : '',
    direccion: !form.direccion.trim() ? 'La dirección del inmueble es obligatoria.' : '',
    negocio:   !(form.negocioVenta || form.negocioArriendo || form.negocioRenta)
                                      ? 'Selecciona al menos un tipo de negocio.' : '',
    telefono:  phoneDigits.length < 7 ? 'Ingresa un teléfono válido (mín. 7 dígitos).' : '',
    selfie:    !selfie                ? 'La verificación fotográfica es obligatoria.' : '',
    firma:     !hasCanvasContent(sigRef)
                                      ? 'Por favor dibuja tu firma.' : '',
    terms:     !accepted              ? 'Debes aceptar los términos de autorización.' : '',
    privacy:   !privacyAccepted       ? 'Debes aceptar el tratamiento de datos.' : '',
  }

  const hasErrors   = Object.values(errors).some(Boolean)
  const canSubmit   = !hasErrors && !submitting

  const pendingList = Object.values(errors).filter(Boolean)

  // Orden en que aparecen los campos en el documento → para saltar al PRIMER error
  const FIELD_ORDER = [
    ['selfie',    'auth-f-selfie'],
    ['nombre',    'auth-f-nombre'],
    ['cc',        'auth-f-cc'],
    ['direccion', 'auth-f-direccion'],
    ['negocio',   'auth-f-negocio'],
    ['telefono',  'auth-f-telefono'],
    ['firma',     'auth-f-firma'],
    ['terms',     'auth-f-terms'],
    ['privacy',   'auth-f-privacy'],
  ]

  // Lleva la vista al primer campo incompleto, lo enfoca y lo resalta.
  const focusFirstError = () => {
    const first = FIELD_ORDER.find(([k]) => errors[k])
    if (!first) return
    const el = document.getElementById(first[1])
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.add('auth-field-flash')
    setTimeout(() => el.classList.remove('auth-field-flash'), 1600)
    const focusable = el.matches('input,textarea') ? el : el.querySelector('input,textarea')
    setTimeout(() => focusable?.focus?.({ preventScroll: true }), 350)
  }

  // ── Camera: fijar srcObject DESPUÉS de que el elemento <video> se renderice ──
  useEffect(() => {
    if (cameraOn && selfieVideoRef.current && selfieStreamRef.current) {
      selfieVideoRef.current.srcObject = selfieStreamRef.current
    }
  }, [cameraOn])

  useEffect(() => () => stopCamera(), [])

  const stopCamera = () => {
    if (selfieStreamRef.current) {
      selfieStreamRef.current.getTracks().forEach(t => t.stop())
      selfieStreamRef.current = null
    }
    setCameraOn(false)
  }

  const startCamera = async () => {
    setCameraError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 540 } },
        audio: false,
      })
      selfieStreamRef.current = stream
      // NO asignamos srcObject aquí — lo hace el useEffect tras el re-render
      setCameraOn(true)
    } catch {
      setCameraError('No se pudo acceder a la cámara. Verifica los permisos del navegador.')
      setCameraOn(false)
    }
  }

  const captureSelfie = () => {
    if (!selfieVideoRef.current || !selfieCanvasRef.current) return
    const video  = selfieVideoRef.current
    const canvas = selfieCanvasRef.current
    canvas.width  = video.videoWidth  || 640
    canvas.height = video.videoHeight || 360
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    setSelfie(canvas.toDataURL('image/jpeg', 0.85))
    stopCamera()
  }

  // ── Confirmar cierre si el form tiene datos ───────────────────────────────────
  const handleClose = () => {
    const hasData = form.nombre.trim() || form.cc.trim() || form.direccion.trim() || selfie
    if (hasData && !submitSuccess) {
      if (!window.confirm('¿Seguro que quieres cerrar? Se perderán los datos ingresados.')) return
    }
    stopCamera()
    onClose()
  }

  const handleAccept = async () => {
    setSubmitAttempted(true)
    if (hasErrors) {
      // Saltar, enfocar y resaltar el PRIMER campo que falta (no solo el resumen)
      focusFirstError()
      return
    }
    setSubmitting(true)
    try {
      const sigData    = sigRef.current?.toDataURL('image/png')    || null
      const huellaData = huellaRef.current?.toDataURL('image/png') || null
      await onAccept({
        firmante:     form.nombre,
        cc:           form.cc,
        email:        form.correo,
        fecha:        today.toISOString(),
        direccion:    form.direccion,
        matricula:    form.matricula,
        catastral:    form.catastral,
        valorLetras:  form.valorLetras,
        valorNumeros: form.valorNumeros,
        negocio:      [form.negocioVenta && 'venta', form.negocioArriendo && 'arriendo', form.negocioRenta && 'renta'].filter(Boolean).join(', '),
        exclusividad: form.exclusividad,
        telefono:     form.telefono,
        domicilio:    form.domicilio,
        firma:        sigData,
        huella:       huellaData,
        selfie,
        metodo:       'digital',
      })
      setSubmitSuccess(true)
    } catch {
      setSubmitting(false)
    }
  }

  // ─ Pantalla de éxito ────────────────────────────────────────────────────────
  if (submitSuccess) {
    return (
      <div className="auth-modal-overlay">
        <div className="auth-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 460, textAlign: 'center', padding: '48px 32px' }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
          <h2 style={{ color: '#166534', marginBottom: 8 }}>Autorización firmada</h2>
          <p style={{ color: '#6b7a8d', fontSize: 14, marginBottom: 24 }}>
            Tu documento fue registrado correctamente. Ahora puedes continuar con la publicación de tu inmueble.
          </p>
          <button className="btn btn-primary" onClick={onClose} style={{ width: '100%' }}>
            Continuar con la publicación
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-modal-overlay" onClick={handleClose}>
      <div className="auth-modal auth-modal-doc" onClick={e => e.stopPropagation()}>

        {/* ── Header ── */}
        <div className="auth-modal-header">
          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Autorización de Comercialización</span>
          <button className="auth-modal-close" onClick={handleClose} title="Cerrar">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="auth-modal-body auth-doc-body">

          {/* ── Membrete ── */}
          <div className="auth-doc-membrete">
            <img src="/logo-power.png" alt="Grupo Sobrenatural" className="auth-doc-logo" />
            <div className="auth-doc-company">
              <strong>GRUPO SOBRENATURAL</strong>
              <em>"MARCANDO LA DIFERENCIA"</em>
            </div>
          </div>

          {/* ── Fecha ── */}
          <div className="auth-doc-row auth-fecha-row">
            <span>Ciudad:</span>
            <input className="auth-inline" value={form.ciudad} onChange={e => set('ciudad', e.target.value)} style={{ width: 140 }} />
            <span style={{ marginLeft: 'auto' }}>
              <input className="auth-inline auth-inline-sm" value={form.dia}  onChange={e => set('dia',  e.target.value)} style={{ width: 36 }} /> de{' '}
              <input className="auth-inline"                value={form.mes}  onChange={e => set('mes',  e.target.value)} style={{ width: 90 }} /> del{' '}
              <input className="auth-inline auth-inline-sm" value={form.anio} onChange={e => set('anio', e.target.value)} style={{ width: 56 }} />
            </span>
          </div>

          {/* ── Destinatario ── */}
          <div className="auth-doc-bloque">
            <p><strong>Señores:</strong></p>
            <p style={{ paddingLeft: 24 }}>
              <strong>SOBRENATURAL GROUP S.A.S</strong><br />
              La Ciudad de Santa Marta
            </p>
            <p style={{ marginTop: 8 }}><strong>Asunto: AUTORIZACIÓN DE COMERCIALIZACIÓN DEL INMUEBLE</strong></p>
            <p style={{ marginTop: 8 }}>Cordial saludo,</p>
          </div>

          {/* ── Verificación fotográfica ── */}
          <div className="auth-doc-bloque" id="auth-f-selfie">
            <p>
              <strong>Verificación de identidad <span style={{ color: '#D92228' }}>*</span></strong>
              {submitAttempted && errors.selfie && (
                <span className="auth-field-error"> — {errors.selfie}</span>
              )}
            </p>
            <p style={{ marginBottom: 10, fontSize: 13, color: '#6b7a8d' }}>
              Toma una foto en tiempo real del rostro del firmante. Se usa únicamente para validar la autorización.
            </p>
            <div className="auth-selfie-wrap">
              {!selfie && !cameraOn && (
                <button type="button" className="btn btn-outline" onClick={startCamera}>
                  📷 Activar cámara
                </button>
              )}
              {cameraOn && (
                <div className="auth-selfie-live">
                  <video ref={selfieVideoRef} autoPlay playsInline muted className="auth-selfie-video" />
                  <div className="auth-selfie-actions">
                    <button type="button" className="btn btn-primary" onClick={captureSelfie}>Tomar foto</button>
                    <button type="button" className="btn btn-outline"  onClick={stopCamera}>Cancelar</button>
                  </div>
                </div>
              )}
              {selfie && (
                <div className="auth-selfie-preview">
                  <img src={selfie} alt="Foto capturada" />
                  <p style={{ color: '#166534', fontSize: 12, margin: '6px 0 0', fontWeight: 600 }}>✅ Foto capturada correctamente</p>
                  <button type="button" className="btn btn-outline" style={{ marginTop: 8 }} onClick={startCamera}>Repetir foto</button>
                </div>
              )}
              {cameraError && <p className="sell-error-msg" style={{ marginTop: 8 }}>⚠️ {cameraError}</p>}
              <canvas ref={selfieCanvasRef} style={{ display: 'none' }} />
            </div>
          </div>

          {/* ── Cuerpo principal ── */}
          <div className="auth-doc-bloque auth-doc-cuerpo">
            <p>
              Yo,&nbsp;
              <input
                id="auth-f-nombre"
                className={'auth-inline auth-inline-lg' + (submitAttempted && errors.nombre ? ' auth-field-invalid' : '')}
                placeholder="Nombre completo *"
                value={form.nombre}
                onChange={e => set('nombre', e.target.value)}
              />,
              &nbsp;identificado(a) Cédula de ciudadanía No.&nbsp;
              <input
                id="auth-f-cc"
                className={'auth-inline' + (submitAttempted && errors.cc ? ' auth-field-invalid' : '')}
                placeholder="No. CC *"
                value={form.cc}
                onChange={e => set('cc', e.target.value)}
                style={{ width: 120 }}
              />,
              &nbsp;de&nbsp;
              <input className="auth-inline" placeholder="Ciudad" value={form.ccCiudad} onChange={e => set('ccCiudad', e.target.value)} style={{ width: 120 }} />,
              &nbsp;deseo consignar <span className="auth-highlight">{form.exclusividad === 'con' ? 'CON EXCLUSIVIDAD' : 'SIN EXCLUSIVIDAD'}</span> el inmueble de mi propiedad ubicado en la dirección:
            </p>
            {submitAttempted && errors.nombre && <p className="auth-field-error-msg">⚠️ {errors.nombre}</p>}
            {submitAttempted && errors.cc     && <p className="auth-field-error-msg">⚠️ {errors.cc}</p>}
            <input
              id="auth-f-direccion"
              className={'auth-inline auth-inline-full' + (submitAttempted && errors.direccion ? ' auth-field-invalid' : '')}
              placeholder="Dirección completa del inmueble *"
              value={form.direccion}
              onChange={e => set('direccion', e.target.value)}
            />
            {submitAttempted && errors.direccion && <p className="auth-field-error-msg">⚠️ {errors.direccion}</p>}

            <p style={{ marginTop: 8 }}>identificado con la</p>
            <div className="auth-doc-fields-row">
              <div className="auth-doc-field">
                <span>Matrícula Inmobiliaria No.</span>
                <input className="auth-inline auth-inline-lg" placeholder="___________" value={form.matricula} onChange={e => set('matricula', e.target.value)} />
              </div>
              <div className="auth-doc-field">
                <span>Referencia Catastral No.</span>
                <input className="auth-inline auth-inline-lg" placeholder="___________" value={form.catastral} onChange={e => set('catastral', e.target.value)} />
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <span>Valor (En letras)</span>
              <input className="auth-inline auth-inline-full" placeholder="Valor en letras" value={form.valorLetras} onChange={e => set('valorLetras', e.target.value)} />
              <span style={{ marginTop: 4, display: 'block' }}>
                (<input className="auth-inline" placeholder="$0" value={form.valorNumeros} onChange={e => set('valorNumeros', e.target.value)} style={{ width: 140 }} />)
                &nbsp;a <strong>JOSUÉ MIGUEL RANGEL CASTRO</strong>, identificado con la cédula de ciudadanía No. 1004.359.337 expedida en Santa Marta y/o{' '}
                <strong>GRUPO SOBRENATURAL SAS</strong>, para que los promocionen en los medios que consideren necesarios.
              </span>
            </div>
          </div>

          {/* ── Tipo de negocio ── */}
          <div className="auth-doc-bloque" id="auth-f-negocio">
            <p>
              Estoy interesado en <em>(colocar con una X el tipo de negocio)</em>{' '}
              <span style={{ color: '#D92228' }}>*</span>
              {submitAttempted && errors.negocio && (
                <span className="auth-field-error"> — {errors.negocio}</span>
              )}
            </p>
            <div className="auth-negocio-row">
              <label className="auth-negocio-opt">
                <input type="checkbox" checked={form.negocioVenta}    onChange={e => set('negocioVenta',    e.target.checked)} />
                <span className="auth-highlight-yellow">VENDER</span>
              </label>
              <label className="auth-negocio-opt">
                <input type="checkbox" checked={form.negocioArriendo} onChange={e => set('negocioArriendo', e.target.checked)} />
                <span className="auth-highlight-yellow">ARRENDAR</span>
              </label>
              <label className="auth-negocio-opt">
                <input type="checkbox" checked={form.negocioRenta}    onChange={e => set('negocioRenta',    e.target.checked)} />
                <span className="auth-highlight-yellow">RENTA</span>
              </label>
            </div>
          </div>

          {/* ── Exclusividad ── */}
          <div className="auth-doc-bloque">
            <p style={{ fontWeight: 700, marginBottom: 10 }}>Modalidad de comercialización</p>
            <div className="auth-exclusividad-row">
              <label className={'auth-exclus-opt' + (form.exclusividad === 'sin' ? ' selected' : '')}>
                <input type="radio" name="exclusividad" value="sin" checked={form.exclusividad === 'sin'} onChange={() => set('exclusividad', 'sin')} />
                <div className="auth-exclus-content">
                  <span className="auth-exclus-title">Sin Exclusividad</span>
                  <span className="auth-exclus-desc">El inmueble puede ser comercializado por otras inmobiliarias.</span>
                </div>
              </label>
              <label className={'auth-exclus-opt' + (form.exclusividad === 'con' ? ' selected' : '')}>
                <input type="radio" name="exclusividad" value="con" checked={form.exclusividad === 'con'} onChange={() => set('exclusividad', 'con')} />
                <div className="auth-exclus-content">
                  <span className="auth-exclus-title">Con Exclusividad</span>
                  <span className="auth-exclus-desc">Solo Grupo Sobrenatural comercializa el inmueble.</span>
                </div>
              </label>
            </div>
          </div>

          {/* ── Comisiones ── */}
          <div className="auth-doc-bloque auth-doc-comision">
            <p>
              Si se llegara a efectuar la <span className="auth-highlight-yellow">VENTA</span> a través de la empresa{' '}
              <strong>SOBRENATURAL GROUP.SAS</strong>, me comprometo a cancelar el <strong>tres por ciento (3%)</strong>{' '}
              en zona urbana o <strong>5%</strong> en zona rural del valor <u>final del inmueble</u> por concepto de comisión
              y acompañamiento. Si se <span className="auth-highlight-yellow">ARRENDARA POR MESES</span> me comprometo a cancelar
              el <strong>diez por ciento (10%)</strong> del valor del canon de arriendo o{' '}
              <span className="auth-highlight-yellow">RENTA POR DÍAS</span> el <strong>veinte por ciento (20%)</strong> después
              de los tres meses el veinte por ciento (20%) de la tarifa total bruta a{' '}
              <strong>SOBRENATURAL GROUP.SAS</strong>, por concepto de gestión y administración del inmueble.
            </p>
          </div>

          {/* ── Datos de contacto ── */}
          <div className="auth-doc-bloque">
            <div className="auth-doc-contact">
              <div className="auth-doc-contact-row">
                <span>Teléfono de contacto <span style={{ color: '#D92228' }}>*</span></span>
                <input
                  id="auth-f-telefono"
                  className={'auth-inline' + (submitAttempted && errors.telefono ? ' auth-field-invalid' : '')}
                  placeholder="+57 300 000 0000"
                  value={form.telefono}
                  onChange={e => set('telefono', e.target.value)}
                  style={{ width: 180 }}
                />
              </div>
              {submitAttempted && errors.telefono && (
                <p className="auth-field-error-msg">⚠️ {errors.telefono}</p>
              )}
              <div className="auth-doc-contact-row">
                <span>Correo electrónico</span>
                <input className="auth-inline auth-inline-lg" placeholder="correo@email.com" value={form.correo} onChange={e => set('correo', e.target.value)} style={{ width: 220 }} />
              </div>
              <div className="auth-doc-contact-row">
                <span>Dirección de Domicilio</span>
                <input className="auth-inline auth-inline-lg" placeholder="Dirección de residencia" value={form.domicilio} onChange={e => set('domicilio', e.target.value)} style={{ width: 260 }} />
              </div>
            </div>
          </div>

          {/* ── Firma y huella ── */}
          <div className="auth-doc-bloque" id="auth-f-firma">
            <p>
              <strong>Atentamente,</strong>
              {submitAttempted && errors.firma && (
                <span className="auth-field-error"> — {errors.firma}</span>
              )}
            </p>
            <div className="auth-sig-row">
              <div className="auth-sig-col">
                <SignatureCanvas canvasRef={sigRef} label="Firma" required />
                <div className="auth-sig-underline" />
                <p className="auth-sig-sublabel">C.C. {form.cc || '_______________'}</p>
              </div>
              <div className="auth-sig-col">
                <SignatureCanvas canvasRef={huellaRef} label="Huella dactilar" />
                <div className="auth-sig-underline" />
              </div>
            </div>
          </div>

          {/* ── Aceptación ── */}
          <label id="auth-f-terms" className={'auth-accept-label' + (submitAttempted && errors.terms ? ' auth-accept-invalid' : '')}>
            <input type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)} />
            <span>
              He leído, entendido y acepto los términos de esta Autorización de Comercialización.
              Declaro que soy el propietario o representante legal del inmueble y que la información
              suministrada es verídica.
            </span>
          </label>
          <label id="auth-f-privacy" className={'auth-accept-label' + (submitAttempted && errors.privacy ? ' auth-accept-invalid' : '')}>
            <input type="checkbox" checked={privacyAccepted} onChange={e => setPrivacyAccepted(e.target.checked)} />
            <span>
              Autorizo el tratamiento de mis datos personales y biométricos (firma, huella y selfie) exclusivamente
              para validación contractual, conforme a la política de privacidad de Grupo Sobrenatural.
            </span>
          </label>

          {/* ── Resumen de validación ── */}
          {submitAttempted && pendingList.length > 0 && (
            <div className="auth-validation-summary">
              <p><strong>⚠️ Completa lo siguiente para continuar:</strong></p>
              <ul>
                {pendingList.map((err, i) => <li key={i}>{err}</li>)}
              </ul>
            </div>
          )}

        </div>

        {/* ── Footer ── */}
        <div className="auth-modal-footer">
          <button className="btn btn-outline" onClick={handleClose}>Cancelar</button>
          <button
            className="btn btn-primary"
            onClick={handleAccept}
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting
              ? <><span className="sell-btn-spinner" /> Procesando…</>
              : <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 6, verticalAlign: 'middle' }}>
                    <path d="M20 6L9 17l-5-5"/>
                  </svg>
                  Firmar y continuar
                </>
            }
          </button>
        </div>

      </div>
    </div>
  )
}

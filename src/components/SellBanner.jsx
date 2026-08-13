export default function SellBanner({ setPage }) {
  return (
    <section id="sell">
      <div className="container">
        <div className="sell">
          <div>
            <h2>¿Quieres vender? Encuentra un experto de confianza.</h2>
            <p>Te conectamos con agentes certificados de Grupo Sobrenatural que conocen tu zona. Compara avalúos, desempeño y recibe el mejor precio por tu inmueble.</p>
            <div className="actions">
              <button className="btn btn-accent" onClick={() => setPage && setPage('avaluo')}>Solicitar avalúo gratis</button>
              <a
                href="https://wa.me/573004994252?text=Hola%2C+quiero+hablar+con+un+asesor+de+Grupo+Sobrenatural"
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline"
                style={{ borderColor: '#fff', color: '#fff', background: 'transparent', textDecoration: 'none' }}
              >
                💬 Chatea con un asesor
              </a>
            </div>
          </div>
          <div className="sell-art"></div>
        </div>
      </div>
    </section>
  )
}

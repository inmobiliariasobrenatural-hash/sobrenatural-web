export default function TrustBackers() {
  return (
    <section className="trust-backers">
      <div className="container">
        <p className="trust-backers-title">Nos respaldan</p>
        <div className="trust-backers-logos">
          <div className="trust-backer-item">
            <img
              src="/imagenes/camara de comercio logo.jfif"
              alt="Cámara de Comercio de Santa Marta"
              className="trust-backer-logo"
            />
            <span>Cámara de Comercio<br/>Santa Marta</span>
          </div>
          <div className="trust-backer-divider" />
          <div className="trust-backer-item">
            <img
              src="/imagenes/logoNucleo.jpeg"
              alt="Núcleo Comercial Inmobiliario"
              className="trust-backer-logo"
            />
            <span>Núcleo Comercial<br/>Inmobiliario</span>
          </div>
        </div>
      </div>
    </section>
  )
}

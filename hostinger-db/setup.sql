CREATE TABLE IF NOT EXISTS usuarios (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(200) NOT NULL,
  email       VARCHAR(200) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  telefono    VARCHAR(30),
  rol         ENUM('admin','usuario') DEFAULT 'usuario',
  creado_en   DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inmuebles (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  codigo_interno  VARCHAR(20) UNIQUE,
  usuario_id      BIGINT,
  negocio         ENUM('venta','arriendo') NOT NULL,
  tipo            VARCHAR(60) NOT NULL,
  titulo          VARCHAR(300) NOT NULL,
  precio          VARCHAR(60),
  habitaciones    TINYINT DEFAULT 0,
  banos           TINYINT DEFAULT 0,
  garaje          TINYINT DEFAULT 0,
  area            VARCHAR(20),
  estrato         VARCHAR(10),
  estado_inmueble VARCHAR(40),
  zona            VARCHAR(200),
  ciudad          VARCHAR(100) DEFAULT 'Santa Marta',
  descripcion     TEXT,
  lat             DECIMAL(10,7),
  lng             DECIMAL(10,7),
  estado          ENUM('pendiente','aprobado','rechazado') DEFAULT 'pendiente',
  destacado       TINYINT(1) DEFAULT 0,
  destacado_vip   TINYINT(1) DEFAULT 0,
  creado_en       DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS fotos_inmuebles (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  inmueble_id BIGINT NOT NULL,
  url         TEXT NOT NULL,
  orden       INT DEFAULT 0,
  FOREIGN KEY (inmueble_id) REFERENCES inmuebles(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS leads (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  inmueble_id     VARCHAR(40),
  titulo_inmueble VARCHAR(300),
  nombre          VARCHAR(200),
  email           VARCHAR(200),
  telefono        VARCHAR(30),
  mensaje         TEXT,
  estado          ENUM('nuevo','contactado','cerrado') DEFAULT 'nuevo',
  creado_en       DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS autorizaciones (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  inmueble_id     BIGINT,
  firmante        VARCHAR(200),
  cc              VARCHAR(30),
  email           VARCHAR(200),
  telefono        VARCHAR(30),
  direccion       VARCHAR(400),
  matricula       VARCHAR(100),
  catastral       VARCHAR(100),
  valor_letras    TEXT,
  valor_numeros   VARCHAR(60),
  negocio         VARCHAR(60),
  exclusividad    VARCHAR(10),
  domicilio       VARCHAR(300),
  firma_img       LONGTEXT,
  huella_img      LONGTEXT,
  selfie_img      LONGTEXT,
  fecha_firma     DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (inmueble_id) REFERENCES inmuebles(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id             BIGINT AUTO_INCREMENT PRIMARY KEY,
  titulo         VARCHAR(400) NOT NULL,
  resumen        TEXT,
  contenido      LONGTEXT,
  imagen         LONGTEXT,
  categoria      VARCHAR(60) DEFAULT 'Mercado',
  autor          VARCHAR(200) DEFAULT 'Grupo Sobrenatural',
  seo_title      VARCHAR(300),
  seo_desc       VARCHAR(300),
  palabras_clave TEXT,
  pinned         TINYINT(1) DEFAULT 0,
  anuncio        TINYINT(1) DEFAULT 0,
  creado_en      DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO usuarios (nombre, email, password, rol)
VALUES ('Grupo Sobrenatural', 'inmobiliariasobrenatural@gmail.com', 'GS@2026!Sobrenatural', 'admin');

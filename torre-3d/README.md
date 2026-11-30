# Bahía Marina · página de comercialización (Grupo Sobrenatural)

Página independiente (HTML, CSS y JS; no necesita compilar). Muestra el proyecto **Bahía Marina** (El Prado, Santa Marta) con las imágenes, renders y datos de https://bahiamarina.co, y a **Grupo Sobrenatural como inmobiliaria autorizada para la comercialización**.

## Cómo está armada
1. **El edificio** a pantalla completa con los 23 pisos exactos (polígonos medidos en Blender, `floors.js`). Al pasar el cursor o tocar un piso sale su ficha (qué hay en el piso y cuántos tipos); "Ver apartamentos del piso" abre el visor.
2. **Visor de apartamento** (también se abre desde las tarjetas de tipología): *Render* con puntos 360° por ambiente (`pins.js`), *Girar en 3D* (modelos `.glb` en `modelos/`, cargados solo al pedirlos), *Plano* y *Planta del piso*. Al acercarse en el 3D o tocar un ambiente se abre el recorrido 360° (Kuula).
3. Secciones: proyecto, frente a la bahía, invertir (4 tarjetas), elige tu tipología (12), dentro del apartamento, recorrido 360°, zonas comunes (carrusel), ubicación, simulador de pagos con tipología y cierre de contacto (formulario → WhatsApp, logos de las empresas, inmobiliaria autorizada).

## Ver en local
- Windows: doble clic en `ABRIR-PAGINA.bat` (abre http://localhost:8080).
- Con Python: `python -m http.server 8080` dentro de esta carpeta.

## Publicar en Hostinger (FTP)
Sube esta carpeta completa a `public_html/torre-3d/` (o a la carpeta que quieras). No reemplaces el `index.html` del sitio principal.

## Qué editar
- `app.js` (inicio): `WHATSAPP`, `PROJECT`, `N_FLOORS`, `PRICE_FROM`, `TYPES` (tipos, áreas, rangos de precio, descripciones), `level()` (qué tipos hay por piso), `SCENES` (ids de Kuula por ambiente).
- `floors.js` / `pins.js`: polígonos de los pisos y puntos de cada ambiente.
- Solo los tipos 6, 7, 12, 13 y 14 (y los pisos 3 y 4) tienen render; los demás abren con el plano y su modelo 3D.
- Los textos están en `index.html`.

## Fuente de las imágenes y datos
Renders, modelos 3D, planos y planta de los pisos de la página gsrentassantamarta.com; fotos, logos del equipo y textos de bahiamarina.co. Las cifras de precio son los rangos publicados; confirma con la constructora disponibilidad y uso de logos.

## Nota técnica
El visor 3D usa módulos ES: hay que abrir la página desde un servidor (`ABRIR-PAGINA.bat` o Hostinger), no con doble clic sobre `index.html`.

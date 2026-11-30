# Bahía Marina · página de comercialización (Grupo Sobrenatural)

Página independiente (HTML, CSS y JS; no necesita compilar). Muestra el proyecto **Bahía Marina** (El Prado, Santa Marta) con las imágenes, renders y datos de https://bahiamarina.co, y a **Grupo Sobrenatural como inmobiliaria autorizada para la comercialización**.

## Cómo está armada
1. **El edificio** a pantalla completa, con los 23 pisos interactivos (al pasar el cursor o tocar un piso aparece su ficha), barra superior y encabezado con los dos logos.
2. **Proyecto**, **invertir**, **apartamentos** (planos de los 16 tipos, en 12 pestañas), **interiores** (renders), **recorrido 360°** (Kuula), **amenidades**, **ubicación** y **simulador de pagos**.
3. **Cierre de contacto** sobre mar turquesa: datos de la inmobiliaria, formulario que abre WhatsApp, logos de quienes construyen, diseñan y venden el proyecto, y el aviso legal.

Los formularios no tienen servidor: validan los datos y abren WhatsApp con el mensaje armado.

## Ver en local
- Windows: doble clic en `ABRIR-PAGINA.bat` (abre http://localhost:8080).
- Con Python: `python -m http.server 8080` dentro de esta carpeta.

## Publicar en Hostinger (FTP)
Sube esta carpeta completa a `public_html/torre-3d/` (o a la carpeta que quieras). No reemplaces el `index.html` del sitio principal.

## Qué editar (inicio de `app.js`)
- `WHATSAPP`, `PROJECT`, `N_FLOORS`, `PRICE_FROM`
- `PLANOS`: tipo, nombre, área y archivo del plano
- `TOURS`: recorridos virtuales
- `XS`, `TOP`, `BOT`: calibración de los pisos sobre `bm/hero.jpg`
Los textos están en `index.html`.

## Fuente de las imágenes y datos
Tomados de bahiamarina.co (renders, planos, fotos de la ciudad, logos del equipo y textos). Los planos están asociados a cada tipo por el título que acompaña a cada imagen en esa página; conviene confirmarlos con la constructora.

## Pendientes
- **Tipos por piso:** no se conoce qué tipos hay en cada piso, así que la ficha del piso muestra el rango general. Con esa tabla se puede hacer que cada piso abra sus planos.
- **Precios y disponibilidad por tipo:** solo se conoce el precio "desde" ($328 millones). El simulador usa valores de ejemplo editables.
- **Política de datos:** agregar el enlace junto a la casilla de los formularios.
- **Autorización:** confirmar con la constructora el uso de logos e imágenes del proyecto.

Las versiones anteriores del diseño están en `../versiones-guardadas/`.

# Torre Sierra Mar: landing de preventa (independiente)

Página aparte, sin relación con el sitio en React. Son solo archivos estáticos (HTML, CSS, JS e imágenes): no hace falta `npm` ni compilar.

## Cómo está armada la página
Mismo orden y componentes del diseño oscuro original, con fondo marino (mar, arena y azul marino) y el logo claro:
1. **La torre** a pantalla completa, con los 18 pisos interactivos: al elegir uno, el piso se vuelve la maqueta amoblada, con puntos que abren la foto de cada ambiente. Torre de día o de noche.
2. **Proyecto**, **apartamentos** (tres tarjetas), **interiores** (galería), **penthouse** y **amenidades**.
3. **Simulador de pagos** y **cierre de contacto** sobre mar turquesa: datos de la inmobiliaria, formulario (nombre, celular, correo, piso, aceptación de datos) que abre WhatsApp, créditos y redes.
4. **Pie de página** con contacto, redes, aviso legal y botón flotante de WhatsApp.

Las versiones anteriores del diseño están en `../versiones-guardadas/` (v7 oscura, v8 estilo marina, v9 torre primero).

Las imágenes de `img/` son ilustrativas, generadas con IA. Si el proyecto tiene renders reales, reemplázalas con el mismo nombre.

## Maqueta con efecto 3D
En computador, la foto de la maqueta se inclina en perspectiva siguiendo el mouse (máximo 7°) y los puntos de los ambientes flotan un poco por encima, para dar sensación de maqueta física. En celular y con "reducir movimiento" activado se queda quieta.

## Disponibilidad editable (panel)
- `admin.html` es el panel interno: tocas un piso para cambiar disponible → reservado → vendido, escribes la clave y guardas.
- `estado.php` guarda el estado en `estado.json` y la página pública lo lee cada minuto.
- **Antes de subirlo, abre `estado.php` y cambia `CAMBIA-ESTA-CLAVE` por una clave propia.** Mientras no la cambies, el panel no guarda.
- Funciona en Hostinger, que tiene PHP. Sin PHP, la página usa los valores de `SOLD` y `HOLD` en `app.js`.
- Comparte el enlace `.../torre-3d/admin.html` solo con tu equipo; la página está marcada para que Google no la indexe.

## Simulador de pagos
Calcula separación, cuota inicial en cuotas mensuales hasta la entrega y la cuota estimada del crédito para el saldo.
Los valores por defecto (fecha de entrega `ENTREGA`, 30 % de cuota inicial, tasa 12,5 % E.A.) están en `app.js` e `index.html`.

## Ver en local
**En Windows, lo más fácil:** doble clic en `ABRIR-PAGINA.bat`. Levanta un servidor local con PowerShell (incluido en Windows) en http://localhost:8080 y abre el navegador. Deja abierta la ventana negra mientras uses la página.

Alternativa con Python:
```bash
cd torre-3d
python -m http.server 8080   # abrir http://localhost:8080
# o, para probar también el panel:  php -S localhost:8080
```

## Publicar en Hostinger
Sube la carpeta `torre-3d/` completa a `public_html/torre-3d/`.
Enlace directo a un piso: `.../torre-3d/?piso=12`

## Qué editar (inicio de `app.js`)
- `WHATSAPP`, `PROJECT`, `N_FLOORS`
- `TYPES`: área, habitaciones, baños, precio base, descripción e imagen de la maqueta
- `ROOMS`: ambientes de cada maqueta (nombre, foto y posición del punto)
- `SOLD` / `HOLD`: pisos vendidos o reservados por defecto (si usas el panel, manda el panel)
- `VISTAS`: qué foto de vista corresponde a cada rango de pisos
- `XS`, `TOP`, `BOT`: calibración de los pisos sobre la foto; ajústalos si cambias `torre.jpg`

## Pendientes antes de publicar
- Cambiar la clave en `estado.php`.
- Poner los datos reales del proyecto: nombre, precios, áreas, entrega, sector exacto (el texto de "Ubicación" es genérico).
- Agregar el enlace a la política de tratamiento de datos junto a la casilla de los formularios.
- Reemplazar las imágenes ilustrativas por renders reales, si existen.

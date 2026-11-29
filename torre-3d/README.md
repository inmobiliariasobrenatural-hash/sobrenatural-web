# Torre Sierra Mar: landing de preventa (independiente)

Página aparte, sin relación con el sitio en React. Son solo archivos estáticos (HTML, CSS, JS e imágenes): no hace falta `npm` ni compilar.

## Cómo funciona
1. Foto de la torre de noche (`img/torre.jpg`) con los 18 pisos dibujados encima como zonas interactivas (SVG).
2. Al pasar el cursor o tocar un piso aparece su ficha; al hacer clic, la torre hace zoom a la maqueta amoblada de su tipología.
3. Los puntos sobre la maqueta abren la foto de cada ambiente.

Las imágenes en `img/` son ilustrativas, generadas con IA (Magnific). Si el proyecto tiene renders reales, reemplázalas con el mismo nombre.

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

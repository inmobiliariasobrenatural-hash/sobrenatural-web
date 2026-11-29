# Torre Sierra Mar: landing de preventa (independiente)

Página aparte, sin relación con el sitio en React. Son solo archivos estáticos (HTML, CSS, JS e imágenes): no hace falta `npm` ni compilar.

## Cómo funciona
1. Foto de la torre de noche (`img/torre.jpg`) con los 18 pisos dibujados encima como zonas interactivas (SVG).
2. Al pasar el cursor o tocar un piso aparece su ficha; al hacer clic, la torre hace zoom a la maqueta amoblada de su tipología.
3. Los puntos sobre la maqueta abren la foto de cada ambiente.

Las imágenes en `img/` son ilustrativas, generadas con IA (Magnific). Si el proyecto tiene renders reales, reemplázalas con el mismo nombre.

## Ver en local
```bash
cd torre-3d
python -m http.server 8080   # abrir http://localhost:8080
```

## Publicar en Hostinger
Sube la carpeta `torre-3d/` completa a `public_html/torre-3d/`.
Enlace directo a un piso: `.../torre-3d/?piso=12`

## Qué editar (inicio de `app.js`)
- `WHATSAPP`, `PROJECT`, `N_FLOORS`
- `TYPES`: área, habitaciones, baños, precio base, descripción e imagen de la maqueta
- `ROOMS`: ambientes de cada maqueta (nombre, foto y posición del punto)
- `SOLD` / `HOLD`: pisos vendidos o reservados
- `XS`, `TOP`, `BOT`: calibración de los pisos sobre la foto; ajústalos si cambias `torre.jpg`

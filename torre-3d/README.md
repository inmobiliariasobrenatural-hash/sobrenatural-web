# Torre 3D: landing de preventa (independiente)

Página aparte, sin relación con el sitio en React. Son solo archivos estáticos: HTML, CSS y JS con Three.js incluido en `vendor/`, así que no hace falta `npm` ni compilar nada.

## Ver en local
```bash
cd torre-3d
python -m http.server 8080   # luego abrir http://localhost:8080
```
(Hay que abrirla con un servidor; con doble clic al `index.html` no carga los módulos.)

## Publicar en Hostinger
Sube la carpeta `torre-3d/` completa por FTP, por ejemplo a `public_html/torre-3d/`.
Queda en `https://tudominio.com/torre-3d/`.
Enlace directo a un piso: `.../torre-3d/?piso=12`

## Qué editar
Todo está al inicio de `app.js`:
- `WHATSAPP`, `PROJECT`, `N_FLOORS`
- `TYPES`: área, habitaciones, baños, precio base y descripción por tipología
- `SOLD` / `HOLD`: pisos vendidos o reservados
Los textos de las secciones están en `index.html`.

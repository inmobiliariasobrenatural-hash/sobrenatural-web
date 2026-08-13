# Grupo Sobrenatural — Sitio Web

Sitio web de **Grupo Sobrenatural Inmobiliaria** (Santa Marta, Magdalena) inspirado en la estructura visual de Realtor.com y adaptado a la identidad y contenido reales de la empresa.

Construido con **Vite + React 18** (JSX sin TypeScript).

---

## Requisitos

- Node.js **18 o superior** (recomendado Node 20 LTS)
- npm 9+ (viene con Node)

Para verificar que tienes Node y npm:

```bash
node -v
npm -v
```

---

## Instalación y ejecución en desarrollo

> ⚠️ **IMPORTANTE si venís del entorno inicial:** la carpeta trae incluida una instalación de `node_modules/` y un `dist/` generados en Linux. Como tú estás en Windows, **borra estas carpetas antes de la primera instalación** (en PowerShell o CMD, desde dentro de `sobrenatural-web/`):
>
> ```powershell
> Remove-Item -Recurse -Force node_modules, dist, package-lock.json
> ```
>
> Si no existen, simplemente ignora los errores.

Luego abre una terminal en la carpeta `sobrenatural-web/` y ejecuta:

```bash
npm install
npm run dev
```

Esto iniciará el servidor de desarrollo en `http://localhost:5173/` y abrirá el navegador automáticamente.

---

## Scripts disponibles

| Comando           | Qué hace                                                              |
| ----------------- | --------------------------------------------------------------------- |
| `npm run dev`     | Inicia el servidor de desarrollo con recarga en caliente (HMR)        |
| `npm run build`   | Genera la versión optimizada en la carpeta `dist/`                    |
| `npm run preview` | Sirve localmente la versión buildeada para probarla antes de desplegar|

---

## Estructura del proyecto

```
sobrenatural-web/
├── index.html                 # Punto de entrada (Vite)
├── package.json               # Dependencias y scripts
├── vite.config.js             # Configuración de Vite
├── public/
│   └── logo.svg               # Favicon / logo
└── src/
    ├── main.jsx               # Bootstrap de React
    ├── App.jsx                # Layout principal (orquestador de secciones)
    ├── styles.css             # Estilos globales (variables CSS, grid, responsive)
    ├── components/
    │   ├── TopBar.jsx         # Barra superior de anuncio
    │   ├── Header.jsx         # Header sticky con navegación
    │   ├── Logo.jsx           # Logo reutilizable (blanco/color)
    │   ├── Hero.jsx           # Hero con buscador de 6 pestañas
    │   ├── BrowseCategories.jsx  # Tiles de categorías (Nuevos, Vendidos, etc.)
    │   ├── FeaturedListings.jsx  # Tarjetas de propiedades destacadas
    │   ├── SellBanner.jsx     # CTA para propietarios que quieren vender
    │   ├── Agents.jsx         # Grid de agentes destacados
    │   ├── InfoTiles.jsx      # Recursos: propietarios / agentes / empresa
    │   ├── PopularLinks.jsx   # Zonas populares, arriendos, recursos
    │   ├── AppSection.jsx     # Sección de descarga de app
    │   └── Footer.jsx         # Footer con contacto y redes
    └── data/
        ├── properties.js      # Propiedades destacadas + categorías
        └── agents.js          # Agentes, zonas, enlaces populares
```

---

## Personalización rápida

### Cambiar propiedades destacadas

Edita `src/data/properties.js`. Cada propiedad tiene la forma:

```js
{
  id: 1,
  price: '$790.000.000',
  currency: 'COP',
  tag: 'En venta',           // o 'Arriendo' o 'Vendido'
  tagClass: '',              // '' | 'rent' | 'sold'
  title: 'Apartamento frente al mar',
  zone: 'Playa Salguero, Santa Marta',
  image: 'https://...',      // URL de la foto
  specs: [
    { value: '2', label: 'alc.' },
    { value: '87', label: 'm²' }
  ]
}
```

### Cambiar agentes

Edita `src/data/agents.js`.

### Cambiar colores de marca

En `src/styles.css`, modifica las variables CSS al inicio del archivo:

```css
:root{
  --primary:#145bad;       /* Azul principal */
  --primary-dark:#0f437f;
  --primary-darker:#0e3e76;
  --accent:#f5b400;        /* Dorado */
}
```

### Cambiar datos de contacto

Los datos de contacto (teléfono, dirección, email, redes) están en `src/components/Footer.jsx`.

---

## Despliegue

Después de `npm run build` tendrás la carpeta `dist/` lista para subir a cualquier hosting estático:

- **Vercel**: `vercel deploy`
- **Netlify**: arrastra la carpeta `dist/` a [netlify.com/drop](https://app.netlify.com/drop)
- **GitHub Pages / Hostinger / tu proveedor actual**: sube el contenido de `dist/`

---

## Siguientes pasos sugeridos

1. Reemplazar las imágenes de Unsplash por fotos reales de propiedades del portafolio de Sobrenatural.
2. Conectar el buscador con la API de Wasi.co o el CRM actual para listar propiedades reales.
3. Crear páginas internas: detalle de propiedad, resultados de búsqueda, "sobre nosotros", blog.
4. Agregar formulario de contacto con envío al correo `inmobiliariasobrenatural@gmail.com`.
5. Integrar Google Analytics / Meta Pixel para seguimiento de conversiones.

---

© 2026 Grupo Sobrenatural Inmobiliaria — Santa Marta, Magdalena, Colombia

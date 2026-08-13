# Subir la página a Hostinger — Guía rápida

Tu sitio seguirá usando **Firebase** (login + base de datos) y **Cloudinary** (fotos)
exactamente igual. Solo cambia **dónde se sirven los archivos**. No se migra nada de datos.

---

## 🔧 Configuración (solo se hace UNA vez)

### 1. Consigue tus datos de FTP en Hostinger
En el panel de Hostinger (hPanel):

`Archivos` → `Cuentas FTP`

Ahí verás (o puedes crear) una cuenta con estos datos:
- **Host / Servidor FTP** → por ejemplo `ftp.tudominio.com` o una IP como `153.92.x.x`
- **Usuario FTP** → algo como `u123456789.tudominio.com`
- **Contraseña** → la que pusiste al crear la cuenta (si no la recuerdas, "Cambiar contraseña")
- **Puerto** → `21`

### 2. Pon esos datos en el proyecto
1. En la carpeta del proyecto, copia el archivo **`hostinger-ftp.example.json`**
2. Renómbralo a **`hostinger-ftp.json`**
3. Ábrelo con el Bloc de notas y reemplaza con tus datos reales:

```json
{
  "host": "ftp.tudominio.com",
  "user": "u123456789.tudominio.com",
  "password": "TU_CONTRASEÑA_FTP",
  "port": 21,
  "secure": false,
  "remoteDir": "/public_html"
}
```

> 🔒 Este archivo **nunca** se sube a Git ni a Hostinger — guarda tu contraseña en privado.
> `remoteDir` casi siempre es `/public_html`. Solo cámbialo si tu sitio vive en otra carpeta.

### 3. Autoriza tu URL de Hostinger en Firebase (¡IMPORTANTE para el login!)
Si no haces esto, el inicio de sesión dará error de "dominio no autorizado".

1. Entra a la **consola de Firebase** → tu proyecto `gruposobrenatural-1210`
2. `Authentication` → `Settings` (Configuración) → pestaña **`Authorized domains`**
3. Clic en **`Add domain`** y agrega tu dirección de Hostinger, por ejemplo:
   - `tudominio.com`
   - y la URL temporal de Hostinger si usas esa (algo como `xxxxx.hostingersite.com`)

---

## 🚀 Para actualizar la página (cada vez que hagas un cambio)

**Doble clic en `SUBIR-HOSTINGER.bat`** y listo.

El programa solo:
1. Compila el sitio (`npm run build`, incluye la sincronización de Wasi).
2. Sube todo a Hostinger por FTP automáticamente.

Cuando termine, abre tu URL de Hostinger y recarga con **Ctrl + Shift + R**.

---

## ℹ️ Notas

- La **primera subida tarda** un poco porque sube el video de portada (~43 MB).
  Las siguientes son mucho más rápidas (solo sube lo que cambió del código).
- El archivo **`.htaccess`** ya va incluido: hace que las rutas `/inmueble/...` y
  `/blog/...` funcionen y fuerza HTTPS. No lo borres del servidor.
- Si el **login falla** con "unauthorized domain" → te faltó el paso 3 (autorizar el
  dominio en Firebase Auth).
- Si quieres seguir publicando también en Firebase Hosting, tu `PUBLICAR.bat` sigue
  funcionando igual. Puedes usar los dos.

---

## ❓ Problemas comunes

| Síntoma | Causa / Solución |
|---|---|
| "Falta configurar tus datos de FTP" | No creaste `hostinger-ftp.json` (paso 2). |
| "Error subiendo al FTP" | Host, usuario o contraseña incorrectos en `hostinger-ftp.json`. |
| La página carga pero `/inmueble/...` da 404 | Falta el `.htaccess` en `public_html` (vuelve a subir). |
| El login no funciona | Falta autorizar el dominio en Firebase Auth (paso 3). |
| Las fotos no suben | Cloudinary es independiente; revisa el `.env` (no cambia con Hostinger). |

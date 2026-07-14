# JARVIS-HRZ

Asistente móvil con acceso por Firebase (email, Google, GitHub) y panel restringido a planes **Premium** / **Lifetime**. Migrado a **React + Vite** y listo para desplegar en **Vercel**.

## Stack

- React 18 + React Router
- Vite
- Firebase Auth + Firestore

## Desarrollo local

```bash
npm install
npm run dev
```

Abre la URL que muestra Vite (por defecto `http://localhost:5173`).

## Build de producción

```bash
npm run build      # genera /dist
npm run preview    # previsualiza el build
```

## Variables de entorno (opcional pero recomendado)

La configuración de Firebase usa variables de entorno con respaldo a los valores del proyecto. Para sobreescribirlas crea un archivo `.env.local` (o configúralas en Vercel):

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_MEASUREMENT_ID=...
```

## Desplegar en Vercel

1. Sube el repositorio a GitHub/GitLab.
2. En [vercel.com](https://vercel.com) → **Add New Project** → importa el repo.
3. Vercel detecta Vite automáticamente:
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. (Opcional) Agrega las variables `VITE_FIREBASE_*` en **Settings → Environment Variables**.
5. Deploy.

O desde la CLI:

```bash
npm i -g vercel
vercel
```

### Nota sobre Firebase Auth

En la consola de Firebase → **Authentication → Settings → Authorized domains**, agrega el dominio de Vercel (`tu-proyecto.vercel.app` y tu dominio personalizado) para que el login con Google/GitHub funcione en producción.

El archivo `vercel.json` incluye el rewrite de SPA para que las rutas (`/app`) funcionen al recargar.

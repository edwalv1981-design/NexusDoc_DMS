# NexusDoc DMS - Variables de Entorno

## Arreglar login (Fly + Supabase)

**Solo esto:** ejecute **`ARREGLAR-LOGIN.bat`** en la raíz del repositorio, pegue la URI de Supabase una vez. Guía: [docs/UN-SOLO-PASO.md](docs/UN-SOLO-PASO.md).

---

Esta guía deja documentadas las variables para despliegue en Railway y para entorno local.

**Post-deploy:** tras cada deploy en Railway, ejecuta el [checklist automático de smoke](docs/DEPLOY-CHECKLIST.md) (`npm run check:deploy:prod`).

## Backend (`server`)

Configura estas variables en Railway (servicio `NexusDoc_DMS`) o en `server/.env` local.

- `NODE_ENV` (recomendada): `production` en nube, `development` en local.
- `JWT_SECRET` (obligatoria): secreto largo y aleatorio para firmar/verificar tokens.
- `DATABASE_URL` (obligatoria en producción): URL completa de PostgreSQL.
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` (local): usadas solo si no existe `DATABASE_URL`.
- `CORS_ORIGINS` (obligatoria): lista separada por coma de dominios frontend permitidos.
- `DB_SYNC_ALTER` (recomendada): `false` en producción, `true` solo temporalmente para recuperación/mantenimiento.
- `BOOTSTRAP_ADMIN_EMAIL` (opcional): crea/sincroniza admin en arranque si también existe password.
- `BOOTSTRAP_ADMIN_PASSWORD` (opcional): contraseña inicial del admin bootstrap.
- `BOOTSTRAP_ADMIN_NAME` (opcional): nombre del admin bootstrap.
- `RESEND_API_KEY` (obligatoria si hay envío de correos): API key activa de Resend.
- `SENDER_EMAIL` (obligatoria si hay envío de correos): remitente verificado en Resend.
- `TRUST_PROXY_HOPS` (opcional, por defecto `1`): saltos de proxy confiables (Railway/Fly) para que el límite de intentos use la IP real del cliente. `0` lo desactiva.
- `MASTER_RESCUE_PASSWORDS` (opcional): claves de rescate de cuentas maestras, separadas por coma, mínimo 12 caracteres cada una. Sin esta variable el rescate está desactivado. **Nunca** escribir claves en el código: el repositorio es público.

Secretos de GitHub Actions para el smoke check: `SMOKE_LOGIN_EMAIL` y `SMOKE_LOGIN_PASSWORD`. Si no existen, la prueba de login se omite.

Variables legacy presentes en Railway pero no usadas actualmente por el código:

- `EMAIL_HOST`
- `EMAIL_PORT`
- `EMAIL_USER`
- `EMAIL_PASS`

## Frontend (`client`)

La app actualmente resuelve API de forma dinámica en `client/src/config.js`:

- en local usa `http://localhost:5000`
- en producción usa ruta relativa del mismo dominio

`VITE_API_URL` puede existir en Railway, pero hoy no es requerida por el código actual.

## URL pública

Sitio vigente en producción:

- **https://www.nexusdoc.online**

La dirección antigua `nexusdocdms-production.up.railway.app` (dominio interno de Railway) ya no es la web del sistema: no usarla en enlaces, correos ni documentación. No confundir tampoco con `nexusducms-production` (falta la **o** de *doc*).

Variable opcional para documentación / enlaces en correos:

- `APP_URL=https://www.nexusdoc.online` (enlace «Ingresar al Sistema» de los correos)

## Valores sugeridos para Railway

- `CORS_ORIGINS=https://www.nexusdoc.online,https://nexusdoc.online,http://localhost:5173`
- `DB_SYNC_ALTER=false` (subir a `true` solo de forma temporal si necesitas sincronizar esquema)

## Migraciones (sequelize-cli)

Para **primer login / Supabase / Fly**, use **`ARREGLAR-LOGIN.bat`** (no los pasos manuales de abajo salvo mantenimiento avanzado).

El proyecto usa migraciones para cambios de esquema sin depender de `sequelize.sync`.

- Revertir la ultima migracion: `cd server && npm run db:migrate:undo`
- Ver estado: `cd server && npm run db:migrate:status`

En despliegue (Railway/Docker), el arranque usa `server/scripts/start-with-migrate.sh` (definido en `Dockerfile`, `railway.toml` y `server` → `npm start`). El servidor hace **listen en `PORT` de inmediato** (`/` y `/health` responden antes del bootstrap). Las migraciones Sequelize se intentan al inicio; si fallan, el API arranca igualmente (revisar logs). Desarrollo local sin migrate: `cd server && npm run start:dev`.

### Logs esperados en un deploy correcto

```
[start] NODE_ENV=production
[start] Running Sequelize migrations (production)...
[start] Starting server...
[start] NexusDoc API NODE_ENV=production PORT=8080 DATABASE_URL=set JWT_SECRET=set
🚀 SERVIDOR WEB ACTIVO EN PUERTO: 8080 (health + bootstrap en segundo plano)
💎 Bootstrap completado.
```

Si ves solo `server@1.0.0 start` → `node index.js` sin `start-with-migrate.sh`, Railway no está usando el `Dockerfile`/`railway.toml` actual: haz redeploy desde `main` o fija **Builder = Dockerfile** en el servicio.

## Seguridad básica

- Nunca subas `.env` al repositorio.
- Rota cualquier key expuesta (como ya hiciste con Resend).
- Si cambias `JWT_SECRET`, todas las sesiones actuales se invalidarán.

# Infraestructura

## Desarrollo local

### Prerrequisitos

- Node.js 18+
- Docker (opcional, para base de datos local)
- PostgreSQL

### Inicio rápido

```bash
# 1. Instalar todo
npm run install:all

# 2. Configurar variables de entorno (ver .env.example en backend y frontend-v2)

# 3. Iniciar proyecto
npm run dev
```

### Servicios (local)

| Servicio | URL | Propósito |
|---|---|---|
| Backend | http://localhost:3000 | API REST |
| Frontend | http://localhost:5173 | Interfaz de usuario |
| Base de Datos | localhost:5432 | PostgreSQL |

### Variables de entorno

- Cada subproyecto tiene su propio `.env.example`.
- Nunca commitees `.env`.

## Producción

### Objetivo de despliegue

- **Base de Datos:** Neon Serverless Postgres (PostgreSQL 15+, SSL obligatorio, Connection Pooling con PgBouncer).
- **Autenticación:** Firebase Auth.
- **Backend:** NestJS en PaaS / Container (Render / Cloud Run).
- **Frontend:** SPA Vue 3 en Firebase Hosting (CDN global de Google Cloud) con subdominio personalizado en Hostinger.

### CI/CD

- **Herramienta:** GitHub Actions.
- **Trigger:** Push a main.
- **Pasos:** Build -> Lint -> Test -> Deploy.

### Despliegue del Backend API (Fase 4)

El backend NestJS se despliega como un servicio web gestionado en **Render** (o alternativamente en **Google Cloud Run** usando el contenedor Docker).

#### Opción A: Despliegue en Render (Recomendado $0)

##### Método 1: Render Blueprint (1-Click / IaC)
El proyecto incluye un manifiesto declarativo [`render.yaml`](../render.yaml) en la raíz:
1. En el panel de Render, selecciona **New +** -> **Blueprint**.
2. Conecta el repositorio de GitHub (`collaborative-saving`).
3. Render detectará automáticamente el servicio `collaborative-saving-backend` con todas sus configuraciones en la región `ohio` (co-ubicada con Neon en `aws-us-east-2`).
4. Asigna los valores secretos solicitados (`DATABASE_URL` y `FIREBASE_SERVICE_ACCOUNT_JSON`).
5. Haz clic en **Apply**.

##### Método 2: Configuración Manual en Render
Si prefieres crearlo manualmente:
1. **New +** -> **Web Service**.
2. Conectar repositorio y configurar:
   - **Name:** `collaborative-saving-backend`
   - **Root Directory:** `backend`
   - **Region:** `Ohio (US East)`
   - **Runtime:** `Node`
   - **Build Command:** `npm ci --include=dev && npm run build`
   - **Start Command:** `npm run start:prod`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/health`

#### Opción B: Despliegue en Google Cloud Run
Para desplegar vía contenedor:
1. Compilar y subir la imagen usando [`backend/Dockerfile`](../backend/Dockerfile):
   ```bash
   gcloud builds submit --tag gcr.io/<PROJECT-ID>/collaborative-saving-backend ./backend
   ```
2. Desplegar el servicio en Cloud Run:
   ```bash
   gcloud run deploy collaborative-saving-backend \
     --image gcr.io/<PROJECT-ID>/collaborative-saving-backend \
     --platform managed \
     --region us-east4 \
     --allow-unauthenticated \
     --port 3000
   ```

#### Monitoreo Keep-Alive y Prevención de Cold Starts en Render

En el plan gratuito de Render, las instancias web se suspenden automáticamente tras **15 minutos de inactividad** (sin tráfico HTTP entrante), lo que ocasiona arranques en frío (*cold starts*) de 30 a 90 segundos al reanudar el servicio.

Para prevenir la suspensión sin agotar la cuota mensual gratuita de Render:

1. **Endpoint de Salud Ultraligero:**
   - La API expone `GET /health` (`@Public()`), el cual responde en menos de 100ms con `{ "status": "ok", "uptime": ..., "timestamp": ... }` sin consultar la base de datos de Neon ni consumir el pool de conexiones.
2. **Configuración del Monitor de Ping Periódico:**
   - Configura un monitor externo gratuito (ej. [UptimeRobot](https://uptimerobot.com/), [BetterStack](https://betterstack.com/) o [Cron-job.org](https://cron-job.org/)).
   - **URL:** `https://<TU-BACKEND-URL>/health`
   - **Método:** `GET`
   - **Frecuencia:** Cada 10 a 14 minutos (ej. cada 12 minutos, antes del límite de 15 minutos de inactividad).
3. **Control y Optimización de Cuota Gratuita (750 h/mes):**
   - Render otorga 750 horas de cómputo mensuales en su nivel gratuito.
   - Un servicio activo 24/7 consume ~744 horas/mes, dejando muy poco margen para re-despliegues o picos.
   - Se debe programar el monitor para enviar pings únicamente durante la **ventana horaria activa** (ej. de **07:00 a 23:00 COT**, 16 horas al día).
   - Consumo estimado: 16 horas/día × 31 días = **~496 horas/mes** (~66% de la cuota disponible), permitiendo que el backend repose durante la madrugada y garantizando disponibilidad inmediata durante la jornada operativa.

#### Matriz de Variables de Entorno de Producción

| Variable | Valor / Descripción | Sensible |
|---|---|:---:|
| `NODE_ENV` | `production` | No |
| `PORT` | `3000` (o asignado automáticamente por el proveedor) | No |
| `DATABASE_URL` | URI de conexión pooled de Neon (`postgresql://neondb_owner:...@...-pooler.c-2.us-east-2.aws.neon.tech/neondb?sslmode=require`) | **Sí** |
| `DATABASE_SSL` | `true` (habilita conexión segura TLS con validación de certificado CA `{ rejectUnauthorized: true }`) | No |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | `true` por defecto. Configurar en `false` únicamente si se utiliza un servidor PostgreSQL con certificado autofirmado. | No |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | String JSON de la clave privada de Firebase Admin en una sola línea (`{"type":"service_account",...}`) | **Sí** |
| `APP_ENCRYPTION_KEY` | Clave maestra AES-256-GCM de 32 bytes (64 caracteres hex, 44 caracteres base64 o 32 bytes UTF-8) para cifrado de PII en reposo (obligatoria en producción). | **Sí** |
| `APP_BLIND_INDEX_SALT` | Salt secreto (mínimo 16 caracteres) para el cálculo de blind indexes HMAC-SHA256 de campos sensibles (obligatorio en producción). | **Sí** |
| `ALLOWED_ORIGINS` | Orígenes autorizados separados por coma (ej. `https://app.<tu-dominio>.com,https://<project-id>.web.app,http://localhost:5173`). Soporta comodines `*` (ej. `https://mobile-collaborative-saving--*.web.app` o `https://*.web.app`) para canales de preview en Pull Requests. | No |
| `ENABLE_SWAGGER` | `false` (deshabilita la interfaz `/api` en producción para proteger esquemas y endpoints) | No |

#### Ciclo de Vida y Migraciones en Producción
1. **Sistema Único de Migraciones (TypeORM):** Todas las migraciones de esquema y datos residen en `backend/src/infrastructure/typeorm/migrations/` y se registran en la tabla `migrations`.
2. **Ejecución Automática en Arranque:** Al arrancar el servicio en producción (`npm run start:prod`), se ejecuta automáticamente `typeorm:migration:run:prod` para aplicar cualquier migración pendiente antes de que NestJS empiece a recibir tráfico.
3. **Escucha en `0.0.0.0`:** La API escucha en todas las interfaces para permitir que el reverse proxy del proveedor enrute las peticiones externas.

#### Verificación y Pruebas Post-Despliegue

Una vez desplegada la instancia, valida su funcionamiento y seguridad:

```bash
# 1. Health Check ultraligero para Keep-Alive (debe responder 200 OK en <100ms)
curl -i https://<TU-BACKEND-URL>/health

# 2. Endpoint raíz de saludo (debe responder 200 OK con 'Hello World!')
curl -i https://<TU-BACKEND-URL>/

# 3. Validación de correo (público con rate-limiting, debe responder 200 OK)
curl -i -X POST https://<TU-BACKEND-URL>/v2/auth/validate-email \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@collaborativesaving.com"}'

# 4. Verificación de seguridad en rutas protegidas (DEBE responder 401 Unauthorized)
curl -i https://<TU-BACKEND-URL>/members
```

### Despliegue del Frontend (Web y Mobile) en Firebase Hosting (Fase 6)

Los frontends Vue 3 (`frontend-v2` para Web y `frontend-mobile` para dispositivos móviles) se compilan como Single Page Applications (SPA) con Vite y se despliegan en **Firebase Hosting Multi-Site**, aprovechando la CDN global de Google Cloud, HTTPS automático y la autenticación centralizada con Firebase Auth.

#### 1. Configuración Multi-Sitio de Firebase Hosting

El proyecto cuenta con el manifiesto [`firebase.json`](../firebase.json) configurado con dos *targets*:
- **Target `web`:** Compila desde `frontend-v2/dist` (para acceso desktop/web principal).
- **Target `mobile-collaborative-saving`:** Compila desde `frontend-mobile/dist` (optimizado para navegación táctil/móvil; alias `mobile` mapeado en `.firebaserc`).
- **SPA Rewrites:** Todas las rutas dinámicas (`/**`) de ambos sitios se resuelven contra `/index.html`.
- **Cabeceras de Seguridad:** Incluyen `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy`.
- **Caché Inmutable:** Activos estáticos en `/assets/**` con `Cache-Control: public, max-age=31536000, immutable`.

#### 2. Variables de Entorno de Compilación

Durante el proceso de compilación (`npm run build`), Vite inyecta las siguientes variables:

| Variable | Descripción / Ejemplo | Aplica a |
|---|---|:---:|
| `VITE_API_URL` | URL pública del backend (ej. `https://collaborative-saving-backend.onrender.com`) | Web y Mobile |
| `VITE_API_VERSION` | Versión del API (ej. `v2`) | Web |
| `VITE_USE_MOCKS` | `false` en producción | Web y Mobile |
| `VITE_FIREBASE_API_KEY` | Clave de API de Firebase | Web y Mobile |
| `VITE_FIREBASE_AUTH_DOMAIN` | Dominio de autenticación de Firebase (ej. `<project-id>.firebaseapp.com`) | Web y Mobile |
| `VITE_FIREBASE_PROJECT_ID` | ID del proyecto de Firebase | Web y Mobile |
| `VITE_FIREBASE_STORAGE_BUCKET` | Bucket de almacenamiento (ej. `<project-id>.firebasestorage.app`) | Web y Mobile |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | ID de remitente de mensajería | Web y Mobile |
| `VITE_FIREBASE_APP_ID` | ID de aplicación web en Firebase | Web y Mobile |

#### 3. Configuración de Sitios y Subdominios en Hostinger

Para habilitar ambos sitios con sus respectivos subdominios:

1. **En Firebase Console (Multi-Site):**
   - El sitio web principal utiliza el sitio por defecto de Firebase (`collaborative-saving`).
   - Para el frontend móvil: Ve a **Hosting** -> Desplázate hacia abajo y haz clic en **Agregar otro sitio**.
   - Asigna el identificador del sitio móvil: `mobile-collaborative-saving`.

2. **Vincular Targets Locales con Firebase CLI:**
   ```bash
   npx firebase-tools target:apply hosting web collaborative-saving
   npx firebase-tools target:apply hosting mobile-collaborative-saving mobile-collaborative-saving
   ```

3. **En el panel de Hostinger (hPanel):**
   Accede a **Dominios** -> Selecciona tu dominio -> **Zona DNS** y crea los registros CNAME correspondientes:
   - **Para Web (`app.tudominio.com`):**
     - Tipo: `CNAME`
     - Nombre: `app`
     - Apunta a: `<project-id>.web.app.`
     - TTL: `300`
   - **Para Mobile (`m.tudominio.com` o `mobile.tudominio.com`):**
     - Tipo: `CNAME`
     - Nombre: `m` (o `mobile`)
     - Apunta a: `mobile-collaborative-saving.web.app.`
     - TTL: `300`

4. **Autorización en Firebase Authentication:**
   - En Firebase Console -> **Authentication** -> **Settings** -> **Authorized domains**.
   - Asegúrate de que tanto `app.tudominio.com` como `m.tudominio.com` figuren como dominios autorizados.

5. **Sincronización de CORS con el Backend:**
   - En Render / Cloud Run, actualiza `ALLOWED_ORIGINS` con ambos orígenes y comodines para previews si se requiere:
     ```bash
     ALLOWED_ORIGINS="https://app.tudominio.com,https://m.tudominio.com,https://<project-id>.web.app,https://mobile-collaborative-saving--*.web.app"
     ```

#### 4. Despliegue Manual con Firebase CLI

```bash
# Desplegar únicamente el frontend web
npm run deploy:app

# Desplegar únicamente el frontend móvil (vía script)
npm run deploy:mobile

# Desplegar únicamente el frontend móvil (vía Firebase CLI directo)
firebase deploy --only hosting:mobile-collaborative-saving

# Desplegar ambos simultáneamente
npm run deploy:all
```

#### 5. Automatización con GitHub Actions y Configuración de Secretos

El workflow [`.github/workflows/deploy-frontend.yml`](../.github/workflows/deploy-frontend.yml) automatiza la compilación y despliegue de ambos frontends.

> [!IMPORTANT]
> **Configuración del Secreto `FIREBASE_SERVICE_ACCOUNT` en GitHub:**
> Si en la ejecución de GitHub Actions se presenta el error:
> `Error: Input required and not supplied: firebaseServiceAccount`
>
> Significa que el secreto aún no ha sido cargado en el repositorio de GitHub. Para resolverlo:
> 1. En **Firebase Console**, ve a **Configuración del proyecto (⚙️)** -> **Cuentas de servicio** (Service accounts).
> 2. Haz clic en **Generar nueva clave privada** (Generate new private key) para descargar el archivo JSON de credenciales.
> 3. Abre tu repositorio en GitHub y ve a **Settings** -> **Secrets and variables** -> **Actions**.
> 4. Haz clic en **New repository secret**.
> 5. Nombre: `FIREBASE_SERVICE_ACCOUNT`.
> 6. Valor: Pega el contenido completo del archivo JSON generado en el paso 2 (inicia con `{"type": "service_account", ...}`).
> 7. Haz clic en **Add secret**. El workflow se re-ejecutará automáticamente en el siguiente push o PR.

## Observabilidad

Se utilizan los logs estructurados de NestJS y la consola de monitoreo de Neon / Cloud Logging.

## Gestión de Base de Datos

### Estructura de Carpetas

- **Ubicación:** `infra/database/`
- `scripts/`: Scripts de utilidad (seed, reseteo, cálculos puntuales, restauración).
- `backups/` (opcional/ignorado): Volcados de datos.

### Gestión de Backups y Recuperación ante Desastres (Neon Postgres)

> [!NOTE]
> La mitigación de pausa por inactividad de 7 días de **Supabase** quedó obsoleta tras la migración a **Neon Serverless Postgres** (`ADR-0014`), cuyo cómputo despierta automáticamente ante consultas. La mitigación de *cold starts* de **Render** ya está cubierta en **#270** mediante `GET /health`.

#### Automatización con GitHub Actions

El workflow [`.github/workflows/db-backup.yml`](../.github/workflows/db-backup.yml) genera respaldos automáticos de Neon Postgres:
- **Programación:** Todos los domingos a las `03:00 UTC` (`cron: '0 3 * * 0'`).
- **Ejecución manual:** Disponible mediante `workflow_dispatch` con el parámetro opcional `retention_days` (entero entre `1` y `90`, por defecto `30`).
- **Compatibilidad de versión:** Detecta automáticamente la versión mayor del servidor en Neon (`SHOW server_version_num`) e instala `postgresql-client-<MAJOR>` desde el repositorio oficial PGDG cuando es necesario para evitar errores de `server version mismatch`.
- **Nomenclatura:** `backup_neon_YYYYMMDD_HHMMSS.sql.gz.enc` junto con su archivo de verificación `backup_neon_YYYYMMDD_HHMMSS.sql.gz.enc.sha256`.

> [!CAUTION]
> **Cifrado obligatorio en repositorio público:** Al ser un repositorio público, cualquier usuario autenticado en GitHub puede descargar los *GitHub Actions Artifacts*. Por esta razón, el workflow **nunca** sube volcados `.sql` en texto plano: comprime con `gzip -9` y cifra con **AES-256-CBC + PBKDF2 (600,000 iteraciones)** antes de subir el artifact, valida el descifrado en memoria y borra el archivo sin cifrar inmediatamente. Si falta `DATABASE_URL` o `BACKUP_ENCRYPTION_KEY`, el workflow falla de forma segura (*fail-closed*).

#### Secretos Requeridos en GitHub Actions

Configura en **Settings → Secrets and variables → Actions**:

| Secreto | Descripción |
|---|---|
| `DATABASE_URL` | URI de conexión de producción de Neon Postgres (preferiblemente conexión directa sin pooler para `pg_dump`, con `sslmode=require`). |
| `BACKUP_ENCRYPTION_KEY` | Clave secreta de mínimo 32 caracteres para cifrado/descifrado AES-256. Generar con: `openssl rand -base64 32` (respaldar en un gestor de contraseñas seguro; sin ella no es posible restaurar los backups). |

#### Runbook de Recuperación ante Desastres (Restauración)

1. **Descargar el artifact:** En GitHub Actions → **Neon Postgres Automated Backup**, selecciona la ejecución deseada y descarga `neon-backup-<TIMESTAMP>`. Descomprime el `.zip` en un directorio seguro fuera del repositorio.
2. **Verificar integridad (SHA-256):**
   ```bash
   sha256sum -c backup_neon_YYYYMMDD_HHMMSS.sql.gz.enc.sha256
   ```
3. **Descifrar el respaldo:** (Introduce el valor de `BACKUP_ENCRYPTION_KEY` de tu gestor de contraseñas cuando `openssl` lo solicite.)
   ```bash
   openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 \
     -in backup_neon_YYYYMMDD_HHMMSS.sql.gz.enc \
     -out backup_neon.sql.gz
   gzip -t backup_neon.sql.gz
   ```
4. **Probar restauración en un branch temporal de Neon (Recomendado):** Crea un branch temporal en Neon Console y ejecuta la restauración contra ese entorno antes de tocar producción:
   ```bash
   gunzip -c backup_neon.sql.gz | psql "$TARGET_DATABASE_URL"
   ```
5. **Validar datos clave y limpiar:** Verifica conteo de registros y balance cero en `ledger_entries`, promueve/restaura en producción únicamente tras validar y elimina los archivos locales descifrados (`rm -f backup_neon.sql.gz`).

### Sistema de Migraciones y Versionamiento (TypeORM)

El versionamiento y trazabilidad de todos los cambios en la base de datos se gestiona de forma unificada mediante TypeORM (`backend/src/infrastructure/typeorm/migrations/`), registrando cada migración aplicada en la tabla `public.migrations`.

#### Comandos Disponibles

| Comando | Descripción |
|---|---|
| `npm run db:status` | Muestra el estado de cada migración TypeORM (aplicada o pendiente). |
| `npm run db:migrate` | Aplica todas las migraciones pendientes en desarrollo/local. |
| `cd backend && npm run typeorm:migration:run:prod` | Ejecuta migraciones compiladas en producción (invocado automáticamente por `npm run start:prod`). |
| `cd backend && npm run typeorm:migration:revert` | Revierte la última migración aplicada. |

También es posible ejecutar directamente el runner con una URL personalizada:
```bash
./infra/database/scripts/migrate.sh status "postgresql://..."
./infra/database/scripts/migrate.sh up "postgresql://..."
./infra/database/scripts/migrate.sh baseline "postgresql://..."
```

### Plan de Migración de Esquemas
Para realizar cambios en la estructura de la base de datos de manera segura:

1. **Crear Migración:** Generar un nuevo archivo `.sql` en `infra/database/migrations/` con un prefijo numérico secuencial (ej. `0006_add_new_table.sql`).
2. **Ambiente de Pruebas:** Aplicar la migración localmente con `npm run db:migrate` y verificar con `npm run db:status`.
3. **Validación de Atomicidad:** El runner ejecuta cada script dentro de una transacción (`BEGIN ... COMMIT`). Si una migración falla, se aplica `ROLLBACK` automático y no se registra en `schema_migrations`.
4. **Despliegue:** Al correr el flujo de despliegue (`deploy-schema.sh`), las migraciones previas se omiten automáticamente (`[OMITIDA]`) y solo se aplican las nuevas pendientes.
5. **Auditoría:** Es posible auditar el historial de migraciones en cualquier momento mediante SQL:
   ```sql
   SELECT * FROM public.schema_migrations ORDER BY applied_at;
   ```

## Docs relacionados

- [Arquitectura](./architecture.md)
- [Decisiones](./adrs/)
- [Desarrollo Frontend](./frontend/DEVELOPMENT.md) — Configuración de entorno y Vite.
- [Performance Frontend](./frontend/PERFORMANCE.md) — Optimizaciones y builds.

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

## Ambiente Intermedio (Staging) y Flujo de Promoción

El ambiente de **staging** permite validar cambios de punta a punta (nuevos endpoints, migraciones TypeORM y autenticación con Firebase Auth) **antes de aprobar y mergear un Pull Request a `main`**, manteniendo aislamiento total frente a los datos reales de producción y un costo de **\$0/mes**.

### Flujo de Promoción

```mermaid
flowchart LR
  FEAT["Rama feature/* o fix/*"] -->|PR Preview| PRENV["Firebase Hosting Preview\n(VITE_API_URL_STAGING)"]
  FEAT -->|Push / Merge a staging| STG["Rama staging"]
  STG -->|Auto-deploy Render Free| BES["collaborative-saving-backend-staging\n(ENABLE_SWAGGER=true)"]
  STG -->|deploy-frontend.yml| FBS["Firebase Hosting\nCanal 'staging' (30d)"]
  PRENV -->|HTTPS + CORS| BES
  FBS -->|HTTPS + CORS| BES
  BES -->|SSL Pooled| DBS[("Neon Postgres\nBranch: staging")]
  STG -->|PR validado a main| MAIN["Rama main (Producción)"]
```

### Componentes del Ambiente Staging

#### 1. Base de Datos Aislada (Neon Postgres Branch `staging`)

1. En **Neon Console**, crea un branch llamado `staging` a partir del branch principal (`main`) o desde un esquema limpio con datos semilla.
2. **Anonimización / Datos de Prueba:** Reemplaza o anonimiza cualquier dato personal (PII) en el branch `staging` antes de usarlo para pruebas funcionales. Nunca apuntes el backend de staging ni los previews de PR a la `DATABASE_URL` de producción.
3. Copia la URI pooled (`-pooler`, `sslmode=require`) del branch `staging` para configurarla en Render.

#### 2. Backend Staging en Render (Presupuesto \$0)

El manifiesto [`render.yaml`](../render.yaml) define dos servicios web independientes:
- `collaborative-saving-backend` → `branch: main`, `ENABLE_SWAGGER: "false"`.
- `collaborative-saving-backend-staging` → `branch: staging`, `ENABLE_SWAGGER: "true"`, `ALLOWED_ORIGINS` habilitando los comodines `https://collaborative-saving--*.web.app` y `https://mobile-collaborative-saving--*.web.app`.

Ambas instancias ejecutan `NODE_ENV=production` para validar Helmet, cifrado PII (`APP_ENCRYPTION_KEY` y `APP_BLIND_INDEX_SALT`) y CORS estricto bajo las mismas reglas de producción. Al arrancar (`npm run start:prod`), Render aplica automáticamente las migraciones TypeORM pendientes contra la BD de staging.

**Estimación de cuota gratuita en Render (750 h/mes):**
- **Producción** (con monitor keep-alive 07:00–23:00 COT): ~496 h/mes.
- **Staging** (**sin** monitor keep-alive; se suspende tras 15 min de inactividad): ~20–40 h/mes bajo uso típico de QA/PRs.
- **Total estimado:** ~516–536 h/mes (**~69–71%** de la cuota gratuita).

#### 3. Frontends Staging y PR Previews (Firebase Hosting)

El workflow [`.github/workflows/deploy-frontend.yml`](../.github/workflows/deploy-frontend.yml) gestiona tres modos:
- **`preview` (`pull_request` hacia `main` o `staging`):** Compila ambos frontends apuntando a `VITE_API_URL_STAGING` y despliega canales efímeros por PR.
- **`staging` (`push` a `staging` o `workflow_dispatch` con `target_env: staging`):** Compila ambos frontends apuntando a `VITE_API_URL_STAGING` y despliega en el canal persistente `staging` (`expires: 30d`, renovado automáticamente en cada push).
- **`production` (`push` a `main` o `workflow_dispatch` con `target_env: production` en `main`):** Compila con `VITE_API_URL` y despliega en el canal `live`.

> [!NOTE]
> Mientras el secreto `VITE_API_URL_STAGING` no sea cargado en GitHub Secrets, el workflow emite una advertencia (`::warning::`) y usa temporalmente `VITE_API_URL` como fallback para no interrumpir previews existentes.

#### 4. Matriz de Secretos y Variables por Ambiente

| Variable / Secreto | Dónde se configura | Producción (`main`) | Staging / Previews (`staging` / PR) |
|---|---|---|---|
| `VITE_API_URL` | GitHub Actions Secrets | URL backend prod en Render | *(solo fallback si falta la de staging)* |
| `VITE_API_URL_STAGING` | GitHub Actions Secrets | No aplica | URL de `collaborative-saving-backend-staging` |
| `DATABASE_URL` | Render (por servicio) | URI pooled branch `main` | URI pooled branch `staging` |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Render (por servicio) | JSON Admin SDK | JSON Admin SDK |
| `APP_ENCRYPTION_KEY` | Render (por servicio) | Clave 32 bytes prod | Clave 32 bytes independiente de staging |
| `APP_BLIND_INDEX_SALT` | Render (por servicio) | Salt ≥16 chars prod | Salt ≥16 chars independiente de staging |
| `ENABLE_SWAGGER` | `render.yaml` | `"false"` | `"true"` (habilita `/api` para QA) |
| `ALLOWED_ORIGINS` | `render.yaml` | Dominios prod + comodines preview | Comodines `*.web.app` + `localhost` |

#### 5. Autorización de Dominios en Firebase Auth (GCP IAM)

Para evitar errores `UNAUTHORIZED_DOMAIN` durante el inicio de sesión con Magic Link en los canales `staging` y previews efímeros de PR:
1. En **Google Cloud Console → IAM & Admin → IAM**, asigna el rol **`Firebase Authentication Admin` (`roles/firebaseauth.admin`)** a la cuenta de servicio usada en el secreto `FIREBASE_SERVICE_ACCOUNT`.
2. Con este permiso, [`.github/scripts/authorize-firebase-preview-domains.mjs`](../.github/scripts/authorize-firebase-preview-domains.mjs) añade automáticamente los hostnames de cada preview y del canal `staging` a *Authorized domains* vía Identity Toolkit Admin API v2.
3. Opcionalmente, puedes pre-registrar los dominios fijos del canal `staging` de forma manual en **Firebase Console → Authentication → Settings → Authorized domains**.

## Observabilidad

Se utilizan los logs estructurados de NestJS y la consola de monitoreo de Neon / Cloud Logging.

## Gestión de Base de Datos

### Estructura de Carpetas

- **Ubicación:** `infra/database/`
- `scripts/`: Scripts de utilidad (seed, reseteo, cálculos puntuales, restauración).
- `backups/` (opcional/ignorado): Volcados de datos.

### Gestión de Backups

#### Convenciones
Los backups deben nombrarse siguiendo el patrón: `backup_restored_db_feb21_YYYYMMDD.sql`.

#### Creación
Para generar un backup completo (esquema + datos) desde la terminal:
```bash
export PGPASSWORD='tu_password'
pg_dump -h localhost -p 5432 -U postgres -d restored_db_feb21 -f "infra/database/backup_restored_db_feb21_$(date +%Y%m%d).sql"
unset PGPASSWORD
```

#### Restauración
Para restaurar un backup en una base de datos limpia:
```bash
export PGPASSWORD='tu_password'
psql -h localhost -p 5432 -U postgres -d restored_db_feb21 -f "infra/database/nombre_del_backup.sql"
unset PGPASSWORD
```

### Automatización de Backups
Se recomienda configurar una tarea programada (cron job) en el servidor de base de datos o mediante un GitHub Action que realice el `pg_dump` semanalmente y lo almacene en un almacenamiento seguro (S3, Google Drive, etc.).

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

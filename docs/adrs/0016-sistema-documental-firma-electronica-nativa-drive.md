# ADR-0016: Sistema Documental, Firma Electrónica Nativa (PAdES/SHA-256) y Archivado en Google Drive

## Estado

Aceptado

## Contexto

La operación del fondo de ahorro colaborativo requiere generar, parametrizar, firmar electrónicamente y custodiar cuatro documentos oficiales vinculados a los ciclos de crédito y de asamblea ([Épica #412](https://github.com/fabian-martinez/collaborative-saving/issues/412)):

1. **Informe de Desembolso, Consolidación y Plan de Pagos** (con opción de amortización alemana y Cuota 1 de Ajuste a múltiplos exactos de \$100 COP).
2. **Pagaré en Blanco + Carta de Instrucciones** (PDF independiente generado junto al Informe de Plan de Pagos).
3. **Paz y Salvo de Crédito** (emitido automáticamente al liquidar un crédito a saldo \$0, excluyendo cierres por refinanciación).
4. **Reporte Financiero de Cierre de Reunión** (resumen ejecutivo del fondo, revaluación, cartera y movimientos de la reunión).

Previamente se habían planificado los issues [\#142](https://github.com/fabian-martinez/collaborative-saving/issues/142) y [\#143](https://github.com/fabian-martinez/collaborative-saving/issues/143) para adoptar **DocuSeal**. Sin embargo, al evaluar su viabilidad técnica y financiera frente a la infraestructura actual a costo **\$0/mes** (Render Free 512 MB RAM + Neon Serverless Postgres 512 MB + Firebase Auth + Firebase Hosting), surgieron restricciones determinantes:

1. **Restricciones de DocuSeal Cloud gratuito**: Bloquea el acceso al API REST programático, webhooks y el SDK embebido (`<DocusealForm>`), exigiendo un plan Pro pago (\$20/usuario/mes + ~\$0.20 por documento completado vía API).
2. **Sobrecosto operativo de DocuSeal Self-Hosted**: Requiere mantener y desplegar un servicio adicional con almacenamiento persistente y configuración SMTP externa, consumiendo recursos fuera del presupuesto actual de \$0/mes en Render Free (512 MB RAM y 750 h/mes compartidas).
3. **Mismo nivel probatorio en firmas no certificadas por entidad pública**: Un DocuSeal self-hosted no utiliza una entidad certificadora gubernamental de pago, sino un certificado propio del servidor más un registro de auditoría, equivalente jurídicamente a una firma electrónica propia bajo la **Ley 527 de 1999 y el Decreto 2364 de 2012 (Colombia)**.
4. **Límites de almacenamiento en Neon Free (512 MB)**: No es viable almacenar archivos PDF binarios (`BYTEA`) dentro de PostgreSQL.

### Opciones consideradas

- **Motor Propio 100% Nativo en NestJS + PAdES/`SHA-256` + Google Drive (Elegida)**: Aprovecha la autenticación existente con **Firebase Auth**, persiste únicamente snapshots estructurados (`JSONB`) y trazabilidad de firmas en **Neon Postgres**, genera PDFs ligeros en Node.js (`pdfmake`/`pdfkit`, `<30 MB` RAM), sella el PDF final con certificado X.509 propio del fondo y almacena los archivos en una cuenta central de **Google Drive** (15 GB gratuitos).
- **DocuSeal Cloud (Gratis / Pro)**: El plan gratuito no soporta API ni formularios embebidos; el plan Pro rompe el objetivo de costo \$0/mes del proyecto.
- **DocuSeal Self-Hosted (Docker / Cloud Run)**: Incluye API y webhooks open-source, pero añade complejidad de despliegue, mantenimiento de un contenedor adicional, base de datos/storage extra y configuración SMTP sin aportar mayor validez jurídica frente al motor nativo.

## Decisión

Se adopta un **Sistema Documental y Motor de Firma Electrónica 100% Nativo**, reemplazando los issues [\#142](https://github.com/fabian-martinez/collaborative-saving/issues/142) y [\#143](https://github.com/fabian-martinez/collaborative-saving/issues/143):

1. **Arquitectura Hexagonal y Tokens Centralizados**:
   - Nuevas tablas `fund_settings`, `documents` y `document_signatures`, más las columnas `co_debtor_member_id` y `first_payment_adjustment_principal` en `loans`.
   - Separación explícita entre la **Junta Directiva** (Presidente, Tesorero y Secretario en `fund_settings`) y los roles de permisos técnicos (`admin`, `treasurer`, `member`).
   - Puertos `DOCUMENT_REPOSITORY`, `FUND_SETTINGS_REPOSITORY`, `CRYPTO_PDF_SIGNER_PORT` y `CLOUD_DOCUMENT_STORAGE_PORT` centralizados en `backend/src/domain/constants/injection-tokens.ts`.
2. **Generación PDF Ligera (Sin Headless Browser)**:
   - Renderizado declarativo en Node.js (`pdfmake` / `pdfkit`, `<30 MB` RAM) evitando Puppeteer/Chromium en Render Free.
   - Sin columnas `BYTEA` en PostgreSQL; se persiste `payload_snapshot` (`JSONB`) inmutable.
3. **Firma Electrónica Nativa (Ley 527 / Decreto 2364)**:
   - Cada firmante (Socio Titular, Codeudor Solidario socio activo opcional, Tesorero, Presidente o Secretario) firma desde su sesión autenticada en **Firebase Auth** (web `frontend-v2` o app móvil `frontend-mobile`).
   - Se registra `firebase_uid`, correo verificado, IP, `User-Agent`, fecha/hora UTC y hash `SHA-256` en `document_signatures` y `audit_logs`.
   - Al completarse el 100% de las firmas, el PDF queda inmutable (`SIGNED`), recibe una Constancia de Auditoría y un sello criptográfico **PAdES / `SHA-256`** con certificado propio del fondo (`DOCUMENT_SIGNING_CERT_BASE64`).
   - Mientras falten firmas, cualquier firmante puede rechazar con motivo obligatorio y Tesorería/Admin puede regenerar (`version + 1`, marcando la anterior como `SUPERSEDED`) o anular (`CANCELLED`).
4. **Custodia Centralizada en Google Drive (OAuth2 `drive.file`)**:
   - Conexión OAuth2 única desde `SettingsView.vue` con refresh token cifrado en reposo (AES-256-GCM vía `APP_ENCRYPTION_KEY`).
   - Jerarquía automática organizada por **Año Fiscal**: `{Carpeta Raíz}/{Año}/Reuniones/{YYYY-MM - Reunión #N}/` y `{Carpeta Raíz}/{Año}/Créditos/{Nombre Socio}/{Tipo - LoanID}/`.
   - El PDF se sube al emitirse con prefijo `[PENDIENTE]` y se actualiza/renombra **in-place** (mismo `drive_file_id`) a `[FIRMADO]` al completarse las firmas.
5. **Notificaciones a Costo \$0**:
   - Bandeja interna en `frontend-v2` y `frontend-mobile`, complementada con botón para compartir enlace directo (con deep-link) por **WhatsApp (`wa.me`)** o copiar link, sin requerir servidor SMTP ni envíos automáticos de correo.

## Consecuencias

### Más fácil

- **Costo \$0/mes garantizado**: Cero servidores adicionales y cero tarifas por documento firmado.
- **Control total de UX e integración contable**: El cierre del 100% de firmas del *Informe de Plan de Pagos* actualiza automáticamente `term`, `co_debtor_member_id`, `first_payment_adjustment_principal` y `monthly_payment_amount` del préstamo; la liquidación a \$0 emite el *Paz y Salvo* y el cierre de reunión genera el *Reporte Financiero*.
- **Protección de cuota de Neon Postgres**: Los archivos binarios viven exclusivamente en Google Drive con historial nativo de versiones.
- **Experiencia nativa para socios**: Firma directa en `frontend-mobile` desde deep-link compartido por WhatsApp tras autenticación con Magic Link.

### Más difícil

- **Mantenimiento interno de plantillas PDF y certificado X.509**: Los cambios de diseño legal o contable de los 4 formatos deben mantenerse y probarse en código backend (mitigado con cláusulas editables de Pagaré en `fund_settings` y pruebas unitarias `>= 90%`).
- **Renovación/revocación de OAuth2 de Google Drive**: Si el propietario de la cuenta Google revoca el acceso o cambia contraseña, el administrador deberá reconectar la cuenta desde `SettingsView.vue` (en apps OAuth externas en modo *testing*, los refresh tokens expiran a los 7 días salvo publicación en modo producción).
- **Gestión manual de avisos externos**: Al no integrar SMTP automático, los recordatorios a firmantes dependen de la bandeja in-app y el envío del link por WhatsApp.

### Revisitar cuando

- Se requiera firma digital certificada ante una **Entidad de Certificación Digital acreditada por ONAC** (ej. para cobro jurídico masivo o requisitos regulatorios externos).
- El fondo supere ampliamente la capacidad gratuita de Google Drive (15 GB) o adopte arquitectura multi-tenancy donde cada fondo deba conectar almacenamiento y certificado de firma aislados.

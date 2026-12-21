---
trigger: always_on
---

# Regla de Evidencia Visual en Issues de Frontend

## Alcance

Aplica de forma **obligatoria** a todo reporte o historia de usuario en GitHub Issues que involucre cambios visuales o de experiencia de usuario en:

- `frontend-v2` (panel administrativo)
- `frontend-mobile` (portal del socio / CustomerUI)

Incluye bugs visuales, mejoras de UX/accesibilidad, ajustes de layout, nuevas pantallas y modificaciones sobre vistas o componentes existentes.

## Requisitos de la imagen

1. **Origen visual:**
   - Si la vista ya existe: captura real anotada (o comparativa *antes / después*).
   - Si la funcionalidad es nueva: mockup fiel al sistema de diseño ([`docs/design.md`](../../docs/design.md), Tailwind CSS v4 + DaisyUI en `frontend-v2` o estilo slate/emerald en `frontend-mobile`).
2. **Resaltado explícito del cambio:**
   - Marcar claramente las zonas nuevas o afectadas mediante recuadros/bordes de alto contraste, badges numerados (`①`, `②`, `③`), flechas o etiquetas (ej. `NUEVO`, `AJUSTE`, `ANTES / DESPUÉS`).
   - Incluir una leyenda breve en la propia imagen o en el cuerpo del issue explicando cada marcador.
3. **Privacidad y seguridad:**
   - Usar únicamente datos ficticios o anonimizados.
   - **Nunca** exponer datos personales reales de socios (PII), correos reales, credenciales, tokens ni capturas de `.env`.

## Alojamiento y embebido en GitHub Markdown

### Flujo para agentes de IA y CLI (`gdrive`)

1. Generar el PNG en alta resolución (ej. `deviceScaleFactor: 2` con Playwright) en una carpeta temporal fuera del repositorio (scratch).
2. Subir el archivo a la carpeta compartida de Google Drive **`collaborative-saving-issue-assets`**:
   - **Folder ID:** `1NrQcQSz1ePc8h7DG5nAZy4St8VUwfm4j`
   - **Enlace:** https://drive.google.com/drive/folders/1NrQcQSz1ePc8h7DG5nAZy4St8VUwfm4j
3. Asegurar permiso público de solo lectura por enlace (`--type anyone --role reader`) en la carpeta o archivo (las subidas dentro de la carpeta heredan este permiso).
4. Verificar antes de enlazar que la URL directa responda HTTP `200` con `Content-Type: image/*` (preferir `https://lh3.googleusercontent.com/d/<FILE_ID>`; alternativa: `https://drive.google.com/thumbnail?id=<FILE_ID>&sz=w1600`).
5. Incrustar la imagen en el cuerpo del issue usando este bloque:

```markdown
## 🖼️ Vista Previa del Cambio (Frontend)

![Descripción clara del cambio resaltado](https://lh3.googleusercontent.com/d/<FILE_ID>)

> 📎 [Ver imagen en tamaño completo en Google Drive](https://drive.google.com/file/d/<FILE_ID>/view)
```

### Flujo manual desde GitHub Web

- Arrastrar y soltar la imagen directamente en el editor del issue (adjunto nativo `user-attachments` de GitHub) o subirla a la carpeta de Google Drive `collaborative-saving-issue-assets` con el bloque Markdown anterior.

### Restricciones

- **Nunca** usar rutas locales (`file:///...`) ni rutas absolutas del equipo en los issues.
- **Nunca** commitear imágenes de issues dentro de `main` ni de ramas de código.

## Checklist antes de publicar o actualizar un issue de frontend

- [ ] La imagen muestra la vista afectada o el mockup fiel de la nueva funcionalidad.
- [ ] El cambio o defecto está claramente resaltado con marcas visuales y leyenda.
- [ ] No contiene PII real ni información sensible.
- [ ] La URL embebida carga correctamente en GitHub (adjunto nativo o `200 image/*` en Drive) y cuenta con enlace de respaldo si usa Google Drive.

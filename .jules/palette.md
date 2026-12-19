## 2024-05-24 - Accessibility standards for disabled buttons
**Learning:** Native HTML \`title\` attributes do not appear when placed on disabled buttons (e.g. \`<button disabled>\`) because disabled elements do not receive mouse or pointer events in most major browsers. To ensure that tooltips explaining the disabled state are accessible, the tooltip container (e.g. DaisyUI's \`.tooltip\` class) should wrap the button, so that hover events trigger on the wrapper instead.
**Action:** When adding tooltips to buttons that can enter a disabled state, wrap the button in an element with a tooltip class or implement the tooltip on an outer \`div\` or \`span\` wrapper to guarantee it remains visible when the button itself is disabled.
## 2026-05-18 - Vanguard package updates\n **Learning:** Avoid blind pnpm update, targeted patches by overriding pnpm config in package.json helps resolve deep subdependencies safely without altering lockfiles extensively for unrelated dependencies.\n **Action:** Use pnpm overrides in package.json for patching transitive dependency vulnerabilities.

## 2024-05-25 - Added ARIA labels to emoji-based mobile action buttons
**Learning:** In mobile views specifically (e.g., within `md:hidden` blocks), action buttons often rely entirely on emojis (like ✏️ for Edit or 🗑️ for Delete) to save space. While visually intuitive, these lack accessible names for screen readers, meaning users hear the emoji name rather than the action.
**Action:** When designing or refactoring responsive layouts that swap text buttons for emoji/icon-only buttons on smaller screens, always ensure the mobile variants include descriptive `aria-label` attributes to maintain accessibility parity with the desktop view.
## 2024-06-01 - Add aria-label to DaisyUI modal backdrop close buttons
**Learning:** In DaisyUI modals, the common pattern `<form method="dialog" class="modal-backdrop"><button>close</button></form>` provides an accessible way to close the modal when clicking outside of it. However, the inner button text ("close") is visually hidden and may not be sufficiently localized or descriptive for screen reader users in a non-English application.
**Action:** When using the DaisyUI modal backdrop pattern, always ensure the inner button has a descriptive and localized `aria-label` (e.g., `aria-label="Cerrar modal"`) to provide clear context for assistive technologies.
## 2024-06-29 - Add aria-label to DaisyUI modal top-right close buttons
**Learning:** In frontend-v2 DaisyUI modals, explicit top-right '✕' close buttons (typically utilizing `btn-circle`) lack accessible names by default. Screen readers will typically just announce "times" or "button".
**Action:** Always add an explicit `aria-label` (e.g., `aria-label="Cerrar modal"`) to these buttons to ensure screen reader accessibility.
## 2024-06-22 - Keyboard accessibility for custom div buttons
**Learning:** When using custom `div` elements as interactive buttons (e.g., mobile swipeable row components), they lack default keyboard accessibility, meaning screen reader users and keyboard-only users cannot activate them.
**Action:** Ensure full keyboard accessibility by adding `role="button"`, `tabindex="0"`, `:aria-expanded` (if they toggle content), and explicit `@keydown.enter.prevent` and `@keydown.space.prevent` event handlers pointing to the exact same function as the `@click` handler.
## 2024-07-13 - Add aria-label to DaisyUI icon-only dropdown triggers
**Learning:** DaisyUI dropdown triggers often use an icon-only `<div role="button">` (like 3 vertical dots) that lacks an accessible name by default. Screen readers will just announce "button" without context of what it does.
**Action:** When using icon-only generic elements as buttons or dropdown triggers, always add an explicit `aria-label` (e.g., `aria-label="Opciones"`) to provide context for screen reader users.
## 2026-12-16 - Disambiguate table row action labels and avoid window.confirm() for financial deletions
**Learning:** Repeated icon-only row actions (`Editar pago` / `Eliminar pago`) sound identical to screen readers when navigating tables, and native `window.confirm()` blocks the thread with generic `OK/Cancel` buttons while risking `undefined` interpolations.
**Action:** Include the row entity's display name in each action button's `aria-label` (with a safe fallback), use native `<dialog>` with `showModal()` and explicit destructive button labels (`Eliminar pago` / `Cancelar`), and handle `@close`/`@cancel` so `Escape` resets modal state cleanly.
## 2026-12-19 - Native button receipt rows, BottomSheet dialog ARIA, and light-mode Badge contrast in frontend-mobile
**Learning:** Clickable `<div @click>` list rows exclude keyboard users, `BottomSheet` overlays lacked `role="dialog"`/`Escape` handling and `44x44px` close targets, and `*-400` badge text classes fail WCAG AA contrast in light mode while raw emojis (`✅`) clutter screen-reader output.
**Action:** Render tappable list rows as `<button type="button">` with privacy-aware `aria-label`s and `focus-visible` rings, provide `role="dialog"`, `aria-modal="true"`, `Escape` close, and `min-h-11 min-w-11` close controls on sheets, pair `text-*-700/800` with `dark:text-*-400` in badges, and replace status emojis with Iconoir icons (`aria-hidden="true"`).


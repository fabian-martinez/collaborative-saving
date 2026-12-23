/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import OperationGuard from '../src/shared/components/OperationGuard.vue'
import {
  MOBILE_MEDIA_QUERY,
  TABLET_MEDIA_QUERY,
  DESKTOP_MEDIA_QUERY,
  COARSE_POINTER_MEDIA_QUERY,
} from '../src/shared/composables/useDeviceCapabilities'

function mockViewport(matches: Record<string, boolean>) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) =>
      ({
        media: query,
        matches: Boolean(matches[query]),
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => true,
      }) as unknown as MediaQueryList,
  })
}

describe('OperationGuard.vue', () => {
  const originalMatchMedia = window.matchMedia

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    })
  })

  it('renders protected content normally on desktop and tablet when minDevice is tablet', () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: true,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true,
    })

    const wrapper = mount(OperationGuard, {
      props: { operationName: 'Crear reunión' },
      slots: {
        default: '<button type="button" data-test="action">Crear reunión</button>',
      },
    })

    expect(wrapper.find('[data-test="action"]').exists()).toBe(true)
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })

  it('replaces protected content with default generic title and reason on mobile when operationName is omitted', () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true,
    })

    const wrapper = mount(OperationGuard, {
      slots: {
        default: '<button type="button" data-test="action">Acción</button>',
      },
    })

    expect(wrapper.find('[data-test="action"]').exists()).toBe(false)
    const status = wrapper.find('[role="status"]')
    expect(status.exists()).toBe(true)
    expect(status.text()).toContain('Operación restringida en dispositivo móvil')
    expect(status.text()).toContain('esta operación solo está disponible en iPad/Tablet o computador de escritorio')
  })

  it('replaces protected content with custom title, compact layout, and operationName on mobile', () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true,
    })

    const wrapper = mount(OperationGuard, {
      props: {
        operationName: 'Crear reunión',
        title: 'Título personalizado',
        compact: true,
      },
      slots: {
        default: '<button type="button" data-test="action">Crear reunión</button>',
      },
    })

    const status = wrapper.find('[role="status"]')
    expect(status.exists()).toBe(true)
    expect(status.classes()).toContain('p-3')
    expect(status.text()).toContain('Título personalizado')
    expect(status.text()).toContain('"Crear reunión"')
  })

  it('supports custom fallback slot in replace mode on mobile', () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
    })

    const wrapper = mount(OperationGuard, {
      slots: {
        default: '<div data-test="edit">Editor</div>',
        fallback: '<div data-test="readonly">Solo consulta</div>',
      },
    })

    expect(wrapper.find('[data-test="edit"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="readonly"]').exists()).toBe(true)
  })

  it('renders banner notice plus default read-only content in banner mode on mobile', () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
    })

    const wrapper = mount(OperationGuard, {
      props: {
        mode: 'banner',
        operationName: 'Asamblea Activa',
        reason: 'Modo monitor activo en móvil.',
      },
      slots: {
        default: '<section data-test="monitor">Resumen en vivo</section>',
      },
    })

    const status = wrapper.find('[role="status"]')
    expect(status.classes()).toContain('p-4')
    expect(status.text()).toContain('Asamblea Activa no disponible en móvil')
    expect(status.text()).toContain('Modo monitor activo en móvil.')
    expect(wrapper.find('[data-test="monitor"]').exists()).toBe(true)
  })

  it('renders compact banner notice plus custom fallback slot in banner mode on mobile', () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
    })

    const wrapper = mount(OperationGuard, {
      props: {
        mode: 'banner',
        compact: true,
      },
      slots: {
        default: '<section data-test="editable">Editable</section>',
        fallback: '<section data-test="fallback-monitor">Monitor compacto</section>',
      },
    })

    expect(wrapper.find('[role="status"]').classes()).toContain('p-3')
    expect(wrapper.find('[data-test="editable"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="fallback-monitor"]').exists()).toBe(true)
  })

  it('passes disabled=true to default slot in disable mode on mobile', () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
    })

    const wrapper = mount(OperationGuard, {
      props: { mode: 'disable' },
      slots: {
        default: `
          <template #default="{ disabled }">
            <button type="button" :disabled="disabled" data-test="guarded-btn">Guardar</button>
          </template>
        `,
      },
    })

    const button = wrapper.find('[data-test="guarded-btn"]')
    expect(button.exists()).toBe(true)
    expect(button.attributes('disabled')).toBeDefined()
  })

  it('renders nothing in hide mode on mobile', () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
    })

    const wrapper = mount(OperationGuard, {
      props: { mode: 'hide' },
      slots: {
        default: '<button type="button" data-test="delete-btn">Eliminar</button>',
      },
    })

    expect(wrapper.find('[data-test="delete-btn"]').exists()).toBe(false)
    expect(wrapper.text().trim()).toBe('')
  })

  it('restricts tablet and allows desktop when minDevice is desktop', () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: true,
      [DESKTOP_MEDIA_QUERY]: false,
    })

    const tabletWrapper = mount(OperationGuard, {
      props: { minDevice: 'desktop', operationName: 'Exportación masiva' },
      slots: {
        default: '<button type="button" data-test="export">Exportar</button>',
      },
    })

    expect(tabletWrapper.find('[data-test="export"]').exists()).toBe(false)
    expect(tabletWrapper.find('[role="status"]').text()).toContain('computador de escritorio')

    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: true,
    })

    const desktopWrapper = mount(OperationGuard, {
      props: { minDevice: 'desktop', operationName: 'Exportación masiva' },
      slots: {
        default: '<button type="button" data-test="export">Exportar</button>',
      },
    })

    expect(desktopWrapper.find('[data-test="export"]').exists()).toBe(true)
    expect(desktopWrapper.find('[role="status"]').exists()).toBe(false)
  })
})

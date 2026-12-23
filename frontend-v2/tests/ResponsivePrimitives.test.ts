/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'
import DataTable from '../src/shared/components/DataTable.vue'
import FilterBar from '../src/shared/components/FilterBar.vue'
import Tabs from '../src/shared/components/Tabs.vue'
import Pagination from '../src/shared/components/Pagination.vue'
import Modal from '../src/shared/components/Modal.vue'
import {
  MOBILE_MEDIA_QUERY,
  TABLET_MEDIA_QUERY,
  DESKTOP_MEDIA_QUERY,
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

describe('Responsive Shared Primitives', () => {
  const originalMatchMedia = window.matchMedia
  const originalResizeObserver = globalThis.ResizeObserver

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    })
    globalThis.ResizeObserver = originalResizeObserver
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe('DataTable.vue', () => {
    const columns = [
      { key: 'name', label: 'Nombre' },
      { key: 'amount', label: 'Monto', format: 'currency' as const },
      { key: 'date', label: 'Fecha', format: 'date' as const },
      { key: 'datetime', label: 'Registro', format: 'datetime' as const },
      { key: 'count', label: 'Cantidad', format: 'number' as const },
      { key: 'rate', label: 'Tasa', format: 'percentage' as const },
      { key: 'optional', label: 'Nota' },
    ]
    const rows = [
      {
        id: '1',
        name: 'Ana Pérez',
        amount: 150000,
        date: '2026-12-20T00:00:00.000Z',
        datetime: '2026-12-20T14:30:00.000Z',
        count: 12,
        rate: 0.025,
        optional: null,
      },
      {
        id: '2',
        name: 'Carlos Gómez',
        amount: 250000,
        date: '2026-12-21T00:00:00.000Z',
        datetime: '2026-12-21T16:00:00.000Z',
        count: 5,
        rate: 0.03,
        optional: 'VIP',
      },
    ]

    it('renders accessible table region, formats all column types, supports rowKey function and actions slot', () => {
      mockViewport({ [DESKTOP_MEDIA_QUERY]: true })

      const wrapper = mount(DataTable, {
        props: {
          data: rows,
          columns,
          actions: true,
          rowKey: (item: (typeof rows)[number]) => `row-${item.id}`,
          tableLabel: 'Socios activos',
        },
        slots: {
          actions: '<button type="button" data-test="row-action">Ver</button>',
        },
      })

      const region = wrapper.find('[role="region"]')
      expect(region.exists()).toBe(true)
      expect(region.attributes('tabindex')).toBe('0')
      expect(region.attributes('aria-label')).toBe('Socios activos')
      expect(region.classes()).toContain('data-table-responsive')

      const firstRowCells = wrapper.findAll('tbody tr:first-child td')
      expect(firstRowCells[0].attributes('data-label')).toBe('Nombre')
      expect(firstRowCells[6].text()).toBe('-')
      expect(firstRowCells[7].attributes('data-label')).toBe('Acciones')
      expect(wrapper.findAll('[data-test="row-action"]')).toHaveLength(2)
    })

    it('renders empty state in table mode, scroll mode, and fallback index keys when rowKey is omitted', () => {
      mockViewport({ [DESKTOP_MEDIA_QUERY]: true })

      const emptyWrapper = mount(DataTable, {
        props: {
          data: [],
          columns: [{ key: 'name', label: 'Nombre' }],
          emptyMessage: 'Sin resultados',
          responsiveMode: 'scroll',
        },
      })

      expect(emptyWrapper.find('[role="region"]').classes()).not.toContain('data-table-responsive')
      expect(emptyWrapper.text()).toContain('Sin resultados')

      const indexKeyWrapper = mount(DataTable, {
        props: {
          data: [{ name: 'Sin ID' }],
          columns: [{ key: 'name', label: 'Nombre' }],
        },
      })
      expect(indexKeyWrapper.text()).toContain('Sin ID')
    })

    it('renders custom #mobile-card slot and empty state on mobile without duplicating table DOM', () => {
      mockViewport({
        [MOBILE_MEDIA_QUERY]: true,
        [TABLET_MEDIA_QUERY]: false,
        [DESKTOP_MEDIA_QUERY]: false,
      })

      const wrapper = mount(DataTable, {
        props: {
          data: rows,
          columns: [{ key: 'name', label: 'Nombre' }],
          rowKey: 'id',
        },
        slots: {
          'mobile-card': `
            <template #mobile-card="{ item }">
              <article data-test="custom-card">{{ item.name }}</article>
            </template>
          `,
        },
      })

      expect(wrapper.find('table').exists()).toBe(false)
      const cards = wrapper.findAll('[data-test="custom-card"]')
      expect(cards).toHaveLength(2)
      expect(cards[0].text()).toBe('Ana Pérez')

      const emptyMobileWrapper = mount(DataTable, {
        props: {
          data: [],
          columns: [{ key: 'name', label: 'Nombre' }],
          emptyMessage: 'Vacío en móvil',
        },
        slots: {
          'mobile-card': '<article>Card</article>',
        },
      })
      expect(emptyMobileWrapper.text()).toContain('Vacío en móvil')
    })
  })

  describe('FilterBar.vue', () => {
    it('loads filters from URL, updates all controls, debounces search, and clears URL query params', async () => {
      vi.useFakeTimers()

      const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/', component: { template: '<div />' } }],
      })
      await router.push('/?type=purchase&meetingId=m-1&startDate=2026-01-01&endDate=2026-12-31&search=ana')
      await router.isReady()

      const wrapper = mount(FilterBar, {
        props: {
          filters: { type: true, meetingId: true, dateRange: true, search: true },
          filterOptions: { type: [{ value: 'purchase', label: 'Compras' }] },
          meetings: [
            { id: 'm-1', name: 'Reunión Enero' },
            { id: 'm-2' },
          ],
          persistToUrl: true,
          debounceMs: 200,
        },
        global: {
          plugins: [router],
        },
      })
      await flushPromises()

      // Loaded from URL on mount
      const selects = wrapper.findAll('select')
      expect(selects).toHaveLength(2)
      const selectId = selects[0].attributes('id')
      expect(selectId).toBeTruthy()
      expect(wrapper.find(`label[for="${selectId}"]`).exists()).toBe(true)
      expect((selects[0].element as HTMLSelectElement).value).toBe('purchase')
      expect((selects[1].element as HTMLSelectElement).value).toBe('m-1')
      expect(selects[1].text()).toContain('m-2')

      // Change meetingId and dates
      await selects[1].setValue('m-2')
      const dateInputs = wrapper.findAll('input[type="date"]')
      await dateInputs[0].setValue('2026-02-01')
      await dateInputs[1].setValue('2026-03-01')

      // Search input with debounce
      const searchInput = wrapper.find('input[type="search"]')
      await searchInput.setValue('carlos')
      vi.advanceTimersByTime(250)
      await flushPromises()

      expect(wrapper.emitted('update:filters')?.at(-1)?.[0]).toMatchObject({
        type: 'purchase',
        meetingId: 'm-2',
        startDate: '2026-02-01',
        endDate: '2026-03-01',
        search: 'carlos',
      })

      // Update route.query externally to exercise route query watcher
      await router.replace({ query: { type: 'purchase', search: 'pedro' } })
      await flushPromises()
      expect((searchInput.element as HTMLInputElement).value).toBe('pedro')

      // Clear filters empties state and URL query
      const clearBtn = wrapper.find('button')
      expect(clearBtn.text()).toContain('Limpiar')
      await clearBtn.trigger('click')
      await flushPromises()
      expect(wrapper.emitted('update:filters')?.at(-1)?.[0]).toEqual({})
      expect(router.currentRoute.value.query).toEqual({})
    })
  })

  describe('Tabs.vue', () => {
    const tabs = [
      { id: 'overview', label: 'Resumen' },
      { id: 'loans', label: 'Préstamos', badge: 2 },
      { id: 'disabled', label: 'Inactivo', disabled: true },
      { id: 'history', label: 'Historial' },
    ]

    it('auto-selects first tab, supports click, keyboard navigation (ArrowRight/Left/Home/End), scroll fades, and reactive props', async () => {
      let observerCallback: ResizeObserverCallback | null = null
      const disconnectSpy = vi.fn()
      class MockResizeObserver {
        constructor(cb: ResizeObserverCallback) {
          observerCallback = cb
        }
        observe = vi.fn()
        unobserve = vi.fn()
        disconnect = disconnectSpy
      }
      globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver

      const wrapper = mount(Tabs, {
        props: {
          tabs,
          ariaLabel: 'Secciones del socio',
        },
        slots: {
          'content-overview': '<p>Contenido resumen</p>',
          'content-loans': '<p>Contenido préstamos</p>',
          'content-history': '<p>Contenido historial</p>',
        },
      })

      const tablist = wrapper.find('[role="tablist"]')
      expect(tablist.exists()).toBe(true)
      expect(tablist.attributes('aria-label')).toBe('Secciones del socio')
      expect(tablist.classes()).toContain('flex-nowrap')

      // Mock overflow scroll dimensions and fire scroll + ResizeObserver
      const tablistEl = tablist.element as HTMLElement
      Object.defineProperty(tablistEl, 'scrollWidth', { configurable: true, value: 600 })
      Object.defineProperty(tablistEl, 'clientWidth', { configurable: true, value: 300 })
      Object.defineProperty(tablistEl, 'scrollLeft', { configurable: true, writable: true, value: 20 })
      await tablist.trigger('scroll')
      expect(tablist.classes()).toContain('has-fade-start')
      expect(tablist.classes()).toContain('has-fade-end')

      if (observerCallback) {
        const cb = observerCallback as ResizeObserverCallback
        cb([], {} as ResizeObserver)
      }

      const tabButtons = wrapper.findAll('[role="tab"]')
      const scrollIntoViewSpy = vi.fn()
      tabButtons.forEach((b) => {
        const el = b.element as HTMLElement
        el.scrollIntoView = scrollIntoViewSpy
      })

      // Click enabled tab
      await tabButtons[1].trigger('click')
      await nextTick()
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['loans'])
      expect(scrollIntoViewSpy).toHaveBeenCalled()

      // Click disabled tab is ignored
      await tabButtons[2].trigger('click')
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['loans'])

      // Keyboard: ArrowRight skips disabled tab -> history
      await tabButtons[1].trigger('keydown', { key: 'ArrowRight' })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['history'])

      // Keyboard: ArrowLeft from history skips disabled -> loans
      await tabButtons[3].trigger('keydown', { key: 'ArrowLeft' })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['loans'])

      // Keyboard: Home -> overview, End -> history, unrelated key -> ignored
      await tabButtons[1].trigger('keydown', { key: 'Home' })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['overview'])
      await tabButtons[0].trigger('keydown', { key: 'End' })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['history'])
      await tabButtons[3].trigger('keydown', { key: 'Tab' })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['history'])

      // External modelValue prop update syncs active tab
      await wrapper.setProps({ modelValue: 'overview' })
      await nextTick()
      expect(tabButtons[0].attributes('aria-selected')).toBe('true')

      // Removing currently active tab falls back to first remaining tab
      await wrapper.setProps({
        tabs: [
          { id: 'loans', label: 'Préstamos' },
          { id: 'history', label: 'Historial' },
        ],
      })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['loans'])

      // Unmount cleans up ResizeObserver
      wrapper.unmount()
      expect(disconnectSpy).toHaveBeenCalled()
    })

    it('handles keydown gracefully when all tabs are disabled', async () => {
      const wrapper = mount(Tabs, {
        props: {
          tabs: [{ id: 'only', label: 'Bloqueada', disabled: true }],
        },
      })
      await wrapper.find('[role="tab"]').trigger('keydown', { key: 'ArrowRight' })
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      wrapper.unmount()
    })
  })

  describe('Pagination.vue', () => {
    it('does not render when totalPages <= 1 and disables boundary buttons properly', async () => {
      const hiddenWrapper = mount(Pagination, {
        props: {
          page: 1,
          totalPages: 1,
          total: 10,
          startIndex: 1,
          endIndex: 10,
        },
      })
      expect(hiddenWrapper.find('nav').exists()).toBe(false)

      const firstPageWrapper = mount(Pagination, {
        props: {
          page: 1,
          totalPages: 5,
          total: 100,
          startIndex: 1,
          endIndex: 20,
        },
      })
      expect(firstPageWrapper.find('button[aria-label="Página anterior"]').attributes('disabled')).toBeDefined()
      expect(firstPageWrapper.find('button[aria-label="Página siguiente"]').attributes('disabled')).toBeUndefined()

      const lastPageWrapper = mount(Pagination, {
        props: {
          page: 5,
          totalPages: 5,
          total: 100,
          startIndex: 81,
          endIndex: 100,
        },
      })
      expect(lastPageWrapper.find('button[aria-label="Página siguiente"]').attributes('disabled')).toBeDefined()
    })

    it('renders compact mobile and full sm+ summaries with >=44px navigation buttons', async () => {
      const wrapper = mount(Pagination, {
        props: {
          page: 2,
          totalPages: 5,
          total: 100,
          startIndex: 21,
          endIndex: 40,
        },
      })

      const nav = wrapper.find('nav[aria-label="Paginación"]')
      expect(nav.exists()).toBe(true)
      expect(wrapper.text()).toContain('2 / 5')
      expect(wrapper.text()).toContain('Página 2 de 5 (21-40 de 100)')
      expect(wrapper.text()).toContain('Mostrando 21–40 de 100')

      const prevBtn = wrapper.find('button[aria-label="Página anterior"]')
      const nextBtn = wrapper.find('button[aria-label="Página siguiente"]')
      expect(prevBtn.classes()).toContain('min-h-11')
      expect(nextBtn.classes()).toContain('min-h-11')

      await prevBtn.trigger('click')
      await nextBtn.trigger('click')
      expect(wrapper.emitted('page-change')).toEqual([[1], [3]])
    })
  })

  describe('Modal.vue', () => {
    it('applies bottom-sheet responsive classes, 90dvh scroll cap, 44px close button, backdrop/self/Escape close, and listener cleanup', async () => {
      const wrapper = mount(Modal, {
        props: {
          show: true,
          title: 'Confirmar operación contable',
        },
        slots: {
          default: '<p>Cuerpo del modal</p>',
          footer: '<button type="button">Aceptar</button>',
        },
      })

      const dialog = wrapper.find('dialog')
      expect(dialog.classes()).toContain('modal-bottom')
      expect(dialog.classes()).toContain('sm:modal-middle')

      const titleId = dialog.attributes('aria-labelledby')
      expect(titleId).toBeTruthy()
      const heading = wrapper.find(`#${titleId}`)
      expect(heading.text()).toBe('Confirmar operación contable')
      expect(heading.classes()).toContain('pr-12')

      const box = wrapper.find('.modal-box')
      expect(box.classes()).toContain('max-h-[90dvh]')

      const closeBtn = wrapper.find('button[aria-label="Cerrar modal"]')
      expect(closeBtn.classes()).toContain('min-h-11')
      expect(closeBtn.classes()).toContain('min-w-11')

      // Click inside modal-box does not close
      await box.trigger('click')
      expect(wrapper.emitted('close')).toBeUndefined()

      // Non-Escape key does not close
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      expect(wrapper.emitted('close')).toBeUndefined()

      // Close via close button, dialog self click, backdrop click, and Escape
      await closeBtn.trigger('click')
      await dialog.trigger('click')
      await wrapper.find('.modal-backdrop').trigger('click')
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      expect(wrapper.emitted('close')).toHaveLength(4)

      // Toggling show=false removes Escape listener and hides dialog
      await wrapper.setProps({ show: false })
      expect(wrapper.find('dialog').exists()).toBe(false)
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      expect(wrapper.emitted('close')).toHaveLength(4)

      wrapper.unmount()
    })
  })
})

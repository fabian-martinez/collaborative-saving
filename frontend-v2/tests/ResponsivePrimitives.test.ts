/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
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

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    })
  })

  describe('DataTable.vue', () => {
    const columns = [
      { key: 'name', label: 'Nombre' },
      { key: 'amount', label: 'Monto', format: 'currency' as const },
    ]
    const rows = [
      { id: '1', name: 'Ana Pérez', amount: 150000 },
      { id: '2', name: 'Carlos Gómez', amount: 250000 },
    ]

    it('renders accessible table region with data-label attributes on cells', () => {
      mockViewport({ [DESKTOP_MEDIA_QUERY]: true })

      const wrapper = mount(DataTable, {
        props: {
          data: rows,
          columns,
          rowKey: 'id',
          tableLabel: 'Socios activos',
        },
      })

      const region = wrapper.find('[role="region"]')
      expect(region.exists()).toBe(true)
      expect(region.attributes('tabindex')).toBe('0')
      expect(region.attributes('aria-label')).toBe('Socios activos')

      const firstRowCells = wrapper.findAll('tbody tr:first-child td')
      expect(firstRowCells[0].attributes('data-label')).toBe('Nombre')
      expect(firstRowCells[1].attributes('data-label')).toBe('Monto')
    })

    it('renders custom #mobile-card slot on mobile without duplicating table DOM', () => {
      mockViewport({
        [MOBILE_MEDIA_QUERY]: true,
        [TABLET_MEDIA_QUERY]: false,
        [DESKTOP_MEDIA_QUERY]: false,
      })

      const wrapper = mount(DataTable, {
        props: {
          data: rows,
          columns,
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
    })
  })

  describe('FilterBar.vue', () => {
    it('associates labels with controls and emits filter updates and clear', async () => {
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/', component: { template: '<div />' } }],
      })
      await router.push('/')
      await router.isReady()

      const wrapper = mount(FilterBar, {
        props: {
          filters: { type: true, dateRange: true, search: true },
          filterOptions: { type: [{ value: 'purchase', label: 'Compras' }] },
          persistToUrl: false,
        },
        global: {
          plugins: [router],
        },
      })

      const select = wrapper.find('select')
      const selectId = select.attributes('id')
      expect(selectId).toBeTruthy()
      expect(wrapper.find(`label[for="${selectId}"]`).exists()).toBe(true)

      await select.setValue('purchase')
      expect(wrapper.emitted('update:filters')?.at(-1)?.[0]).toEqual({ type: 'purchase' })

      const clearBtn = wrapper.find('button')
      expect(clearBtn.text()).toContain('Limpiar')
      await clearBtn.trigger('click')
      expect(wrapper.emitted('update:filters')?.at(-1)?.[0]).toEqual({})
    })
  })

  describe('Tabs.vue', () => {
    const tabs = [
      { id: 'overview', label: 'Resumen' },
      { id: 'loans', label: 'Préstamos', badge: 2 },
      { id: 'disabled', label: 'Inactivo', disabled: true },
      { id: 'history', label: 'Historial' },
    ]

    it('renders single-row ARIA tablist and supports keyboard navigation skipping disabled tabs', async () => {
      const wrapper = mount(Tabs, {
        props: {
          tabs,
          modelValue: 'overview',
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

      const tabButtons = wrapper.findAll('[role="tab"]')
      expect(tabButtons[0].attributes('aria-selected')).toBe('true')
      expect(tabButtons[0].attributes('tabindex')).toBe('0')
      expect(tabButtons[1].attributes('tabindex')).toBe('-1')

      // ArrowRight moves to loans
      await tabButtons[0].trigger('keydown', { key: 'ArrowRight' })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['loans'])

      // ArrowRight from loans skips disabled tab and selects history
      await tabButtons[1].trigger('keydown', { key: 'ArrowRight' })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['history'])

      // Home selects first enabled tab
      await tabButtons[3].trigger('keydown', { key: 'Home' })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['overview'])
    })
  })

  describe('Pagination.vue', () => {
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
    it('applies bottom-sheet responsive classes, 90dvh scroll cap, 44px close button, and aria-labelledby', async () => {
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

      await closeBtn.trigger('click')
      expect(wrapper.emitted('close')).toHaveLength(1)

      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      expect(wrapper.emitted('close')).toHaveLength(2)

      wrapper.unmount()
    })
  })
})

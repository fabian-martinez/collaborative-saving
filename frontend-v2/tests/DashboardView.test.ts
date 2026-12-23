/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { defineComponent, h } from 'vue'
import DashboardView from '@/features/dashboard/views/DashboardView.vue'
import MetricCard from '@/features/dashboard/components/MetricCard.vue'
import ActivityItem from '@/features/dashboard/components/ActivityItem.vue'
import { useDashboardStore } from '@/features/dashboard/stores/dashboard'
import { meetingsApi } from '@/api/meetings.api'
import {
  MOBILE_MEDIA_QUERY,
  TABLET_MEDIA_QUERY,
  DESKTOP_MEDIA_QUERY,
  COARSE_POINTER_MEDIA_QUERY
} from '@/shared/composables/useDeviceCapabilities'

const mockPush = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush })
}))

const capturedCharts: {
  lineOptions: Record<string, unknown> | null
  doughnutOptions: Record<string, unknown> | null
} = {
  lineOptions: null,
  doughnutOptions: null
}

vi.mock('vue-chartjs', () => ({
  Line: defineComponent({
    name: 'LineChartStub',
    props: ['data', 'options'],
    setup(props) {
      return () => {
        capturedCharts.lineOptions = props.options as Record<string, unknown>
        return h('div', { 'data-test': 'line-chart-stub' })
      }
    }
  }),
  Doughnut: defineComponent({
    name: 'DoughnutChartStub',
    props: ['data', 'options'],
    setup(props) {
      return () => {
        capturedCharts.doughnutOptions = props.options as Record<string, unknown>
        return h('div', { 'data-test': 'doughnut-chart-stub' })
      }
    }
  })
}))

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
        dispatchEvent: () => true
      }) as unknown as MediaQueryList
  })
}

function seedDashboardStore(withActiveMeeting = false) {
  const store = useDashboardStore()
  vi.spyOn(store, 'fetchDashboardData').mockResolvedValue(undefined)
  store.loading = false
  store.error = null
  store.metrics = {
    active_members: { count: 18, total: 20 },
    total_stocks: { count: 145, value: 145000000 },
    active_loans: { count: 12 },
    total_portfolio: { value: 245650000 },
    monthly_collected: { value: 38900000 }
  }
  store.monthlyMovements = {
    labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago'],
    collected: [10000000, 12000000, 15000000, 14000000, 18000000, 20000000, 21000000, 22000000],
    disbursed: [5000000, 8000000, 6000000, 9000000, 10000000, 12000000, 7000000, 9000000]
  }
  store.portfolioStatus = {
    total_loans: 12,
    total_amount: 245650000,
    by_type: [
      { name: 'Corriente', count: 7, amount: 180000000 },
      { name: 'Acción', count: 5, amount: 65650000 }
    ]
  }
  store.recentActivity = [
    {
      id: 'act-1',
      type: 'LOAN_PAYMENT',
      description: 'Pago cuota mensual préstamo corriente',
      amount: 1250000,
      timestamp: new Date().toISOString(),
      member_name: 'María Fernanda Gómez'
    }
  ]
  store.nextMeeting = withActiveMeeting
    ? {
        id: 'meeting-1',
        date: '2026-12-20T12:00:00Z',
        participants: 18,
        stock_value: 1000000,
        active_loans: 12
      }
    : null
  return store
}

describe('DashboardView responsive behavior (#416)', () => {
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    setActivePinia(createPinia())
    window.localStorage.clear()
    mockPush.mockReset()
    capturedCharts.lineOptions = null
    capturedCharts.doughnutOptions = null
  })

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia
    })
    vi.restoreAllMocks()
  })

  it('adapts charts for mobile (<768px), blocks Crear Reunión with OperationGuard, and uses bottom-sheet customization without drag controls', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true
    })
    seedDashboardStore(false)

    const wrapper = mount(DashboardView)
    await flushPromises()

    // Adaptive charts on mobile
    const doughnutPlugins = capturedCharts.doughnutOptions?.plugins as {
      legend: { position: string }
    }
    expect(doughnutPlugins.legend.position).toBe('bottom')

    const lineScales = capturedCharts.lineOptions?.scales as {
      x: { ticks: { maxTicksLimit: number } }
    }
    expect(lineScales.x.ticks.maxTicksLimit).toBe(4)

    // Crear Reunión blocked on mobile by OperationGuard
    expect(wrapper.find('[data-test="create-meeting-trigger"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Crear reunión no disponible en móvil')

    // Zero hover-only controls rendered
    expect(wrapper.find('.dashboard-controls').exists()).toBe(false)

    // Opening Personalizar opens mobile sheet Modal (not inline desktop panel, no card drag controls)
    await wrapper.find('[data-test="customize-dashboard-btn"]').trigger('click')
    expect(wrapper.find('[data-test="mobile-customize-sheet"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="desktop-customize-panel"]').exists()).toBe(false)
    expect(wrapper.find('.dashboard-controls').exists()).toBe(false)

    // Toggle metric & widget visibility inside mobile sheet, reset, and close with Listo
    const sheet = wrapper.find('[data-test="mobile-customize-sheet"]')
    const toggleButtons = sheet.findAll('button')
    expect(toggleButtons.length).toBeGreaterThanOrEqual(9)
    expect(toggleButtons[0].classes()).toContain('min-h-11')
    await toggleButtons[0].trigger('click')
    await toggleButtons[toggleButtons.length - 1].trigger('click')
    expect(wrapper.text()).toContain('Restaurar')

    const sheetFooterButtons = wrapper.findAll('dialog button')
    const resetBtn = sheetFooterButtons.find((b) => b.text().trim() === 'Restaurar')
    const doneBtn = sheetFooterButtons.find((b) => b.text().trim() === 'Listo')
    expect(resetBtn).toBeDefined()
    expect(doneBtn).toBeDefined()
    await resetBtn!.trigger('click')
    await doneBtn!.trigger('click')
    expect(wrapper.find('[data-test="mobile-customize-sheet"]').exists()).toBe(false)
  })

  it('uses md:grid-cols-2 on iPad/tablet, requires explicit confirmation before creating a meeting, and exposes touch-safe controls only while customizing', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: true,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true
    })
    seedDashboardStore(false)
    const createSpy = vi
      .spyOn(meetingsApi, 'createMeeting')
      .mockResolvedValue({ id: 'm-new', date: '2026-12-23', status: 'open' } as never)

    const wrapper = mount(DashboardView)
    await flushPromises()

    // Chart legend stays right on tablet/desktop and Y-axis tick callback formats millions
    const doughnutPlugins = capturedCharts.doughnutOptions?.plugins as {
      legend: { position: string }
    }
    expect(doughnutPlugins.legend.position).toBe('right')

    const lineScales = capturedCharts.lineOptions?.scales as {
      x: { ticks: { maxTicksLimit: number } }
      y: { ticks: { callback: (v: number | string) => string } }
    }
    expect(lineScales.x.ticks.maxTicksLimit).toBe(12)
    expect(lineScales.y.ticks.callback(2500000)).toBe('$2.5M')

    // Widgets grid supports iPad md:grid-cols-2 and 5th metric spans 2 cols on md
    const widgetsGrid = wrapper.find('[data-test="widgets-grid"]')
    expect(widgetsGrid.classes()).toContain('md:grid-cols-2')
    expect(widgetsGrid.classes()).toContain('lg:grid-cols-3')

    const metricItems = wrapper.findAll('[data-test="metrics-grid"] > [data-drag-item]')
    expect(metricItems).toHaveLength(5)
    expect(metricItems[4].classes()).toContain('md:col-span-2')
    expect(metricItems[4].classes()).toContain('lg:col-span-1')

    // Controls are NOT rendered until Personalizar is active (no hover-only)
    expect(wrapper.find('.dashboard-controls').exists()).toBe(false)
    await wrapper.find('[data-test="customize-dashboard-btn"]').trigger('click')
    expect(wrapper.find('[data-test="desktop-customize-panel"]').exists()).toBe(true)
    const controls = wrapper.find('.dashboard-controls')
    expect(controls.exists()).toBe(true)
    expect(controls.classes()).toContain('z-[5]')
    expect(controls.find('button').classes()).toContain('min-h-11')

    // Exercise inline customization controls (move & hide on metrics and widgets)
    const moveMetricAfter = wrapper.find('button[aria-label="Mover Socios después"]')
    await moveMetricAfter.trigger('click')
    const moveMetricBefore = wrapper.find('button[aria-label="Mover Socios antes"]')
    await moveMetricBefore.trigger('click')
    const hideMetricBtn = wrapper.find('button[aria-label="Ocultar Socios"]')
    await hideMetricBtn.trigger('click')

    const moveWidgetAfter = wrapper.find('button[aria-label="Mover Movimientos Mensuales después"]')
    await moveWidgetAfter.trigger('click')
    const moveWidgetBefore = wrapper.find('button[aria-label="Mover Movimientos Mensuales antes"]')
    await moveWidgetBefore.trigger('click')
    const hideWidgetBtn = wrapper.find('button[aria-label="Ocultar Actividad Reciente"]')
    await hideWidgetBtn.trigger('click')

    const desktopPanelBtns = wrapper.findAll('[data-test="desktop-customize-panel"] button')
    await desktopPanelBtns[0].trigger('click')
    await desktopPanelBtns[desktopPanelBtns.length - 1].trigger('click')

    // Click Crear Reunión opens confirmation modal WITHOUT calling API yet
    const trigger = wrapper.find('[data-test="create-meeting-trigger"]')
    expect(trigger.exists()).toBe(true)
    await trigger.trigger('click')
    expect(createSpy).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Confirmar creación de reunión')

    // Cancel closes modal without calling API
    await wrapper.find('[data-test="cancel-create-meeting"]').trigger('click')
    expect(createSpy).not.toHaveBeenCalled()
    expect(wrapper.find('[data-test="confirm-create-meeting"]').exists()).toBe(false)

    // Re-open and confirm calls API and navigates
    await trigger.trigger('click')
    await wrapper.find('[data-test="confirm-create-meeting"]').trigger('click')
    await flushPromises()
    expect(createSpy).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith('/meetings/active')
  })

  it('displays error inside confirmation modal when createMeeting fails and allows navigating to active meeting when one exists', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: true,
      [COARSE_POINTER_MEDIA_QUERY]: false
    })
    seedDashboardStore(false)
    vi.spyOn(meetingsApi, 'createMeeting').mockRejectedValue(new Error('Ya existe una reunión abierta'))

    const wrapper = mount(DashboardView)
    await flushPromises()

    await wrapper.find('[data-test="create-meeting-trigger"]').trigger('click')
    await wrapper.find('[data-test="confirm-create-meeting"]').trigger('click')
    await flushPromises()

    const alert = wrapper.find('[role="alert"]')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toContain('Ya existe una reunión abierta')

    // Closing modal after error displays the error on the card too
    await wrapper.find('[data-test="cancel-create-meeting"]').trigger('click')
    expect(wrapper.text()).toContain('Ya existe una reunión abierta')

    // Empty states for portfolio_status and recent_activity + closing mobile sheet via X button
    const store = useDashboardStore()
    store.portfolioStatus = { total_loans: 0, total_amount: 0, by_type: [] }
    store.recentActivity = []
    await flushPromises()
    expect(wrapper.text()).toContain('No hay préstamos activos en cartera.')
    expect(wrapper.text()).toContain('No hay actividad reciente registrada.')

    // Active meeting navigation works
    store.nextMeeting = {
      id: 'm-1',
      date: '2026-12-20T12:00:00Z',
      participants: 15,
      stock_value: 1000000,
      active_loans: 5
    }
    await flushPromises()
    const goButton = wrapper.findAll('button').find((b) => b.text().includes('Ir a la Reunión'))
    expect(goButton).toBeDefined()
    await goButton!.trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/meetings/active')
  })

  it('prevents closing confirmation modal while creatingMeeting is in-flight, closes mobile sheet via X, and ignores non-primary drag pointerdown', async () => {
    const listeners: Array<() => void> = []
    let mobileMatches = true
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: (query: string) =>
        ({
          media: query,
          get matches() {
            if (query === MOBILE_MEDIA_QUERY) return mobileMatches
            if (query === DESKTOP_MEDIA_QUERY) return !mobileMatches
            return false
          },
          onchange: null,
          addEventListener: (_: string, cb: () => void) => listeners.push(cb),
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => true
        }) as unknown as MediaQueryList
    })

    seedDashboardStore(false)
    let resolveCreate!: (val: unknown) => void
    vi.spyOn(meetingsApi, 'createMeeting').mockImplementation(
      () => new Promise((resolve) => { resolveCreate = resolve }) as never
    )

    const wrapper = mount(DashboardView)
    await flushPromises()

    // Open mobile sheet and close via Modal X button
    await wrapper.find('[data-test="customize-dashboard-btn"]').trigger('click')
    expect(wrapper.find('[data-test="mobile-customize-sheet"]').exists()).toBe(true)
    await wrapper.find('button[aria-label="Cerrar modal"]').trigger('click')
    expect(wrapper.find('[data-test="mobile-customize-sheet"]').exists()).toBe(false)

    // Switch viewport to desktop
    mobileMatches = false
    listeners.forEach((cb) => cb())
    await flushPromises()

    // Trigger pointerdown with right-click (button: 2) on drag handle -> ignored
    await wrapper.find('[data-test="customize-dashboard-btn"]').trigger('click')
    const dragHandle = wrapper.find('.drag-handle')
    const rightClickEvt = new MouseEvent('pointerdown', { button: 2, bubbles: true })
    dragHandle.element.dispatchEvent(rightClickEvt)
    expect(document.documentElement.classList.contains('dashboard-dragging')).toBe(false)

    // Also test primary pointerdown (button: 0) on desktop -> initiates drag, then Escape cancels
    const el = dragHandle.element as HTMLElement
    el.setPointerCapture = vi.fn()
    el.hasPointerCapture = vi.fn(() => true)
    el.releasePointerCapture = vi.fn()
    el.dispatchEvent(new MouseEvent('pointerdown', { button: 0, bubbles: true }))
    expect(document.documentElement.classList.contains('dashboard-dragging')).toBe(true)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(document.documentElement.classList.contains('dashboard-dragging')).toBe(false)

    // Open confirmation modal and start createMeeting (pending promise)
    await wrapper.find('[data-test="create-meeting-trigger"]').trigger('click')
    await wrapper.find('[data-test="confirm-create-meeting"]').trigger('click')
    await flushPromises()

    // While in-flight, pressing Escape / close does not close modal
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(wrapper.find('[data-test="confirm-create-meeting"]').exists()).toBe(true)

    // Resolve creation
    resolveCreate({ id: 'm-created', date: '2026-12-23', status: 'open' })
    await flushPromises()
    expect(mockPush).toHaveBeenCalledWith('/meetings/active')

    // If viewport shrinks back to mobile while confirmation modal is open, confirming is guarded
    await wrapper.find('[data-test="create-meeting-trigger"]').trigger('click')
    mobileMatches = true
    listeners.forEach((cb) => cb())
    await flushPromises()
    await wrapper.find('[data-test="confirm-create-meeting"]').trigger('click')
    expect(meetingsApi.createMeeting).toHaveBeenCalledTimes(1)
  })
})

describe('MetricCard & ActivityItem responsive rendering (#416)', () => {
  it('renders 9+ digit COP values in MetricCard with min-w-0 and tabular-nums', () => {
    const wrapper = mount(MetricCard, {
      props: {
        title: 'Cartera Total',
        value: '$ 245.650.000',
        subtitle: 'Total acumulado',
        changePercent: 12.5,
        bgColor: 'primary'
      }
    })

    expect(wrapper.classes()).toContain('min-w-0')
    expect(wrapper.classes()).toContain('bg-primary')
    const valueEl = wrapper.find('p')
    expect(valueEl.classes()).toContain('tabular-nums')
    expect(valueEl.classes()).toContain('break-words')
    expect(valueEl.text()).toBe('$ 245.650.000')
    expect(wrapper.text()).toContain('↑12.5%')
  })

  it('renders ActivityItem with tabular-nums and break-words for both populated and minimal props', () => {
    const wrapper = mount(ActivityItem, {
      props: {
        type: 'LOAN_PAYMENT',
        description: 'Pago cuota extraordinaria préstamo educativo largo',
        amount: 2500000,
        timestamp: new Date().toISOString(),
        memberName: 'Carlos Andrés Rodríguez'
      }
    })

    expect(wrapper.classes()).toContain('min-w-0')
    expect(wrapper.text()).toContain('Carlos Andrés Rodríguez')
    expect(wrapper.find('.tabular-nums').exists()).toBe(true)

    const zeroWrapper = mount(ActivityItem, {
      props: {
        type: 'MEMBER_REGISTRATION',
        description: 'Registro de socio sin monto',
        amount: 0,
        timestamp: new Date().toISOString()
      }
    })
    expect(zeroWrapper.text()).toContain('Registro de socio sin monto')
    expect(zeroWrapper.find('.tabular-nums').exists()).toBe(false)
  })
})

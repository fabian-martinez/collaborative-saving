/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import MeetingDetailView from '@/features/meetings/views/MeetingDetailView.vue'
import MemberReceiptModal from '@/features/meetings/components/MemberReceiptModal.vue'
import MeetingTabs from '@/features/meetings/components/closed-meeting/MeetingTabs.vue'
import MeetingBalanceSummary from '@/features/meetings/components/closed-meeting/MeetingBalanceSummary.vue'
import { meetingsApi, type Meeting } from '@/api/meetings.api'
import { operationsApi, type Operation, type LedgerEntry } from '@/api/operations.api'
import { membersApi, type Member } from '@/api/members.api'
import { stocksApi, type Stock } from '@/api/stocks.api'
import { useMembersStore } from '@/features/members/stores/members'
import {
  MOBILE_MEDIA_QUERY,
  TABLET_MEDIA_QUERY,
  DESKTOP_MEDIA_QUERY,
  COARSE_POINTER_MEDIA_QUERY,
} from '@/shared/composables/useDeviceCapabilities'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 'meet-12345678' } }),
}))

const mockExportToCSV = vi.fn()
vi.mock('@/shared/utils/export', () => ({
  exportToCSV: (...args: unknown[]) => mockExportToCSV(...args),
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
        dispatchEvent: () => true,
      }) as unknown as MediaQueryList,
  })
}

const entryFixture = (
  id: string,
  account_type: string,
  amount: number,
  description: string
): LedgerEntry => ({
  id,
  operation_id: 'op-1',
  account_type,
  amount,
  description,
  created_at: '2026-03-15T15:10:00Z',
})

const SAMPLE_MEETING: Meeting = {
  id: 'meet-12345678',
  date: '2026-03-15T15:00:00Z',
  status: 'closed',
  notes: 'Reunión ordinaria cerrada sin novedades mayores.',
  created_at: '2026-03-15T14:50:00Z',
}

const SAMPLE_MEMBERS: Member[] = [
  {
    id: 'm-1',
    name: 'Camila Rodríguez',
    email: 'camila@example.com',
    role: 'member',
    status: 'active',
    registration_date: '2025-01-10T00:00:00Z',
  },
  {
    id: 'm-2',
    name: 'Mateo Vargas',
    email: 'mateo@example.com',
    role: 'member',
    status: 'active',
    registration_date: '2025-02-10T00:00:00Z',
  },
]

const SAMPLE_OPERATIONS: Operation[] = [
  {
    id: 'op-contrib',
    meeting_id: 'meet-12345678',
    member_id: 'm-1',
    type: 'MONTHLY_PAYMENT',
    description: 'Aporte mensual marzo',
    date: '2026-03-15T15:10:00Z',
    total_amount: 150000,
    entries: [
      entryFixture('e-1', 'CASH', 150000, 'Ingreso aporte'),
      entryFixture('e-2', 'STOCK_CAPITAL', -150000, 'Capital'),
    ],
  },
  {
    id: 'op-payment',
    meeting_id: 'meet-12345678',
    member_id: 'm-1',
    type: 'LOAN_PAYMENT',
    description: 'Cuota crédito corriente',
    date: '2026-03-15T15:15:00Z',
    total_amount: 220000,
    entries: [
      entryFixture('e-3', 'CASH', 220000, 'Cobro cuota'),
      entryFixture('e-4', 'LOANS_RECEIVABLE', -200000, 'Capital'),
      entryFixture('e-5', 'INTEREST_INCOME', -20000, 'Interés'),
    ],
  },
  {
    id: 'op-loan',
    meeting_id: 'meet-12345678',
    member_id: 'm-2',
    type: 'LOAN_DISBURSEMENT',
    description: 'Desembolso préstamo ágil',
    date: '2026-03-15T15:20:00Z',
    total_amount: 500000,
    entries: [
      entryFixture('e-6', 'CASH', -500000, 'Entrega préstamo'),
      entryFixture('e-7', 'LOANS_RECEIVABLE', 500000, 'Cartera'),
    ],
  },
  {
    id: 'op-stock',
    meeting_id: 'meet-12345678',
    member_id: 'm-1',
    type: 'STOCK_PURCHASE',
    description: 'Compra 5 acciones',
    date: '2026-03-15T15:25:00Z',
    total_amount: 100000,
    entries: [entryFixture('e-8', 'CASH', 100000, 'Compra acciones')],
  },
  {
    id: 'op-stock-w',
    meeting_id: 'meet-12345678',
    member_id: 'm-2',
    type: 'STOCK_WITHDRAWAL',
    description: 'Liquidación acciones',
    date: '2026-03-15T15:30:00Z',
    total_amount: 50000,
    entries: [entryFixture('e-9', 'CASH', -50000, 'Retiro acciones')],
  },
  {
    id: 'op-stock-t',
    meeting_id: 'meet-12345678',
    member_id: null,
    type: 'STOCK_TRANSFER',
    description: null,
    date: '2026-03-15T15:35:00Z',
    total_amount: 0,
    entries: [entryFixture('e-10', 'STOCK_CAPITAL', 0, '')],
  },
]

function mockApis() {
  const membersStore = useMembersStore()
  vi.spyOn(membersStore, 'fetchMembers').mockImplementation(async () => {
    membersStore.members = [...SAMPLE_MEMBERS]
  })
  vi.spyOn(meetingsApi, 'getMeetingById').mockResolvedValue(SAMPLE_MEETING)
  vi.spyOn(meetingsApi, 'getMeetings').mockResolvedValue([SAMPLE_MEETING])
  vi.spyOn(meetingsApi, 'getRevaluationPreview').mockResolvedValue({
    total_contributions: 150000,
    total_interest: 20000,
    total_to_distribute: 170000,
    total_mandatory_contributions: 0,
    status: 'executed',
    details: [
      {
        stock_id: 's-1',
        type: 'Común',
        is_guaranteed: false,
        total_shares: 100,
        previous_value: 10000,
        growth_from_contributions: 1000,
        growth_from_interest: 200,
        total_growth_per_share: 1200,
        estimated_growth_from_contributions: 1000,
        new_value: 11200,
      },
    ],
  })
  vi.spyOn(stocksApi, 'getStocks').mockResolvedValue([
    { id: 's-1', type: 'Común', value: 11200 } as unknown as Stock,
  ])
  vi.spyOn(operationsApi, 'getOperations').mockResolvedValue({
    data: SAMPLE_OPERATIONS,
    meta: {
      total: SAMPLE_OPERATIONS.length,
      page: 1,
      limit: 1000,
      totalPages: 1,
    },
  })
  vi.spyOn(operationsApi, 'getOperationById').mockImplementation(async (id: string) => {
    return SAMPLE_OPERATIONS.find((o) => o.id === id) || SAMPLE_OPERATIONS[0]
  })
  vi.spyOn(membersApi, 'getMemberById').mockResolvedValue(SAMPLE_MEMBERS[0])
}

describe('MeetingDetailView responsive behavior (#421)', () => {
  const originalMatchMedia = window.matchMedia
  const originalPrint = window.print

  beforeEach(() => {
    setActivePinia(createPinia())
    mockExportToCSV.mockReset()
    window.print = vi.fn()
  })

  afterEach(() => {
    vi.useRealTimers()
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    })
    window.print = originalPrint
    document.body.classList.remove('printing-member-receipt')
    document.getElementById('member-receipt-print-container')?.remove()
    vi.restoreAllMocks()
  })

  it('renders single-row scrollable MeetingTabs with >=44px targets and keyboard navigation', async () => {
    const wrapper = mount(MeetingTabs, {
      props: { activeTab: 'summary' },
    })

    const tablist = wrapper.find('[data-test="meeting-tabs-list"]')
    expect(tablist.attributes('role')).toBe('tablist')
    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs).toHaveLength(7)
    expect(tabs[0].classes()).toContain('min-h-11')

    // ArrowRight -> contributions
    await tabs[0].trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('tab-change')?.[0]).toEqual(['contributions'])

    // ArrowLeft from 0 wraps to last (balance_summary)
    await tabs[0].trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.emitted('tab-change')?.[1]).toEqual(['balance_summary'])

    // End -> balance_summary, Home -> summary, unhandled key ignored
    await tabs[1].trigger('keydown', { key: 'End' })
    expect(wrapper.emitted('tab-change')?.[2]).toEqual(['balance_summary'])
    await tabs[3].trigger('keydown', { key: 'Home' })
    expect(wrapper.emitted('tab-change')?.[3]).toEqual(['summary'])
    await tabs[0].trigger('keydown', { key: 'Tab' })
    expect(wrapper.emitted('tab-change')).toHaveLength(4)

    // Prop update triggers watcher + scroll hints update
    await wrapper.setProps({ activeTab: 'entries' })
    await tablist.trigger('scroll')

    wrapper.unmount()
  })

  it('renders mobile cards across entries, payments, contributions, loans, stocks, and unclipped balance summary (<768px)', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true,
    })
    mockApis()

    const wrapper = mount(MeetingDetailView)
    await flushPromises()

    // Summary tab & export
    expect(wrapper.text()).toContain('Reunión #1')
    expect(wrapper.text()).toContain('Reunión Cerrada')
    await wrapper.find('[data-test="meeting-export-btn"]').trigger('click')
    await flushPromises()
    expect(mockExportToCSV).toHaveBeenCalledTimes(1)

    // Contributions tab -> mobile cards + filter + export
    await wrapper.find('[data-test="meeting-tab-contributions"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Camila Rodríguez')
    await wrapper.find('[data-test="contributions-member-filter"]').setValue('m-1')
    await wrapper.find('[data-test="meeting-export-btn"]').trigger('click')
    await flushPromises()

    // Payments tab -> mobile cards + filter + export
    await wrapper.find('[data-test="meeting-tab-payments"]').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('[data-test="payment-mobile-card"]')).toHaveLength(1)
    await wrapper.find('[data-test="payments-member-filter"]').setValue('m-1')
    await wrapper.find('[data-test="meeting-export-btn"]').trigger('click')
    await flushPromises()

    // Loans tab -> mobile cards + filter + export
    await wrapper.find('[data-test="meeting-tab-loans"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Mateo Vargas')
    await wrapper.find('[data-test="loans-member-filter"]').setValue('m-2')
    await wrapper.find('[data-test="meeting-export-btn"]').trigger('click')
    await flushPromises()

    // Stocks tab -> mobile cards + filter + export
    await wrapper.find('[data-test="meeting-tab-stocks"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Compra')
    expect(wrapper.text()).toContain('Liquidación')
    expect(wrapper.text()).toContain('Transferencia')
    await wrapper.find('[data-test="stocks-member-filter"]').setValue('m-1')
    await wrapper.find('[data-test="meeting-export-btn"]').trigger('click')
    await flushPromises()

    // Entries tab -> mobile cards + filter + export
    await wrapper.find('[data-test="meeting-tab-entries"]').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('[data-test="entry-mobile-card"]').length).toBeGreaterThan(0)
    await wrapper.find('[data-test="entries-member-filter"]').setValue('m-1')
    await wrapper.find('[data-test="meeting-export-btn"]').trigger('click')
    await flushPromises()

    // Balance Summary tab -> accessible accordion button without overflow-hidden clipping
    await wrapper.find('[data-test="meeting-tab-balance_summary"]').trigger('click')
    await flushPromises()
    const memberToggle = wrapper.find('[data-test="balance-member-toggle-m-1"]')
    expect(memberToggle.element.tagName).toBe('BUTTON')
    expect(memberToggle.attributes('aria-expanded')).toBe('false')
    expect(memberToggle.text()).toContain('Positivo')
    expect(memberToggle.text()).toContain('Negativo')
    expect(memberToggle.text()).toContain('Diferencia')

    // Expand member accordion to inspect mobile cash movement cards
    await memberToggle.trigger('click')
    expect(memberToggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('[data-test="balance-member-details"]').exists()).toBe(true)

    // Collapse accordion
    await memberToggle.trigger('click')
    expect(wrapper.find('[data-test="balance-member-details"]').exists()).toBe(false)

    // Export from header and inline button
    await wrapper.find('[data-test="meeting-export-btn"]').trigger('click')
    await wrapper.find('[data-test="balance-export-btn"]').trigger('click')
    await flushPromises()
    expect(mockExportToCSV.mock.calls.length).toBeGreaterThanOrEqual(7)

    wrapper.unmount()
  })

  it('renders desktop/iPad tables across tabs and handles load error gracefully', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: true,
      [DESKTOP_MEDIA_QUERY]: false,
    })
    mockApis()

    const wrapper = mount(MeetingDetailView)
    await flushPromises()

    await wrapper.find('[data-test="meeting-tab-entries"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('table').exists()).toBe(true)

    await wrapper.find('[data-test="meeting-tab-payments"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('table').exists()).toBe(true)

    await wrapper.find('[data-test="meeting-tab-balance_summary"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="balance-member-toggle-m-1"]').trigger('click')
    expect(wrapper.find('table').exists()).toBe(true)

    // Exposes openReceiptModal and opens/closes modal
    const vm = wrapper.vm as unknown as { openReceiptModal: (id: string, name?: string) => void }
    vm.openReceiptModal('m-1', 'Camila Rodríguez')
    await flushPromises()
    expect(wrapper.text()).toContain('RECIBO DE OPERACIONES')
    await wrapper.find('[aria-label="Cerrar modal"]').trigger('click')
    await flushPromises()

    wrapper.unmount()

    // Error handling when meeting load fails
    vi.spyOn(meetingsApi, 'getMeetingById').mockRejectedValueOnce(new Error('No encontrada'))
    const errWrapper = mount(MeetingDetailView)
    await flushPromises()
    expect(errWrapper.text()).toContain('No encontrada')
    errWrapper.unmount()
  })

  it('isolates MemberReceiptModal print container from Step1Collection.print.css and cleans up on afterprint', async () => {
    vi.useFakeTimers()
    mockApis()

    const wrapper = mount(MemberReceiptModal, {
      attachTo: document.body,
      props: {
        show: true,
        memberId: 'm-1',
        meetingId: 'meet-12345678',
        meetingNumber: 7,
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('RECIBO DE OPERACIONES')
    expect(wrapper.text()).toContain('Camila Rodríguez')

    await wrapper.find('[data-test="member-receipt-print-btn"]').trigger('click')

    // Isolated print container is mounted to body with isolating class
    expect(document.body.classList.contains('printing-member-receipt')).toBe(true)
    const printContainer = document.getElementById('member-receipt-print-container')
    expect(printContainer).not.toBeNull()
    expect(printContainer?.textContent).toContain('RECIBO DE OPERACIONES')
    expect(window.print).toHaveBeenCalledTimes(1)

    // afterprint cleans up immediately
    window.dispatchEvent(new Event('afterprint'))
    expect(document.body.classList.contains('printing-member-receipt')).toBe(false)
    expect(document.getElementById('member-receipt-print-container')).toBeNull()

    // Also cleans up via fallback timer when afterprint does not fire
    await wrapper.find('[data-test="member-receipt-print-btn"]').trigger('click')
    expect(document.body.classList.contains('printing-member-receipt')).toBe(true)
    vi.advanceTimersByTime(5000)
    expect(document.body.classList.contains('printing-member-receipt')).toBe(false)

    // Pre-existing container removal & repeated print call before afterprint
    const stale = document.createElement('div')
    stale.id = 'member-receipt-print-container'
    document.body.appendChild(stale)
    await wrapper.find('[data-test="member-receipt-print-btn"]').trigger('click')
    await wrapper.find('[data-test="member-receipt-print-btn"]').trigger('click')
    window.dispatchEvent(new Event('afterprint'))
    expect(document.getElementById('member-receipt-print-container')).toBeNull()

    // Fallback to window.print() when source element is absent
    wrapper.find('.print-container').element.remove()
    await wrapper.find('[data-test="member-receipt-print-btn"]').trigger('click')
    expect(window.print).toHaveBeenCalled()

    // Close button and backdrop form emit close
    const closeBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Cerrar')
    expect(closeBtn).toBeDefined()
    await closeBtn!.trigger('click')
    await wrapper.find('form.modal-backdrop').trigger('submit')
    expect(wrapper.emitted('close')?.length).toBeGreaterThanOrEqual(2)

    wrapper.unmount()
  })

  it('covers MeetingTabs ResizeObserver/scroll hints, MeetingBalanceSummary outflows/empty states, and MemberReceiptModal negative/error states', async () => {
    // 1. MeetingTabs ResizeObserver + scrollIntoView + scroll fade hints
    let resizeCallback: (() => void) | null = null
    const originalRO = globalThis.ResizeObserver
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView
    const scrollIntoViewMock = vi.fn()
    HTMLElement.prototype.scrollIntoView = scrollIntoViewMock
    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        resizeCallback = () => cb([], this as unknown as ResizeObserver)
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver

    const tabsWrapper = mount(MeetingTabs, {
      props: { activeTab: 'summary' },
    })
    const tablistEl = tabsWrapper.find('[data-test="meeting-tabs-list"]').element as HTMLElement
    Object.defineProperty(tablistEl, 'scrollWidth', { configurable: true, value: 600 })
    Object.defineProperty(tablistEl, 'clientWidth', { configurable: true, value: 200 })
    Object.defineProperty(tablistEl, 'scrollLeft', { configurable: true, writable: true, value: 0 })
    resizeCallback?.()
    await flushPromises()
    expect(tablistEl.classList.contains('has-fade-end')).toBe(true)

    tablistEl.scrollLeft = 100
    await tabsWrapper.find('[data-test="meeting-tabs-list"]').trigger('scroll')
    expect(tablistEl.classList.contains('has-fade-start')).toBe(true)
    expect(tablistEl.classList.contains('has-fade-end')).toBe(true)

    await tabsWrapper.setProps({ activeTab: 'loans' })
    await flushPromises()
    expect(scrollIntoViewMock).toHaveBeenCalled()
    tabsWrapper.unmount()
    resizeCallback?.()

    globalThis.ResizeObserver = originalRO
    HTMLElement.prototype.scrollIntoView = originalScrollIntoView

    // 2. MeetingBalanceSummary empty state + outflow/null-description/no-entries/negative-total branches
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
    })
    const emptyBalance = mount(MeetingBalanceSummary, {
      props: { operations: [], members: [] },
    })
    expect(emptyBalance.text()).toContain('No hay saldos registrados para esta reunión')
    emptyBalance.unmount()

    const extraMembers: Member[] = [
      ...SAMPLE_MEMBERS,
      { id: 'm-3', name: 'Socio Sin Efectivo', email: 'm3@test.com', phone: '3000000000', status: 'active' } as Member,
    ]
    const extraOps: Operation[] = [
      {
        id: 'op-out-no-desc',
        meeting_id: 'meet-12345678',
        member_id: 'm-2',
        type: 'LOAN_DISBURSEMENT',
        description: '',
        date: '2026-03-15T15:30:00Z',
        total_amount: 500000,
        entries: [
          {
            id: 'e-out-1',
            operation_id: 'op-out-no-desc',
            account_id: 'acc-cash',
            account_name: 'Caja',
            account_type: 'CASH',
            amount: -500000,
            member_id: 'm-2',
            date: '2026-03-15T15:30:00Z',
          } as LedgerEntry,
        ],
      },
      {
        id: 'op-no-entries',
        meeting_id: 'meet-12345678',
        member_id: 'm-3',
        type: 'OTHER',
        description: 'Sin asientos',
        date: '2026-03-15T15:35:00Z',
        total_amount: 0,
      },
    ]

    // Mobile view: expand outflow member (m-2) and zero-cash member (m-3)
    const mobileBalance = mount(MeetingBalanceSummary, {
      props: { operations: extraOps, members: extraMembers },
    })
    await mobileBalance.find('[data-test="balance-member-toggle-m-2"]').trigger('click')
    expect(mobileBalance.text()).toContain('Sin descripción')
    await mobileBalance.find('[data-test="balance-member-toggle-m-3"]').trigger('click')
    expect(mobileBalance.text()).toContain('No hay movimientos en efectivo registrados para este socio')
    mobileBalance.unmount()

    // Desktop/iPad table view: expand outflow member (m-2) with both inflow & outflow rows
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: true,
      [DESKTOP_MEDIA_QUERY]: false,
    })
    const tabletBalance = mount(MeetingBalanceSummary, {
      props: {
        operations: [...SAMPLE_OPERATIONS, ...extraOps],
        members: extraMembers,
      },
    })
    await tabletBalance.find('[data-test="balance-member-toggle-m-2"]').trigger('click')
    expect(tabletBalance.find('table').exists()).toBe(true)
    expect(tabletBalance.text()).toContain('Sin descripción')
    tabletBalance.unmount()

    // 3. MemberReceiptModal closed state, negative netCash & error state
    mockApis()
    const closedReceipt = mount(MemberReceiptModal, {
      props: { show: true, memberId: null, meetingId: 'meet-12345678', meetingNumber: 7 },
    })
    expect(closedReceipt.find('dialog').exists()).toBe(true)
    closedReceipt.unmount()

    vi.spyOn(operationsApi, 'getOperations').mockResolvedValueOnce({
      data: extraOps,
      meta: { total: extraOps.length, page: 1, limit: 1000, totalPages: 1 },
    })
    vi.spyOn(operationsApi, 'getOperationById').mockResolvedValueOnce(extraOps[0])
    const negReceipt = mount(MemberReceiptModal, {
      props: {
        show: true,
        memberId: 'm-2',
        meetingId: 'meet-12345678',
        meetingNumber: 7,
      },
    })
    await flushPromises()
    expect(negReceipt.text()).toContain('Saldo Neto:')
    negReceipt.unmount()

    const posOp: Operation = {
      id: 'op-in-pos',
      meeting_id: 'meet-12345678',
      member_id: 'm-1',
      type: 'MONTHLY_PAYMENT',
      description: 'Pago mensual positivo',
      date: '2026-03-15T15:00:00Z',
      total_amount: 100000,
      entries: [
        {
          id: 'e-in-pos',
          operation_id: 'op-in-pos',
          account_id: 'acc-cash',
          account_name: 'Caja',
          account_type: 'CASH',
          amount: 100000,
          member_id: 'm-1',
          date: '2026-03-15T15:00:00Z',
        } as LedgerEntry,
      ],
    }
    vi.spyOn(operationsApi, 'getOperations').mockResolvedValueOnce({
      data: [posOp],
      meta: { total: 1, page: 1, limit: 1000, totalPages: 1 },
    })
    const posReceipt = mount(MemberReceiptModal, {
      props: {
        show: true,
        memberId: 'm-1',
        meetingId: 'meet-12345678',
        meetingNumber: 7,
      },
    })
    await flushPromises()
    expect(posReceipt.html()).toContain('text-success')
    posReceipt.unmount()

    vi.spyOn(meetingsApi, 'getMeetingById').mockRejectedValueOnce(new Error('Fallo recibo'))
    const errReceipt = mount(MemberReceiptModal, {
      props: {
        show: true,
        memberId: 'm-1',
        meetingId: 'meet-12345678',
        meetingNumber: 7,
      },
    })
    await flushPromises()
    expect(errReceipt.text()).toContain('Fallo recibo')
    errReceipt.unmount()
  })
})


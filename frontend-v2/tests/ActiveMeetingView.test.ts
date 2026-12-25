import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { defineComponent, h, ref } from 'vue'
import ActiveMeetingView from '@/features/meetings/views/ActiveMeetingView.vue'
import MeetingSummaryCard from '@/features/meetings/components/active-meeting/MeetingSummaryCard.vue'
import StepNavigator from '@/features/meetings/components/active-meeting/StepNavigator.vue'
import Step1Collection from '@/features/meetings/components/active-meeting/Step1Collection.vue'
import Step2Revaluation from '@/features/meetings/components/active-meeting/Step2Revaluation.vue'
import Step3StockPurchase from '@/features/meetings/components/active-meeting/Step3StockPurchase.vue'
import Step4StockModification from '@/features/meetings/components/active-meeting/Step4StockModification.vue'
import Step5Disbursements from '@/features/meetings/components/active-meeting/Step5Disbursements.vue'
import PrintAllDraftsModal from '@/features/meetings/components/active-meeting/collection/PrintAllDraftsModal.vue'
import PaymentForm from '@/features/meetings/components/active-meeting/collection/PaymentForm.vue'
import { useActiveMeetingStore } from '@/features/meetings/stores/activeMeeting'
import { usePrintReceipt, PRINTING_RECEIPT_BODY_CLASS } from '@/shared/composables/usePrintReceipt'
import { meetingsApi, type Meeting, type MeetingSummary, type Operation } from '@/api/meetings.api'
import { membersApi, type Member, type MemberDue } from '@/api/members.api'
import { stocksApi, type Stock } from '@/api/stocks.api'
import { loansApi } from '@/api/loans.api'
import { contributionsApi } from '@/api/contributions.api'

vi.mock('@/api/meetings.api', () => ({
  meetingsApi: {
    getActiveMeeting: vi.fn(),
    getMeetingById: vi.fn(),
    getMeetingPayments: vi.fn(),
    getMeetingPurchases: vi.fn(),
    getMeetingTransfers: vi.fn(),
    getMeetingExchanges: vi.fn(),
    getMeetingStockLoanPayments: vi.fn(),
    getRevaluationPreview: vi.fn(),
    confirmRevaluation: vi.fn(),
    getDisbursementPlan: vi.fn(),
    executeDisbursementPlan: vi.fn(),
    closeMeeting: vi.fn(),
  },
}))

vi.mock('@/api/members.api', () => ({
  membersApi: {
    getMembers: vi.fn(),
    getMemberDues: vi.fn(),
    getMemberInsurance: vi.fn(),
    getMemberStockSubscriptions: vi.fn(),
    getStockSubscriptionById: vi.fn(),
    createStockPurchase: vi.fn(),
    registerPayment: vi.fn(),
    transferStock: vi.fn(),
    payLoanWithStock: vi.fn(),
    payLoanWithCash: vi.fn(),
    exchangeStock: vi.fn(),
  },
}))

vi.mock('@/api/stocks.api', () => ({
  stocksApi: {
    getStocks: vi.fn(),
    createCdt: vi.fn(),
  },
}))

vi.mock('@/api/loans.api', () => ({
  loansApi: {
    getLoans: vi.fn(),
    getMemberLoans: vi.fn(),
    getLoanById: vi.fn(),
  },
}))

vi.mock('@/api/contributions.api', () => ({
  contributionsApi: {
    getAll: vi.fn(),
    getContributions: vi.fn(),
  },
}))

vi.mock('@/features/auth/stores/auth', () => ({
  useAuthStore: () => ({
    isAdmin: true,
    user: { id: 'admin-1', email: 'admin@test.com', role: 'admin' },
  }),
}))

type MediaListener = (event: MediaQueryListEvent) => void

let currentViewportWidth = 1440
const mediaListeners = new Map<string, Set<MediaListener>>()

function evaluateMediaQuery(query: string, width: number): boolean {
  if (query.includes('max-width: 767px')) return width <= 767
  if (query.includes('min-width: 768px') && query.includes('max-width: 1023px')) {
    return width >= 768 && width <= 1023
  }
  if (query.includes('min-width: 1024px')) return width >= 1024
  if (query.includes('pointer: coarse')) return width < 1024
  return false
}

function installMatchMediaMock() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string): MediaQueryList => {
      if (!mediaListeners.has(query)) {
        mediaListeners.set(query, new Set())
      }
      const mql: MediaQueryList = {
        get matches() {
          return evaluateMediaQuery(query, currentViewportWidth)
        },
        media: query,
        onchange: null,
        addEventListener: (_event: string, cb: EventListenerOrEventListenerObject) => {
          if (typeof cb === 'function') {
            mediaListeners.get(query)?.add(cb as MediaListener)
          }
        },
        removeEventListener: (_event: string, cb: EventListenerOrEventListenerObject) => {
          if (typeof cb === 'function') {
            mediaListeners.get(query)?.delete(cb as MediaListener)
          }
        },
        addListener: (cb: MediaListener) => {
          mediaListeners.get(query)?.add(cb)
        },
        removeListener: (cb: MediaListener) => {
          mediaListeners.get(query)?.delete(cb)
        },
        dispatchEvent: () => true,
      }
      return mql
    },
  })
}

function setViewportWidth(width: number) {
  currentViewportWidth = width
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  })
  for (const [query, listeners] of mediaListeners.entries()) {
    const matches = evaluateMediaQuery(query, width)
    const event = { matches, media: query } as MediaQueryListEvent
    listeners.forEach((listener) => listener(event))
  }
  window.dispatchEvent(new Event('resize'))
}

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', redirect: '/meetings/active' },
      { path: '/meetings/active', name: 'active-meeting', component: { template: '<div />' } },
      { path: '/meetings', name: 'meetings', component: { template: '<div />' } },
      { path: '/meetings/:id', name: 'meeting-detail', component: { template: '<div />' } },
    ],
  })
}

const sampleMeeting: Meeting = {
  id: 'meeting-12345678-abcd',
  date: '2026-06-15T15:00:00Z',
  status: 'active',
  notes: 'Asamblea junio',
  created_at: '2026-06-15T14:55:00Z',
}

const sampleSummary: MeetingSummary = {
  total_collected: 500000,
  total_disbursed: 180000,
  total_interest: 45000,
  participants_count: 14,
}

const sampleMembers: Member[] = [
  { id: 'mem-1', name: 'Ana Gómez', email: 'ana@test.com', phone: '3001112222', status: 'active' },
  { id: 'mem-2', name: 'Carlos Ruiz', email: 'carlos@test.com', phone: '3003334444', status: 'active' },
]

const sampleStocks: Stock[] = [
  {
    id: 'stock-1',
    type: 'Acción A',
    value: 10000,
    monthly_contribution: 10000,
    is_guaranteed: false,
  },
]

const samplePaymentOp: Operation = {
  id: 'op-pay-1',
  meeting_id: sampleMeeting.id,
  member_id: 'mem-1',
  type: 'STOCK_CONTRIBUTION',
  description: 'Pago mensual Ana Gómez',
  total_amount: 120000,
  date: '2026-06-15T15:10:00Z',
}

const samplePurchaseOp: Operation = {
  id: 'op-buy-1',
  meeting_id: sampleMeeting.id,
  member_id: 'mem-1',
  type: 'STOCK_PURCHASE',
  description: 'Compra 5 acciones',
  total_amount: 50000,
  date: '2026-06-15T15:20:00Z',
}

const sampleTransferOp: Operation = {
  id: 'op-mod-1',
  meeting_id: sampleMeeting.id,
  member_id: 'mem-1',
  type: 'STOCK_TRANSFER',
  description: 'Transferencia de 2 acciones',
  total_amount: 20000,
  date: '2026-06-15T15:30:00Z',
}

function setupDefaultMocks() {
  vi.mocked(meetingsApi.getActiveMeeting).mockResolvedValue(sampleMeeting)
  vi.mocked(meetingsApi.getMeetingById).mockResolvedValue({ ...sampleMeeting, summary: sampleSummary })
  vi.mocked(meetingsApi.getMeetingPayments).mockResolvedValue([samplePaymentOp])
  vi.mocked(meetingsApi.getMeetingPurchases).mockResolvedValue([samplePurchaseOp])
  vi.mocked(meetingsApi.getMeetingTransfers).mockResolvedValue([sampleTransferOp])
  vi.mocked(meetingsApi.getMeetingExchanges).mockResolvedValue([])
  vi.mocked(meetingsApi.getMeetingStockLoanPayments).mockResolvedValue([])
  vi.mocked(meetingsApi.getRevaluationPreview).mockResolvedValue({
    total_contributions: 100000,
    total_interest: 45000,
    total_to_distribute: 145000,
    total_mandatory_contributions: 10000,
    mandatory_contributions_by_type: [],
    status: 'preview',
    details: [
      {
        stock_id: 'stock-1',
        type: 'Acción A',
        is_guaranteed: false,
        previous_value: 10000,
        growth_from_contributions: 100,
        growth_from_interest: 200,
        total_growth_per_share: 300,
        estimated_growth_from_contributions: 50,
        new_value: 10300,
        total_shares: 50,
        dividends_generated: 0,
      },
    ],
  })
  vi.mocked(meetingsApi.confirmRevaluation).mockResolvedValue({
    total_contributions: 100000,
    total_interest: 45000,
    total_to_distribute: 145000,
    total_mandatory_contributions: 10000,
    mandatory_contributions_by_type: [],
    status: 'executed',
    executed_at: '2026-06-15T16:00:00Z',
    details: [],
  })
  vi.mocked(meetingsApi.getDisbursementPlan).mockResolvedValue({
    available_cash: 500000,
    total_to_disburse: 100000,
    plan: [
      {
        type: 'loan_disbursement',
        member_id: 'mem-1',
        amount: 100000,
        notes: 'Préstamo corriente',
        new_loan_request: {
          member_id: 'mem-1',
          amount: 100000,
          approved_amount: 100000,
          monthly_payment_amount: 10000,
          interest_rate: 0.015,
          loan_type: 'corriente',
        },
      },
    ],
  })
  vi.mocked(meetingsApi.executeDisbursementPlan).mockResolvedValue({
    operation_ids: ['op-disb-1'],
    total_disbursed: 100000,
  })
  vi.mocked(meetingsApi.closeMeeting).mockResolvedValue({ ...sampleMeeting, status: 'closed' })

  vi.mocked(membersApi.getMembers).mockResolvedValue(sampleMembers)
  vi.mocked(membersApi.getMemberDues).mockResolvedValue([
    { type: 'stock_fee', description: 'Cuota Acción A', amount: 20000, stock_quantity: 2, monthly_contribution: 10000 },
  ])
  vi.mocked(membersApi.getMemberInsurance).mockResolvedValue({ insurance_amount: 5000 })
  vi.mocked(membersApi.getMemberStockSubscriptions).mockResolvedValue([
    {
      id: 'sub-1',
      member_id: 'mem-1',
      stock_id: 'stock-1',
      quantity: 5,
      status: 'active',
    },
  ])
  vi.mocked(stocksApi.getStocks).mockResolvedValue(sampleStocks)
  vi.mocked(loansApi.getLoans).mockResolvedValue([])
  vi.mocked(loansApi.getMemberLoans).mockResolvedValue([])
  vi.mocked(contributionsApi.getAll).mockResolvedValue([])
  vi.mocked(contributionsApi.getContributions).mockResolvedValue([])
}

function seedActiveMeetingStore(step = 1) {
  const store = useActiveMeetingStore()
  store.meeting = { ...sampleMeeting }
  store.summary = { ...sampleSummary }
  store.currentStep = step
  return store
}

describe('ActiveMeetingView & Fase 3 (#420) Responsive and Safety Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mediaListeners.clear()
    installMatchMediaMock()
    setActivePinia(createPinia())
    setupDefaultMocks()
    setViewportWidth(1440)
    document.body.innerHTML = ''
    document.body.className = ''
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
    document.body.className = ''
  })

  describe('usePrintReceipt composable (fixes 100ms premature teardown bug)', () => {
    it('mounts print container with body class, survives past 100ms, and cleans up on afterprint', () => {
      vi.useFakeTimers()
      const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {})

      const modalEl = document.createElement('div')
      modalEl.id = 'test-receipt-modal'
      modalEl.innerHTML = '<p>Recibo de prueba para Ana Gómez</p>'
      document.body.appendChild(modalEl)

      const member = ref<Member | null>(sampleMembers[0])
      const Harness = defineComponent({
        setup() {
          const helper = usePrintReceipt(
            member,
            'test-receipt-modal',
            'test-receipt-container',
            'test-receipt-content'
          )
          return { helper }
        },
        render() {
          return h('div')
        },
      })

      const wrapper = mount(Harness)
      wrapper.vm.helper.openPrintModal()
      expect(wrapper.vm.helper.isPrintModalOpen.value).toBe(true)

      wrapper.vm.helper.printReceipt()

      expect(document.getElementById('test-receipt-container')).not.toBeNull()
      expect(document.body.classList.contains(PRINTING_RECEIPT_BODY_CLASS)).toBe(true)

      vi.advanceTimersByTime(250)
      expect(printSpy).toHaveBeenCalledTimes(1)
      expect(document.getElementById('test-receipt-container')).not.toBeNull()
      expect(document.body.classList.contains(PRINTING_RECEIPT_BODY_CLASS)).toBe(true)

      window.dispatchEvent(new Event('afterprint'))
      expect(document.getElementById('test-receipt-container')).toBeNull()
      expect(document.body.classList.contains(PRINTING_RECEIPT_BODY_CLASS)).toBe(false)

      wrapper.vm.helper.closePrintModal()
      expect(wrapper.vm.helper.isPrintModalOpen.value).toBe(false)
      wrapper.unmount()
      printSpy.mockRestore()
    })

    it('cleans up via 5000ms fallback if afterprint never fires', () => {
      vi.useFakeTimers()
      const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {})

      const modalEl = document.createElement('div')
      modalEl.id = 'fallback-receipt-modal'
      modalEl.innerHTML = '<p>Recibo fallback</p>'
      document.body.appendChild(modalEl)

      const member = ref<Member | null>(sampleMembers[0])
      const helper = usePrintReceipt(
        member,
        'fallback-receipt-modal',
        'fallback-receipt-container',
        'fallback-receipt-content'
      )

      helper.printReceipt()
      vi.advanceTimersByTime(150)
      expect(printSpy).toHaveBeenCalledTimes(1)
      expect(document.getElementById('fallback-receipt-container')).not.toBeNull()

      vi.advanceTimersByTime(4000)
      expect(document.getElementById('fallback-receipt-container')).not.toBeNull()

      vi.advanceTimersByTime(1100)
      expect(document.getElementById('fallback-receipt-container')).toBeNull()
      expect(document.body.classList.contains(PRINTING_RECEIPT_BODY_CLASS)).toBe(false)

      printSpy.mockRestore()
    })
  })

  describe('MeetingSummaryCard & StepNavigator & ActiveMeetingView chrome', () => {
    it('renders non-duplicated total_disbursed KPI and collapsible summary toggle on <lg', async () => {
      const wrapper = mount(MeetingSummaryCard, {
        props: { summary: sampleSummary },
      })

      expect(wrapper.find('[data-test="kpi-collected"]').text()).toContain('500')
      expect(wrapper.find('[data-test="kpi-interest"]').text()).toContain('45')
      expect(wrapper.find('[data-test="kpi-disbursed"]').text()).toContain('180')
      expect(wrapper.find('[data-test="kpi-participants"]').text()).toBe('14')

      const toggleBtn = wrapper.find('[data-test="summary-toggle-btn"]')
      expect(toggleBtn.classes()).toContain('min-h-11')
      expect(toggleBtn.attributes('aria-expanded')).toBe('false')
      expect(wrapper.find('[data-test="summary-kpi-grid"]').classes()).toContain('hidden')

      await toggleBtn.trigger('click')
      expect(toggleBtn.attributes('aria-expanded')).toBe('true')
      expect(wrapper.find('[data-test="summary-kpi-grid"]').classes()).not.toContain('hidden')
    })

    it('renders 5 semantic <button> step items with min-h-11 and aria-current="step"', async () => {
      const wrapper = mount(StepNavigator, {
        props: { currentStep: 3 },
      })

      const buttons = wrapper.findAll('button[type="button"]')
      expect(buttons).toHaveLength(5)
      for (const btn of buttons) {
        expect(btn.classes()).toContain('min-h-11')
      }
      expect(wrapper.find('[data-test="step-nav-btn-3"]').attributes('aria-current')).toBe('step')
      expect(wrapper.find('[data-test="step-nav-btn-1"]').attributes('aria-current')).toBeUndefined()

      await wrapper.find('[data-test="step-nav-btn-5"]').trigger('click')
      expect(wrapper.emitted('stepChange')).toEqual([[5]])
    })

    it('shows Solo-Monitor banner on Mobile (360px) and hides it on Desktop (1440px)', async () => {
      setViewportWidth(360)
      seedActiveMeetingStore(1)
      const router = createTestRouter()
      await router.push('/meetings/active')
      await router.isReady()

      const wrapper = mount(ActiveMeetingView, {
        global: {
          plugins: [router],
          stubs: {
            Step1Collection: { template: '<div data-test="stub-step1" />' },
            Step2Revaluation: { template: '<div data-test="stub-step2" />' },
          },
        },
      })
      await flushPromises()

      expect(wrapper.text()).toContain('Modo Solo Monitor (Móvil)')
      expect(wrapper.find('[data-test="stub-step1"]').exists()).toBe(true)

      await wrapper.find('[data-test="step-nav-btn-2"]').trigger('click')
      expect(wrapper.find('[data-test="stub-step2"]').exists()).toBe(true)

      setViewportWidth(1440)
      await flushPromises()
      expect(wrapper.text()).not.toContain('Modo Solo Monitor (Móvil)')
    })
  })

  describe('PrintAllDraftsModal (fixes multi-page .no-print bug)', () => {
    it('renders every draft receipt page without .no-print class', async () => {
      const wrapper = mount(PrintAllDraftsModal, {
        props: {
          isOpen: false,
          members: sampleMembers,
          printDate: '15 de junio de 2026',
        },
      })

      await wrapper.setProps({ isOpen: true })
      await flushPromises()

      const pages = wrapper.findAll('[data-test="draft-receipt-page"]')
      expect(pages).toHaveLength(2)
      for (const page of pages) {
        expect(page.classes()).not.toContain('no-print')
      }
    })
  })

  describe('Step1Collection & PaymentForm responsive behavior', () => {
    it('blocks mutations on Mobile (360px) and allows viewing paid receipts', async () => {
      setViewportWidth(360)
      seedActiveMeetingStore(1)

      const wrapper = mount(Step1Collection)
      await flushPromises()

      expect(wrapper.find('[data-test="step1-print-all-drafts-btn"]').exists()).toBe(false)
      expect(wrapper.find('[data-test="step1-next-btn"]').exists()).toBe(false)
      expect(wrapper.findAll('[data-test="step1-mobile-member-card"]')).toHaveLength(2)
      expect(wrapper.find('[data-test="step1-mobile-receipt-btn-mem-1"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="step1-mobile-receipt-btn-mem-2"]').exists()).toBe(false)
    })

    it('opens PaymentForm inside responsive sheet Modal on iPad (768px)', async () => {
      setViewportWidth(768)
      seedActiveMeetingStore(1)

      const wrapper = mount(Step1Collection)
      await flushPromises()

      expect(wrapper.find('[data-test="step1-print-all-drafts-btn"]').exists()).toBe(true)
      await wrapper.find('[data-test="step1-select-btn-mem-2"]').trigger('click')
      await flushPromises()

      expect(wrapper.find('[data-test="step1-sheet-content"]').exists()).toBe(true)
    })

    it('renders min-h-11 touch targets on PaymentForm edit/delete and action buttons', () => {
      const otherDue: MemberDue = {
        type: 'fee',
        description: 'Multa asistencia',
        amount: 5000,
      }
      const wrapper = mount(PaymentForm, {
        props: {
          memberName: 'Carlos Ruiz',
          printDate: '15 de junio de 2026',
          loadingDues: false,
          stockDues: [],
          loanDues: [],
          otherDues: [otherDue],
          noveltyPayments: [],
          payments: [otherDue],
          totalToPay: 5000,
          totalInterest: 0,
          isSubmitting: false,
        },
      })

      const buttons = wrapper.findAll('button')
      expect(buttons.length).toBeGreaterThanOrEqual(4)
      for (const btn of buttons) {
        expect(btn.classes()).toContain('min-h-11')
      }
    })
  })

  describe('Step2Revaluation confirmation modal & Mobile guard', () => {
    it('guards execution button on Mobile (360px)', async () => {
      setViewportWidth(360)
      seedActiveMeetingStore(2)

      const wrapper = mount(Step2Revaluation)
      await flushPromises()

      expect(wrapper.find('[data-test="revaluation-execute-trigger"]').exists()).toBe(false)
    })

    it('requires confirmation modal on iPad/Desktop before calling confirmRevaluation', async () => {
      setViewportWidth(768)
      seedActiveMeetingStore(2)

      const wrapper = mount(Step2Revaluation)
      await flushPromises()

      await wrapper.find('[data-test="revaluation-execute-trigger"]').trigger('click')
      expect(meetingsApi.confirmRevaluation).not.toHaveBeenCalled()

      await wrapper.find('[data-test="revaluation-cancel-btn"]').trigger('click')
      expect(meetingsApi.confirmRevaluation).not.toHaveBeenCalled()

      await wrapper.find('[data-test="revaluation-execute-trigger"]').trigger('click')
      await wrapper.find('[data-test="revaluation-confirm-btn"]').trigger('click')
      await flushPromises()

      expect(meetingsApi.confirmRevaluation).toHaveBeenCalledWith(sampleMeeting.id)
    })
  })

  describe('Step3StockPurchase Action Sheet & Mobile guard', () => {
    it('opens Action Sheet Modal instead of clipped dropdown on iPad (768px)', async () => {
      setViewportWidth(768)
      seedActiveMeetingStore(3)

      const wrapper = mount(Step3StockPurchase)
      await flushPromises()

      expect(wrapper.find('.dropdown-end').exists()).toBe(false)
      await wrapper.find('[data-test="step3-actions-btn-mem-1"]').trigger('click')

      expect(wrapper.find('[data-test="step3-action-sheet"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="step3-action-buy"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="step3-action-cdt"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="step3-action-receipt"]').exists()).toBe(true)
    })

    it('hides mutation actions on Mobile (360px) while keeping read-only receipt access', async () => {
      setViewportWidth(360)
      seedActiveMeetingStore(3)

      const wrapper = mount(Step3StockPurchase)
      await flushPromises()

      expect(wrapper.text()).not.toContain('Siguiente Paso: Modificar')
      expect(wrapper.text()).toContain('Ver Recibo')
    })
  })

  describe('Step4StockModification Action Sheet, responsive modals & Mobile guard', () => {
    it('opens Action Sheet Modal without clipped dropdown on iPad (768px) and opens responsive Transfer modal', async () => {
      setViewportWidth(768)
      seedActiveMeetingStore(4)

      const wrapper = mount(Step4StockModification)
      await flushPromises()

      expect(wrapper.find('.dropdown-end').exists()).toBe(false)
      await wrapper.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')

      expect(wrapper.find('[data-test="step4-action-sheet"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="step4-action-transfer"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="step4-action-loan-payment"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="step4-action-cash-payment"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="step4-action-modify"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="step4-action-details"]').exists()).toBe(true)

      await wrapper.find('[data-test="step4-action-transfer"]').trigger('click')
      await flushPromises()

      const dialog = wrapper.find('dialog.modal-open')
      expect(dialog.exists()).toBe(true)
      expect(dialog.classes()).toContain('modal-bottom')
      expect(dialog.find('.modal-box').classes()).toContain('max-h-[90dvh]')
    })

    it('hides mutation footer buttons on Mobile (360px) and shows Ver Detalles card button', async () => {
      setViewportWidth(360)
      seedActiveMeetingStore(4)

      const wrapper = mount(Step4StockModification)
      await flushPromises()

      expect(wrapper.text()).not.toContain('Siguiente Paso: Desembolsos')
      expect(wrapper.text()).toContain('Ver Detalles')
    })
  })

  describe('Step5Disbursements confirmation modals, Action Sheet, Mobile guard & print fix', () => {
    it('blocks Apply and Close actions on Mobile (360px)', async () => {
      setViewportWidth(360)
      seedActiveMeetingStore(5)
      const router = createTestRouter()
      await router.push('/meetings/active')
      await router.isReady()

      const wrapper = mount(Step5Disbursements, { global: { plugins: [router] } })
      await flushPromises()

      expect(wrapper.find('[data-test="step5-apply-trigger"]').exists()).toBe(false)
      expect(wrapper.find('[data-test="step5-close-trigger"]').exists()).toBe(false)
    })

    it('requires confirmation modals before executing disbursements and closing the meeting, and prints via usePrintReceipt', async () => {
      vi.useFakeTimers()
      const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {})
      setViewportWidth(768)
      seedActiveMeetingStore(5)
      const router = createTestRouter()
      await router.push('/meetings/active')
      await router.isReady()

      const wrapper = mount(Step5Disbursements, {
        attachTo: document.body,
        global: { plugins: [router] },
      })
      await flushPromises()

      // Action Sheet replaces clipped dropdown
      expect(wrapper.find('.dropdown-end').exists()).toBe(false)
      await wrapper.find('[data-test="step5-actions-btn-mem-1"]').trigger('click')
      expect(wrapper.find('[data-test="step5-action-sheet"]').exists()).toBe(true)

      // Open receipt from Action Sheet and trigger Print -> must use usePrintReceipt container
      await wrapper.find('[data-test="step5-action-receipt"]').trigger('click')
      await flushPromises()
      const printBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Imprimir')
      expect(printBtn).toBeDefined()
      await printBtn!.trigger('click')
      expect(document.getElementById('disbursement-receipt-print-container')).not.toBeNull()
      expect(document.body.classList.contains(PRINTING_RECEIPT_BODY_CLASS)).toBe(true)
      vi.advanceTimersByTime(150)
      expect(printSpy).toHaveBeenCalledTimes(1)
      window.dispatchEvent(new Event('afterprint'))
      expect(document.getElementById('disbursement-receipt-print-container')).toBeNull()

      // Apply Disbursements confirmation modal
      await wrapper.find('[data-test="step5-apply-trigger"]').trigger('click')
      expect(meetingsApi.executeDisbursementPlan).not.toHaveBeenCalled()
      await wrapper.find('[data-test="step5-apply-cancel-btn"]').trigger('click')
      expect(meetingsApi.executeDisbursementPlan).not.toHaveBeenCalled()

      await wrapper.find('[data-test="step5-apply-trigger"]').trigger('click')
      await wrapper.find('[data-test="step5-apply-confirm-btn"]').trigger('click')
      await flushPromises()
      expect(meetingsApi.executeDisbursementPlan).toHaveBeenCalledTimes(1)

      // Close Meeting confirmation modal (shown after applySuccess)
      await wrapper.find('[data-test="step5-close-trigger"]').trigger('click')
      expect(meetingsApi.closeMeeting).not.toHaveBeenCalled()
      await wrapper.find('[data-test="step5-close-cancel-btn"]').trigger('click')
      expect(meetingsApi.closeMeeting).not.toHaveBeenCalled()

      await wrapper.find('[data-test="step5-close-trigger"]').trigger('click')
      await wrapper.find('[data-test="step5-close-confirm-btn"]').trigger('click')
      await flushPromises()
      expect(meetingsApi.closeMeeting).toHaveBeenCalledWith(sampleMeeting.id)

      wrapper.unmount()
      printSpy.mockRestore()
    })
  })
})

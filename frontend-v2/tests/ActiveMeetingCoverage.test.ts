import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { ref } from 'vue'
import ActiveMeetingView from '@/features/meetings/views/ActiveMeetingView.vue'
import MeetingSummaryCard from '@/features/meetings/components/active-meeting/MeetingSummaryCard.vue'
import Step1Collection from '@/features/meetings/components/active-meeting/Step1Collection.vue'
import Step2Revaluation from '@/features/meetings/components/active-meeting/Step2Revaluation.vue'
import Step3StockPurchase from '@/features/meetings/components/active-meeting/Step3StockPurchase.vue'
import Step4StockModification from '@/features/meetings/components/active-meeting/Step4StockModification.vue'
import Step5Disbursements from '@/features/meetings/components/active-meeting/Step5Disbursements.vue'
import PrintAllDraftsModal from '@/features/meetings/components/active-meeting/collection/PrintAllDraftsModal.vue'
import CreateCdtModal from '@/features/meetings/components/active-meeting/CreateCdtModal.vue'
import EditBuyStockModal from '@/features/meetings/components/active-meeting/EditBuyStockModal.vue'
import LoanModal from '@/features/meetings/components/active-meeting/LoanModal.vue'
import NoveltyModal from '@/features/meetings/components/active-meeting/NoveltyModal.vue'
import OtherDisbursementModal from '@/features/meetings/components/active-meeting/OtherDisbursementModal.vue'
import StockWithdrawalModal from '@/features/meetings/components/active-meeting/StockWithdrawalModal.vue'
import PrintReceiptModal from '@/shared/components/PrintReceiptModal.vue'
import { useActiveMeetingStore } from '@/features/meetings/stores/activeMeeting'
import { usePrintReceipt } from '@/shared/composables/usePrintReceipt'
import { meetingsApi, type Meeting, type MeetingSummary, type Operation } from '@/api/meetings.api'
import { membersApi, type Member } from '@/api/members.api'
import { stocksApi, type Stock } from '@/api/stocks.api'
import { loansApi, type Loan } from '@/api/loans.api'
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
    getMemberPayments: vi.fn(),
    getMemberStockSubscriptions: vi.fn(),
    getStockSubscriptionById: vi.fn(),
    createStockPurchase: vi.fn(),
    registerPayment: vi.fn(),
    processStockTransfer: vi.fn(),
    processStockLoanPayment: vi.fn(),
    processStockExchange: vi.fn(),
    recordExtraordinaryLoanPayment: vi.fn(),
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

vi.mock('@/features/auth/stores/authStore', () => ({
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
      return {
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
        addListener: (cb: MediaListener) => mediaListeners.get(query)?.add(cb),
        removeListener: (cb: MediaListener) => mediaListeners.get(query)?.delete(cb),
        dispatchEvent: () => true,
      }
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
  id: 'meet-12345678',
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
  { id: 'stock-1', type: 'Acción A', value: 10000, monthly_contribution: 10000, is_guaranteed: false },
  { id: 'stock-2', type: 'Acción B', value: 25000, monthly_contribution: 25000, is_guaranteed: true },
]

const sampleLoans: Loan[] = [
  {
    id: 'loan-1',
    member_id: 'mem-1',
    loan_type: 'corriente',
    principal_amount: 200000,
    outstanding_balance: 150000,
    interest_rate: 0.015,
    status: 'active',
    created_at: '2026-01-15T10:00:00Z',
  } as Loan,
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

function setupMocks() {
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
        status: 'pending',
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
    {
      type: 'loan_payment',
      description: 'Cuota Préstamo Corriente',
      amount: 15000,
      details: { principal: 10000, interest: 5000, outstanding_balance: 150000 },
    },
  ])
  vi.mocked(membersApi.getMemberInsurance).mockResolvedValue({ insurance_amount: 5000 })
  vi.mocked(membersApi.getMemberPayments).mockResolvedValue([samplePaymentOp])
  vi.mocked(membersApi.getMemberStockSubscriptions).mockResolvedValue([
    { id: 'sub-1', member_id: 'mem-1', stock_id: 'stock-1', quantity: 10, status: 'active' },
  ])
  vi.mocked(membersApi.processStockTransfer).mockResolvedValue({ operation_id: 'op-t-1', total_amount: 20000 })
  vi.mocked(membersApi.processStockLoanPayment).mockResolvedValue({ operation_id: 'op-lp-1', total_amount: 20000 })
  vi.mocked(membersApi.processStockExchange).mockResolvedValue({ operation_id: 'op-ex-1', total_amount: 5000 })
  vi.mocked(membersApi.recordExtraordinaryLoanPayment).mockResolvedValue({ operation_id: 'op-cp-1' })

  vi.mocked(stocksApi.getStocks).mockResolvedValue(sampleStocks)
  vi.mocked(loansApi.getLoans).mockResolvedValue(sampleLoans)
  vi.mocked(loansApi.getMemberLoans).mockResolvedValue(sampleLoans)
  vi.mocked(loansApi.getLoanById).mockResolvedValue(sampleLoans[0])
  vi.mocked(contributionsApi.getAll).mockResolvedValue([])
  vi.mocked(contributionsApi.getContributions).mockResolvedValue([])
}

function seedStore(step = 1, meeting: Meeting | null = sampleMeeting) {
  const store = useActiveMeetingStore()
  store.meeting = meeting ? { ...meeting } : null
  store.summary = meeting ? { ...sampleSummary } : null
  store.currentStep = step
  return store
}

describe('ActiveMeetingView & Active Meeting Modals Deep Coverage (#420)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mediaListeners.clear()
    installMatchMediaMock()
    setActivePinia(createPinia())
    setupMocks()
    setViewportWidth(1440)
    document.body.innerHTML = ''
    document.body.className = ''
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
    document.body.className = ''
  })

  it('covers responsive modals (CreateCdt, EditBuyStock, Loan, Novelty, OtherDisbursement, StockWithdrawal, PrintReceipt) and usePrintReceipt double-trigger', async () => {
    // 1. CreateCdtModal
    const cdtHidden = mount(CreateCdtModal, { props: { visible: false, members: sampleMembers } })
    expect(cdtHidden.find('dialog').exists()).toBe(false)
    cdtHidden.unmount()

    const cdt = mount(CreateCdtModal, { props: { visible: true, members: sampleMembers, memberId: 'mem-1' } })
    await cdt.find('[aria-label="Cerrar modal"]').trigger('click')
    await cdt.findAll('button').find((b) => b.text().trim() === 'Cancelar')!.trigger('click')
    expect(cdt.emitted('cancel')?.length).toBe(2)
    cdt.unmount()

    // 2. EditBuyStockModal (edit & create, mixed with 0 cash, close & cancel)
    const editBuy = mount(EditBuyStockModal, {
      props: {
        visible: true,
        isEditing: true,
        initialData: { memberId: 'mem-1', stockId: 'stock-1', quantity: 2, cashAmount: 0 },
        stocks: sampleStocks,
        members: sampleMembers,
      },
    })
    await editBuy.find('[aria-label="Cerrar modal"]').trigger('click')
    await editBuy.findAll('button').find((b) => b.text().trim() === 'Cancelar')!.trigger('click')
    expect(editBuy.emitted('cancel')?.length).toBe(2)
    editBuy.unmount()

    // 3. LoanModal cancel
    const loanM = mount(LoanModal, {
      props: { show: true, member: sampleMembers[0], maxCapacity: 300000 },
    })
    await loanM.findAll('button').find((b) => b.text().trim() === 'Cancelar')!.trigger('click')
    expect(loanM.emitted('cancel')).toHaveLength(1)
    loanM.unmount()

    // 4. NoveltyModal visible + comment input + close + hidden
    const nov = mount(NoveltyModal, { props: { visible: true, availableDues: [] } })
    await nov.find('textarea').setValue('Descuento acordado')
    await nov.find('[aria-label="Cerrar modal"]').trigger('click')
    expect(nov.emitted('close')).toHaveLength(1)
    await nov.setProps({ visible: false })
    nov.unmount()

    // 5. OtherDisbursementModal close, cancel, backdrop
    const other = mount(OtherDisbursementModal, { props: { show: true, initialData: null } })
    await other.find('[aria-label="Cerrar modal"]').trigger('click')
    await other.findAll('button').find((b) => b.text().trim() === 'Cancelar')!.trigger('click')
    await other.find('form.modal-backdrop button').trigger('click')
    expect(other.emitted('cancel')?.length).toBe(3)
    other.unmount()

    // 6. StockWithdrawalModal with stocks & empty state
    const wd = mount(StockWithdrawalModal, {
      props: {
        show: true,
        member: sampleMembers[0],
        memberStocks: [{ stockId: 'stock-1', stockType: 'Acción A', quantity: 5, currentValue: 10000 }],
      },
    })
    await wd.find('input[type="number"]').setValue('2')
    await wd.findAll('button').find((b) => b.text().trim() === 'Cancelar')!.trigger('click')
    expect(wd.emitted('cancel')).toHaveLength(1)
    wd.unmount()

    const wdEmpty = mount(StockWithdrawalModal, {
      props: { show: true, member: sampleMembers[0], memberStocks: [] },
    })
    await wdEmpty.findAll('button').find((b) => b.text().trim() === 'Cerrar')!.trigger('click')
    expect(wdEmpty.emitted('cancel')).toHaveLength(1)
    wdEmpty.unmount()

    // 7. PrintReceiptModal close button
    const pr = mount(PrintReceiptModal, {
      props: {
        isOpen: true,
        memberName: 'Ana Gómez',
        printDate: '15/06/2026',
        viewedOperations: [samplePaymentOp],
        viewedTotal: 120000,
      },
    })
    await pr.findAll('button').find((b) => b.text().trim() === 'Cerrar')!.trigger('click')
    expect(pr.emitted('close')).toHaveLength(1)
    pr.unmount()

    // 8. usePrintReceipt rapid re-call before 150ms clears pending renderTimer
    vi.useFakeTimers()
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {})
    const el = document.createElement('div')
    el.id = 'rapid-print-modal'
    el.innerHTML = '<p>Contenido recibo</p>'
    document.body.appendChild(el)
    const member = ref<Member | null>(sampleMembers[0])
    const helper = usePrintReceipt(member, 'rapid-print-modal', 'rapid-container', 'rapid-content')
    helper.printReceipt()
    vi.advanceTimersByTime(50)
    helper.printReceipt() // cancels pending renderTimer (lines 26-28)
    vi.advanceTimersByTime(150)
    expect(printSpy).toHaveBeenCalledTimes(1)
    window.dispatchEvent(new Event('afterprint'))
    printSpy.mockRestore()
  })

  it('covers ActiveMeetingView empty/short-id/steps 3-5, MeetingSummaryCard null fallback, and PrintAllDraftsModal loan/empty/cancel', async () => {
    // MeetingSummaryCard with null summary
    const nullSummary = mount(MeetingSummaryCard, { props: { summary: null } })
    expect(nullSummary.find('[data-test="kpi-participants"]').text()).toBe('0')
    nullSummary.unmount()

    // ActiveMeetingView with no active meeting
    const router = createTestRouter()
    await router.push('/meetings/active')
    await router.isReady()
    const store = seedStore(1, null)
    vi.spyOn(store, 'fetchActiveMeeting').mockResolvedValue(undefined)
    const emptyView = mount(ActiveMeetingView, { global: { plugins: [router] } })
    await flushPromises()
    expect(emptyView.text()).toContain('No hay reunión activa')
    emptyView.unmount()

    // ActiveMeetingView with short ID and switching to Steps 3, 4, 5
    seedStore(1, { ...sampleMeeting, id: 'm-99' })
    const view = mount(ActiveMeetingView, {
      global: {
        plugins: [router],
        stubs: {
          Step1Collection: { template: '<div data-test="s1" />' },
          Step2Revaluation: { template: '<div data-test="s2" />' },
          Step3StockPurchase: { template: '<div data-test="s3" />' },
          Step4StockModification: { template: '<div data-test="s4" />' },
          Step5Disbursements: { template: '<div data-test="s5" />' },
        },
      },
    })
    await flushPromises()
    expect(view.text()).toContain('#m-99')
    await view.find('[data-test="step-nav-btn-3"]').trigger('click')
    expect(view.find('[data-test="s3"]').exists()).toBe(true)
    await view.find('[data-test="step-nav-btn-4"]').trigger('click')
    expect(view.find('[data-test="s4"]').exists()).toBe(true)
    await view.find('[data-test="step-nav-btn-5"]').trigger('click')
    expect(view.find('[data-test="s5"]').exists()).toBe(true)
    view.unmount()

    // PrintAllDraftsModal with loan dues + close & cancel buttons + empty state
    const drafts = mount(PrintAllDraftsModal, {
      props: { isOpen: false, members: [sampleMembers[0]], printDate: '15 de junio de 2026' },
    })
    await drafts.setProps({ isOpen: true })
    await flushPromises()
    expect(drafts.text()).toContain('Préstamos')
    expect(drafts.text()).toContain('Saldo actual:')
    await drafts.find('[aria-label="Cerrar modal"]').trigger('click')
    await drafts.findAll('button').find((b) => b.text().trim() === 'Cancelar')!.trigger('click')
    expect(drafts.emitted('close')?.length).toBe(2)
    drafts.unmount()

    // Empty drafts state
    vi.mocked(membersApi.getMemberDues).mockResolvedValueOnce([])
    vi.mocked(membersApi.getMemberInsurance).mockResolvedValueOnce({ insurance_amount: 0 })
    const emptyDrafts = mount(PrintAllDraftsModal, {
      props: { isOpen: false, members: [sampleMembers[0]], printDate: '15 de junio de 2026' },
    })
    await emptyDrafts.setProps({ isOpen: true })
    await flushPromises()
    expect(emptyDrafts.text()).toContain('No hay recibos pendientes por generar.')
    emptyDrafts.unmount()
  })

  it('covers Step1Collection filters, search, print drafts modal, mobile receipt, desktop inline & undo modal', async () => {
    setViewportWidth(1440)
    seedStore(1)
    const wrapper = mount(Step1Collection)
    await flushPromises()

    // Filters: Pendientes, Pagados, Todos + search input
    const buttons = wrapper.findAll('button')
    await buttons.find((b) => b.text().includes('Pendientes'))!.trigger('click')
    await buttons.find((b) => b.text().includes('Pagados'))!.trigger('click')
    await buttons.find((b) => b.text().includes('Todos'))!.trigger('click')
    await wrapper.find('input[type="search"]').setValue('Ana')
    await wrapper.find('input[type="search"]').setValue('')

    // Print all drafts modal trigger
    await wrapper.find('[data-test="step1-print-all-drafts-btn"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Vista Previa: Todos los Borradores')

    // Undo modal trigger for paid member
    await wrapper.find('[data-test="step1-undo-btn-mem-1"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Anular Cobro (Paso 1)')

    // Select paid member on Desktop -> inline PaymentReceiptView; select pending -> inline PaymentForm
    await wrapper.find('[data-test="step1-select-btn-mem-1"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Cerrar Detalles')

    await wrapper.find('[data-test="step1-select-btn-mem-2"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Registro de Cobro')

    // Close edit/fine/novelty modals & clear selection
    const backBtn = wrapper.findAll('button').find((b) => b.text().includes('Cerrar Detalles'))
    await backBtn!.trigger('click')
    await flushPromises()

    // Mobile Ver Recibo opens sheet modal
    setViewportWidth(360)
    await flushPromises()
    await wrapper.find('[data-test="step1-mobile-receipt-btn-mem-1"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="step1-sheet-content"]').exists()).toBe(true)

    wrapper.unmount()
  })

  it('covers Step2Revaluation error state and executed snapshot state', async () => {
    setViewportWidth(1440)
    seedStore(2)
    vi.mocked(meetingsApi.getRevaluationPreview).mockRejectedValueOnce(new Error('Error preview'))
    const errWrap = mount(Step2Revaluation)
    await flushPromises()
    expect(errWrap.text()).toContain('Error preview')
    errWrap.unmount()

    vi.mocked(meetingsApi.getRevaluationPreview).mockResolvedValueOnce({
      total_contributions: 100000,
      total_interest: 45000,
      total_to_distribute: 145000,
      total_mandatory_contributions: 0,
      mandatory_contributions_by_type: [],
      status: 'executed',
      executed_at: '2026-06-15T16:00:00Z',
      details: [],
    })
    const execWrap = mount(Step2Revaluation)
    await flushPromises()
    expect(execWrap.text()).toContain('Snapshot Ejecutado')
    execWrap.unmount()
  })

  it('covers Step3StockPurchase operations view, mobile cards, Action Sheet actions, search, and error state', async () => {
    setViewportWidth(768)
    seedStore(3)
    const wrapper = mount(Step3StockPurchase)
    await flushPromises()

    // Search input
    await wrapper.find('input[type="search"]').setValue('Ana')
    await wrapper.find('input[type="search"]').setValue('')

    // Action sheet: Buy, CDT, Receipt
    await wrapper.find('[data-test="step3-actions-btn-mem-1"]').trigger('click')
    await wrapper.find('[data-test="step3-action-buy"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Agregar compra de acción')

    await wrapper.find('[data-test="step3-actions-btn-mem-1"]').trigger('click')
    await wrapper.find('[data-test="step3-action-cdt"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Crear CDT')

    await wrapper.find('[data-test="step3-actions-btn-mem-1"]').trigger('click')
    await wrapper.find('[data-test="step3-action-receipt"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Vista Previa del Recibo')

    // Switch to Operaciones tab -> view operation detail -> Regresar
    const opsBtn = wrapper.findAll('button').find((b) => b.text().includes('Operaciones ('))
    await opsBtn!.trigger('click')
    await flushPromises()
    const detailBtn = wrapper.findAll('button').find((b) => b.text().includes('Detalle'))
    await detailBtn!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Detalle de Operación')
    const backBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Regresar')
    await backBtn!.trigger('click')
    await flushPromises()

    // Mobile Ver Recibo on member card
    setViewportWidth(360)
    await flushPromises()
    const byMemberBtn = wrapper.findAll('button').find((b) => b.text().includes('Por Socio'))
    await byMemberBtn!.trigger('click')
    await flushPromises()
    const mobileReceipt = wrapper.findAll('button').find((b) => b.text().includes('Ver Recibo'))
    await mobileReceipt!.trigger('click')
    await flushPromises()

    // Next step emit on Desktop
    setViewportWidth(1440)
    await flushPromises()
    const nextBtn = wrapper.findAll('button').find((b) => b.text().includes('Siguiente Paso: Modificar'))
    await nextBtn!.trigger('click')
    expect(wrapper.emitted('completed')).toHaveLength(1)
    wrapper.unmount()

    // Error state
    vi.mocked(membersApi.getMembers).mockRejectedValueOnce(new Error('Fallo paso 3'))
    const errWrap = mount(Step3StockPurchase)
    await flushPromises()
    expect(errWrap.text()).toContain('Fallo paso 3')
    errWrap.unmount()
  })

  it('covers Step4StockModification all 4 modal/receipt flows, details view, search, pagination, and error state', async () => {
    setViewportWidth(768)
    seedStore(4)
    const wrapper = mount(Step4StockModification)
    await flushPromises()

    // Search input
    await wrapper.find('input[type="search"]').setValue('Ana')
    await wrapper.find('input[type="search"]').setValue('')

    // 1. Details view (Case 1) + Regresar
    await wrapper.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
    await wrapper.find('[data-test="step4-action-details"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Detalle de Operaciones')
    await wrapper.findAll('button').find((b) => b.text().trim() === 'Regresar')!.trigger('click')
    await flushPromises()

    // 2. Transfer flow (Modal -> Prepare -> Case 3 Receipt -> Confirm)
    await wrapper.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
    await wrapper.find('[data-test="step4-action-transfer"]').trigger('click')
    await flushPromises()
    const transferSelects = wrapper.findAll('dialog.modal-open select')
    await transferSelects[0].setValue('sub-1')
    await flushPromises()
    await wrapper.find('dialog.modal-open input[type="number"]').setValue('2')
    await flushPromises()
    await wrapper.findAll('dialog.modal-open select')[1].setValue('mem-2')
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text().includes('Preparar Transferencia'))!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Total a transferir:')
    await wrapper.findAll('button').find((b) => b.text().includes('Confirmar Transferencia'))!.trigger('click')
    await flushPromises()
    expect(membersApi.processStockTransfer).toHaveBeenCalledTimes(1)

    // 3. Loan payment with stock (Modal -> Prepare -> Case 4 Receipt -> Confirm)
    await wrapper.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
    await wrapper.find('[data-test="step4-action-loan-payment"]').trigger('click')
    await flushPromises()
    await wrapper.findAll('dialog.modal-open select')[0].setValue('sub-1')
    await flushPromises()
    await wrapper.find('dialog.modal-open input[type="number"]').setValue('2')
    await flushPromises()
    await wrapper.findAll('dialog.modal-open select')[1].setValue('loan-1')
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text().includes('Preparar Pago'))!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Impacto en el crédito')
    await wrapper.findAll('button').find((b) => b.text().includes('Confirmar Pago'))!.trigger('click')
    await flushPromises()
    expect(membersApi.processStockLoanPayment).toHaveBeenCalledTimes(1)

    // 4. Cash loan payment (Modal -> Prepare -> Case 5 Receipt -> Confirm)
    await wrapper.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
    await wrapper.find('[data-test="step4-action-cash-payment"]').trigger('click')
    await flushPromises()
    await wrapper.find('dialog.modal-open select').setValue('loan-1')
    await flushPromises()
    await wrapper.find('dialog.modal-open input[type="number"]').setValue('25000')
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text().includes('Preparar Pago'))!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Abono a Crédito con Efectivo')
    await wrapper.findAll('button').find((b) => b.text().includes('Confirmar Abono'))!.trigger('click')
    await flushPromises()
    expect(membersApi.recordExtraordinaryLoanPayment).toHaveBeenCalledTimes(1)

    // 5. Stock Modification / Exchange (Modal -> negative diff credit -> positive diff cash -> Prepare -> Case 2 Receipt -> Confirm)
    await wrapper.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
    await wrapper.find('[data-test="step4-action-modify"]').trigger('click')
    await flushPromises()
    const modSelects = wrapper.findAll('dialog.modal-open select')
    await modSelects[0].setValue('sub-1')
    await modSelects[1].setValue('stock-2')
    await flushPromises()
    const modInputs = wrapper.findAll('dialog.modal-open input[type="number"]')
    await modInputs[0].setValue('1') // 10,000
    await modInputs[1].setValue('1') // 25,000 -> diff -15,000
    await flushPromises()
    await wrapper.findAll('dialog.modal-open select')[2].setValue('credit')
    await flushPromises()
    await wrapper.findAll('dialog.modal-open select')[3].setValue('new_current_loan')
    await flushPromises()
    // Now flip to positive diff (3 x 10,000 vs 1 x 25,000 -> +5,000) with cash
    await modInputs[0].setValue('3')
    await flushPromises()
    await wrapper.findAll('dialog.modal-open select')[2].setValue('cash')
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text().includes('Preparar Modificación'))!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Operación neta:')
    await wrapper.findAll('button').find((b) => b.text().includes('Confirmar Modificación'))!.trigger('click')
    await flushPromises()
    expect(membersApi.processStockExchange).toHaveBeenCalledTimes(1)

    // Next step emit & mobile Ver Detalles
    await wrapper.findAll('button').find((b) => b.text().includes('Siguiente Paso: Desembolsos'))!.trigger('click')
    expect(wrapper.emitted('completed')).toHaveLength(1)

    setViewportWidth(360)
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text().includes('Ver Detalles'))!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Detalle de Operaciones')
    wrapper.unmount()
  })

  it('covers Step5Disbursements Action Sheet handlers (Loan, Withdrawal, Other, Edit, Remove), search, mobile receipt, and error states', async () => {
    setViewportWidth(768)
    seedStore(5)
    const router = createTestRouter()
    await router.push('/meetings/active')
    await router.isReady()

    // Insufficient cash branch (available_cash < total_to_disburse)
    vi.mocked(meetingsApi.getDisbursementPlan).mockResolvedValueOnce({
      available_cash: 50000,
      total_to_disburse: 100000,
      plan: [
        {
          type: 'loan_disbursement',
          member_id: 'mem-1',
          amount: 100000,
          status: 'pending',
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

    const wrapper = mount(Step5Disbursements, { global: { plugins: [router] } })
    await flushPromises()

    // Search input
    await wrapper.find('input[type="search"]').setValue('Ana')
    await wrapper.find('input[type="search"]').setValue('')

    // Action Sheet -> Préstamo
    await wrapper.find('[data-test="step5-actions-btn-mem-1"]').trigger('click')
    await wrapper.findAll('[data-test="step5-action-sheet"] button').find((b) => b.text().includes('Préstamo'))!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Registrar Préstamo')

    // Action Sheet -> Retiro Acciones
    await wrapper.find('[data-test="step5-actions-btn-mem-1"]').trigger('click')
    await wrapper.findAll('[data-test="step5-action-sheet"] button').find((b) => b.text().includes('Retiro Acciones'))!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Retiro de Acciones')

    // Action Sheet -> Otro Desembolso
    await wrapper.find('[data-test="step5-actions-btn-mem-1"]').trigger('click')
    await wrapper.findAll('[data-test="step5-action-sheet"] button').find((b) => b.text().includes('Otro Desembolso'))!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Otro Desembolso')

    // Action Sheet -> Editar & Eliminar pending disbursement
    await wrapper.find('[data-test="step5-actions-btn-mem-1"]').trigger('click')
    const editBtn = wrapper.findAll('[data-test="step5-action-sheet"] button').find((b) => b.text().includes('Editar'))
    if (editBtn) {
      await editBtn.trigger('click')
      await flushPromises()
    }
    await wrapper.find('[data-test="step5-actions-btn-mem-1"]').trigger('click')
    const delBtn = wrapper.findAll('[data-test="step5-action-sheet"] button').find((b) => b.text().includes('Eliminar'))
    if (delBtn) {
      await delBtn.trigger('click')
      await flushPromises()
    }

    // Apply error & close error banners
    vi.mocked(meetingsApi.executeDisbursementPlan).mockRejectedValueOnce(new Error('Fallo aplicar'))
    if (wrapper.find('[data-test="step5-apply-trigger"]').exists()) {
      await wrapper.find('[data-test="step5-apply-trigger"]').trigger('click')
      await wrapper.find('[data-test="step5-apply-confirm-btn"]').trigger('click')
      await flushPromises()
      expect(wrapper.text()).toContain('Fallo aplicar')
    }

    vi.mocked(meetingsApi.closeMeeting).mockRejectedValueOnce(new Error('Fallo cerrar'))
    if (wrapper.find('[data-test="step5-close-trigger"]').exists()) {
      await wrapper.find('[data-test="step5-close-trigger"]').trigger('click')
      await wrapper.find('[data-test="step5-close-confirm-btn"]').trigger('click')
      await flushPromises()
      expect(wrapper.text()).toContain('Fallo cerrar')
    }

    // Mobile Ver Recibo
    setViewportWidth(360)
    await flushPromises()
    const mobileRecBtn = wrapper.findAll('button').find((b) => b.text().includes('Ver Recibo'))
    if (mobileRecBtn) {
      await mobileRecBtn.trigger('click')
      await flushPromises()
    }
    wrapper.unmount()

    // Error state on load
    vi.mocked(meetingsApi.getDisbursementPlan).mockRejectedValueOnce(new Error('Error plan'))
    const errWrap = mount(Step5Disbursements, { global: { plugins: [router] } })
    await flushPromises()
    expect(errWrap.text()).toContain('Error plan')
    errWrap.unmount()
  })

  it('closes remaining modal cancel/close, desktop operations, Step 2 detail, Step 4 error/cancel, and Step 5 pending edit/delete branches', async () => {
    const router = createTestRouter()
    await router.push('/meetings/active')
    await router.isReady()

    // 1. ActiveMeetingView loading=true branch (line 78)
    const loadStore = seedStore(1, null)
    loadStore.loading = true
    const loadingView = mount(ActiveMeetingView, { global: { plugins: [router] } })
    expect(loadingView.text()).not.toContain('No hay reunión activa')
    loadingView.unmount()

    // 2. PrintAllDraftsModal fallback branches (no stock_quantity, stock_quantity without monthly_contribution, empty loan details)
    vi.mocked(membersApi.getMemberDues).mockResolvedValueOnce([
      { type: 'stock_fee', description: 'Cuota sin cantidad', amount: 10000 },
      { type: 'stock_fee', description: 'Cuota sin aporte unitario', amount: 10000, stock_quantity: 1 },
      { type: 'loan_payment', description: 'Cuota sin detalle', amount: 5000, details: {} },
    ])
    vi.mocked(membersApi.getMemberInsurance).mockResolvedValueOnce({ insurance_amount: 0 })
    const fallbackDrafts = mount(PrintAllDraftsModal, {
      props: { isOpen: false, members: [sampleMembers[0]], printDate: '15/06/2026' },
    })
    await fallbackDrafts.setProps({ isOpen: true })
    await flushPromises()
    expect(fallbackDrafts.text()).toContain('Cuota sin cantidad')
    fallbackDrafts.unmount()

    // 3. Step1Collection: iPad sheet close + EditFineModal / NoveltyModal / EditLoanPaymentModal + iPad receipt undo
    setViewportWidth(768)
    seedStore(1)
    const s1 = mount(Step1Collection)
    await flushPromises()
    await s1.find('[data-test="step1-select-btn-mem-2"]').trigger('click')
    await flushPromises()
    const addOtherBtn = s1.findAll('button').find((b) => b.text().includes('Otro pago'))
    if (addOtherBtn) {
      await addOtherBtn.trigger('click')
      await flushPromises()
      const fineCancel = s1.findAll('dialog.modal-open button').find((b) => b.text().trim() === 'Cancelar')
      if (fineCancel) await fineCancel.trigger('click')
    }
    const addNovBtn = s1.findAll('button').find((b) => b.text().includes('Novedad'))
    if (addNovBtn) {
      await addNovBtn.trigger('click')
      await flushPromises()
      const novCancel = s1.findAll('dialog.modal-open button').find((b) => b.text().trim() === 'Cancelar')
      if (novCancel) await novCancel.trigger('click')
    }
    const editLoanBtn = s1.findAll('button').find((b) => b.text().trim() === 'Editar')
    if (editLoanBtn) {
      await editLoanBtn.trigger('click')
      await flushPromises()
      const loanCancel = s1.findAll('dialog.modal-open button').find((b) => b.text().trim() === 'Cancelar')
      if (loanCancel) await loanCancel.trigger('click')
    }
    // Resizing from iPad to Mobile while unpaid member sheet is open hides PaymentForm live
    setViewportWidth(360)
    await flushPromises()
    expect(s1.find('[data-test="step1-sheet-content"] form').exists()).toBe(false)
    setViewportWidth(768)
    await flushPromises()

    // Close iPad sheet modal via Escape keydown (covers Modal @close handler)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()

    // Open paid member receipt on iPad sheet and trigger Anular Cobro + Print
    await s1.find('[data-test="step1-select-btn-mem-1"]').trigger('click')
    await flushPromises()
    const undoSheetBtn = s1.findAll('[data-test="step1-sheet-content"] button').find((b) => b.text().includes('Anular'))
    if (undoSheetBtn) {
      await undoSheetBtn.trigger('click')
      await flushPromises()
    }
    s1.unmount()

    // 4. Step2Revaluation: click rows with dividends > 0 and dividends === 0, plus closeConfirmModal while executing
    setViewportWidth(1440)
    seedStore(2)
    vi.mocked(meetingsApi.getRevaluationPreview).mockResolvedValueOnce({
      total_contributions: 100000,
      total_interest: 45000,
      total_to_distribute: 145000,
      total_mandatory_contributions: 0,
      mandatory_contributions_by_type: [],
      status: 'preview',
      details: [
        {
          stock_id: 'stock-g',
          type: 'Garantizada',
          is_guaranteed: true,
          previous_value: 10000,
          growth_from_contributions: 100,
          growth_from_interest: 200,
          total_growth_per_share: 300,
          estimated_growth_from_contributions: 50,
          new_value: 10300,
          total_shares: 50,
          dividends_generated: 5000,
        },
        {
          stock_id: 'stock-c',
          type: 'Común',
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
    let resolveConfirm!: () => void
    vi.mocked(meetingsApi.confirmRevaluation).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveConfirm = () =>
            resolve({
              total_contributions: 100000,
              total_interest: 45000,
              total_to_distribute: 145000,
              total_mandatory_contributions: 0,
              mandatory_contributions_by_type: [],
              status: 'executed',
              details: [],
            })
        })
    )
    const s2 = mount(Step2Revaluation)
    await flushPromises()
    const rows = s2.findAll('tbody tr')
    await rows[0].trigger('click')
    await flushPromises()
    expect(s2.text()).toContain('Dividendos Generados:')
    await rows[1].trigger('click')
    await flushPromises()
    await s2.findAll('button').find((b) => b.text().includes('Volver a Resumen'))!.trigger('click')
    // Start executing and attempt Escape close while in flight
    await s2.find('[data-test="revaluation-execute-trigger"]').trigger('click')
    const execPromise = s2.find('[data-test="revaluation-confirm-btn"]').trigger('click')
    await flushPromises()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    resolveConfirm()
    await execPromise
    await flushPromises()
    s2.unmount()

    // 5. Step3StockPurchase: desktop & mobile Operaciones Recibo/Detalle (with empty description) + Action Sheet for 0-purchase member + empty operations
    setViewportWidth(1440)
    seedStore(3)
    vi.mocked(meetingsApi.getMeetingPurchases).mockResolvedValueOnce([
      { ...samplePurchaseOp, description: '' },
    ])
    vi.mocked(membersApi.getMemberStockSubscriptions).mockResolvedValueOnce([]).mockResolvedValueOnce([])
    const s3 = mount(Step3StockPurchase)
    await flushPromises()
    await s3.find('[data-test="step3-actions-btn-mem-2"]').trigger('click')
    await s3.find('[aria-label="Cerrar modal"]').trigger('click')
    await s3.findAll('button').find((b) => b.text().includes('Operaciones ('))!.trigger('click')
    await flushPromises()
    await s3.find('table tbody button[title="Ver detalle"]').trigger('click')
    await flushPromises()
    await s3.findAll('button').find((b) => b.text().trim() === 'Regresar')!.trigger('click')
    await flushPromises()
    await s3.find('table tbody button[title="Imprimir Recibo"]').trigger('click')
    await flushPromises()
    setViewportWidth(360)
    await flushPromises()
    await s3.findAll('article button').find((b) => b.text().trim() === 'Recibo')!.trigger('click')
    s3.unmount()

    // Empty operations table/mobile state
    vi.mocked(meetingsApi.getMeetingPurchases).mockResolvedValueOnce([])
    const s3Empty = mount(Step3StockPurchase)
    await flushPromises()
    await s3Empty.findAll('button').find((b) => b.text().includes('Operaciones ('))!.trigger('click')
    await flushPromises()
    expect(s3Empty.text()).toContain('No hay operaciones de compra registradas')
    s3Empty.unmount()

    // 6. Step4StockModification: close Action Sheet + 0-op member + negative diff receipt + full-pay loan receipts + no-description op + error state
    setViewportWidth(768)
    seedStore(4)
    vi.mocked(meetingsApi.getMeetingTransfers).mockResolvedValueOnce([
      { ...sampleTransferOp, description: '' },
    ])
    const s4 = mount(Step4StockModification)
    await flushPromises()
    await s4.find('[data-test="step4-actions-btn-mem-2"]').trigger('click')
    await s4.find('[aria-label="Cerrar modal"]').trigger('click')

    // View details of op without description (covers line 35)
    await s4.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
    await s4.find('[data-test="step4-action-details"]').trigger('click')
    await flushPromises()
    await s4.findAll('button').find((b) => b.text().trim() === 'Regresar')!.trigger('click')
    await flushPromises()

    // Modification receipt with negative difference (< 0) -> covers lines 80-81
    await s4.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
    await s4.find('[data-test="step4-action-modify"]').trigger('click')
    await flushPromises()
    const modSelects = s4.findAll('dialog.modal-open select')
    await modSelects[0].setValue('sub-1')
    await modSelects[1].setValue('stock-2')
    await flushPromises()
    const modInputs = s4.findAll('dialog.modal-open input[type="number"]')
    await modInputs[0].setValue('1')
    await modInputs[1].setValue('1')
    await flushPromises()
    await s4.findAll('dialog.modal-open select')[2].setValue('cash')
    await flushPromises()
    await s4.findAll('button').find((b) => b.text().includes('Preparar Modificación'))!.trigger('click')
    await flushPromises()
    expect(s4.text()).toContain('Debe pagar:')
    await s4.findAll('button').find((b) => b.text().trim() === 'Cancelar')!.trigger('click')
    await flushPromises()

    // Loan payment with stock paying full balance (newBalance === 0 -> covers line 208)
    vi.mocked(loansApi.getMemberLoans).mockResolvedValue([
      { ...sampleLoans[0], outstanding_balance: 20000 },
    ])
    await s4.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
    await s4.find('[data-test="step4-action-loan-payment"]').trigger('click')
    await flushPromises()
    await s4.findAll('dialog.modal-open select')[0].setValue('sub-1')
    await flushPromises()
    await s4.find('dialog.modal-open input[type="number"]').setValue('2')
    await flushPromises()
    await s4.findAll('dialog.modal-open select')[1].setValue('loan-1')
    await flushPromises()
    await s4.findAll('button').find((b) => b.text().includes('Preparar Pago'))!.trigger('click')
    await flushPromises()
    await s4.findAll('button').find((b) => b.text().trim() === 'Cancelar')!.trigger('click')
    await flushPromises()

    // Cash loan payment paying full balance (newBalance === 0 -> covers line 275)
    await s4.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
    await s4.find('[data-test="step4-action-cash-payment"]').trigger('click')
    await flushPromises()
    await s4.find('dialog.modal-open select').setValue('loan-1')
    await flushPromises()
    await s4.find('dialog.modal-open input[type="number"]').setValue('20000')
    await flushPromises()
    await s4.findAll('button').find((b) => b.text().includes('Preparar Pago'))!.trigger('click')
    await flushPromises()
    await s4.findAll('button').find((b) => b.text().trim() === 'Cancelar')!.trigger('click')
    await flushPromises()

    for (const actionTestId of [
      'step4-action-transfer',
      'step4-action-loan-payment',
      'step4-action-cash-payment',
      'step4-action-modify',
    ]) {
      await s4.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
      await s4.find(`[data-test="${actionTestId}"]`).trigger('click')
      await flushPromises()
      await s4.find('dialog.modal-open [aria-label="Cerrar modal"]').trigger('click')
      await flushPromises()

      await s4.find('[data-test="step4-actions-btn-mem-1"]').trigger('click')
      await s4.find(`[data-test="${actionTestId}"]`).trigger('click')
      await flushPromises()
      await s4.findAll('dialog.modal-open button').find((b) => b.text().trim() === 'Cancelar')!.trigger('click')
      await flushPromises()
    }
    s4.unmount()

    vi.mocked(meetingsApi.getMeetingTransfers).mockRejectedValueOnce(new Error('Fallo paso 4'))
    const s4Err = mount(Step4StockModification)
    await flushPromises()
    expect(s4Err.text()).toContain('Fallo paso 4')
    s4Err.unmount()

    // 7. Step5Disbursements: close Action Sheet + 0-disbursement member + pending payment Editar/Eliminar + closeError + in-flight modal close guards
    setViewportWidth(768)
    seedStore(5)
    vi.mocked(meetingsApi.getDisbursementPlan).mockResolvedValueOnce({
      available_cash: 500000,
      total_to_disburse: 50000,
      plan: [
        {
          type: 'other_disbursement',
          member_id: 'mem-1',
          amount: 50000,
          pending_member_payment_id: 'pmp-1',
          notes: 'Pago pendiente socio',
        },
      ],
    })
    let resolveApply!: () => void
    vi.mocked(meetingsApi.executeDisbursementPlan).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveApply = () => resolve({ operation_ids: ['op-1'], total_disbursed: 50000 })
        })
    )
    const s5 = mount(Step5Disbursements, { global: { plugins: [router] } })
    await flushPromises()
    await s5.find('[data-test="step5-actions-btn-mem-2"]').trigger('click')
    await s5.find('[aria-label="Cerrar modal"]').trigger('click')

    // In-flight apply modal close guard (line 661)
    await s5.find('[data-test="step5-apply-trigger"]').trigger('click')
    const applyPromise = s5.find('[data-test="step5-apply-confirm-btn"]').trigger('click')
    await flushPromises()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    resolveApply()
    await applyPromise
    await flushPromises()

    await s5.find('[data-test="step5-actions-btn-mem-1"]').trigger('click')
    const s5Edit = s5.findAll('[data-test="step5-action-sheet"] button').find((b) => b.text().includes('Editar'))
    expect(s5Edit).toBeDefined()
    await s5Edit!.trigger('click')
    await flushPromises()

    await s5.find('[data-test="step5-actions-btn-mem-1"]').trigger('click')
    const s5Del = s5.findAll('[data-test="step5-action-sheet"] button').find((b) => b.text().includes('Eliminar'))
    expect(s5Del).toBeDefined()
    await s5Del!.trigger('click')
    await flushPromises()
    s5.unmount()

    // Step 5 empty plan -> Close error banner (line 293) + in-flight close modal guard (line 671)
    vi.mocked(meetingsApi.getDisbursementPlan).mockResolvedValueOnce({
      available_cash: 500000,
      total_to_disburse: 0,
      plan: [],
    })
    let rejectClose!: (err: Error) => void
    vi.mocked(meetingsApi.closeMeeting).mockReset()
    vi.mocked(meetingsApi.closeMeeting).mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectClose = reject
        })
    )
    const s5Close = mount(Step5Disbursements, { global: { plugins: [router] } })
    await flushPromises()
    await s5Close.find('[data-test="step5-close-trigger"]').trigger('click')
    const closePromise = s5Close.find('[data-test="step5-close-confirm-btn"]').trigger('click')
    await flushPromises()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    rejectClose(new Error('No se pudo cerrar'))
    await closePromise
    await flushPromises()
    expect(s5Close.text()).toContain('No se pudo cerrar')
    s5Close.unmount()
  })
})


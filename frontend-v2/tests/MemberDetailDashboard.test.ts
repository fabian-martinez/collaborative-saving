import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { useMemberDetailStore } from '@/features/members/stores/memberDetail'
import {
  formatDueOrPaymentType,
  formatAccountType,
  addOneMonth
} from '@/features/members/utils/memberLabels'
import MemberDetailView from '@/features/members/views/MemberDetailView.vue'
import { membersApi } from '@/api/members.api'
import { ledgerApi } from '@/api/ledger.api'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 'member-1' } }),
  useRouter: () => ({ push: vi.fn() })
}))

vi.mock('@/features/meetings/stores/activeMeeting', () => ({
  useActiveMeetingStore: () => ({
    meetingId: null,
    fetchActiveMeeting: vi.fn().mockResolvedValue(null)
  })
}))

describe('memberLabels helpers', () => {
  it('translates technical due/payment types to Spanish', () => {
    expect(formatDueOrPaymentType('mandatory_contribution')).toBe('Aporte obligatorio')
    expect(formatDueOrPaymentType('stock_fee')).toBe('Cuota de acción')
    expect(formatDueOrPaymentType('loan_payment')).toBe('Pago de préstamo')
    expect(formatDueOrPaymentType('unknown_key')).toBe('unknown_key')
  })

  it('translates account types to Spanish', () => {
    expect(formatAccountType('INSURANCE_INCOME')).toBe('Seguro')
    expect(formatAccountType('STOCK_CAPITAL')).toBe('Capital de Acciones')
    expect(formatAccountType('LOANS_RECEIVABLE')).toBe('Préstamos por Cobrar')
  })

  it('adds one calendar month accurately', () => {
    const next = addOneMonth('2026-11-24T12:00:00Z')
    expect(next.getMonth()).toBe(11) // December (0-indexed)
    expect(next.getDate()).toBe(24)
  })
})

describe('useMemberDetailStore dashboard metrics', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('computes accumulatedInsurance, memberAccountsSummary, totalStockUnits, and nextDueInfo', () => {
    const store = useMemberDetailStore()

    store.stockSubscriptions = [
      {
        id: 'sub-1',
        stock_id: 's-1',
        stock_type: 'Bono Navideño 2026',
        quantity: 21,
        purchase_date: '2026-01-10',
        status: 'active'
      },
      {
        id: 'sub-2',
        stock_id: 's-2',
        stock_type: 'Acciones Grandes',
        quantity: 1,
        purchase_date: '2026-02-10',
        status: 'active'
      }
    ]

    store.purchases = [
      {
        stock_subscription_id: 'sub-1',
        stock_id: 's-1',
        stock_type: 'Bono Navideño 2026',
        quantity: 21,
        unit_value: 50000,
        total_value: 1050000,
        purchase_date: '2026-01-10',
        meeting_id: 'm-1',
        operation_id: 'op-1'
      }
    ]

    store.dues = [
      {
        type: 'stock_fee',
        description: 'Cuota de acción: Bono Navideño 2026',
        amount: 1050000,
        reference_id: 'sub-1'
      }
    ]

    store.loans = [
      {
        id: 'loan-1',
        member_id: 'member-1',
        loan_type: 'corriente',
        approved_amount: 30000000,
        disbursed_amount: 30000000,
        outstanding_balance: 25522966,
        monthly_payment_amount: 420000,
        interest_rate: 1.5,
        term: 60,
        status: 'active',
        creation_date: '2026-01-01'
      }
    ]

    store.payments = [
      {
        operation_id: 'pay-1',
        type: 'loan_payment',
        total_amount: 217600,
        date: '2026-11-24T12:00:00Z',
        meeting_id: 'm-1',
        entries: []
      }
    ]

    store.ledgerEntries = [
      {
        id: 'le-1',
        operation_id: 'op-10',
        account_type: 'INSURANCE_INCOME',
        amount: -15000,
        created_at: '2026-11-24T12:00:00Z',
        description: 'Seguro de deuda'
      },
      {
        id: 'le-2',
        operation_id: 'op-11',
        account_type: 'INSURANCE_INCOME',
        amount: -30000,
        created_at: '2026-10-24T12:00:00Z',
        description: 'Seguro de deuda'
      },
      {
        id: 'le-3',
        operation_id: 'op-12',
        account_type: 'STOCK_CAPITAL',
        amount: -1050000,
        created_at: '2026-11-24T12:00:00Z',
        description: 'Aporte acciones'
      }
    ]

    expect(store.totalStockUnits).toBe(22)
    expect(store.accumulatedInsurance).toBe(45000)
    expect(store.memberAccountsSummary).toHaveLength(2)
    expect(store.memberAccountsSummary[0].accountType).toBe('INSURANCE_INCOME')
    expect(store.memberAccountsSummary[0].balance).toBe(45000)
    expect(store.nextDueInfo.amount).toBe(420000)
    expect((store.nextDueInfo.date as Date).getMonth()).toBe(11)

    const financials = store.getSubscriptionFinancials(store.stockSubscriptions[0])
    expect(financials.subscriptionValue).toBe(50000)
    expect(financials.currentFee).toBe(1050000)
  })
})

describe('MemberDetailView redesigned layout', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.spyOn(membersApi, 'getMemberById').mockResolvedValue({
      id: 'member-1',
      name: 'SUAREZ FERNANDO',
      email: 'suarez.fernando@test.example.com',
      role: 'member',
      status: 'active',
      registration_date: '2025-08-30T00:00:00Z'
    })
    vi.spyOn(membersApi, 'getMemberDues').mockResolvedValue([])
    vi.spyOn(membersApi, 'getMemberPayments').mockResolvedValue([])
    vi.spyOn(membersApi, 'getMemberPurchases').mockResolvedValue([])
    vi.spyOn(membersApi, 'getMemberLoans').mockResolvedValue([])
    vi.spyOn(membersApi, 'getMemberStockSubscriptions').mockResolvedValue([])
    vi.spyOn(ledgerApi, 'getLedgerEntries').mockResolvedValue({
      data: [
        {
          id: 'le-1',
          operation_id: 'op-1',
          account_type: 'INSURANCE_INCOME',
          amount: -25000,
          created_at: '2026-11-24T12:00:00Z'
        }
      ],
      page: 1,
      limit: 500,
      total: 1
    })
  })

  it('renders 5 tabs, accumulated insurance without Recalcular button, and no payment/loan action buttons in sidebar', async () => {
    const wrapper = mount(MemberDetailView, {
      global: {
        stubs: {
          RegisterPaymentModal: true,
          PaymentDetailModal: true,
          EditLoanTermsModal: true,
          LoanBreakdownModal: true,
          MemberForm: true,
          Modal: true
        }
      }
    })

    await new Promise(resolve => setTimeout(resolve, 20))

    const text = wrapper.text()
    expect(text).toContain('SUAREZ FERNANDO')
    expect(text).toContain('Editar')
    expect(text).toContain('Seguro Acumulado')
    expect(text).not.toContain('Recalcular')
    expect(text).not.toContain('+ Registrar Pago')
    expect(text).not.toContain('+ Nuevo Préstamo')
    expect(text).toContain('Resumen')
    expect(text).toContain('Préstamos y Cronograma')
    expect(text).toContain('Acciones')
    expect(text).toContain('Cuentas')
    expect(text).toContain('Movimientos')
  })
})

describe('TabLoansAndSchedule filtering', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('shows only active loans by default and groups filter buttons by loan_type', async () => {
    const { default: TabLoansAndSchedule } = await import(
      '@/features/members/views/tabs/TabLoansAndSchedule.vue'
    )
    const store = useMemberDetailStore()
    store.loans = [
      {
        id: 'l-1',
        member_id: 'm-1',
        loan_type: 'accion',
        approved_amount: 100000,
        disbursed_amount: 100000,
        outstanding_balance: 50000,
        monthly_payment_amount: 10000,
        interest_rate: 1,
        term: 10,
        status: 'active',
        creation_date: '2026-01-01'
      },
      {
        id: 'l-2',
        member_id: 'm-1',
        loan_type: 'accion',
        approved_amount: 200000,
        disbursed_amount: 200000,
        outstanding_balance: 150000,
        monthly_payment_amount: 20000,
        interest_rate: 1,
        term: 10,
        status: 'active',
        creation_date: '2026-02-01'
      },
      {
        id: 'l-3',
        member_id: 'm-1',
        loan_type: 'corriente',
        approved_amount: 300000,
        disbursed_amount: 300000,
        outstanding_balance: 0,
        monthly_payment_amount: 30000,
        interest_rate: 1.5,
        term: 10,
        status: 'closed',
        creation_date: '2025-01-01'
      }
    ]

    const wrapper = mount(TabLoansAndSchedule, {
      props: { memberId: 'm-1', store }
    })

    const text = wrapper.text()
    expect(text).toContain('Todos (2)')
    expect(text).toContain('accion (2)')
    expect(text).not.toContain('corriente')
    expect(text).toContain('Ver detalle →')
  })
})

describe('LoanBreakdownModal principal-only monthly payment', () => {
  it('treats monthly_payment_amount as principal only and adds interest on top', async () => {
    const { default: LoanBreakdownModal } = await import(
      '@/features/members/components/LoanBreakdownModal.vue'
    )
    const wrapper = mount(LoanBreakdownModal, {
      props: {
        visible: true,
        loan: {
          id: 'l-1',
          member_id: 'm-1',
          loan_type: 'corriente',
          approved_amount: 1000000,
          disbursed_amount: 1000000,
          outstanding_balance: 500000,
          monthly_payment_amount: 100000,
          interest_rate: 2,
          term: 10,
          status: 'active',
          creation_date: '2026-01-01'
        },
        projectedPayments: []
      }
    })

    const text = wrapper.text()
    expect(text).toContain('Cuota (Solo Capital)')
    // principal = 100,000; interest = 500,000 * 2% = 10,000; total = 110,000
    expect(text).toContain('100.000')
    expect(text).toContain('10.000')
    expect(text).toContain('110.000')
    // Uses shared Modal.vue with accessible close button
    expect(wrapper.find('button[aria-label="Cerrar modal"]').exists()).toBe(true)
  })
})

describe('MemberDetailView responsive, @container, OperationGuard, and unified modals (#418)', () => {
  const originalMatchMedia = window.matchMedia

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

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.spyOn(membersApi, 'getMemberById').mockResolvedValue({
      id: 'member-1',
      name: 'MARIA LOPEZ',
      email: 'maria.lopez@example.com',
      role: 'member',
      status: 'active',
      registration_date: '2025-08-30T00:00:00Z'
    })
    vi.spyOn(membersApi, 'getMemberDues').mockResolvedValue([])
    vi.spyOn(membersApi, 'getMemberPayments').mockResolvedValue([])
    vi.spyOn(membersApi, 'getMemberPurchases').mockResolvedValue([])
    vi.spyOn(membersApi, 'getMemberLoans').mockResolvedValue([])
    vi.spyOn(membersApi, 'getMemberStockSubscriptions').mockResolvedValue([])
    vi.spyOn(ledgerApi, 'getLedgerEntries').mockResolvedValue({
      data: [],
      page: 1,
      limit: 500,
      total: 0
    })
  })

  it('collapses profile card by default on mobile/tablet, expands on toggle, uses @container KPI grid, and blocks profile edit on mobile', async () => {
    const {
      MOBILE_MEDIA_QUERY,
      TABLET_MEDIA_QUERY,
      DESKTOP_MEDIA_QUERY,
      COARSE_POINTER_MEDIA_QUERY
    } = await import('@/shared/composables/useDeviceCapabilities')

    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true
    })

    try {
      const wrapper = mount(MemberDetailView, {
        global: {
          stubs: {
            RegisterPaymentModal: true,
            PaymentDetailModal: true,
            EditLoanTermsModal: true,
            LoanBreakdownModal: true,
            MemberForm: true,
            Modal: true
          }
        }
      })

      await new Promise((resolve) => setTimeout(resolve, 25))

      const toggleBtn = wrapper.find('[data-test="toggle-profile-btn"]')
      expect(toggleBtn.exists()).toBe(true)
      expect(toggleBtn.attributes('aria-expanded')).toBe('false')
      expect(wrapper.find('[data-test="profile-details-panel"]').classes()).toContain('hidden')

      await toggleBtn.trigger('click')
      expect(toggleBtn.attributes('aria-expanded')).toBe('true')
      expect(wrapper.find('[data-test="profile-details-panel"]').classes()).toContain('block')

      // KPI grid uses Tailwind v4 @container breakpoints
      const kpiGrid = wrapper.find('[data-test="member-kpis-grid"]')
      expect(kpiGrid.classes()).toContain('@md:grid-cols-2')
      expect(kpiGrid.classes()).toContain('@3xl:grid-cols-3')

      // Mobile OperationGuard hides profile Edit button and shows read-only banner
      expect(wrapper.find('[data-test="edit-member-profile-btn"]').exists()).toBe(false)
      expect(wrapper.find('[role="status"]').exists()).toBe(true)
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia
      })
    }
  })

  it('hides loan Edit buttons and Exportar CSV on mobile, renders mobile cards in tabs, and guards EditLoanTermsModal', async () => {
    const {
      MOBILE_MEDIA_QUERY,
      TABLET_MEDIA_QUERY,
      DESKTOP_MEDIA_QUERY,
      COARSE_POINTER_MEDIA_QUERY
    } = await import('@/shared/composables/useDeviceCapabilities')

    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true
    })

    try {
      const store = useMemberDetailStore()
      const sampleLoan = {
        id: 'l-1',
        member_id: 'm-1',
        loan_type: 'corriente',
        approved_amount: 1000000,
        disbursed_amount: 1000000,
        outstanding_balance: 500000,
        monthly_payment_amount: 100000,
        interest_rate: 1.5,
        term: 10,
        status: 'active',
        creation_date: '2026-01-01'
      }
      store.loans = [sampleLoan]
      store.paymentSchedule = {
        projected_payments: [
          {
            loan_id: 'l-1',
            loan_type: 'corriente',
            date: '2026-12-30',
            payment_number: 2,
            principal_amount: 100000,
            interest_amount: 7500,
            total_amount: 107500,
            status: 'upcoming'
          }
        ]
      } as never
      store.payments = [
        {
          operation_id: 'op-12345678',
          type: 'loan_payment',
          description: 'Pago cuota #1',
          total_amount: 107500,
          date: '2026-11-30T12:00:00Z',
          meeting_id: 'm-1',
          entries: [{ account_type: 'CASH', amount: 107500, description: 'Ingreso caja' }]
        }
      ]
      store.ledgerEntries = [
        {
          id: 'le-1',
          operation_id: 'op-1',
          account_type: 'INSURANCE_INCOME',
          amount: -25000,
          created_at: '2026-11-24T12:00:00Z',
          description: 'Seguro'
        }
      ]

      // TabLoansAndSchedule: @container grid, Edit hidden on mobile, schedule mobile cards
      const { default: TabLoansAndSchedule } = await import(
        '@/features/members/views/tabs/TabLoansAndSchedule.vue'
      )
      const loansWrapper = mount(TabLoansAndSchedule, { props: { memberId: 'm-1', store } })
      expect(loansWrapper.find('[data-test="loans-cards-grid"]').classes()).toContain('@md:grid-cols-2')
      expect(loansWrapper.find('[data-test="loans-edit-btn"]').exists()).toBe(false)
      expect(loansWrapper.find('[data-test="schedule-mobile-card"]').exists()).toBe(true)

      // TabMovements: Exportar CSV hidden on mobile, movement mobile cards rendered
      const { default: TabMovements } = await import(
        '@/features/members/views/tabs/TabMovements.vue'
      )
      const movementsWrapper = mount(TabMovements, { props: { memberId: 'm-1', store } })
      expect(movementsWrapper.find('[data-test="movements-export-csv-btn"]').exists()).toBe(false)
      expect(movementsWrapper.find('[data-test="movement-mobile-card"]').exists()).toBe(true)

      // TabMemberAccounts: @container grid and account entry mobile cards
      const { default: TabMemberAccounts } = await import(
        '@/features/members/views/tabs/TabMemberAccounts.vue'
      )
      const accountsWrapper = mount(TabMemberAccounts, { props: { memberId: 'm-1', store } })
      expect(accountsWrapper.find('[data-test="accounts-cards-grid"]').classes()).toContain('@md:grid-cols-2')
      expect(accountsWrapper.find('[data-test="account-entry-mobile-card"]').exists()).toBe(true)

      // EditLoanTermsModal: unified Modal.vue + OperationGuard blocks form on mobile
      const { default: EditLoanTermsModal } = await import(
        '@/features/members/components/EditLoanTermsModal.vue'
      )
      const editModalWrapper = mount(EditLoanTermsModal, {
        props: { visible: true, loan: sampleLoan }
      })
      expect(editModalWrapper.find('button[aria-label="Cerrar modal"]').exists()).toBe(true)
      expect(editModalWrapper.find('form:not(.modal-backdrop)').exists()).toBe(false)
      expect(editModalWrapper.text()).toContain('Editar condiciones de préstamo no disponible en móvil')

      // PaymentDetailModal: renders mobile cards for entries
      const { default: PaymentDetailModal } = await import(
        '@/features/members/components/PaymentDetailModal.vue'
      )
      const payModalWrapper = mount(PaymentDetailModal, {
        props: { visible: true, payment: store.payments[0] }
      })
      expect(payModalWrapper.text()).toContain('CASH')
      expect(payModalWrapper.find('table').exists()).toBe(false)
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia
      })
    }
  })

  it('allows EditLoanTermsModal submission and Exportar CSV on desktop/tablet', async () => {
    const {
      MOBILE_MEDIA_QUERY,
      TABLET_MEDIA_QUERY,
      DESKTOP_MEDIA_QUERY,
      COARSE_POINTER_MEDIA_QUERY
    } = await import('@/shared/composables/useDeviceCapabilities')
    const { loansApi } = await import('@/api/loans.api')

    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: true,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true
    })

    try {
      const updateSpy = vi.spyOn(loansApi, 'updateLoanTerms').mockResolvedValue({} as never)
      const { default: EditLoanTermsModal } = await import(
        '@/features/members/components/EditLoanTermsModal.vue'
      )
      const wrapper = mount(EditLoanTermsModal, {
        props: {
          visible: true,
          loan: {
            id: 'l-1',
            member_id: 'm-1',
            loan_type: 'corriente',
            approved_amount: 1000000,
            disbursed_amount: 1000000,
            outstanding_balance: 500000,
            monthly_payment_amount: 100000,
            interest_rate: 1.5,
            term: 10,
            status: 'active',
            creation_date: '2026-01-01'
          }
        }
      })

      expect(wrapper.find('form').exists()).toBe(true)
      await wrapper.find('form').trigger('submit.prevent')
      expect(updateSpy).toHaveBeenCalledWith('l-1', {
        interest_rate: 1.5,
        monthly_payment_amount: 100000,
        term: 10
      })

      // Escape closes Modal.vue
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      expect(wrapper.emitted('close')).toBeTruthy()

      // Exportar CSV visible on tablet/desktop
      const store = useMemberDetailStore()
      const { default: TabMovements } = await import(
        '@/features/members/views/tabs/TabMovements.vue'
      )
      const movWrapper = mount(TabMovements, { props: { memberId: 'm-1', store } })
      expect(movWrapper.find('[data-test="movements-export-csv-btn"]').exists()).toBe(true)
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia
      })
    }
  })
})

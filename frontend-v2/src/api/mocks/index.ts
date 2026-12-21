import type { Member, MemberDue, MemberPayment, MemberPurchase } from '../members.api'
import type { Meeting, Operation as MeetingOperation } from '../meetings.api'
import type { Loan, LoanTransaction } from '../loans.api'
import type { Stock } from '../stocks.api'
import type { MandatoryContribution } from '../contributions.api'
import type { LedgerEntry, AccountTypeOption, AccountsSummary } from '../ledger.api'
import type { PaginatedResponse } from '../types'
import type { Operation, GetOperationsQuery } from '../operations.api'

// Datos mock
const mockMembers: Member[] = [
  {
    id: '1',
    name: 'Juan Pérez',
    email: 'juan.perez@example.com',
    role: 'member',
    identification_number: '1234567890',
    status: 'active',
    address: 'Calle 123, Ciudad',
    phone: '+57 300 123 4567',
    beneficiary: 'María Pérez',
    registration_date: '2024-01-15T10:30:00Z',
    created_at: '2024-01-15T10:30:00Z'
  },
  {
    id: '2',
    name: 'María García',
    email: 'maria.garcia@example.com',
    role: 'member',
    status: 'active',
    registration_date: '2024-02-20T14:20:00Z',
    created_at: '2024-02-20T14:20:00Z'
  },
  {
    id: '3',
    name: 'Carlos Rodríguez',
    email: 'carlos.rodriguez@example.com',
    role: 'member',
    identification_number: '9876543210',
    status: 'active',
    phone: '+57 300 987 6543',
    registration_date: '2024-03-10T09:15:00Z',
    created_at: '2024-03-10T09:15:00Z'
  }
]

const mockMeetings: Meeting[] = [
  {
    id: '1',
    date: '2024-12-15T10:00:00Z',
    status: 'active',
    notes: 'Reunión mensual de diciembre',
    created_at: '2024-12-15T10:00:00Z',
    summary: {
      total_cash: 3500000,
      total_interest: 420000,
      total_collected: 6050000,
      total_stock_investment: 4250000,
      total_loans: 1800000,
      final_cash_balance: 2120000,
      total_disbursed: 1800000,
      participants_count: 12,
      duration: '2h 15m'
    }
  },
  {
    id: '2',
    date: '2024-11-15T10:00:00Z',
    status: 'closed',
    notes: 'Reunión mensual de noviembre',
    created_at: '2024-11-15T10:00:00Z'
  }
]

// Session in-memory operation stores for mock mode
const mockSessionPurchases: MeetingOperation[] = []
const mockSessionTransfers: any[] = []
const mockSessionExchanges: any[] = []
const mockSessionStockLoanPayments: any[] = []
const mockSessionCashLoanPayments: MeetingOperation[] = []

const mockLoans: Loan[] = [

  {
    id: '1',
    member_id: '1',
    loan_type: 'corriente',
    approved_amount: 2000000,
    disbursed_amount: 2000000,
    outstanding_balance: 1500000,
    monthly_payment_amount: 200000,
    interest_rate: 0.05,
    term: 12,
    status: 'active',
    creation_date: '2024-06-01T10:00:00Z'
  },
  {
    id: '2',
    member_id: '2',
    loan_type: 'agil',
    approved_amount: 1000000,
    disbursed_amount: 1000000,
    outstanding_balance: 800000,
    monthly_payment_amount: 150000,
    interest_rate: 0.06,
    term: 8,
    status: 'active',
    creation_date: '2024-07-01T10:00:00Z'
  }
]

const mockLoanTransactions: LoanTransaction[] = [
  {
    id: 'tx-1',
    loan_id: '1',
    transaction_type: 'disbursement',
    amount: 2000000,
    transaction_date: '2024-06-01T10:00:00Z',
    notes: 'Desembolso inicial del préstamo'
  },
  {
    id: 'tx-2',
    loan_id: '1',
    transaction_type: 'principal_payment',
    amount: 150000,
    transaction_date: '2024-07-01T10:30:00Z',
    notes: 'Abono de cuota 1'
  },
  {
    id: 'tx-3',
    loan_id: '1',
    transaction_type: 'interest_payment',
    amount: 50000,
    transaction_date: '2024-07-01T10:30:00Z',
    notes: 'Intereses cuota 1'
  },
  {
    id: 'tx-4',
    loan_id: '1',
    transaction_type: 'principal_payment',
    amount: 180000,
    transaction_date: '2024-08-01T11:00:00Z',
    notes: 'Abono de cuota 2'
  },
  {
    id: 'tx-5',
    loan_id: '1',
    transaction_type: 'interest_payment',
    amount: 20000,
    transaction_date: '2024-08-01T11:00:00Z',
    notes: 'Intereses cuota 2'
  }
]

const mockStocks: Stock[] = [
  {
    id: '1',
    name: 'Acción A',
    type: 'Acción A',
    stock_type_id: null,
    value: 100000,
    monthly_contribution: 50000,
    is_guaranteed: true,
    guaranteed_yield: 0.05,
    behavior: 'CAPITAL_APPRECIATION',
    created_at: '2024-01-15T10:30:00Z'
  },
  {
    id: '2',
    name: 'Acción B',
    type: 'Acción B',
    stock_type_id: null,
    value: 200000,
    monthly_contribution: 75000,
    is_guaranteed: false,
    guaranteed_yield: null,
    behavior: 'DIVIDEND_YIELD',
    created_at: '2024-02-20T14:20:00Z'
  }
]

const mockContributions: MandatoryContribution[] = [
  {
    id: '1',
    asset_type: 'cash',
    value: 50000
  },
  {
    id: '2',
    asset_type: 'investment',
    value: 100000
  }
]

const mockLedgerEntries: LedgerEntry[] = [
  {
    id: '1',
    operation_id: 'op1',
    account_type: 'CASH',
    amount: 150000,
    description: 'Aporte obligatorio',
    created_at: '2024-12-15T10:30:00Z',
    operation_type: 'MANDATORY_CONTRIBUTION',
    operation_description: 'Aporte mensual',
    member_id: '1',
    member_name: 'Juan Pérez',
    meeting_id: '1',
    meeting_date: '2024-12-15T10:00:00Z'
  },
  {
    id: '2',
    operation_id: 'op2',
    account_type: 'INTEREST_INCOME',
    amount: 80000,
    description: 'Intereses de préstamos',
    created_at: '2024-12-15T11:00:00Z',
    operation_type: 'LOAN_PAYMENT',
    operation_description: 'Pago mensual de préstamo',
    member_id: '1',
    member_name: 'Juan Pérez',
    meeting_id: '1',
    meeting_date: '2024-12-15T10:00:00Z'
  },
  {
    id: '3',
    operation_id: 'op3',
    account_type: 'LOAN_PORTFOLIO',
    amount: -1200000,
    description: 'Desembolso de préstamo',
    created_at: '2024-12-15T11:30:00Z',
    operation_type: 'LOAN_DISBURSEMENT',
    operation_description: 'Desembolso de préstamo',
    member_id: '2',
    member_name: 'María García',
    meeting_id: '1',
    meeting_date: '2024-12-15T10:00:00Z',
    loan_id: '2'
  },
  {
    id: '4',
    operation_id: 'op4',
    account_type: 'STOCK_PORTFOLIO',
    amount: 200000,
    description: 'Compra de acciones',
    created_at: '2024-12-15T12:00:00Z',
    operation_type: 'STOCK_PURCHASE',
    operation_description: 'Compra de acciones',
    member_id: '1',
    member_name: 'Juan Pérez',
    meeting_id: '1',
    meeting_date: '2024-12-15T10:00:00Z',
    stock_id: '1'
  }
]

// Función helper para simular delay
function delay(ms: number = 500): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// Mocks de API
export const mockApi = {
  // Members
  async getMembers(): Promise<Member[]> {
    await delay()
    return [...mockMembers]
  },

  async getMemberById(id: string): Promise<Member> {
    await delay()
    const member = mockMembers.find(m => m.id === id)
    if (!member) throw new Error('Member not found')
    return { ...member }
  },

  async createMember(data: any): Promise<Member> {
    await delay()
    const newMember: Member = {
      id: String(mockMembers.length + 1),
      ...data,
      status: 'active',
      registration_date: new Date().toISOString(),
      created_at: new Date().toISOString()
    }
    mockMembers.push(newMember)
    return newMember
  },

  async updateMember(id: string, data: any): Promise<Member> {
    await delay()
    const member = mockMembers.find(m => m.id === id)
    if (!member) throw new Error('Member not found')
    Object.assign(member, data)
    return { ...member }
  },

  async deleteMember(id: string): Promise<void> {
    await delay()
    const index = mockMembers.findIndex(m => m.id === id)
    if (index === -1) throw new Error('Member not found')
    mockMembers.splice(index, 1)
  },

  async getMemberDues(_memberId: string): Promise<MemberDue[]> {
    await delay()
    return [
      {
        type: 'mandatory_contribution',
        description: 'Aporte obligatorio mensual',
        amount: 50000,
        monthly_contribution: 50000
      },
      {
        type: 'loan_payment',
        description: 'Pago de préstamo',
        amount: 200000,
        reference_id: 'loan-1',
        details: {
          interest: 10000,
          principal: 190000,
          outstanding_balance: 1500000
        }
      }
    ]
  },

  async getMemberNextSettlement(memberId: string) {
    const dues = await this.getMemberDues(memberId)
    const { insurance_amount } = await this.getMemberInsurance(memberId)
    if (insurance_amount > 0) {
      dues.push({
        type: 'insurance',
        description: 'Seguro de deuda',
        amount: insurance_amount
      })
    }
    const totalAmount = dues.reduce((sum, d) => sum + Number(d.amount || 0), 0)
    return {
      settlement_context: 'no_active_meeting' as const,
      has_active_meeting: false,
      has_paid_in_active_meeting: false,
      is_estimate: true,
      active_meeting_id: null,
      active_meeting_date: null,
      total_amount: totalAmount,
      dues
    }
  },

  async getMemberInsurance(_memberId: string): Promise<{ insurance_amount: number }> {
    await delay()
    return { insurance_amount: 5000 }
  },

  async recordMonthlyPayment(_memberId: string, data: any): Promise<any> {
    await delay()
    return {
      operation_id: 'op-new',
      total_amount: data.payments?.reduce((sum: number, p: any) => sum + p.amount, 0) || 0
    }
  },

  async recordExtraordinaryLoanPayment(memberId: string, data: any): Promise<any> {
    await delay()
    const opId = 'op-cash-loan-' + Date.now()
    const operation: MeetingOperation = {
      id: opId,
      member_id: memberId,
      meeting_id: data.meetingId,
      type: 'LOAN_PAYMENT',
      description: data.notes || `Abono extraordinario a capital préstamo en efectivo`,
      date: new Date().toISOString(),
      total_amount: data.amount || 0,
      entries: [
        {
          id: 'entry-' + Date.now(),
          account_type: 'CASH',
          amount: data.amount || 0,
          description: 'Caja - Abono a préstamo',
          date: new Date().toISOString(),
        },
        {
          id: 'entry-' + (Date.now() + 1),
          account_type: 'LOANS_RECEIVABLE',
          amount: -(data.amount || 0),
          description: 'Préstamos por Cobrar - Abono extraordinario',
          date: new Date().toISOString(),
        },
      ],
      ledger_entries: [
        {
          id: 'entry-' + Date.now(),
          account_type: 'CASH',
          amount: data.amount || 0,
          description: 'Caja - Abono a préstamo',
          date: new Date().toISOString(),
        },
        {
          id: 'entry-' + (Date.now() + 1),
          account_type: 'LOANS_RECEIVABLE',
          amount: -(data.amount || 0),
          description: 'Préstamos por Cobrar - Abono extraordinario',
          date: new Date().toISOString(),
        },
      ],
    }
    mockSessionCashLoanPayments.push(operation)

    return {
      loanId: data.loanId,
      operationId: opId,
      interestPaid: 0,
      principalPaid: data.amount,
      newOutstandingBalance: Math.max(0, 1000000 - data.amount),
      loanStatus: 'active',
      transactionDetailIds: ['detail1'],
    }
  },

  async getMemberPayments(_memberId: string): Promise<MemberPayment[]> {
    await delay()
    return [
      {
        operation_id: 'op1',
        type: 'monthly_payment',
        total_amount: 250000,
        description: 'Pago mensual',
        date: '2024-12-15T10:30:00Z',
        meeting_id: '1',
        entries: [
          { type: 'MANDATORY_CONTRIBUTION', amount: 50000 },
          { type: 'LOAN_PAYMENT', amount: 200000 }
        ]
      }
    ]
  },

  async getMemberPurchases(_memberId: string): Promise<MemberPurchase[]> {
    await delay()
    return [
      {
        stock_subscription_id: 'sub1',
        stock_id: '1',
        stock_type: 'Acción A',
        quantity: 2,
        unit_value: 100000,
        total_value: 200000,
        purchase_date: '2024-12-15T10:30:00Z',
        meeting_id: '1',
        operation_id: 'op3',
        loan: null
      }
    ]
  },

  async createStockPurchase(memberId: string, data: any): Promise<any> {
    await delay()
    const opId = 'op-purchase-' + Date.now()
    const quantity = data.quantity || 1
    const totalAmount = data.quantity ? data.quantity * 10 : (data.cash_amount || 0)
    const cashAmount = data.cash_amount ?? totalAmount
    const financedAmount = Math.max(0, totalAmount - cashAmount)

    const entries: any[] = []
    if (cashAmount > 0) {
      entries.push({
        id: 'entry-' + Date.now(),
        account_type: 'CASH',
        amount: cashAmount,
        description: 'Caja - Compra de acciones',
        date: new Date().toISOString(),
      })
    }
    if (financedAmount > 0) {
      entries.push({
        id: 'entry-loan-' + Date.now(),
        account_type: 'LOANS_RECEIVABLE',
        amount: financedAmount,
        description: 'Préstamo por Cobrar - Financiación de acciones',
        date: new Date().toISOString(),
      })
    }
    entries.push({
      id: 'entry-capital-' + Date.now(),
      account_type: 'STOCK_CAPITAL',
      amount: -totalAmount,
      description: 'Capital Social - Emisión de acciones',
      date: new Date().toISOString(),
    })

    const newOp: MeetingOperation = {
      id: opId,
      member_id: memberId,
      meeting_id: data.meeting_id || '1',
      type: 'STOCK_PURCHASE',
      description: `Compra de ${quantity} acciones`,
      date: new Date().toISOString(),
      total_amount: totalAmount,
      entries,
      ledger_entries: entries,
    }
    mockSessionPurchases.push(newOp)

    return {
      operation_id: opId,
      stock_subscription_id: 'sub-' + Date.now(),
      loan_id: data.loan_details ? 'loan-' + Date.now() : undefined
    }
  },

  async getMemberExchanges(_memberId: string): Promise<any[]> {
    await delay()
    return []
  },

  async getMemberStockSubscriptions(_memberId: string): Promise<any[]> {
    await delay()
    return [
      {
        id: 'sub1',
        stock_id: '1',
        stock_type: 'Acción A',
        quantity: 2,
        purchase_date: '2024-12-15T10:30:00Z',
        status: 'active',
        financing_loan_id: null
      },
      {
        id: 'sub2',
        stock_id: '2',
        stock_type: 'Acción B',
        quantity: 5,
        purchase_date: '2024-11-20T10:30:00Z',
        status: 'active',
        financing_loan_id: null
      }
    ]
  },

  async getMemberTransfers(_memberId: string): Promise<any[]> {
    await delay()
    return []
  },

  async getMemberStockLoanPayments(_memberId: string): Promise<any[]> {
    await delay()
    return []
  },

  async processStockExchange(memberId: string, data: any): Promise<any> {
    await delay()
    const opId = 'op-exchange-' + Date.now()
    const difference = data.from_quantity && data.to_quantity ? Math.abs((data.to_quantity - data.from_quantity) * 10) : 10
    const entries = [
      {
        id: 'entry-' + Date.now(),
        account_type: 'STOCK_CAPITAL',
        amount: difference,
        description: 'Modificación / Intercambio de acciones',
        date: new Date().toISOString(),
      }
    ]
    const newOp = {
      id: opId,
      member_id: memberId,
      meeting_id: data.meeting_id || '1',
      type: 'STOCK_EXCHANGE',
      description: `Intercambio de ${data.from_quantity || 1} por ${data.to_quantity || 1} acciones`,
      date: new Date().toISOString(),
      total_amount: difference,
      entries,
      ledger_entries: entries,
    }
    mockSessionExchanges.push(newOp)
    return { operation_id: opId, message: 'Exchange processed' }
  },

  async processStockTransfer(memberId: string, data: any): Promise<any> {
    await delay()
    const opId = 'op-transfer-' + Date.now()
    const totalValue = (data.quantity || 1) * 10
    const entries = [
      {
        id: 'entry-' + Date.now(),
        account_type: 'STOCK_TRANSFER',
        amount: totalValue,
        description: `Transferencia de ${data.quantity || 1} acciones`,
        date: new Date().toISOString(),
      }
    ]
    const newOp = {
      id: opId,
      member_id: memberId,
      meeting_id: data.meeting_id || '1',
      type: 'STOCK_TRANSFER',
      description: `Transferencia de ${data.quantity || 1} acciones`,
      date: new Date().toISOString(),
      total_amount: totalValue,
      entries,
      ledger_entries: entries,
    }
    mockSessionTransfers.push(newOp)
    return { operation_id: opId, message: 'Transfer processed' }
  },

  async processStockLoanPayment(memberId: string, data: any): Promise<any> {
    await delay()
    const opId = 'op-stock-loan-' + Date.now()
    const totalValue = (data.quantity || 1) * 10
    const entries = [
      {
        id: 'entry-' + Date.now(),
        account_type: 'LOANS_RECEIVABLE',
        amount: -totalValue,
        description: `Abono a préstamo con ${data.quantity || 1} acciones`,
        date: new Date().toISOString(),
      },
      {
        id: 'entry-cap-' + Date.now(),
        account_type: 'STOCK_CAPITAL',
        amount: totalValue,
        description: 'Liquidación de acciones para pago de préstamo',
        date: new Date().toISOString(),
      }
    ]
    const newOp = {
      id: opId,
      member_id: memberId,
      meeting_id: data.meeting_id || '1',
      type: 'STOCK_LOAN_PAYMENT',
      description: `Pago de crédito con ${data.quantity || 1} acciones`,
      date: new Date().toISOString(),
      total_amount: totalValue,
      entries,
      ledger_entries: entries,
    }
    mockSessionStockLoanPayments.push(newOp)
    return { operation_id: opId, message: 'Loan payment processed' }
  },

  async getMemberPaymentSchedule(_memberId: string): Promise<any> {
    await delay()
    return {
      items: [
        { due_date: '2025-01-15', type: 'MANDATORY_CONTRIBUTION', amount: 50000 },
        { due_date: '2025-01-15', type: 'LOAN_PAYMENT', amount: 200000 }
      ],
      total_amount: 250000
    }
  },

  // Meetings
  async getMeetings(): Promise<Meeting[]> {
    await delay()
    return [...mockMeetings]
  },

  async getMeetingById(id: string): Promise<Meeting> {
    await delay()
    const meeting = mockMeetings.find(m => m.id === id)
    if (!meeting) throw new Error('Meeting not found')
    return { ...meeting }
  },

  async getActiveMeeting(): Promise<Meeting> {
    await delay()
    const active = mockMeetings.find(m => m.status === 'active')
    if (!active) throw new Error('No active meeting')
    return { ...active }
  },

  async createMeeting(data: any): Promise<Meeting> {
    await delay()
    const newMeeting: Meeting = {
      id: String(mockMeetings.length + 1),
      date: data.date || new Date().toISOString(),
      status: 'active',
      notes: data.notes || null,
      created_at: new Date().toISOString()
    }
    mockMeetings.unshift(newMeeting)
    return newMeeting
  },

  async closeMeeting(id: string): Promise<Meeting> {
    await delay()
    const meeting = mockMeetings.find(m => m.id === id)
    if (!meeting) throw new Error('Meeting not found')
    meeting.status = 'closed'
    return { ...meeting }
  },

  async getMeetingPayments(meetingId: string): Promise<MeetingOperation[]> {
    await delay()
    const defaultPayments: MeetingOperation[] = [
      {
        id: 'op1',
        member_id: '1',
        meeting_id: meetingId,
        type: 'monthly_payment',
        description: 'Pago mensual',
        date: '2024-12-15T10:30:00Z',
        total_amount: 100000,
        entries: [],
        ledger_entries: [],
      },
      {
        id: 'op2',
        member_id: '2',
        meeting_id: meetingId,
        type: 'monthly_payment',
        description: 'Pago mensual',
        date: '2024-12-15T10:30:00Z',
        total_amount: 150000,
        entries: [],
        ledger_entries: [],
      },
    ]
    const sessionPayments = mockSessionCashLoanPayments.filter(
      (op) => !op.meeting_id || op.meeting_id === meetingId
    )
    return [...defaultPayments, ...sessionPayments]
  },

  async getMeetingPurchases(meetingId: string): Promise<MeetingOperation[]> {
    await delay()
    const defaultPurchases: MeetingOperation[] = [
      {
        id: 'op3',
        member_id: '1',
        meeting_id: meetingId,
        type: 'STOCK_PURCHASE',
        description: `Compra de 20000 acciones de Acción A`,
        date: '2024-12-15T10:30:00Z',
        total_amount: 200000,
        entries: [
          {
            id: 'entry-mock-1',
            account_type: 'CASH',
            amount: 200000,
            description: 'Caja - Compra de acciones',
            date: '2024-12-15T10:30:00Z',
          }
        ],
        ledger_entries: [
          {
            id: 'entry-mock-1',
            account_type: 'CASH',
            amount: 200000,
            description: 'Caja - Compra de acciones',
            date: '2024-12-15T10:30:00Z',
          }
        ],
      }
    ]
    const sessionPurchases = mockSessionPurchases.filter(
      (op) => !op.meeting_id || op.meeting_id === meetingId
    )
    return [...defaultPurchases, ...sessionPurchases]
  },

  async getMeetingTransfers(meetingId: string): Promise<any[]> {
    await delay()
    return mockSessionTransfers.filter((op) => !op.meeting_id || op.meeting_id === meetingId)
  },

  async getMeetingExchanges(meetingId: string): Promise<any[]> {
    await delay()
    return mockSessionExchanges.filter((op) => !op.meeting_id || op.meeting_id === meetingId)
  },

  async getMeetingStockLoanPayments(meetingId: string): Promise<any[]> {
    await delay()
    return mockSessionStockLoanPayments.filter((op) => !op.meeting_id || op.meeting_id === meetingId)
  },

  async getRevaluationPreview(_meetingId: string): Promise<any> {
    await delay()
    return {
      total_contributions: 10000,
      total_interest: 5000,
      total_to_distribute: 15000,
      details: [
        {
          stock_id: '1',
          type: 'Acción A',
          is_guaranteed: true,
          total_shares: 10,
          previous_value: 100,
          growth_from_contributions: 5,
          growth_from_interest: 3,
          total_growth_per_share: 8,
          estimated_growth_from_contributions: 2,
          new_value: 108
        }
      ],
      total_mandatory_contributions: 2000,
      status: 'preview'
    }
  },

  async confirmRevaluation(meetingId: string): Promise<any> {
    await delay()
    const preview = await mockApi.getRevaluationPreview(meetingId)
    return {
      ...preview,
      status: 'executed',
      executed_at: new Date().toISOString(),
      operation_id: 'op-revaluation'
    }
  },

  async getDisbursementPlan(_meetingId: string): Promise<any> {
    await delay()
    return {
      plan: [
        {
          member_id: '1',
          type: 'loan',
          amount: 1200000,
          loan_id: '1'
        },
        {
          member_id: '2',
          type: 'dividend',
          amount: 200000
        }
      ],
      available_cash: 2000000,
      total_to_disburse: 1400000
    }
  },

  async executeDisbursementPlan(_meetingId: string, data: any): Promise<any> {
    await delay()
    return {
      operation_ids: ['op-disburse-1', 'op-disburse-2'],
      total_disbursed: data.plan_items.reduce((sum: number, item: any) => sum + item.amount, 0)
    }
  },

  // Loans
  async getLoans(): Promise<Loan[]> {
    await delay()
    return [...mockLoans]
  },

  async getLoanById(id: string): Promise<Loan> {
    await delay()
    const loan = mockLoans.find(l => l.id === id)
    if (!loan) throw new Error('Loan not found')
    return { ...loan }
  },

  async getMemberLoans(memberId: string): Promise<Loan[]> {
    await delay()
    return mockLoans.filter(l => l.member_id === memberId)
  },

  async updateLoanTerms(id: string, data: any): Promise<Loan> {
    await delay()
    const loan = mockLoans.find(l => l.id === id)
    if (!loan) throw new Error('Loan not found')
    Object.assign(loan, data)
    return { ...loan }
  },

  async simulatePaymentPlan(_data: any): Promise<any> {
    await delay()
    return {
      schedule: [
        { month: 1, payment: 100000, principal: 95000, interest: 5000, balance: 1905000 },
        { month: 2, payment: 100000, principal: 95475, interest: 4525, balance: 1809525 }
      ],
      totalInterest: 50000,
      totalPayments: 2000000
    }
  },

  async simulateLoanScenarios(_id: string, _data: any): Promise<any> {
    await delay()
    return {
      base_scenario: {
        items: [{ month: 1, payment: 100000, principal: 95000, interest: 5000, balance: 1905000 }],
        total_interest: 50000,
        total_payment: 2000000
      },
      scenarios: []
    }
  },

  async getLoanTransactions(id: string, params?: any): Promise<PaginatedResponse<LoanTransaction>> {
    await delay()
    const page = params?.page || 1
    const limit = params?.limit || 10
    const filtered = mockLoanTransactions.filter(t => t.loan_id === id)
    return {
      data: filtered.slice((page - 1) * limit, page * limit),
      page,
      limit,
      total: filtered.length
    }
  },

  // Stocks
  async getStocks(): Promise<Stock[]> {
    await delay()
    return [...mockStocks]
  },

  async getStockById(id: string): Promise<Stock> {
    await delay()
    const stock = mockStocks.find(s => s.id === id)
    if (!stock) throw new Error('Stock not found')
    return { ...stock }
  },

  async createStock(data: any): Promise<Stock> {
    await delay()
    const newStock: Stock = {
      id: String(mockStocks.length + 1),
      name: data.name,
      type: data.name,
      value: data.value,
      monthly_contribution: data.monthly_contribution,
      is_guaranteed: data.is_guaranteed ?? false,
      guaranteed_yield: data.guaranteed_yield ?? null,
      behavior: data.behavior ?? 'CAPITAL_APPRECIATION',
      stock_type_id: data.stock_type_id ?? null,
      created_at: new Date().toISOString()
    }
    mockStocks.push(newStock)
    return { ...newStock }
  },

  async updateStock(id: string, data: any): Promise<Stock> {
    await delay()
    const stock = mockStocks.find(s => s.id === id)
    if (!stock) throw new Error('Stock not found')
    Object.assign(stock, data)
    if (data.name) stock.type = data.name
    return { ...stock }
  },

  async deleteStock(id: string): Promise<void> {
    await delay()
    const index = mockStocks.findIndex(s => s.id === id)
    if (index === -1) throw new Error('Stock not found')
    mockStocks.splice(index, 1)
  },

  // Contributions
  async getContributions(): Promise<MandatoryContribution[]> {
    await delay()
    return [...mockContributions]
  },

  async createContribution(data: any): Promise<MandatoryContribution> {
    await delay()
    const newContribution: MandatoryContribution = {
      id: String(mockContributions.length + 1),
      ...data
    }
    mockContributions.push(newContribution)
    return newContribution
  },

  async updateContribution(id: string, data: any): Promise<MandatoryContribution> {
    await delay()
    const contribution = mockContributions.find(c => c.id === id)
    if (!contribution) throw new Error('Contribution not found')
    Object.assign(contribution, data)
    return { ...contribution }
  },

  async deleteContribution(id: string): Promise<void> {
    await delay()
    const index = mockContributions.findIndex(c => c.id === id)
    if (index === -1) throw new Error('Contribution not found')
    mockContributions.splice(index, 1)
  },

  async getContributionById(id: string): Promise<MandatoryContribution> {
    await delay()
    const contribution = mockContributions.find(c => c.id === id)
    if (!contribution) throw new Error('Contribution not found')
    return { ...contribution }
  },

  // Ledger
  async getLedgerEntries(query?: any): Promise<PaginatedResponse<LedgerEntry>> {
    await delay()
    const page = query?.page || 1
    const limit = query?.limit || 20
    const start = (page - 1) * limit
    
    let filtered = [...mockLedgerEntries]
    
    // Aplicar filtros
    if (query?.memberId) {
      filtered = filtered.filter(e => e.member_id === query.memberId)
    }
    if (query?.accountType) {
      filtered = filtered.filter(e => e.account_type === query.accountType)
    }
    if (query?.startDate) {
      const startDate = new Date(query.startDate)
      filtered = filtered.filter(e => new Date(e.created_at) >= startDate)
    }
    if (query?.endDate) {
      const endDate = new Date(query.endDate)
      filtered = filtered.filter(e => new Date(e.created_at) <= endDate)
    }
    
    // Ordenar
    if (query?.orderBy === 'ASC') {
      filtered.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    } else {
      filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    }
    
    const end = start + limit
    const paginated = filtered.slice(start, end)
    
    return {
      data: paginated,
      page,
      limit,
      total: filtered.length
    }
  },

  async getLedgerEntryById(id: string): Promise<LedgerEntry> {
    await delay()
    const entry = mockLedgerEntries.find(e => e.id === id)
    if (!entry) throw new Error('Ledger entry not found')
    return { ...entry }
  },

  async getLedgerEntriesByOperation(operationId: string): Promise<LedgerEntry[]> {
    await delay()
    return mockLedgerEntries.filter(e => e.operation_id === operationId)
  },

  async getAccountTypes(): Promise<AccountTypeOption[]> {
    await delay()
    return [
      { value: 'CASH', label: 'Cash' },
      { value: 'LOANS_RECEIVABLE', label: 'Loans Receivable' },
      { value: 'LOAN_PORTFOLIO', label: 'Loan Portfolio' },
      { value: 'INTEREST_INCOME', label: 'Interest Income' },
      { value: 'STOCK_PORTFOLIO', label: 'Stock Portfolio' },
      { value: 'MANDATORY_CONTRIBUTIONS', label: 'Mandatory Contributions' },
      { value: 'ACCUMULATED_SURPLUS', label: 'Accumulated Surplus' },
      { value: 'NOVELTY_LOSS', label: 'Novelty Loss' }
    ]
  },

  // Dashboard
  async getDashboardMetrics(): Promise<any> {
    await delay()
    return {
      active_members: {
        count: 42,
        total: 45,
        change_percent: 5
      },
      total_stocks: {
        count: 328,
        value: 16400000,
        change_percent: 8
      },
      active_loans: {
        count: 18,
        in_portfolio: true
      },
      total_portfolio: {
        value: 24500000
      },
      overdue_portfolio: {
        value: 1250000,
        percent_of_total: 5.1
      },
      monthly_collected: {
        value: 8750000,
        change_percent: 12
      }
    }
  },

  async getMonthlyMovements(): Promise<any> {
    await delay()
    return {
      labels: ['Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
      collected: [6000000, 6500000, 7000000, 7500000, 8000000, 8750000],
      disbursed: [4500000, 5000000, 5500000, 6000000, 6500000, 7000000]
    }
  },

  async getNextMeeting(): Promise<any> {
    await delay()
    return {
      id: '24',
      date: '2024-01-15T10:00:00Z',
      participants: 42,
      stock_value: 50000,
      active_loans: 18
    }
  },

  async getRecentActivity(): Promise<any[]> {
    await delay()
    return [
      {
        id: '1',
        type: 'MANDATORY_CONTRIBUTION',
        description: 'Aporte mensual de María González',
        amount: 150000,
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 horas atrás
        member_name: 'María González'
      },
      {
        id: '2',
        type: 'LOAN_DISBURSEMENT',
        description: 'Desembolso préstamo Carlos Ramírez',
        amount: -3000000,
        timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), // 5 horas atrás
        member_name: 'Carlos Ramírez'
      },
      {
        id: '3',
        type: 'LOAN_PAYMENT',
        description: 'Pago cuota #3 Ana Martínez',
        amount: 520000,
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // Ayer
        member_name: 'Ana Martínez'
      },
      {
        id: '4',
        type: 'MEMBER_REGISTRATION',
        description: 'Nuevo socio registrado',
        amount: 0,
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // Hace 2 días
        member_name: 'Nuevo Socio'
      }
    ]
  },

  async getPortfolioStatus(): Promise<any> {
    await delay()
    return {
      up_to_date: 85,
      overdue: 10,
      written_off: 5,
      by_type: [
        { loan_type: 'corriente', name: 'Corriente', count: 10, total_amount: 15000000 },
        { loan_type: 'agil', name: 'Ágil', count: 5, total_amount: 5000000 },
        { loan_type: 'prioritario', name: 'Prioritario', count: 3, total_amount: 4500000 }
      ]
    }
  },

  // Operations
  async getOperations(query?: GetOperationsQuery): Promise<PaginatedResponse<Operation>> {
    await delay()
    const page = query?.page || 1
    const limit = query?.limit || 10
    const start = (page - 1) * limit
    
    const mockOperations: Operation[] = [
      {
        id: 'op1',
        member_id: '1',
        meeting_id: '1',
        type: 'MONTHLY_PAYMENT',
        date: '2024-12-15T10:30:00Z',
        description: 'Aporte mensual socios'
      },
      {
        id: 'op2',
        member_id: '2',
        meeting_id: '1',
        type: 'LOAN_DISBURSEMENT',
        date: '2024-12-15T11:00:00Z',
        description: 'Desembolso préstamo María García'
      },
      {
        id: 'op3',
        member_id: '1',
        meeting_id: '1',
        type: 'LOAN_PAYMENT',
        date: '2024-12-15T11:30:00Z',
        description: 'Pago cuota préstamo #38 - Carlos López'
      },
      {
        id: 'op4',
        member_id: null,
        meeting_id: '1',
        type: 'ASSET_REVALUATION',
        date: '2024-12-15T12:00:00Z',
        description: 'Revalorización acciones mes enero'
      }
    ]
    
    let filtered = [...mockOperations]
    
    if (query?.meeting_id) {
      filtered = filtered.filter(op => op.meeting_id === query.meeting_id)
    }
    if (query?.member_id) {
      filtered = filtered.filter(op => op.member_id === query.member_id)
    }
    if (query?.type) {
      filtered = filtered.filter(op => op.type === query.type)
    }
    
    const end = start + limit
    const paginated = filtered.slice(start, end)
    
    return {
      data: paginated,
      page,
      limit,
      total: filtered.length
    }
  },

  async getOperationById(id: string): Promise<Operation> {
    await delay()
    const mockOperations: Operation[] = [
      {
        id: 'op1',
        member_id: '1',
        meeting_id: '1',
        type: 'MONTHLY_PAYMENT',
        date: '2024-12-15T10:30:00Z',
        description: 'Aporte mensual socios',
        entries: []
      },
      {
        id: 'op2',
        member_id: '2',
        meeting_id: '1',
        type: 'LOAN_DISBURSEMENT',
        date: '2024-12-15T11:00:00Z',
        description: 'Desembolso préstamo María García',
        entries: []
      },
      {
        id: 'op3',
        member_id: '1',
        meeting_id: '1',
        type: 'LOAN_PAYMENT',
        date: '2024-12-15T11:30:00Z',
        description: 'Pago cuota préstamo #38 - Carlos López',
        entries: []
      },
      {
        id: 'op4',
        member_id: null,
        meeting_id: '1',
        type: 'ASSET_REVALUATION',
        date: '2024-12-15T12:00:00Z',
        description: 'Revalorización acciones mes enero',
        entries: []
      }
    ]
    
    const operation = mockOperations.find(op => op.id === id)
    if (!operation) {
      throw new Error(`Operation with id ${id} not found`)
    }
    return operation
  },

  // Accounts Summary
  async getAccountsSummary(query?: any): Promise<AccountsSummary> {
    await delay()
    return {
      accounts: [
        {
          account_type: 'CASH',
          account_name: 'Caja General',
          total_balance: 2500000,
          total_debits: 5000000,
          total_credits: 2500000,
          entries_count: 15,
          entries: [],
          has_more_entries: false
        },
        {
          account_type: 'LOANS_RECEIVABLE',
          account_name: 'Cartera de Préstamos',
          total_balance: 24500000,
          total_debits: 30000000,
          total_credits: 5500000,
          entries_count: 42,
          entries: [],
          has_more_entries: false
        },
        {
          account_type: 'STOCK_CAPITAL',
          account_name: 'Capital Social',
          total_balance: 16400000,
          total_debits: 0,
          total_credits: 16400000,
          entries_count: 28,
          entries: [],
          has_more_entries: false
        },
        {
          account_type: 'ACCUMULATED_SURPLUS',
          account_name: 'Utilidades Acumuladas',
          total_balance: 18850000,
          total_debits: 0,
          total_credits: 18850000,
          entries_count: 12,
          entries: [],
          has_more_entries: false
        },
        {
          account_type: 'INTEREST_INCOME',
          account_name: 'Ingresos por Intereses',
          total_balance: 4200000,
          total_debits: 0,
          total_credits: 4200000,
          entries_count: 35,
          entries: [],
          has_more_entries: false
        },
        {
          account_type: 'OTHER_EXPENSES',
          account_name: 'Gastos Administrativos',
          total_balance: 350000,
          total_debits: 350000,
          total_credits: 0,
          entries_count: 8,
          entries: [],
          has_more_entries: false
        },
        {
          account_type: 'NOVELTY_LOSS',
          account_name: 'Provisión Cartera Incobrable',
          total_balance: 200000,
          total_debits: 200000,
          total_credits: 0,
          entries_count: 3,
          entries: [],
          has_more_entries: false
        }
      ],
      summary: {
        total_accounts: 7,
        total_debits: 5350000,
        total_credits: 65050000,
        net_balance: 59700000
      },
      metadata: {
        query_date: new Date(),
        entries_limit: query?.entries_limit || 10
      }
    }
  }
}

